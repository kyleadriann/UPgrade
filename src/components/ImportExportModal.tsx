import {
  AlertTriangle,
  ClipboardPaste,
  Download,
  FileJson,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  exportTranscriptCsv,
  exportTranscriptJson,
  importTranscriptCsv,
  importTranscriptJson,
  parseSmartPaste,
} from '../engine/importers';
import type { ParsedPasteRow } from '../engine/importers';
import type {
  CourseType,
  Semester,
  TermType,
  TranscriptState,
} from '../engine/types';
import { ACADEMIC_YEARS, COURSE_TYPES, TERMS } from '../engine/upRules';
import { useDialogModal } from '../hooks/useDialogModal';

interface ImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: TranscriptState;
  onImportSmartPaste: (
    targetSemesterId: string | 'NEW',
    rows: ParsedPasteRow[],
    newSemesterMeta?: { academicYear: string; term: TermType; isPlanned: boolean }
  ) => void;
  onReplaceTranscript: (next: TranscriptState) => void;
}

type TabKey = 'paste' | 'json' | 'csv';

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ImportExportModal({
  isOpen,
  onClose,
  state,
  onImportSmartPaste,
  onReplaceTranscript,
}: ImportExportModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useDialogModal(dialogRef, isOpen, onClose);

  const [activeTab, setActiveTab] = useState<TabKey>('paste');
  const [pasteText, setPasteText] = useState('');
  const [typeOverrides, setTypeOverrides] = useState<Record<string, CourseType>>({});
  const [targetSemId, setTargetSemId] = useState<string>('NEW');
  const [newAy, setNewAy] = useState('2025-2026');
  const [newTerm, setNewTerm] = useState<TermType>('1st Sem');
  const [newPlanned, setNewPlanned] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);

  const parsed = useMemo(() => parseSmartPaste(pasteText), [pasteText]);

  const previewRows = useMemo(
    () =>
      parsed.rows.map((row) => ({
        ...row,
        type: typeOverrides[row.id] ?? row.type,
      })),
    [parsed.rows, typeOverrides]
  );

  const handleConfirmPaste = () => {
    if (previewRows.length === 0) return;
    onImportSmartPaste(
      targetSemId,
      previewRows,
      targetSemId === 'NEW'
        ? { academicYear: newAy, term: newTerm, isPlanned: newPlanned }
        : undefined
    );
    setPasteText('');
    setTypeOverrides({});
    setFeedback({ kind: 'ok', msg: `Imported ${previewRows.length} courses.` });
    dialogRef.current?.close();
  };

  const handleJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = importTranscriptJson(text);
      onReplaceTranscript(restored);
      setFeedback({ kind: 'ok', msg: `Restored ${restored.semesters.length} semesters from JSON.` });
      dialogRef.current?.close();
    } catch (err) {
      setFeedback({
        kind: 'err',
        msg: err instanceof Error ? err.message : 'Failed to parse JSON file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const semesters: Semester[] = importTranscriptCsv(text);
      onReplaceTranscript({
        ...state,
        semesters,
      });
      setFeedback({ kind: 'ok', msg: `Imported ${semesters.length} semesters from CSV.` });
      dialogRef.current?.close();
    } catch (err) {
      setFeedback({
        kind: 'err',
        msg: err instanceof Error ? err.message : 'Failed to parse CSV file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="import-export-title"
      className="modal-card"
    >
      {/* Modal Header */}
      <div
        className="flex items-center justify-between border-b px-5 py-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h1
            id="import-export-title"
            className="font-display text-xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Import &amp; Backup Grades
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Paste from CRS / AMIS / SAIS / Sheets or export a JSON/CSV backup
          </p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close modal"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-2 border-b px-5 py-2.5"
        style={{
          backgroundColor: 'var(--bg-surface-muted)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {(
          [
            { key: 'paste', label: 'Smart Paste', icon: ClipboardPaste },
            { key: 'json', label: 'JSON Backup', icon: FileJson },
            { key: 'csv', label: 'CSV Spreadsheet', icon: FileSpreadsheet },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setFeedback(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
              style={
                active
                  ? { backgroundColor: 'var(--up-maroon-solid)', color: '#ffffff' }
                  : {
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="custom-scroll flex-1 overflow-y-auto p-5 text-sm">
        {feedback && (
          <div
            className="mb-4 rounded-xl border px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor:
                feedback.kind === 'err' ? 'var(--danger-red-bg)' : 'var(--up-green-soft)',
              borderColor:
                feedback.kind === 'err' ? 'var(--up-maroon-border)' : 'var(--up-green-border)',
              color: feedback.kind === 'err' ? 'var(--danger-red)' : 'var(--up-green)',
            }}
          >
            {feedback.msg}
          </div>
        )}

        {activeTab === 'paste' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="paste-target-sem"
                  className="mb-1 block text-xs font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Import into semester
                </label>
                <select
                  id="paste-target-sem"
                  name="targetSemester"
                  value={targetSemId}
                  onChange={(e) => setTargetSemId(e.target.value)}
                  className="up-select w-full cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="NEW">+ Create a new semester</option>
                  {state.semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      AY {s.academicYear} · {s.term} ({s.courses.length} courses)
                    </option>
                  ))}
                </select>
              </div>

              {targetSemId === 'NEW' && (
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="paste-new-ay"
                      className="mb-1 block text-xs font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Academic Year
                    </label>
                    <select
                      id="paste-new-ay"
                      name="newAcademicYear"
                      value={newAy}
                      onChange={(e) => setNewAy(e.target.value)}
                      className="up-select font-mono-num w-full min-w-[7rem] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {ACADEMIC_YEARS.map((ay) => (
                        <option key={ay} value={ay}>
                          {ay}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label
                      htmlFor="paste-new-term"
                      className="mb-1 block text-xs font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Term
                    </label>
                    <select
                      id="paste-new-term"
                      name="newTerm"
                      value={newTerm}
                      onChange={(e) => setNewTerm(e.target.value as TermType)}
                      className="up-select w-full min-w-[6rem] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {TERMS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="mb-1 flex cursor-pointer items-center gap-1.5 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={newPlanned}
                      onChange={(e) => setNewPlanned(e.target.checked)}
                      className="up-checkbox cursor-pointer"
                    />
                    <span>Planned</span>
                  </label>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="smart-paste-textarea"
                className="mb-1 block text-xs font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Paste lines (Code, optional Type, Units, Grade)
              </label>
              <textarea
                id="smart-paste-textarea"
                autoFocus
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`Example:\nCMSC 123\t3\t1.50\nKAS 1\t3\t1.25\nHK 12\t2\t1.00\nNSTP 1\t3\tP`}
                className="font-mono-num w-full rounded-xl border p-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {parsed.warnings.length > 0 && (
              <div
                className="rounded-lg border p-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--warning-amber-bg)',
                  borderColor: 'var(--warning-amber-border)',
                  color: 'var(--warning-amber)',
                }}
              >
                {parsed.warnings.map((w, i) => (
                  <p key={i} className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            )}

            {previewRows.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Preview ({previewRows.length} courses detected)
                </p>
                <div
                  className="max-h-52 overflow-y-auto rounded-xl border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr
                        className="border-b text-[11px] uppercase"
                        style={{
                          backgroundColor: 'var(--bg-surface-muted)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <th className="px-3 py-1.5">Code</th>
                        <th className="px-2 py-1.5">Type</th>
                        <th className="px-2 py-1.5">Units</th>
                        <th className="px-3 py-1.5">Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((r) => (
                        <tr key={r.id} className="border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                          <td className="px-3 py-1.5 font-semibold">{r.code}</td>
                          <td className="px-2 py-1.5">
                            <select
                              name="previewCourseType"
                              value={r.type}
                              onChange={(e) =>
                                setTypeOverrides((prev) => ({
                                  ...prev,
                                  [r.id]: e.target.value as CourseType,
                                }))
                              }
                              aria-label={`Course type for ${r.code}`}
                              className="up-select min-w-[8.25rem] cursor-pointer rounded-md border px-2 py-1 text-xs font-medium"
                            >
                              {COURSE_TYPES.map((ct) => (
                                <option key={ct.type} value={ct.type}>
                                  {ct.type}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="font-mono-num px-2 py-1.5">{r.units}</td>
                          <td className="font-mono-num px-3 py-1.5 font-bold">{r.grade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={previewRows.length === 0}
                onClick={handleConfirmPaste}
                className="cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                style={{ backgroundColor: 'var(--up-maroon-solid)' }}
              >
                Import {previewRows.length > 0 ? `${previewRows.length} Courses` : 'Courses'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'json' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div
              className="rounded-xl border p-4"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-muted)',
              }}
            >
              <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Export JSON Backup
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Downloads your complete multi-semester transcript, thesis links, and planner
                settings.
              </p>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    'upgrade-backup.json',
                    exportTranscriptJson(state),
                    'application/json'
                  )
                }
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--up-maroon-solid)' }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download upgrade-backup.json</span>
              </button>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-muted)',
              }}
            >
              <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Restore from JSON
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Replaces your current workspace with a saved <code className="font-mono-num">.json</code> backup.
              </p>
              <label
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Choose JSON File</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleJsonUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        )}

        {activeTab === 'csv' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div
              className="rounded-xl border p-4"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-muted)',
              }}
            >
              <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Export CSV Spreadsheet
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Open in Excel, Google Sheets, or LibreOffice Calc for archival or sharing.
              </p>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    'upgrade-transcript.csv',
                    exportTranscriptCsv(state),
                    'text/csv;charset=utf-8'
                  )
                }
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--up-green-solid)' }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download upgrade-transcript.csv</span>
              </button>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-muted)',
              }}
            >
              <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Import CSV Spreadsheet
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Import a CSV exported by UPgrade (replaces current semesters).
              </p>
              <label
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Choose CSV File</span>
                <input
                  type="file"
                  accept="text/csv,.csv"
                  onChange={handleCsvUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
