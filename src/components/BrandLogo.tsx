import type { ActiveSeason } from '../config/seasonalConfig';

interface BrandLogoProps {
  size?: 'sm' | 'lg';
  paskoEnabled?: boolean;
  activeSeason?: ActiveSeason;
  onCrestClick?: () => void;
}

export function BrandLogo({
  size = 'sm',
  paskoEnabled = false,
  activeSeason,
  onCrestClick,
}: BrandLogoProps) {
  const isLg = size === 'lg';
  const season: ActiveSeason = activeSeason ?? (paskoEnabled ? 'pasko' : 'none');
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={isLg ? 38 : 30}
        height={isLg ? 38 : 30}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        onClick={(e) => {
          if (onCrestClick) {
            e.preventDefault();
            onCrestClick();
          }
        }}
        className={`shrink-0 ${onCrestClick ? 'cursor-pointer transition-transform active:scale-95' : ''}`}
      >
        <rect
          x="2"
          y="6"
          width="56"
          height="56"
          rx="13"
          fill="#FAF9F7"
          stroke="var(--border-subtle)"
          strokeWidth="2"
        />
        <path
          d="M14 21h7.5v15c0 4 2.1 6.2 5.3 6.2 3.3 0 5.3-2.2 5.3-6.2V21h7.5v15.2c0 7.6-5 12.4-12.8 12.4S14 43.8 14 36.2V21z"
          fill="var(--up-maroon-solid)"
        />
        <circle cx="45" cy="43" r="7.5" fill="var(--up-green-solid)" />
        <path
          d="M42 43.1l2 2 3.9-4.1"
          stroke="#ffffff"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {season === 'pasko' && (
          <g>
            {/* Festive Pasko Santa Hat & Gold Parol Star */}
            <path
              d="M4 17L19 2L31 15L14 22L4 17Z"
              fill="#7B1113"
              stroke="#FAF9F7"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <rect
              x="2"
              y="14.5"
              width="17"
              height="5"
              rx="2.5"
              transform="rotate(-24 2 14.5)"
              fill="#ffffff"
              stroke="#E3DFD8"
              strokeWidth="1"
            />
            <circle cx="29" cy="4" r="4" fill="#F3AA2C" />
            <path
              d="M54 5L55.5 8.5L59 10L55.5 11.5L54 15L52.5 11.5L49 10L52.5 8.5L54 5Z"
              fill="#F3AA2C"
            />
          </g>
        )}
        {season === 'febfair' && (
          <g>
            {/* Midnight Freedom Park rose heart & festival sparkle */}
            <path
              d="M49 17.5C49 17.5 41.5 12.6 41.5 7.9C41.5 5.4 43.4 3.5 45.7 3.5C47.2 3.5 48.3 4.3 49 5.5C49.7 4.3 50.8 3.5 52.3 3.5C54.6 3.5 56.5 5.4 56.5 7.9C56.5 12.6 49 17.5 49 17.5Z"
              fill="#FB7185"
              stroke="#FAF9F7"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M11 3L12.3 6.2L15.5 7.5L12.3 8.8L11 12L9.7 8.8L6.5 7.5L9.7 6.2L11 3Z"
              fill="#F3AA2C"
            />
          </g>
        )}
      </svg>
      <span
        className={`font-display tracking-tight font-extrabold leading-none ${
          isLg ? 'text-4xl' : 'text-2xl'
        }`}
      >
        <span style={{ color: 'var(--up-maroon)' }}>UP</span>
        <span style={{ color: 'var(--up-green)' }}>grade</span>
      </span>
    </span>
  );
}
