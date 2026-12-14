import { Heart, X } from 'lucide-react';
import { FEB_FAIR_CONFIG } from '../config/seasonalConfig';

interface FebFairBannerProps {
  isValentines: boolean;
  onCelebrate: () => void;
  onDismiss: () => void;
}

export function FebFairBanner({
  isValentines,
  onCelebrate,
  onDismiss,
}: FebFairBannerProps) {
  return (
    <div
      className="border-b px-4 py-2 text-xs text-white sm:px-6"
      style={{
        background:
          'linear-gradient(90deg, #1a1226 0%, #5a1222 48%, #014421 100%)',
        borderColor: 'rgba(251, 113, 133, 0.38)',
      }}
    >
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Miniature Freedom Park Ferris Wheel & Heart Spark SVG */}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="12" cy="11" r="7.5" stroke="#FB7185" strokeWidth="1.5" />
            <path
              d="M12 3.5V18.5M4.5 11H19.5M6.7 5.7L17.3 16.3M17.3 5.7L6.7 16.3"
              stroke="rgba(243, 170, 44, 0.72)"
              strokeWidth="1.1"
            />
            <path d="M8.5 21L12 14.5L15.5 21" stroke="#F3AA2C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="12" cy="11" r="2.1" fill="#FB7185" />
          </svg>
          <p className="leading-snug">
            <strong className="font-display text-sm tracking-wide text-[#FB7185]">
              {FEB_FAIR_CONFIG.themeTitlePlaceholder}
            </strong>{' '}
            <span
              className="mr-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: 'rgba(243, 170, 44, 0.18)',
                color: '#F3AA2C',
                border: '1px solid rgba(243, 170, 44, 0.35)',
              }}
              title={FEB_FAIR_CONFIG.venueLabel}
            >
              {FEB_FAIR_CONFIG.themeBadgePlaceholder}
            </span>
            <span className="text-white/90">
              {isValentines
                ? "Happy Valentine's & Feb Fair, Iskolar! Click any bunting pennant along the UP Green bars to spark."
                : 'Freedom Park night-fair mode is on — click any bunting pennant along the UP Green bars to spark.'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCelebrate}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: '#FB7185',
              color: '#180912',
            }}
          >
            <Heart className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>Celebrate</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss Feb Fair seasonal banner"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
