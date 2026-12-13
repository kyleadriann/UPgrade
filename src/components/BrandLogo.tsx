interface BrandLogoProps {
  size?: 'sm' | 'lg';
  paskoEnabled?: boolean;
  onCrestClick?: () => void;
}

export function BrandLogo({
  size = 'sm',
  paskoEnabled = false,
  onCrestClick,
}: BrandLogoProps) {
  const isLg = size === 'lg';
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
        {paskoEnabled && (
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
