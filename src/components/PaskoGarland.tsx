import { useEffect, useRef, useState } from 'react';

interface PaskoGarlandProps {
  bulbCount?: number;
  onSparkle?: () => void;
}

const BULB_PALETTE = [
  { color: '#F3AA2C', glow: 'rgba(243, 170, 44, 0.85)' }, // UP Yellow
  { color: '#ef4444', glow: 'rgba(239, 68, 68, 0.85)' }, // Festive Maroon-Red
  { color: '#fff7d6', glow: 'rgba(255, 247, 214, 0.9)' }, // Warm Ivory
  { color: '#4ade80', glow: 'rgba(74, 222, 128, 0.85)' }, // Festive Emerald
];

export function PaskoGarland({ bulbCount = 14, onSparkle }: PaskoGarlandProps) {
  const [sparklingAt, setSparklingAt] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleBulbClick = (idx: number) => {
    setSparklingAt(idx);
    onSparkle?.();
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSparklingAt(null), 580);
  };

  return (
    <div
      className="relative flex h-3.5 w-full items-center justify-between overflow-hidden px-3 select-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(1, 68, 33, 0.96) 0%, rgba(1, 52, 26, 0.98) 100%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.14)',
      }}
    >
      {/* Subtle festive wire */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[2px] h-px"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
        aria-hidden="true"
      />
      {Array.from({ length: bulbCount }, (_, idx) => {
        const bulb = BULB_PALETTE[idx % BULB_PALETTE.length];
        const isSparkle =
          sparklingAt !== null && Math.abs(idx - sparklingAt) <= 2;

        return (
          <button
            key={idx}
            type="button"
            onClick={() => handleBulbClick(idx)}
            aria-label="Sparkle holiday bulb"
            title="Click to sparkle"
            className={`pasko-bulb relative z-10 h-2 w-2 cursor-pointer rounded-full transition-transform ${
              isSparkle ? 'pasko-bulb-sparkle' : ''
            }`}
            style={
              {
                backgroundColor: bulb.color,
                boxShadow: isSparkle
                  ? `0 0 10px 3px ${bulb.glow}`
                  : `0 0 6px 1px ${bulb.glow}`,
                '--bulb-dur': `${1.8 + (idx % 4) * 0.35}s`,
                '--bulb-delay': `${(idx % 5) * 0.28}s`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
