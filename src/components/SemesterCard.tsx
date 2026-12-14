import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Copy,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type {
  Course,
  Semester,
  SemesterSummary,
  TermType,
} from '../engine/types';
import { ACADEMIC_YEARS, TERMS, formatGwa } from '../engine/upRules';
import type { ActiveSeason } from '../config/seasonalConfig';
import { CourseMobileRow, CourseRow } from './CourseRow';
import { FebFairBunting } from './FebFairBunting';
import { PaskoGarland } from './PaskoGarland';
import { StandingBadge } from './StandingBadge';

const COURSE_DRAG_MIME = 'application/x-upgrade-course';

interface SemesterCardProps {
  semester: Semester;
  summary: SemesterSummary;
  whatIfEnabled: boolean;
  isDense?: boolean;
  paskoEnabled?: boolean;
  activeSeason?: ActiveSeason;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSparkle?: () => void;
  isHighlighted?: boolean;
  onUpdateSemester: (patch: Partial<Omit<Semester, 'id' | 'courses'>>) => void;
  onDeleteSemester: () => void;
  onDuplicateSemester: () => void;
  onAddCourse: () => string;
  onUpdateCourse: (courseId: string, patch: Partial<Omit<Course, 'id'>>) => void;
  onDeleteCourse: (courseId: string) => void;
  onMoveCourse: (
    sourceSemesterId: string,
    courseId: string,
    targetSemesterId: string,
    targetIndex?: number
  ) => void;
}

