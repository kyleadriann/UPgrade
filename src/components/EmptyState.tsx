import { ClipboardPaste, Plus, Sparkles } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface EmptyStateProps {
  onLoadSample: () => void;
  onAddFirstSemester: () => void;
  onOpenSmartPaste: () => void;
}

export function EmptyState({
  onLoadSample,
  onAddFirstSemester,
  onOpenSmartPaste,
}: EmptyStateProps) {
  return (
    <div className="mx-auto my-8 max-w-3xl px-4 sm:my-14">
      <div
        className="rounded-2xl border p-8 sm:p-10 text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>

        <h1
          className="font-display mt-5 text-2xl font-semibold tracking-tight sm:text-3xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Compute your UP GWA, Academic Standing, and Latin Honors path
        </h1>
        <p
          className="mx-auto mt-3 max-w-xl text-sm leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          Built around official UP rules: automatically excludes HK/PE, NSTP, Residency, and
          qualitative grades, rolls prior <code className="font-mono-num">SP/Thesis S</code> units
          into your passing thesis grade, checks regular-load eligibility, and keeps everything
          privately on your device.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--up-maroon-solid)' }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Try Sample UP Transcript</span>
          </button>

          <button
            type="button"
            onClick={onAddFirstSemester}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add First Semester</span>
          </button>

          <button
            type="button"
            onClick={onOpenSmartPaste}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--up-green-soft)',
              borderColor: 'var(--up-green-border)',
              color: 'var(--up-green)',
            }}
          >
            <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
            <span>Smart Paste from CRS / AMIS / SAIS</span>
          </button>
        </div>

        <div
          className="mt-8 grid grid-cols-1 gap-3 border-t pt-6 text-left text-xs sm:grid-cols-3"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <div>
            <strong className="block font-semibold" style={{ color: 'var(--text-primary)' }}>
              All 8 UP Course Types
            </strong>
            GE Course, GE Elective, Elective, Major/Core, SP/Thesis, HK/PE, NSTP, and Residency.
          </div>
          <div>
            <strong className="block font-semibold" style={{ color: 'var(--text-primary)' }}>
              SP/Thesis Unit Carry-Over
            </strong>
            Prior <code className="font-mono-num">S</code> enrollments automatically carry into your passing thesis grade weight.
          </div>
          <div>
            <strong className="block font-semibold" style={{ color: 'var(--text-primary)' }}>
              What-If Sandbox
            </strong>
            Simulate upcoming grades and check exact averages needed for Summa, Magna, and Cum Laude.
          </div>
        </div>
      </div>
    </div>
  );
}
