import { AlertTriangle, Award, CheckCircle2, HelpCircle, Target, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { ActiveSeason } from '../config/seasonalConfig';
import { computeLatinHonorsPlan, solvePlannedCourseTarget } from '../engine/calculator';
import type { GradeValue, LatinHonorTierResult, TranscriptState, TranscriptSummary } from '../engine/types';
import { PASSING_NUMERICAL_GRADES, formatGwa } from '../engine/upRules';
import { FebFairBunting } from './FebFairBunting';
import { PaskoGarland } from './PaskoGarland';
import { SablayProgressBar } from './SablayProgressBar';

interface LatinHonorsPlannerProps {
  state: TranscriptState;
  summary: TranscriptSummary;
  whatIfOverrides?: Record<string, GradeValue>;
  paskoEnabled?: boolean;
  activeSeason?: ActiveSeason;
  onSparkle?: () => void;
  onUpdateSettings: (
    patch: Partial<
      Pick<TranscriptState, 'curriculumMode' | 'remainingUnitsInput' | 'totalCurriculumUnits'>
    >
  ) => void;
  onJumpToUnderload: (semesterId: string) => void;
}

const REMAINING_PRESETS = [12, 18, 24, 30, 45];

function StatusPill({ result }: { result: LatinHonorTierResult }) {
  switch (result.status) {
    case 'achieved':
      return (
        <span
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
          style={{
            backgroundColor: 'var(--up-green-soft)',
            color: 'var(--up-green)',
          }}
        >
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          <span>Secured</span>
        </span>
      );
    case 'on_track':
      return (
        <span
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
          style={{
            backgroundColor: 'var(--standing-blue-bg)',
            color: 'var(--standing-blue)',
          }}
        >
          <span>Achievable</span>
        </span>
      );
    case 'challenging':
      return (
        <span
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
          style={{
            backgroundColor: 'var(--honor-gold-bg)',
            color: 'var(--honor-gold)',
          }}
        >
          <span>High Focus</span>
        </span>
      );
    case 'out_of_reach':
      return (
        <span
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
          style={{
            backgroundColor: 'var(--danger-red-bg)',
            color: 'var(--danger-red)',
          }}
        >
          <XCircle className="h-3 w-3" aria-hidden="true" />
          <span>Out of reach</span>
        </span>
      );
    default:
      return (
        <span
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            color: 'var(--text-muted)',
          }}
        >
          <HelpCircle className="h-3 w-3" aria-hidden="true" />
          <span>Pending</span>
        </span>
      );
  }
}

