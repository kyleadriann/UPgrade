interface SnowflakeSpec {
  left: string;
  size: number;
  dur: string;
  delay: string;
  drift: string;
  glyph: string;
}

const SNOWFLAKES: SnowflakeSpec[] = [
  { left: '4%', size: 12, dur: '13s', delay: '-2s', drift: '22px', glyph: '❄' },
  { left: '9%', size: 9, dur: '16s', delay: '-7s', drift: '-18px', glyph: '✦' },
  { left: '15%', size: 13, dur: '11s', delay: '-4s', drift: '26px', glyph: '❄' },
  { left: '21%', size: 10, dur: '15s', delay: '-11s', drift: '-16px', glyph: '•' },
  { left: '27%', size: 11, dur: '14s', delay: '-1s', drift: '18px', glyph: '✦' },
  { left: '33%', size: 14, dur: '12.5s', delay: '-6s', drift: '-24px', glyph: '❄' },
  { left: '39%', size: 9, dur: '17s', delay: '-9s', drift: '15px', glyph: '•' },
  { left: '45%', size: 12, dur: '13.5s', delay: '-3s', drift: '-20px', glyph: '❄' },
  { left: '51%', size: 10, dur: '15.5s', delay: '-8s', drift: '24px', glyph: '✦' },
  { left: '57%', size: 13, dur: '11.5s', delay: '-12s', drift: '-18px', glyph: '❄' },
  { left: '63%', size: 9, dur: '16.5s', delay: '-5s', drift: '16px', glyph: '•' },
  { left: '69%', size: 12, dur: '14.5s', delay: '-10s', drift: '-22px', glyph: '✦' },
  { left: '75%', size: 11, dur: '12s', delay: '-2.5s', drift: '20px', glyph: '❄' },
  { left: '81%', size: 10, dur: '15s', delay: '-6.5s', drift: '-15px', glyph: '•' },
  { left: '87%', size: 13, dur: '13s', delay: '-9.5s', drift: '25px', glyph: '❄' },
  { left: '93%', size: 10, dur: '16s', delay: '-4.5s', drift: '-19px', glyph: '✦' },
  { left: '12%', size: 8, dur: '18s', delay: '-13s', drift: '14px', glyph: '•' },
  { left: '48%', size: 11, dur: '14s', delay: '-14s', drift: '-17px', glyph: '❄' },
  { left: '72%', size: 8, dur: '17.5s', delay: '-1s', drift: '18px', glyph: '•' },
  { left: '97%', size: 11, dur: '13.5s', delay: '-7.5s', drift: '-21px', glyph: '❄' },
];

export function PaskoSnowfall() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      aria-hidden="true"
    >
      {SNOWFLAKES.map((f, i) => (
        <span
          key={i}
          className="pasko-snowflake"
          style={
            {
              left: f.left,
              fontSize: `${f.size}px`,
              '--snow-dur': f.dur,
              '--snow-delay': f.delay,
              '--snow-drift': f.drift,
            } as React.CSSProperties
          }
        >
          {f.glyph}
        </span>
      ))}
    </div>
  );
}
