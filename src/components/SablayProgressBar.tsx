import { getIskolarQuip } from '../engine/upRules';

interface SablayProgressBarProps {
  completedUnits: number;
  graduationUnits: number;
  onChangeGraduationUnits: (units: number) => void;
  cwag: number | null;
}

function SunflowerSvg({ isBloomed }: { isBloomed: boolean }) {
  return (
    <svg
      width={isBloomed ? 22 : 18}
      height={isBloomed ? 22 : 18}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0 transition-transform duration-300"
      style={{
        filter: isBloomed ? 'drop-shadow(0 0 4px rgba(243, 170, 44, 0.7))' : undefined,
        transform: isBloomed ? 'scale(1.1)' : undefined,
      }}
    >
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <ellipse
          key={deg}
          cx="12"
          cy="5.2"
          rx="2.1"
          ry="4.2"
          fill="#F3AA2C"
          transform={`rotate(${deg} 12 12)`}
        />
      ))}
      <circle cx="12" cy="12" r="4.3" fill="#4B2810" />
    </svg>
  );
}

export function SablayProgressBar({
  completedUnits,
  graduationUnits,
  onChangeGraduationUnits,
  cwag,
}: SablayProgressBarProps) {
  const safeTotal = Math.max(1, graduationUnits);
  const pct = Math.max(0, Math.min(100, Math.round((completedUnits / safeTotal) * 100)));
  const isComplete = completedUnits >= graduationUnits && graduationUnits > 0;
  const quip = getIskolarQuip(cwag, pct);

  return (
    <div
      className="mb-4 rounded-xl border p-3"
      style={{
        backgroundColor: 'var(--bg-surface-muted)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <SunflowerSvg isBloomed={isComplete} />
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            Sablay Progress
          </span>
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-bold"
            style={{
              backgroundColor: 'var(--up-maroon-soft)',
              color: 'var(--up-maroon)',
            }}
          >
            {quip}
          </span>
        </div>
        <span className="font-mono-num font-bold" style={{ color: 'var(--text-primary)' }}>
          {completedUnits}/{graduationUnits}u ({pct}%)
        </span>
      </div>

      <div
        className="mt-2.5 h-3 w-full overflow-hidden rounded-full border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Sablay degree completion progress"
      >
        <div
          className="sablay-weave h-full rounded-full transition-all duration-300"
          style={{ width: `${Math.max(pct, completedUnits > 0 ? 4 : 0)}%` }}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
        <label
          htmlFor="sablay-graduation-units"
          className="font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          Units needed to graduate (Sablay):
        </label>
        <div className="flex items-center gap-1">
          <input
            id="sablay-graduation-units"
            type="number"
            min={1}
            max={350}
            step={1}
            value={graduationUnits}
            onChange={(e) => {
              const raw = Number(e.target.value);
              if (Number.isFinite(raw) && raw >= 0) {
                onChangeGraduationUnits(Math.min(350, raw));
              }
            }}
            className="font-mono-num w-18 rounded-md border px-2 py-0.5 text-right text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          <span className="font-mono-num font-semibold" style={{ color: 'var(--text-muted)' }}>
            u
          </span>
        </div>
      </div>

      {isComplete && (
        <p
          className="mt-1.5 text-[11px] font-semibold"
          style={{ color: 'var(--up-green)' }}
        >
          100% curriculum units reached — Padayon to graduation!
        </p>
      )}
    </div>
  );
}
