import { Sparkles, X } from 'lucide-react';

interface PaskoBannerProps {
  onCelebrate: () => void;
  onDismiss: () => void;
}

export function PaskoBanner({ onCelebrate, onDismiss }: PaskoBannerProps) {
  return (
    <div
      className="border-b px-4 py-2 text-xs text-white sm:px-6"
      style={{
        background:
          'linear-gradient(90deg, #7B1113 0%, #581b19 32%, #014421 100%)',
        borderColor: 'rgba(243, 170, 44, 0.35)',
      }}
    >
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {/* Miniature UP Parol SVG */}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="12" cy="12" r="9.5" stroke="#F3AA2C" strokeWidth="1.4" />
            <path
              d="M12 3.2L14.5 9.2L20.8 9.6L15.9 13.7L17.4 20L12 16.5L6.6 20L8.1 13.7L3.2 9.6L9.5 9.2L12 3.2Z"
              fill="#F3AA2C"
            />
            <circle cx="12" cy="12" r="2.2" fill="#7B1113" />
          </svg>
          <p className="leading-snug">
            <strong className="font-display text-sm tracking-wide text-[#F3AA2C]">
              Maligayang Pasko, Iskolar!
            </strong>{' '}
            <span className="text-white/90">
              Pasko sa Elbi Mode is on — click any fairy bulb along the UP Green bars to sparkle.
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCelebrate}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: '#F3AA2C',
              color: '#000000',
            }}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>Sparkle</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss Pasko seasonal banner"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
