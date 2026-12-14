import { AlertTriangle, Award, CheckCircle2, TrendingUp } from 'lucide-react';
import type { TranscriptSummary } from '../engine/types';
import { formatGwa, getAcademicStanding, getIskolarQuip } from '../engine/upRules';
import { StandingBadge } from './StandingBadge';

interface StickySummaryHudProps {
  summary: TranscriptSummary;
  whatIfEnabled: boolean;
  completionPct: number;
  onJumpToUnderload: (semesterId: string) => void;
  onCelebrate?: () => void;
}

export function StickySummaryHud({
  summary,
  whatIfEnabled,
  completionPct,
  onJumpToUnderload,
  onCelebrate,
}: StickySummaryHudProps) {
  const { official, active, hasWhatIfDelta, underloadedSemesters } = summary;
  const displayStanding = active.latinHonor ?? getAcademicStanding(active.cwag);
  const quip = getIskolarQuip(active.cwag, completionPct);

  const delta =
    hasWhatIfDelta && official.cwag !== null && active.cwag !== null
      ? active.cwag - official.cwag
      : null;

  return (
    <section
      aria-label="Live CWAG summary"
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--bg-hud)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto grid max-w-[1480px] grid-cols-2 gap-3 px-4 py-2.5 sm:px-6 lg:grid-cols-4 lg:gap-4">
        {/* Cumulative CWAG */}
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            <span>{whatIfEnabled ? 'Projected CWAG' : 'Cumulative CWAG'}</span>
            {delta !== null && Math.abs(delta) >= 0.005 && (
              <span
                className="font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold"
                style={{
                  backgroundColor:
                    delta < 0 ? 'var(--up-green-soft)' : 'var(--danger-red-bg)',
                  color: delta < 0 ? 'var(--up-green)' : 'var(--danger-red)',
                }}
              >
                {delta > 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2)}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span
              className="font-display font-mono-num text-2xl font-bold tracking-tight sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {formatGwa(active.cwag)}
            </span>
            {hasWhatIfDelta && official.cwag !== null && (
              <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                (Official: {formatGwa(official.cwag)})
              </span>
            )}
          </div>
        </div>

        {/* Honor Standing */}
        <div className="flex flex-col justify-center">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Current Honor Tier
          </span>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {displayStanding ? (
              <>
                {onCelebrate ? (
                  <button
                    type="button"
                    onClick={onCelebrate}
                    title="Click to celebrate!"
                    className="cursor-pointer rounded-md transition-transform hover:scale-[1.03] active:scale-95"
                  >
                    <StandingBadge tier={displayStanding} />
                  </button>
                ) : (
                  <StandingBadge tier={displayStanding} />
                )}
                <span
                  className="hidden sm:inline-block rounded px-1.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--up-maroon-soft)',
                    color: 'var(--up-maroon)',
                  }}
                >
                  {quip}
                </span>
              </>
            ) : (
              <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
                No numeric grades yet
              </span>
            )}
          </div>
        </div>

        {/* Gap to Next Honor */}
        <div className="flex flex-col justify-center">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Gap to Next Honor
          </span>
          <div className="mt-0.5 flex items-center gap-1.5 text-sm font-medium">
            {active.cwag === null ? (
              <span style={{ color: 'var(--text-muted)' }}>—</span>
            ) : active.nextHonor ? (
              <>
                <TrendingUp
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--up-maroon)' }}
                  aria-hidden="true"
                />
                <span className="min-w-0 leading-snug">
                  <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                    {active.nextHonor.gap.toFixed(2)}
                  </strong>{' '}
                  <span style={{ color: 'var(--text-secondary)' }}>
                    to {active.nextHonor.tier}
                  </span>
                </span>
              </>
            ) : (
              <>
                <Award
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--honor-gold)' }}
                  aria-hidden="true"
                />
                <span className="font-semibold" style={{ color: 'var(--honor-gold)' }}>
                  Summa Cum Laude range
                </span>
              </>
            )}
          </div>
        </div>

        {/* Academic Units & Eligibility */}
        <div className="flex flex-col justify-center">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Units &amp; Load Check
          </span>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono-num font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
              {active.cwagUnits}u
            </span>
            <span style={{ color: 'var(--text-muted)' }}>CWAG</span>
            {active.nonGwaUnitsEarned > 0 && (
              <span
                className="font-mono-num rounded px-1.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                +{active.nonGwaUnitsEarned}u non-GWA
              </span>
            )}
            {underloadedSemesters.length > 0 ? (
              <button
                type="button"
                onClick={() => onJumpToUnderload(underloadedSemesters[0].semesterId)}
                className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--warning-amber-bg)',
                  color: 'var(--warning-amber)',
                }}
                title="Click to inspect underloaded regular semester"
              >
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                <span>{underloadedSemesters.length} underload</span>
              </button>
            ) : (
              active.cwagUnits > 0 && (
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-medium"
                  style={{ color: 'var(--up-green)' }}
                >
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>Regular load</span>
                </span>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