export function SemesterCard({
  semester,
  summary,
  whatIfEnabled,
  isDense = false,
  paskoEnabled = false,
  activeSeason,
  collapsed,
  onToggleCollapse,
  onSparkle,
  isHighlighted,
  onUpdateSemester,
  onDeleteSemester,
  onDuplicateSemester,
  onAddCourse,
  onUpdateCourse,
  onDeleteCourse,
  onMoveCourse,
}: SemesterCardProps) {
  const season: ActiveSeason = activeSeason ?? (paskoEnabled ? 'pasko' : 'none');
  const [newlyAddedCourseId, setNewlyAddedCourseId] = useState<string | null>(null);
  const [dragOverRowIdx, setDragOverRowIdx] = useState<number | null>(null);
  const [isCardDropActive, setIsCardDropActive] = useState(false);

  const handleAddCourseClick = () => {
    if (collapsed) onToggleCollapse();
    const createdId = onAddCourse();
    setNewlyAddedCourseId(createdId);
  };

  const handleDragStartCourse = (e: React.DragEvent, courseId: string) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData(
      COURSE_DRAG_MIME,
      JSON.stringify({ courseId, sourceSemesterId: semester.id })
    );
  };

  const readDragPayload = (
    e: React.DragEvent
  ): { courseId: string; sourceSemesterId: string } | null => {
    try {
      const raw = e.dataTransfer.getData(COURSE_DRAG_MIME);
      if (!raw) return null;
      return JSON.parse(raw) as { courseId: string; sourceSemesterId: string };
    } catch {
      return null;
    }
  };

  const handleDragOverCard = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes(COURSE_DRAG_MIME)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsCardDropActive(true);
  };

  const handleDropOnCard = (e: React.DragEvent, targetIndex?: number) => {
    const payload = readDragPayload(e);
    setDragOverRowIdx(null);
    setIsCardDropActive(false);
    if (!payload) return;
    e.preventDefault();
    e.stopPropagation();
    onMoveCourse(
      payload.sourceSemesterId,
      payload.courseId,
      semester.id,
      targetIndex
    );
  };

  return (
    <article
      id={`semester-${semester.id}`}
      onDragOver={handleDragOverCard}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsCardDropActive(false);
          setDragOverRowIdx(null);
        }
      }}
      onDrop={(e) => handleDropOnCard(e)}
      className="pasko-card min-w-0 overflow-hidden rounded-2xl border transition-shadow"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: isCardDropActive
          ? '#F3AA2C'
          : isHighlighted
            ? 'var(--warning-amber)'
            : semester.isPlanned
              ? 'var(--up-green-border)'
              : 'var(--border-subtle)',
        boxShadow: isCardDropActive
          ? '0 0 0 2px rgba(243, 170, 44, 0.45)'
          : 'var(--shadow-sm)',
      }}
    >
      {/* Card Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3.5 py-2.5 sm:px-4"
        style={{
          backgroundColor: 'var(--up-green-solid)',
          color: '#ffffff',
          borderBottom: collapsed ? 'none' : '1px solid rgba(255, 255, 255, 0.14)',
        }}
      >
        <div className="min-w-0 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand semester' : 'Collapse semester'}
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors hover:bg-white/20"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.14)',
              borderColor: 'rgba(255, 255, 255, 0.24)',
              color: '#ffffff',
            }}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <select
            name="academicYear"
            value={semester.academicYear}
            onChange={(e) => onUpdateSemester({ academicYear: e.target.value })}
            aria-label="Academic year"
            className="up-select up-select-on-green font-mono-num min-w-[6.75rem] cursor-pointer rounded-lg border px-2 py-1 text-xs font-semibold"
          >
            {ACADEMIC_YEARS.map((ay) => (
              <option key={ay} value={ay}>
                AY {ay}
              </option>
            ))}
          </select>

          <select
            name="term"
            value={semester.term}
            onChange={(e) => onUpdateSemester({ term: e.target.value as TermType })}
            aria-label="Term"
            className="up-select up-select-on-green min-w-[4.75rem] cursor-pointer rounded-lg border px-2 py-1 text-xs font-semibold"
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onUpdateSemester({ isPlanned: !semester.isPlanned })}
            aria-pressed={semester.isPlanned}
            className="cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors"
            style={
              semester.isPlanned
                ? {
                    backgroundColor: '#F3AA2C',
                    borderColor: '#F3AA2C',
                    color: '#000000',
                  }
                : {
                    backgroundColor: 'rgba(255, 255, 255, 0.10)',
                    borderColor: 'rgba(255, 255, 255, 0.28)',
                    color: 'rgba(255, 255, 255, 0.92)',
                  }
            }
            title="Planned semesters only affect CWAG when What-If Sandbox is enabled"
          >
            {semester.isPlanned ? 'Planned Term' : 'Mark Planned'}
          </button>
        </div>

        {/* Right summary & actions */}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
          <div className="flex items-center gap-1.5 whitespace-nowrap text-xs">
            <span
              className="font-mono-num"
              style={{ color: 'rgba(255, 255, 255, 0.86)' }}
              title={`${summary.academicEnrolledUnits} academic units${
                summary.nonGwaUnits > 0 ? ` + ${summary.nonGwaUnits} non-GWA units (HK/PE, NSTP)` : ''
              }`}
            >
              {summary.academicEnrolledUnits}u
              {summary.nonGwaUnits > 0 ? ` (+${summary.nonGwaUnits})` : ''}
            </span>
            <span style={{ color: 'rgba(255, 255, 255, 0.42)' }}>·</span>
            <span style={{ color: 'rgba(255, 255, 255, 0.78)' }}>GWA</span>
            <span
              className="font-mono-num text-base font-bold"
              style={{ color: '#ffffff' }}
            >
              {formatGwa(summary.gwa)}
            </span>
          </div>

          {summary.standing && <StandingBadge tier={summary.standing} size="xs" onDarkGreen />}

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onDuplicateSemester}
              title="Duplicate semester as a planned term"
              aria-label="Duplicate semester"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-white/15"
              style={{ color: 'rgba(255, 255, 255, 0.88)' }}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onDeleteSemester}
              title="Delete semester"
              aria-label="Delete semester"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-white/15"
              style={{ color: '#ffb4b5' }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Seasonal Garland / Bunting */}
      {season === 'pasko' && <PaskoGarland bulbCount={16} onSparkle={onSparkle} />}
      {season === 'febfair' && <FebFairBunting pennantCount={16} onSparkle={onSparkle} />}

      {/* Notices (Underload / INC / 4.00 or 5.00) */}
      {!collapsed &&
        (summary.isUnderloaded ||
          semester.isUnderloadExempt ||
          summary.hasConditionalOrFail ||
          summary.hasInc) && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs sm:px-5"
            style={{
              backgroundColor: summary.isUnderloaded
                ? 'var(--warning-amber-bg)'
                : 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
              color: summary.isUnderloaded
                ? 'var(--warning-amber)'
                : 'var(--text-secondary)',
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              {summary.isUnderloaded && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Underloaded ({summary.academicEnrolledUnits}u &lt; {summary.minRegularLoad}u
                    regular load for AY {semester.academicYear}) — may disqualify Latin Honors
                    unless approved/graduating.
                  </span>
                </span>
              )}
              {!summary.isUnderloaded && semester.isUnderloadExempt && (
                <span className="font-medium">
                  Underload marked exempt (Graduating / Approved Underload).
                </span>
              )}
              {summary.hasConditionalOrFail && (
                <span className="font-medium" style={{ color: 'var(--danger-red)' }}>
                  Contains 4.00 or 5.00 grade — check college retention / honor rules.
                </span>
              )}
              {summary.hasInc && (
                <span className="font-medium" style={{ color: 'var(--warning-amber)' }}>
                  Contains INC (excluded from GWA until completed).
                </span>
              )}
            </div>

            {(summary.isUnderloaded || semester.isUnderloadExempt) && (
              <button
                type="button"
                onClick={() =>
                  onUpdateSemester({ isUnderloadExempt: !semester.isUnderloadExempt })
                }
                className="cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {semester.isUnderloadExempt ? 'Remove Exemption' : 'Mark Exempt'}
              </button>
            )}
          </div>
        )}

      {/* Course List (Mobile stacked cards + Desktop table) */}
      {!collapsed && (
        <>
          <div className="sm:hidden divide-y divide-[var(--border-subtle)]">
            {semester.courses.map((course, idx) => (
              <CourseMobileRow
                key={course.id}
                course={course}
                meta={
                  summary.courseMeta[course.id] ?? {
                    effectiveGrade: course.grade,
                    isWhatIfModified: false,
                    isCountedInSemGwa: false,
                    isCountedInCwag: false,
                    isConsumedThesisS: false,
                  }
                }
                whatIfEnabled={whatIfEnabled}
                isLast={idx === semester.courses.length - 1}
                autoFocusCode={course.id === newlyAddedCourseId}
                onUpdate={(patch) => onUpdateCourse(course.id, patch)}
                onDelete={() => onDeleteCourse(course.id)}
                onAddNextRow={handleAddCourseClick}
              />
            ))}
          </div>

          <div className="hidden sm:block w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr
                  className="border-b text-[11px] font-semibold uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="w-6 py-2 pr-0 pl-2">
                    <span className="sr-only">Reorder</span>
                  </th>
                  <th className="py-2 pr-2 pl-2">Course</th>
                  <th className="px-2 py-2">Type</th>
                  <th className="px-2 py-2">Units</th>
                  <th className="px-2 py-2">Grade</th>
                  <th className="px-2 py-2 text-center" title="Include in Cumulative CWAG">
                    CWAG
                  </th>
                  <th className="py-2 pr-3 pl-1 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {semester.courses.map((course, idx) => (
                  <CourseRow
                    key={course.id}
                    course={course}
                    meta={
                      summary.courseMeta[course.id] ?? {
                        effectiveGrade: course.grade,
                        isWhatIfModified: false,
                        isCountedInSemGwa: false,
                        isCountedInCwag: false,
                        isConsumedThesisS: false,
                      }
                    }
                    whatIfEnabled={whatIfEnabled}
                    isDense={isDense}
                    isLast={idx === semester.courses.length - 1}
                    autoFocusCode={course.id === newlyAddedCourseId}
                    semesterId={semester.id}
                    rowIndex={idx}
                    isDropTarget={dragOverRowIdx === idx}
                    onDragStartCourse={handleDragStartCourse}
                    onDragOverRow={(e, rowIdx) => {
                      if (!e.dataTransfer.types.includes(COURSE_DRAG_MIME)) return;
                      e.preventDefault();
                      e.stopPropagation();
                      e.dataTransfer.dropEffect = 'move';
                      setDragOverRowIdx(rowIdx);
                    }}
                    onDropOnRow={(e, rowIdx) => handleDropOnCard(e, rowIdx)}
                    onDragEndRow={() => {
                      setDragOverRowIdx(null);
                      setIsCardDropActive(false);
                    }}
                    onUpdate={(patch) => onUpdateCourse(course.id, patch)}
                    onDelete={() => onDeleteCourse(course.id)}
                    onAddNextRow={handleAddCourseClick}
                  />
                ))}
              </tbody>
            </table>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2.5 sm:px-4"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={handleAddCourseClick}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                color: 'var(--text-primary)',
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Course</span>
            </button>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Tip: Press <kbd className="font-mono-num">Enter</kbd> on the last row to add next
            </span>
          </div>
        </>
      )}
    </article>
  );
}
