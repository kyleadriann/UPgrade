import { useEffect, useRef, useState } from 'react';

interface FebFairBuntingProps {
  pennantCount?: number;
  onSparkle?: () => void;
}

const PENNANT_PALETTE = [
  { color: '#FB7185', glow: 'rgba(251, 113, 133, 0.85)' }, // Warm Rose
  { color: '#F3AA2C', glow: 'rgba(243, 170, 44, 0.85)' },  // Festival Gold
  { color: '#9f1239', glow: 'rgba(225, 29, 72, 0.8)' },    // Deep Maroon-Crimson
  { color: '#34d399', glow: 'rgba(52, 211, 153, 0.8)' },   // UP Emerald Spark
  { color: '#fde68a', glow: 'rgba(253, 230, 138, 0.88)' }, // Stage Glow Ivory-Gold
];

export function FebFairBunting({
  pennantCount = 14,
  onSparkle,
}: FebFairBuntingProps) {
  const [sparklingAt, setSparklingAt] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handlePennantClick = (idx: number) => {
    setSparklingAt(idx);
    onSparkle?.();
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSparklingAt(null), 580);
  };

  return (
    <div
      className="relative flex h-4 w-full items-start justify-between overflow-hidden px-3 pt-0.5 select-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(1, 68, 33, 0.96) 0%, rgba(22, 16, 34, 0.98) 100%)',
        borderBottom: '1px solid rgba(251, 113, 133, 0.25)',
      }}
    >
      {/* Hanging festival string cord */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[2px] h-px"
        style={{ backgroundColor: 'rgba(253, 230, 138, 0.32)' }}
        aria-hidden="true"
      />
      {Array.from({ length: pennantCount }, (_, idx) => {
        const piece = PENNANT_PALETTE[idx % PENNANT_PALETTE.length];
        const isSparkle =
          sparklingAt !== null && Math.abs(idx - sparklingAt) <= 2;
        const isLantern = idx % 3 === 1;

        return (
          <button
            key={idx}
            type="button"
            onClick={() => handlePennantClick(idx)}
            aria-label={isLantern ? 'Spark night fair lantern' : 'Spark festival bunting pennant'}
            title="Click to spark"
            className={`febfair-flag relative z-10 flex h-3 w-3 shrink-0 cursor-pointer items-start justify-center ${
              isSparkle ? 'febfair-flag-spark' : ''
            }`}
            style={
              {
                '--flag-dur': `${2.0 + (idx % 4) * 0.35}s`,
                '--flag-delay': `${(idx % 5) * 0.22}s`,
              } as React.CSSProperties
            }
          >
            {isLantern ? (
              <span
                className="mt-0.5 h-2 w-2 rounded-full"
                style={{
                  backgroundColor: piece.color,
                  boxShadow: isSparkle
                    ? `0 0 10px 3px ${piece.glow}`
                    : `0 0 6px 1px ${piece.glow}`,
                }}
              />
            ) : (
              <svg
                width="10"
                height="11"
                viewBox="0 0 10 11"
                fill="none"
                aria-hidden="true"
                style={{
                  filter: isSparkle
                    ? `drop-shadow(0 0 5px ${piece.glow})`
                    : `drop-shadow(0 1px 2px rgba(0,0,0,0.45))`,
                }}
              >
                <polygon points="0.5,0 9.5,0 5,10" fill={piece.color} />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