export function LatinHonorsPlanner({
  state,
  summary,
  whatIfOverrides,
  paskoEnabled = false,
  activeSeason,
  onSparkle,
  onUpdateSettings,
  onJumpToUnderload,
}: LatinHonorsPlannerProps) {
  const season: ActiveSeason = activeSeason ?? (paskoEnabled ? 'pasko' : 'none');
  const { active, underloadedSemesters, orderedSemesters } = summary;
  const computedRemaining = Math.max(0, state.totalCurriculumUnits - active.cwagUnits);

  const plan = computeLatinHonorsPlan(
    active.weightedSum,
    active.cwagUnits,
    computedRemaining
  );

  const [solverTargetCutoff, setSolverTargetCutoff] = useState<number>(1.45);
  const [focusCourseId, setFocusCourseId] = useState<string>('');
  const [assumedOtherGrade, setAssumedOtherGrade] = useState<number>(1.5);

  const solver = solvePlannedCourseTarget({
    orderedSemesters,
    baseWeightedSum: active.weightedSum,
    baseCwagUnits: active.cwagUnits,
    whatIfEnabled: state.whatIfEnabled,
    whatIfOverrides,
    targetCutoff: solverTargetCutoff,
    focusCourseId,
    assumedOtherGrade,
  });

  return (
    <section
      aria-labelledby="latin-honors-heading"
      className="pasko-card overflow-hidden rounded-2xl border"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div
        className="px-5 py-3.5"
        style={{
          backgroundColor: 'var(--up-green-solid)',
          color: '#ffffff',
        }}
      >
        <h2
          id="latin-honors-heading"
          className="font-display flex items-center gap-2 text-xl font-bold tracking-tight text-white"
        >
          <Award className="h-5 w-5" style={{ color: '#F3AA2C' }} aria-hidden="true" />
          <span>Latin Honors Planner</span>
        </h2>
        <p className="mt-0.5 text-xs" style={{ color: 'rgba(255, 255, 255, 0.82)' }}>
          Find the exact average grade needed across your remaining academic units.
        </p>
      </div>
      {season === 'pasko' && <PaskoGarland bulbCount={12} onSparkle={onSparkle} />}
      {season === 'febfair' && <FebFairBunting pennantCount={12} onSparkle={onSparkle} />}

      <div className="p-5">
      <SablayProgressBar
        completedUnits={active.cwagUnits}
        graduationUnits={state.totalCurriculumUnits}
        onChangeGraduationUnits={(units) =>
          onUpdateSettings({
            totalCurriculumUnits: units,
            remainingUnitsInput: Math.max(0, units - active.cwagUnits),
          })
        }
        cwag={active.cwag}
      />
      {/* Mode Switch + Units Input */}
      <div
        className="rounded-xl border p-3.5"
        style={{
          backgroundColor: 'var(--bg-surface-muted)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-1 rounded-lg p-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
          <button
            type="button"
            onClick={() => onUpdateSettings({ curriculumMode: 'remaining' })}
            className="flex-1 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={
              state.curriculumMode === 'remaining'
                ? { backgroundColor: 'var(--up-maroon-solid)', color: '#ffffff' }
                : { color: 'var(--text-secondary)' }
            }
          >
            Remaining Units
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ curriculumMode: 'total' })}
            className="flex-1 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={
              state.curriculumMode === 'total'
                ? { backgroundColor: 'var(--up-maroon-solid)', color: '#ffffff' }
                : { color: 'var(--text-secondary)' }
            }
          >
            Total Curriculum Units
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <label
            htmlFor="planner-units-input"
            className="text-xs font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {state.curriculumMode === 'remaining'
              ? 'Remaining academic units'
              : 'Total curriculum units'}
          </label>
          <input
            id="planner-units-input"
            type="number"
            min={0}
            max={350}
            step={1}
            value={
              state.curriculumMode === 'remaining'
                ? computedRemaining
                : state.totalCurriculumUnits
            }
            onChange={(e) => {
              const val = Math.max(0, Math.min(350, Number(e.target.value) || 0));
              if (state.curriculumMode === 'remaining') {
                onUpdateSettings({
                  remainingUnitsInput: val,
                  totalCurriculumUnits: active.cwagUnits + val,
                });
              } else {
                onUpdateSettings({
                  totalCurriculumUnits: val,
                  remainingUnitsInput: Math.max(0, val - active.cwagUnits),
                });
              }
            }}
            className="font-mono-num w-24 rounded-lg border px-2.5 py-1.5 text-right text-sm font-bold"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        {state.curriculumMode === 'remaining' ? (
          <>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Presets:
              </span>
              {REMAINING_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      remainingUnitsInput: preset,
                      totalCurriculumUnits: active.cwagUnits + preset,
                    })
                  }
                  className="font-mono-num cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors"
                  style={
                    computedRemaining === preset
                      ? {
                          backgroundColor: 'var(--up-maroon-soft)',
                          borderColor: 'var(--up-maroon-border)',
                          color: 'var(--up-maroon)',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {preset}u
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Total curriculum:{' '}
              <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                {state.totalCurriculumUnits}u
              </strong>{' '}
              ({active.cwagUnits}u completed + {computedRemaining}u left)
            </p>
          </>
        ) : (
          <p className="mt-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Computed remaining:{' '}
            <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
              {computedRemaining}u
            </strong>{' '}
            ({state.totalCurriculumUnits}u − {active.cwagUnits}u completed)
          </p>
        )}
      </div>

      {/* Honor Target Rows */}
      <div className="mt-4 space-y-2.5">
        {plan.tiers.map((tier) => {
          const fillPct =
            tier.status === 'achieved'
              ? 100
              : tier.status === 'out_of_reach' || tier.requiredAverage === null
                ? 0
                : Math.max(8, Math.min(100, ((3.0 - tier.requiredAverage) / 2.0) * 100));

          const barColor =
            tier.status === 'achieved'
              ? 'var(--up-green)'
              : tier.status === 'on_track'
                ? 'var(--standing-blue)'
                : tier.status === 'challenging'
                  ? 'var(--honor-gold)'
                  : 'var(--danger-red)';

          return (
            <div
              key={tier.tier}
              className="rounded-xl border p-3"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {tier.tier}
                    </span>
                    <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      ≤ {tier.cutoff.toFixed(2)}
                    </span>
                  </div>
                  <p className="font-mono-num mt-0.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {tier.headline}
                  </p>
                </div>
                <StatusPill result={tier} />
              </div>

              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${fillPct}%`, backgroundColor: barColor }}
                />
              </div>

              <p className="mt-1.5 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                {tier.detail}
              </p>
            </div>
          );
        })}
      </div>

      {/* Best & Passing Floor Strip */}
      <div
        className="mt-4 grid grid-cols-2 gap-2 rounded-xl border p-3 text-center"
        style={{
          backgroundColor: 'var(--bg-surface-muted)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Best Case (All 1.00)
          </span>
          <span className="font-mono-num mt-0.5 block text-base font-bold" style={{ color: 'var(--up-green)' }}>
            {formatGwa(plan.bestPossibleCwag)}
          </span>
        </div>
        <div className="border-l" style={{ borderColor: 'var(--border-subtle)' }}>
          <span className="block text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Passing Floor (All 3.00)
          </span>
          <span className="font-mono-num mt-0.5 block text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            {formatGwa(plan.passingFloorCwag)}
          </span>
        </div>
      </div>

      {/* Planned-Course Target Grade Solver */}
      <div
        className="mt-4 rounded-xl border p-3.5"
        style={{
          backgroundColor: 'var(--bg-surface-muted)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Target className="h-4 w-4" style={{ color: 'var(--up-maroon)' }} aria-hidden="true" />
            <h3 className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              Planned-Course Target Solver
            </h3>
          </div>
          <select
            name="solverTarget"
            aria-label="Target honor cutoff"
            value={solverTargetCutoff}
            onChange={(e) => setSolverTargetCutoff(Number(e.target.value))}
            className="up-select rounded-md border px-2 py-1 text-[11px] font-semibold"
          >
            <option value={1.2}>Summa (≤ 1.20)</option>
            <option value={1.45}>Magna / US (≤ 1.45)</option>
            <option value={1.75}>Cum Laude / CS (≤ 1.75)</option>
          </select>
        </div>

        {solver.allCoursesStatus === 'no_planned' ? (
          <p className="mt-2 text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
            Set any course grade to <strong style={{ color: 'var(--text-primary)' }}>Planned</strong> or mark a semester as{' '}
            <strong style={{ color: 'var(--text-primary)' }}>Planned Term</strong> to compute exact UP course targets.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5 text-xs">
            <div
              className="rounded-lg border px-3 py-2"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <span style={{ color: 'var(--text-secondary)' }}>
                  Across {solver.plannedCourses.length} planned ({solver.totalPlannedUnits}u)
                </span>
                <span
                  className="font-mono-num font-bold"
                  style={{
                    color:
                      solver.allCoursesStatus === 'out_of_reach'
                        ? 'var(--danger-red)'
                        : solver.allCoursesStatus === 'achieved'
                          ? 'var(--up-green)'
                          : 'var(--up-maroon)',
                  }}
                >
                  {solver.allCoursesStatus === 'out_of_reach'
                    ? `Out of reach (${solver.allCoursesRequiredAvg?.toFixed(2)})`
                    : solver.allCoursesStatus === 'achieved'
                      ? 'Any passing grade (≤ 3.00)'
                      : `Need ≤ ${solver.allCoursesRequiredAvg?.toFixed(2)} (${solver.allCoursesNearestUpGrade?.toFixed(2)} UP)`}
                </span>
              </div>
            </div>

            {solver.focusResult && (
              <div
                className="space-y-2 rounded-lg border px-3 py-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                    Isolate:
                  </span>
                  <select
                    name="solverFocusCourse"
                    aria-label="Course to isolate"
                    value={solver.focusResult.course.id}
                    onChange={(e) => setFocusCourseId(e.target.value)}
                    className="up-select min-w-0 flex-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold"
                  >
                    {solver.plannedCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} ({c.units}u)
                      </option>
                    ))}
                  </select>
                  {solver.focusResult.otherUnits > 0 && (
                    <select
                      name="solverAssumedOthers"
                      aria-label="Assumed grade for other planned courses"
                      value={assumedOtherGrade}
                      onChange={(e) => setAssumedOtherGrade(Number(e.target.value))}
                      className="up-select font-mono-num rounded border px-1.5 py-0.5 text-[11px] font-semibold"
                    >
                      {PASSING_NUMERICAL_GRADES.map((g) => (
                        <option key={g} value={g}>
                          Others {g.toFixed(2)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px]">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Required in <strong>{solver.focusResult.course.code}</strong>:
                  </span>
                  <span
                    className="font-mono-num font-bold"
                    style={{
                      color:
                        solver.focusResult.status === 'out_of_reach'
                          ? 'var(--danger-red)'
                          : solver.focusResult.status === 'achieved'
                            ? 'var(--up-green)'
                            : 'var(--up-maroon)',
                    }}
                  >
                    {solver.focusResult.status === 'out_of_reach'
                      ? `Needs ${solver.focusResult.requiredGrade.toFixed(2)} (< 1.00)`
                      : solver.focusResult.status === 'achieved'
                        ? 'Pass (≤ 3.00)'
                        : `≤ ${solver.focusResult.nearestUpGrade?.toFixed(2)} (raw ${solver.focusResult.requiredGrade.toFixed(2)})`}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Eligibility Checklist Warning */}
      {underloadedSemesters.length > 0 && (
        <div
          className="mt-4 rounded-xl border p-3 text-xs"
          style={{
            backgroundColor: 'var(--warning-amber-bg)',
            borderColor: 'var(--warning-amber-border)',
            color: 'var(--warning-amber)',
          }}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong className="font-semibold">Underload Eligibility Notice</strong>
              <p className="mt-0.5 leading-snug">
                UP Latin Honors require regular load (≥15u, or ≥12u for AY 2020–2022) every
                semester unless approved/graduating. Review:
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {underloadedSemesters.map((s) => (
                  <button
                    key={s.semesterId}
                    type="button"
                    onClick={() => onJumpToUnderload(s.semesterId)}
                    className="cursor-pointer rounded border px-2 py-0.5 text-[11px] font-semibold underline"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--warning-amber-border)',
                    }}
                  >
                    {s.label} ({s.academicEnrolledUnits}u)
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </section>
  );
}
