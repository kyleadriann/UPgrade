import {
  ChevronsDownUp,
  ChevronsUpDown,
  Plus,
  Redo2,
  RotateCcw,
  Rows3,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { CelebrationBurst } from './components/CelebrationBurst';
import { EmptyState } from './components/EmptyState';
import { FebFairAmbience } from './components/FebFairAmbience';
import { FebFairBanner } from './components/FebFairBanner';
import { Header } from './components/Header';
import { ImportExportModal } from './components/ImportExportModal';
import { LatinHonorsPlanner } from './components/LatinHonorsPlanner';
import { PaskoBanner } from './components/PaskoBanner';
import { PaskoSnowfall } from './components/PaskoSnowfall';
import { ReferenceDrawer } from './components/ReferenceDrawer';
import { SemesterCard } from './components/SemesterCard';
import { ShareCardModal } from './components/ShareCardModal';
import { StickySummaryHud } from './components/StickySummaryHud';
import { useColorScheme } from './hooks/useColorScheme';
import { useSeasonalMode } from './hooks/useSeasonalMode';
import { useTranscriptStore } from './state/useTranscriptStore';

const DENSE_STORAGE_KEY = 'upgrade:dense:v1';
const CREST_NOTE_B64 =
  'VGhpcyBwcm9qZWN0IGlzIGFsbCB0aGFua3MgdG8gbXkgZ2YgS3Jpc2hhLCBJJ20gYWx3YXlzIHByb3VkIG9mIHlvdSwgcGFkYXlvbiBteSBpc2thIQ==';

function decodeCrestNote(): string {
  try {
    return window.atob(CREST_NOTE_B64);
  } catch {
    return 'Padayon, Iskolar ng Bayan!';
  }
}

export function App() {
  const { resolvedScheme, toggleScheme } = useColorScheme();
  const {
    availableSeason,
    activeSeason,
    seasonEnabled,
    paskoEnabled,
    febFairEnabled,
    isValentines,
    toggleSeason,
    bannerDismissed,
    dismissBanner,
  } = useSeasonalMode();

  const {
    state,
    summary,
    whatIfOverrides,
    hasWhatIfEdits,
    canUndo,
    canRedo,
    undo,
    redo,
    toggleWhatIf,
    resetWhatIf,
    commitWhatIf,
    addSemester,
    updateSemester,
    deleteSemester,
    duplicateSemester,
    addCourse,
    updateCourse,
    deleteCourse,
    moveCourse,
    updatePlannerSettings,
    loadSampleData,
    clearAll,
    replaceTranscript,
    importCoursesIntoSemester,
  } = useTranscriptStore();

  const [isReferenceOpen, setIsReferenceOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [highlightedSemesterId, setHighlightedSemesterId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const [isDense, setIsDense] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DENSE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({});

  // Celebration burst state & Easter egg click counter
  const [burstKey, setBurstKey] = useState(0);
  const [burstMsg, setBurstMsg] = useState<string | null>(null);
  const [burstVariant, setBurstVariant] = useState<'default' | 'tribute' | 'febfair'>('default');
  const crestClicksRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });
  const gradCelebratedRef = useRef<boolean>(false);
  const seasonWelcomeFiredRef = useRef<string | null>(null);

  const triggerCelebration = useCallback(
    (message?: string, variant: 'default' | 'tribute' | 'febfair' = 'default') => {
      setBurstMsg(message ?? 'Padayon, Iskolar!');
      setBurstVariant(variant);
      setBurstKey((k) => k + 1);
    },
    []
  );

  // Automatically trigger seasonal reverse-droplet celebration once per session
  // during active seasonal windows (December Pasko or mid-February Feb Fair).
  useEffect(() => {
    if (activeSeason === 'none' || seasonWelcomeFiredRef.current === activeSeason) return;
    const timer = window.setTimeout(() => {
      if (seasonWelcomeFiredRef.current === activeSeason) return;
      seasonWelcomeFiredRef.current = activeSeason;
      if (activeSeason === 'febfair') {
        triggerCelebration(
          isValentines ? "Happy Valentine's & Feb Fair, Iskolar!" : 'Happy Feb Fair, Iskolar!',
          'febfair'
        );
      } else {
        triggerCelebration('Maligayang Pasko, Iskolar!', 'default');
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [activeSeason, isValentines, triggerCelebration]);

  const hasSemesters = summary.orderedSemesters.length > 0;
  const sablayTargetTotal = Math.max(1, state.totalCurriculumUnits);
  const completionPct = Math.min(
    100,
    Math.round((summary.active.cwagUnits / sablayTargetTotal) * 100)
  );

  // Anti-annoyance confetti guard:
  // ONLY auto-trigger once per session when the student reaches 100% of curriculum units WITH Latin Honors.
  useEffect(() => {
    if (
      !gradCelebratedRef.current &&
      sablayTargetTotal > 0 &&
      summary.active.cwagUnits >= sablayTargetTotal &&
      summary.active.latinHonor !== null
    ) {
      gradCelebratedRef.current = true;
      triggerCelebration(`Sablay Ready! ${summary.active.latinHonor}`);
    }
  }, [sablayTargetTotal, summary.active.cwagUnits, summary.active.latinHonor, triggerCelebration]);

  // Keyboard Undo/Redo shortcuts (ignored inside text inputs, selects, textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (canUndo) {
          e.preventDefault();
          undo();
        }
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        if (canRedo) {
          e.preventDefault();
          redo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canUndo, canRedo, undo, redo]);

  const toggleDense = () => {
    setIsDense((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(DENSE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const allCollapsed =
    hasSemesters &&
    summary.orderedSemesters.every((s) => Boolean(collapsedMap[s.id]));

  const toggleAllCollapsed = () => {
    const nextState = !allCollapsed;
    const nextMap: Record<string, boolean> = {};
    for (const s of summary.orderedSemesters) {
      nextMap[s.id] = nextState;
    }
    setCollapsedMap(nextMap);
  };

  const handleCrestClick = () => {
    const now = Date.now();
    if (now - crestClicksRef.current.lastAt > 2000) {
      crestClicksRef.current = { count: 1, lastAt: now };
    } else {
      crestClicksRef.current = {
        count: crestClicksRef.current.count + 1,
        lastAt: now,
      };
    }
    if (crestClicksRef.current.count >= 5) {
      crestClicksRef.current = { count: 0, lastAt: now };
      triggerCelebration(decodeCrestNote(), 'tribute');
    }
  };

  const handleJumpToUnderload = (semesterId: string) => {
    setCollapsedMap((prev) => ({ ...prev, [semesterId]: false }));
    setHighlightedSemesterId(semesterId);
    const el = document.getElementById(`semester-${semesterId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setHighlightedSemesterId(null), 2600);
  };

  return (
    <div id="top" className="min-h-dvh flex flex-col overflow-x-clip">
      {paskoEnabled && <PaskoSnowfall />}
      {febFairEnabled && <FebFairAmbience />}
      <CelebrationBurst burstKey={burstKey} message={burstMsg} variant={burstVariant} />

      {paskoEnabled && !bannerDismissed && (
        <PaskoBanner
          onCelebrate={() => triggerCelebration('Maligayang Pasko, Iskolar!', 'default')}
          onDismiss={dismissBanner}
        />
      )}

      {febFairEnabled && !bannerDismissed && (
        <FebFairBanner
          isValentines={isValentines}
          onCelebrate={() =>
            triggerCelebration(
              isValentines ? "Happy Valentine's & Feb Fair, Iskolar!" : 'Happy Feb Fair, Iskolar!',
              'febfair'
            )
          }
          onDismiss={dismissBanner}
        />
      )}

      <Header
        resolvedScheme={resolvedScheme}
        onToggleScheme={toggleScheme}
        whatIfEnabled={state.whatIfEnabled}
        hasWhatIfEdits={hasWhatIfEdits}
        onToggleWhatIf={toggleWhatIf}
        onResetWhatIf={resetWhatIf}
        onCommitWhatIf={commitWhatIf}
        onOpenImportExport={() => setIsImportOpen(true)}
        onOpenReference={() => setIsReferenceOpen(true)}
        onOpenShareCard={() => setIsShareOpen(true)}
        availableSeason={availableSeason}
        seasonEnabled={seasonEnabled}
        onToggleSeason={toggleSeason}
        onCrestClick={handleCrestClick}
        hasSemesters={hasSemesters}
      />

      {hasSemesters && (
        <StickySummaryHud
          summary={summary}
          whatIfEnabled={state.whatIfEnabled}
          completionPct={completionPct}
          onJumpToUnderload={handleJumpToUnderload}
          onCelebrate={
            summary.active.cwag !== null
              ? () =>
                  triggerCelebration(
                    'Padayon, Iskolar!',
                    febFairEnabled ? 'febfair' : 'default'
                  )
              : undefined
          }
        />
      )}

      <main className="min-w-0 flex-1 overflow-x-clip">
        {!hasSemesters ? (
          <EmptyState
            onLoadSample={loadSampleData}
            onAddFirstSemester={() => addSemester()}
            onOpenSmartPaste={() => setIsImportOpen(true)}
          />
        ) : (
          <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6">
            {/* Sandbox info banner when enabled */}
            {state.whatIfEnabled && (
              <div
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--warning-amber-bg)',
                  borderColor: 'var(--warning-amber-border)',
                  color: 'var(--warning-amber)',
                }}
              >
                <span>
                  <strong>What-If Sandbox active:</strong> Edit any course grade or include Planned
                  terms to test your CWAG safely without overwriting saved grades.
                </span>
                <div className="flex items-center gap-2">
                  {hasWhatIfEdits && (
                    <button
                      type="button"
                      onClick={resetWhatIf}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--warning-amber-border)',
                      }}
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Discard Changes</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Left Workspace: Semesters & Courses */}
              <div className="min-w-0 space-y-4 lg:col-span-7 xl:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1
                      className="font-display text-2xl font-bold tracking-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Academic Semesters
                    </h1>

                    {/* Power-User Undo / Redo / Dense / Collapse toolbar */}
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={undo}
                        disabled={!canUndo}
                        aria-label="Undo last edit"
                        title="Undo (Ctrl+Z)"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={redo}
                        disabled={!canRedo}
                        aria-label="Redo edit"
                        title="Redo (Ctrl+Y)"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleDense}
                        aria-pressed={isDense}
                        title="Toggle Compact AMIS dense table mode"
                        className="hidden sm:inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors"
                        style={
                          isDense
                            ? {
                                backgroundColor: 'var(--up-green-soft)',
                                borderColor: 'var(--up-green-border)',
                                color: 'var(--up-green)',
                              }
                            : {
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-secondary)',
                              }
                        }
                      >
                        <Rows3 className="h-3 w-3" aria-hidden="true" />
                        <span>Dense</span>
                      </button>
                      <button
                        type="button"
                        onClick={toggleAllCollapsed}
                        title={allCollapsed ? 'Expand all semesters' : 'Collapse all semesters'}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {allCollapsed ? (
                          <ChevronsUpDown className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ChevronsDownUp className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{allCollapsed ? 'Expand All' : 'Collapse All'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={loadSampleData}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Load Sample</span>
                    </button>

                    {!confirmClear ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClear(true)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--danger-red)',
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Clear All</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmClear(false)}
                          className="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            clearAll();
                            setConfirmClear(false);
                          }}
                          className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white"
                          style={{ backgroundColor: 'var(--danger-red)' }}
                        >
                          Confirm Clear
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => addSemester()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'var(--up-maroon-solid)' }}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Semester</span>
                    </button>
                  </div>
                </div>

                {summary.orderedSemesters.map((semester) => (
                  <SemesterCard
                    key={semester.id}
                    semester={semester}
                    summary={summary.semesterSummaries[semester.id]}
                    whatIfEnabled={state.whatIfEnabled}
                    isDense={isDense}
                    activeSeason={activeSeason}
                    collapsed={Boolean(collapsedMap[semester.id])}
                    onToggleCollapse={() =>
                      setCollapsedMap((prev) => ({
                        ...prev,
                        [semester.id]: !prev[semester.id],
                      }))
                    }
                    isHighlighted={highlightedSemesterId === semester.id}
                    onUpdateSemester={(patch) => updateSemester(semester.id, patch)}
                    onDeleteSemester={() => deleteSemester(semester.id)}
                    onDuplicateSemester={() => duplicateSemester(semester.id)}
                    onAddCourse={() => addCourse(semester.id)}
                    onUpdateCourse={(courseId, patch) =>
                      updateCourse(semester.id, courseId, patch)
                    }
                    onDeleteCourse={(courseId) => deleteCourse(semester.id, courseId)}
                    onMoveCourse={moveCourse}
                  />
                ))}
              </div>

              {/* Right Rail: Latin Honors Planner & Analytics */}
              <aside className="min-w-0 space-y-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
                <LatinHonorsPlanner
                  state={state}
                  summary={summary}
                  whatIfOverrides={whatIfOverrides}
                  activeSeason={activeSeason}
                  onUpdateSettings={updatePlannerSettings}
                  onJumpToUnderload={handleJumpToUnderload}
                />
                <AnalyticsPanel
                  summary={summary}
                  activeSeason={activeSeason}
                />
              </aside>
            </div>
          </div>
        )}
      </main>

      <footer
        className="mt-10 border-t px-4 py-4 text-center text-xs sm:px-6"
        style={{
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <p>
          <span className="font-semibold" style={{ color: 'var(--up-maroon)' }}>
            UP
          </span>
          <span className="font-semibold" style={{ color: 'var(--up-green)' }}>
            grade
          </span>{' '}
          · Independent project - not affiliated with or endorsed by the University of the
          Philippines.
        </p>
        <p className="mt-1 text-[11px]">
          All calculations run locally in your browser. Verify final graduation standing with your
          College Secretary / OUR.
        </p>
      </footer>

      <ReferenceDrawer
        isOpen={isReferenceOpen}
        onClose={() => setIsReferenceOpen(false)}
      />

      <ImportExportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        state={state}
        onImportSmartPaste={importCoursesIntoSemester}
        onReplaceTranscript={replaceTranscript}
      />

      <ShareCardModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        state={state}
        summary={summary}
        availableSeason={availableSeason}
        defaultSeasonActive={seasonEnabled}
      />
    </div>
  );
}

export default App;
