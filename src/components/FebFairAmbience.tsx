interface SparkleSpec {
  left: string;
  size: number;
  dur: string;
  delay: string;
  drift: string;
  glyph: string;
  tone: 'rose' | 'gold';
}

const SPARKLES: SparkleSpec[] = [
  { left: '5%', size: 11, dur: '14s', delay: '-2s', drift: '18px', glyph: '✦', tone: 'gold' },
  { left: '11%', size: 10, dur: '17s', delay: '-7s', drift: '-14px', glyph: '♥', tone: 'rose' },
  { left: '17%', size: 12, dur: '13s', delay: '-4s', drift: '22px', glyph: '♪', tone: 'gold' },
  { left: '23%', size: 9, dur: '16s', delay: '-11s', drift: '-16px', glyph: '•', tone: 'rose' },
  { left: '29%', size: 11, dur: '15s', delay: '-1s', drift: '16px', glyph: '✦', tone: 'rose' },
  { left: '35%', size: 12, dur: '13.5s', delay: '-6s', drift: '-20px', glyph: '♥', tone: 'rose' },
  { left: '41%', size: 9, dur: '18s', delay: '-9s', drift: '14px', glyph: '•', tone: 'gold' },
  { left: '47%', size: 11, dur: '14.5s', delay: '-3s', drift: '-18px', glyph: '✦', tone: 'gold' },
  { left: '53%', size: 10, dur: '16.5s', delay: '-8s', drift: '20px', glyph: '♥', tone: 'rose' },
  { left: '59%', size: 12, dur: '13s', delay: '-12s', drift: '-16px', glyph: '♪', tone: 'gold' },
  { left: '65%', size: 9, dur: '17.5s', delay: '-5s', drift: '14px', glyph: '•', tone: 'rose' },
  { left: '71%', size: 11, dur: '15s', delay: '-10s', drift: '-20px', glyph: '✦', tone: 'rose' },
  { left: '77%', size: 11, dur: '14s', delay: '-2.5s', drift: '18px', glyph: '♥', tone: 'rose' },
  { left: '83%', size: 9, dur: '16s', delay: '-6.5s', drift: '-14px', glyph: '•', tone: 'gold' },
  { left: '89%', size: 12, dur: '13.5s', delay: '-9.5s', drift: '22px', glyph: '✦', tone: 'gold' },
  { left: '94%', size: 10, dur: '17s', delay: '-4.5s', drift: '-17px', glyph: '♥', tone: 'rose' },
  { left: '14%', size: 8, dur: '19s', delay: '-13s', drift: '12px', glyph: '•', tone: 'gold' },
  { left: '62%', size: 10, dur: '15.5s', delay: '-14s', drift: '-15px', glyph: '✦', tone: 'gold' },
];

export function FebFairAmbience() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      aria-hidden="true"
    >
      {SPARKLES.map((s, i) => (
        <span
          key={i}
          className="febfair-sparkle"
          style={
            {
              left: s.left,
              fontSize: `${s.size}px`,
              color:
                s.tone === 'gold'
                  ? 'light-dark(rgba(180, 120, 12, 0.34), rgba(243, 170, 44, 0.56))'
                  : undefined,
              '--febfair-dur': s.dur,
              '--febfair-delay': s.delay,
              '--febfair-drift': s.drift,
            } as React.CSSProperties
          }
        >
          {s.glyph}
        </span>
      ))}
    </div>
  );
}
