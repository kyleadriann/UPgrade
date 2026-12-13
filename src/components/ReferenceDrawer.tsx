import { Award, BookOpen, ExternalLink, GraduationCap, Info, X } from 'lucide-react';
import { useRef } from 'react';
import {
  ACADEMIC_STANDINGS,
  LATIN_HONORS,
  NUMERICAL_GRADES,
  QUALITATIVE_GRADES,
  UP_REFERENCES,
} from '../engine/upRules';
import { useDialogModal } from '../hooks/useDialogModal';
import { StandingBadge } from './StandingBadge';

interface ReferenceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReferenceDrawer({ isOpen, onClose }: ReferenceDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useDialogModal(dialogRef, isOpen, onClose);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="ref-drawer-title"
      className="drawer-right"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between border-b px-5 py-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div>
          <h1
            id="ref-drawer-title"
            className="font-display text-xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            UP Policies &amp; Computation Rules
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            How UPgrade calculates GWA, CWAG, honorifics, and graduation honors
          </p>
        </div>
        <button
          type="button"
          autoFocus
          onClick={() => dialogRef.current?.close()}
          aria-label="Close UP rules guide"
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

      {/* Scrollable Body */}
      <div className="custom-scroll flex-1 space-y-6 overflow-y-auto px-5 py-5 text-sm">
        {/* Container 1: Graduation Latin Honors (CWAG) */}
        <section aria-labelledby="latin-honors-table-title">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4" style={{ color: 'var(--up-maroon)' }} aria-hidden="true" />
            <h2
              id="latin-honors-table-title"
              className="font-display text-base font-bold"
              style={{ color: 'var(--up-maroon)' }}
            >
              Graduation Latin Honors (CWAG)
            </h2>
          </div>

          <div
            className="mt-2.5 overflow-x-auto rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b text-[11px] font-semibold uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="px-3.5 py-2">CWAG Range</th>
                  <th className="px-3.5 py-2 text-right">Latin Honor</th>
                </tr>
              </thead>
              <tbody>
                {LATIN_HONORS.map((lh, idx) => (
                  <tr
                    key={lh.tier}
                    className={idx === LATIN_HONORS.length - 1 ? '' : 'border-b'}
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td className="font-mono-num px-3.5 py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {lh.rangeLabel}
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      <StandingBadge tier={lh.tier} size="xs" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Container 2: Semestral Academic Standing (GWA) */}
        <section aria-labelledby="semestral-standing-table-title">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4" style={{ color: 'var(--up-green)' }} aria-hidden="true" />
            <h2
              id="semestral-standing-table-title"
              className="font-display text-base font-bold"
              style={{ color: 'var(--up-maroon)' }}
            >
              Semestral Academic Standing (GWA)
            </h2>
          </div>

          <div
            className="mt-2.5 overflow-x-auto rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b text-[11px] font-semibold uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="px-3.5 py-2">Semestral GWA Range</th>
                  <th className="px-3.5 py-2 text-right">Standing</th>
                </tr>
              </thead>
              <tbody>
                {ACADEMIC_STANDINGS.map((rule, idx) => (
                  <tr
                    key={rule.tier}
                    className={idx === ACADEMIC_STANDINGS.length - 1 ? '' : 'border-b'}
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td className="font-mono-num px-3.5 py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {rule.rangeLabel}
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      <StandingBadge tier={rule.tier} size="xs" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Weighted Average & Degree Rules */}
        <section aria-labelledby="gwa-formula-title" className="space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" style={{ color: 'var(--up-green)' }} aria-hidden="true" />
            <h2
              id="gwa-formula-title"
              className="font-display text-base font-bold"
              style={{ color: 'var(--up-maroon)' }}
            >
              How GWA &amp; CWAG Are Computed
            </h2>
          </div>

          <div
            className="rounded-lg border-l-2 px-3 py-2 font-mono-num text-xs font-semibold"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--up-maroon)',
              color: 'var(--text-primary)',
            }}
          >
            Average = Total (Course Grade × Academic Units) / Total Academic Units
          </div>

          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Non-GWA Courses &amp; Marks:</strong>{' '}
            <code className="font-mono-num font-semibold">HK/PE</code>,{' '}
            <code className="font-mono-num font-semibold">NSTP</code>, and{' '}
            <code className="font-mono-num font-semibold">Residency</code> enrollments are omitted
            from both term GWA and cumulative CWAG. Non-numeric marks (such as{' '}
            <code className="font-mono-num">P</code>, <code className="font-mono-num">S</code>,{' '}
            <code className="font-mono-num">INC</code>, or{' '}
            <code className="font-mono-num">DRP</code>) do not enter the weighted average directly
            and only serve as tiebreakers when ranking top graduates.
          </p>

          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>SP / Thesis S Carry-Over:</strong>{' '}
            When you earn a passing numerical grade after an earlier{' '}
            <code className="font-mono-num font-semibold">S</code> in your Special Problem or
            Thesis, all prior <code className="font-mono-num">S</code> units carry forward and
            receive that passing grade in CWAG (for instance, 3u of{' '}
            <code className="font-mono-num">S</code> followed by 3u of{' '}
            <code className="font-mono-num">1.50</code> counts as 6u weighted at{' '}
            <code className="font-mono-num">1.50</code>).
          </p>

          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Regular Load Eligibility:</strong>{' '}
            To stay eligible for honorifics and graduation honors, students generally need at least{' '}
            <strong style={{ color: 'var(--text-primary)' }}>15 academic units</strong> per regular
            semester, except during AY 2020–2021 and AY 2021–2022 when the pandemic threshold was
            lowered to <strong style={{ color: 'var(--text-primary)' }}>12 academic units</strong>.
          </p>
        </section>

        {/* UP Grading Scale */}
        <section aria-labelledby="grading-system-title">
          <h2
            id="grading-system-title"
            className="font-display text-base font-bold"
            style={{ color: 'var(--up-maroon)' }}
          >
            UP Numerical &amp; Non-Numeric Marks
          </h2>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs">
            {NUMERICAL_GRADES.map((g) => (
              <div
                key={g.value}
                className="flex items-center justify-between rounded-md border px-2.5 py-1.5"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <span className="font-mono-num font-bold" style={{ color: 'var(--text-primary)' }}>
                  {g.label}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>{g.description}</span>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Qualitative / Non-Numeric Marks
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-xs">
            {QUALITATIVE_GRADES.filter((g) => g.value !== 'PLANNED').map((g) => (
              <div
                key={g.value}
                className="flex items-center justify-between rounded-md border px-2.5 py-1.5"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <span className="font-mono-num font-bold" style={{ color: 'var(--text-primary)' }}>
                  {g.label}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>{g.description}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Official Sources */}
        <section aria-labelledby="refs-used-title">
          <h2
            id="refs-used-title"
            className="font-display text-base font-bold"
            style={{ color: 'var(--up-maroon)' }}
          >
            Official UP Policy Sources
          </h2>
          <ul className="mt-2 space-y-2">
            {UP_REFERENCES.map((ref) => (
              <li key={ref.title} className="text-xs">
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold underline"
                  style={{ color: 'var(--up-maroon)' }}
                >
                  <span>{ref.title}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <p className="mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {ref.note}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* Independence Notice */}
        <div
          className="flex items-start gap-2 rounded-xl border p-3 text-xs"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--up-green)' }} aria-hidden="true" />
          <p className="leading-snug">
            <strong style={{ color: 'var(--text-primary)' }}>
              Independent project - not affiliated with or endorsed by the University of the
              Philippines.
            </strong>{' '}
            Always verify final academic standing and Latin Honors eligibility with your College
            Secretary or OUR.
          </p>
        </div>
      </div>
    </dialog>
  );
}
