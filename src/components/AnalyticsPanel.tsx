import { BarChart3, Layers } from 'lucide-react';
import { useState } from 'react';
import type { ActiveSeason } from '../config/seasonalConfig';
import type { TranscriptSummary } from '../engine/types';
import { formatGwa } from '../engine/upRules';
import { FebFairBunting } from './FebFairBunting';
import { PaskoGarland } from './PaskoGarland';

interface AnalyticsPanelProps {
  summary: TranscriptSummary;
  paskoEnabled?: boolean;
  activeSeason?: ActiveSeason;
  onSparkle?: () => void;
}

const TARGET_LINES = [
  { value: 1.2, label: '1.20 Summa', color: 'var(--honor-gold)' },
  { value: 1.45, label: '1.45 Magna / US', color: 'var(--up-maroon)' },
  { value: 1.75, label: '1.75 Cum Laude / CS', color: 'var(--up-green)' },
  { value: 2.0, label: '2.00 Honor Roll', color: 'var(--standing-blue)' },
];

export function AnalyticsPanel({
  summary,
  paskoEnabled = false,
  activeSeason,
  onSparkle,
}: AnalyticsPanelProps) {
  const season: ActiveSeason = activeSeason ?? (paskoEnabled ? 'pasko' : 'none');
  const { trendPoints, unitsByType } = summary;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const totalUnits = unitsByType.reduce((acc, item) => acc + item.units, 0);
  const academicTotal = unitsByType
    .filter((i) => !i.isNonGwa)
    .reduce((acc, i) => acc + i.units, 0);
  const nonGwaTotal = unitsByType
    .filter((i) => i.isNonGwa)
    .reduce((acc, i) => acc + i.units, 0);

  // Inverted Y-axis: 1.00 at top, maxY at bottom
  const maxPointGwa = trendPoints.reduce((m, p) => Math.max(m, p.gwa), 2.25);
  const yMin = 1.0;
  const yMax = maxPointGwa > 3.0 ? 5.0 : maxPointGwa > 2.25 ? 3.0 : 2.35;

  const width = 520;
  const height = 220;
  const padLeft = 44;
  const padRight = 26;
  const padTop = 18;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const mapY = (gwa: number) => {
    const ratio = (gwa - yMin) / (yMax - yMin);
    return padTop + Math.max(0, Math.min(1, ratio)) * innerH;
  };

  const mapX = (idx: number, count: number) => {
    if (count <= 1) return padLeft + innerW / 2;
    return padLeft + (idx / (count - 1)) * innerW;
  };

  const hoveredPoint = hoveredIdx !== null ? trendPoints[hoveredIdx] : null;

  return (
    <section
      aria-label="Analytics and unit distribution"
      className="space-y-4"
    >
      {/* GWA Trend Chart */}
      <div
        className="pasko-card overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5"
          style={{
            backgroundColor: 'var(--up-green-solid)',
            color: '#ffffff',
          }}
        >
          <h2 className="font-display flex items-center gap-2 text-xl font-bold tracking-tight text-white">
            <BarChart3 className="h-5 w-5" style={{ color: '#F3AA2C' }} aria-hidden="true" />
            <span>Semestral GWA Trajectory</span>
          </h2>
          <span className="text-[11px]" style={{ color: 'rgba(255, 255, 255, 0.82)' }}>
            Inverted scale (1.00 at top)
          </span>
        </div>
        {season === 'pasko' && <PaskoGarland bulbCount={12} onSparkle={onSparkle} />}
        {season === 'febfair' && <FebFairBunting pennantCount={12} onSparkle={onSparkle} />}

        <div className="p-5">
        {trendPoints.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Add numerical grades to see your semester-by-semester GWA trend.
          </p>
        ) : (
          <div className="relative">
            <div
              className="mb-2.5 flex h-9 items-center justify-between gap-2 overflow-hidden rounded-lg border px-3 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: hoveredPoint ? 'var(--border-strong)' : 'var(--border-subtle)',
              }}
            >
              {hoveredPoint ? (
                <>
                  <span className="truncate font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {hoveredPoint.fullLabel}
                    {hoveredPoint.isPlanned ? ' (Planned)' : ''}
                  </span>
                  <span className="font-mono-num shrink-0 whitespace-nowrap font-bold" style={{ color: 'var(--up-maroon)' }}>
                    {formatGwa(hoveredPoint.gwa)} · {hoveredPoint.standing ?? '—'} ({hoveredPoint.units}u)
                  </span>
                </>
              ) : (
                <span className="truncate" style={{ color: 'var(--text-muted)' }}>
                  Hover or focus a point to inspect term details
                </span>
              )}
            </div>

            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label="Semestral GWA trend chart with 1.00 at top"
            >
              {/* Horizontal threshold bands */}
              {TARGET_LINES.filter((t) => t.value <= yMax).map((target) => {
                const y = mapY(target.value);
                return (
                  <g key={target.value}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke={target.color}
                      strokeOpacity={0.35}
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                    <text
                      x={padLeft - 6}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="10"
                      className="font-mono-num"
                      fill="var(--text-muted)"
                    >
                      {target.value.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {/* Top 1.00 baseline */}
              <line
                x1={padLeft}
                y1={mapY(1.0)}
                x2={width - padRight}
                y2={mapY(1.0)}
                stroke="var(--border-subtle)"
                strokeWidth={1}
              />
              <text
                x={padLeft - 6}
                y={mapY(1.0) + 3}
                textAnchor="end"
                fontSize="10"
                className="font-mono-num"
                fill="var(--text-muted)"
              >
                1.00
              </text>

              {/* Connecting path segments */}
              {trendPoints.length > 1 &&
                trendPoints.slice(0, -1).map((pt, idx) => {
                  const nextPt = trendPoints[idx + 1];
                  const x1 = mapX(idx, trendPoints.length);
                  const y1 = mapY(pt.gwa);
                  const x2 = mapX(idx + 1, trendPoints.length);
                  const y2 = mapY(nextPt.gwa);
                  const isPlannedSegment = pt.isPlanned || nextPt.isPlanned;

                  return (
                    <line
                      key={`${pt.semesterId}-${nextPt.semesterId}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isPlannedSegment ? 'var(--up-green)' : 'var(--up-maroon)'}
                      strokeWidth={2.5}
                      strokeDasharray={isPlannedSegment ? '5 4' : undefined}
                      strokeLinecap="round"
                    />
                  );
                })}

              {/* Data points + X labels */}
              {trendPoints.map((pt, idx) => {
                const cx = mapX(idx, trendPoints.length);
                const cy = mapY(pt.gwa);
                const isActive = hoveredIdx === idx;
                const showXLabel =
                  trendPoints.length <= 8 ||
                  idx % 2 === 0 ||
                  idx === trendPoints.length - 1 ||
                  isActive;
                return (
                  <g
                    key={pt.semesterId}
                    className="cursor-pointer"
                    tabIndex={0}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                  >
                    <circle cx={cx} cy={cy} r={14} fill="transparent" />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isActive ? 6.5 : 4.5}
                      fill={pt.isPlanned ? 'var(--up-green)' : 'var(--up-maroon)'}
                      stroke="var(--bg-surface)"
                      strokeWidth={2}
                    />
                    <text
                      x={cx}
                      y={cy - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={600}
                      className="font-mono-num"
                      fill="var(--text-primary)"
                    >
                      {pt.gwa.toFixed(2)}
                    </text>
                    {showXLabel && (
                      <text
                        x={cx}
                        y={height - 8}
                        textAnchor="middle"
                        fontSize="10"
                        fill="var(--text-muted)"
                      >
                        {pt.shortLabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {TARGET_LINES.filter((t) => t.value <= yMax).map((t) => (
                <span key={t.value} className="inline-flex items-center gap-1">
                  <span
                    className="inline-block h-1.5 w-3 rounded-full"
                    style={{ backgroundColor: t.color }}
                  />
                  <span>{t.label}</span>
                </span>
              ))}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Course-Type Unit Breakdown */}
      <div
        className="pasko-card overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5"
          style={{
            backgroundColor: 'var(--up-green-solid)',
            color: '#ffffff',
          }}
        >
          <h2 className="font-display flex items-center gap-2 text-xl font-bold tracking-tight text-white">
            <Layers className="h-5 w-5" style={{ color: '#F3AA2C' }} aria-hidden="true" />
            <span>Units by Course Type</span>
          </h2>
          <span className="font-mono-num text-xs font-semibold" style={{ color: 'rgba(255, 255, 255, 0.88)' }}>
            {academicTotal}u acad · {nonGwaTotal}u non-GWA
          </span>
        </div>
        {season === 'pasko' && <PaskoGarland bulbCount={12} onSparkle={onSparkle} />}
        {season === 'febfair' && <FebFairBunting pennantCount={12} onSparkle={onSparkle} />}

        <div className="p-5">
        {totalUnits === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            No enrolled units recorded yet.
          </p>
        ) : (
          <>
            <div
              className="flex h-3 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--bg-surface-muted)' }}
              role="img"
              aria-label="Unit distribution bar by UP course type"
            >
              {unitsByType.map((item) => (
                <div
                  key={item.type}
                  style={{
                    width: `${(item.units / totalUnits) * 100}%`,
                    backgroundColor: item.color,
                  }}
                  title={`${item.type}: ${item.units} units`}
                />
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {unitsByType.map((item) => (
                <div
                  key={item.type}
                  className="min-w-0 flex items-center justify-between rounded-lg border px-2.5 py-1.5"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface-muted)',
                  }}
                >
                  <span className="min-w-0 flex items-center gap-2 truncate" style={{ color: 'var(--text-primary)' }}>
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium">{item.type}</span>
                  </span>
                  <span className="font-mono-num ml-2 font-bold" style={{ color: 'var(--text-primary)' }}>
                    {item.units}u
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
        </div>
      </div>
    </section>
  );
}
