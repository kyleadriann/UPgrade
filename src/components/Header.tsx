import {
  BookOpen,
  Check,
  FileUp,
  FlaskConical,
  Heart,
  Moon,
  RotateCcw,
  Share2,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { ActiveSeason } from '../config/seasonalConfig';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  resolvedScheme: 'light' | 'dark';
  onToggleScheme: () => void;
  whatIfEnabled: boolean;
  hasWhatIfEdits: boolean;
  onToggleWhatIf: () => void;
  onResetWhatIf: () => void;
  onCommitWhatIf: () => void;
  onOpenImportExport: () => void;
  onOpenReference: () => void;
  onOpenShareCard: () => void;
  availableSeason: ActiveSeason;
  seasonEnabled: boolean;
  onToggleSeason: () => void;
  onCrestClick: () => void;
  hasSemesters: boolean;
}

export function Header({
  resolvedScheme,
  onToggleScheme,
  whatIfEnabled,
  hasWhatIfEdits,
  onToggleWhatIf,
  onResetWhatIf,
  onCommitWhatIf,
  onOpenImportExport,
  onOpenReference,
  onOpenShareCard,
  availableSeason,
  seasonEnabled,
  onToggleSeason,
  onCrestClick,
  hasSemesters,
}: HeaderProps) {
  return (
    <header
      className="border-b"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <a href="#top" className="focus-visible:rounded-md" aria-label="UPgrade home">
            <BrandLogo
              size="sm"
              activeSeason={seasonEnabled ? availableSeason : 'none'}
              onCrestClick={onCrestClick}
            />
          </a>
          <span
            className="hidden text-xs font-medium md:inline-block border-l pl-3"
            style={{
              color: 'var(--text-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            UP GWA &amp; Latin Honors Tracker
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-2" aria-label="Primary actions">
          {hasSemesters && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleWhatIf}
                aria-pressed={whatIfEnabled}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={
                  whatIfEnabled
                    ? {
                        backgroundColor: 'var(--warning-amber-bg)',
                        borderColor: 'var(--warning-amber-border)',
                        color: 'var(--warning-amber)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
                title="Test hypothetical grade changes without overwriting your saved official grades"
              >
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                <span>What-If Sandbox</span>
                {whatIfEnabled && (
                  <span
                    className="ml-0.5 rounded px-1 py-0.5 text-[10px] font-bold uppercase"
                    style={{
                      backgroundColor: 'var(--warning-amber)',
                      color: '#ffffff',
                    }}
                  >
                    On
                  </span>
                )}
              </button>

              {whatIfEnabled && hasWhatIfEdits && (
                <>
                  <button
                    type="button"
                    onClick={onResetWhatIf}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                    title="Discard sandbox grade edits"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCommitWhatIf}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: 'var(--up-green-solid)' }}
                    title="Save sandbox grades permanently"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Apply</span>
                  </button>
                </>
              )}
            </div>
          )}

          {hasSemesters && (
            <button
              type="button"
              onClick={onOpenShareCard}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              title="Export shareable UP standing card as PNG"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Share Card</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenImportExport}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import / Export</span>
          </button>

          <button
            type="button"
            onClick={onOpenReference}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--up-green-solid)',
              borderColor: 'rgba(255, 255, 255, 0.14)',
              color: '#ffffff',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>UP Rules &amp; Standing</span>
          </button>

          {availableSeason !== 'none' && (
            <button
              type="button"
              onClick={onToggleSeason}
              aria-pressed={seasonEnabled}
              aria-label={
                availableSeason === 'febfair'
                  ? seasonEnabled
                    ? 'Turn off Feb Fair sa Elbi Mode'
                    : 'Turn on Feb Fair sa Elbi Mode'
                  : seasonEnabled
                    ? 'Turn off Pasko sa Elbi Mode'
                    : 'Turn on Pasko sa Elbi Mode'
              }
              title={
                availableSeason === 'febfair'
                  ? seasonEnabled
                    ? 'Feb Fair sa Elbi Mode: ON (Click to toggle)'
                    : 'Turn on Feb Fair sa Elbi Mode'
                  : seasonEnabled
                    ? 'Pasko sa Elbi Mode: ON (Click to toggle)'
                    : 'Turn on Pasko sa Elbi Mode'
              }
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors"
              style={
                seasonEnabled
                  ? availableSeason === 'febfair'
                    ? {
                        backgroundColor: '#FB7185',
                        borderColor: '#e11d48',
                        color: '#1a0b12',
                      }
                    : {
                        backgroundColor: '#F3AA2C',
                        borderColor: '#d99116',
                        color: '#000000',
                      }
                  : {
                      backgroundColor: 'var(--bg-surface-muted)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {availableSeason === 'febfair' ? (
                <>
                  <Heart
                    className={`h-3.5 w-3.5 ${seasonEnabled ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden xl:inline">Feb Fair</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Pasko</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleScheme}
            aria-label={
              resolvedScheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            title={
              resolvedScheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {resolvedScheme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
