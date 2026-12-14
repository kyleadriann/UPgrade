import { Heart, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface CelebrationBurstProps {
  burstKey: number;
  message?: string | null;
  variant?: 'default' | 'tribute' | 'febfair';
}

type ToastPhase = 'idle' | 'entering' | 'exiting';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  swayPhase: number;
  swayFreq: number;
  size: number;
  color: string;
  kind: 'confetti' | 'sunflower' | 'heart';
  life: number;
  maxLife: number;
}

const CONFETTI_COLORS = ['#7B1113', '#014421', '#F3AA2C', '#ffffff', '#B43C25'];
const FEBFAIR_COLORS = ['#7B1113', '#FB7185', '#F43F5E', '#F3AA2C', '#014421', '#fde68a'];

function drawHeart(ctx: CanvasRenderingContext2D, size: number, color: string) {
  const s = size * 0.65;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.4);
  ctx.bezierCurveTo(-s * 1.15, -s * 0.35, -s * 0.55, -s * 1.2, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.55, -s * 1.2, s * 1.15, -s * 0.35, 0, s * 0.4);
  ctx.fill();
}

function drawSunflower(ctx: CanvasRenderingContext2D, size: number) {
  const petals = 8;
  ctx.fillStyle = '#F3AA2C';
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / petals);
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.58, size * 0.24, size * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#4B2810';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

export function CelebrationBurst({
  burstKey,
  message,
  variant = 'default',
}: CelebrationBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const exitTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const [phase, setPhase] = useState<ToastPhase>('idle');

  const handleDismiss = () => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setPhase('exiting');
    hideTimerRef.current = window.setTimeout(() => {
      setPhase('idle');
    }, 450);
  };

  useEffect(() => {
    if (burstKey <= 0) return;

    setPhase('entering');
    const isTribute = variant === 'tribute';
    const holdMs = isTribute ? 8200 : 3100;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let rafId = 0;

    const fireTimer = window.setTimeout(() => {
      if (prefersReduced) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const pillRect = pillRef.current?.getBoundingClientRect();
      const baseLeft = pillRect ? pillRect.left + pillRect.width * 0.15 : w * 0.5 - 80;
      const spawnWidth = pillRect ? Math.max(40, pillRect.width * 0.7) : 160;
      const originY = pillRect ? pillRect.top + 2 : h - 68;

      const gravity = 0.34;
      const isFebFair = variant === 'febfair';
      const palette = isFebFair ? FEBFAIR_COLORS : CONFETTI_COLORS;
      const particleCount = isTribute ? 96 : 84;
      const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => {
        // Fan upward between roughly -128deg and -52deg centered at -90deg (straight up)
        const spreadAngle = -Math.PI / 2 + (Math.random() - 0.5) * 0.92;
        const targetRise = Math.max(180, h * (0.56 + Math.random() * 0.16));
        const speed = Math.sqrt(2 * gravity * targetRise);
        const kind: Particle['kind'] = isFebFair
          ? i % 9 === 0
            ? 'sunflower'
            : i % 5 === 0
              ? 'heart'
              : 'confetti'
          : i % 6 === 0
            ? 'sunflower'
            : 'confetti';
        return {
          x: baseLeft + Math.random() * spawnWidth,
          y: originY,
          vx: Math.cos(spreadAngle) * speed,
          vy: Math.sin(spreadAngle) * speed,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          swayPhase: Math.random() * Math.PI * 2,
          swayFreq: 0.08 + Math.random() * 0.07,
          size:
            kind === 'sunflower' || kind === 'heart'
              ? 10 + Math.random() * 4
              : 6 + Math.random() * 5.5,
          color: palette[i % palette.length],
          kind,
          life: 0,
          maxLife: 135 + Math.random() * 45,
        };
      });

      const tick = () => {
        ctx.clearRect(0, 0, w, h);
        let alive = false;

        for (const p of particles) {
          p.life += 1;
          if (p.life >= p.maxLife) continue;
          alive = true;

          p.vy += gravity;
          p.vx *= 0.992;
          // Gentle horizontal flutter once falling
          const flutter =
            p.vy > 0 ? Math.sin(p.swayPhase + p.life * p.swayFreq) * 0.65 : 0;
          p.x += p.vx + flutter;
          p.y += p.vy;
          p.rot += p.vRot;

          const alpha = Math.max(
            0,
            1 - Math.max(0, p.life - p.maxLife * 0.68) / (p.maxLife * 0.32)
          );
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          if (p.kind === 'sunflower') {
            drawSunflower(ctx, p.size);
          } else if (p.kind === 'heart') {
            drawHeart(ctx, p.size, p.color);
          } else {
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.58);
          }
          ctx.restore();
        }

        if (alive) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, w, h);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    }, 300);

    exitTimerRef.current = window.setTimeout(() => {
      setPhase('exiting');
    }, holdMs);

    hideTimerRef.current = window.setTimeout(() => {
      setPhase('idle');
    }, holdMs + 450);

    return () => {
      window.clearTimeout(fireTimer);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      window.cancelAnimationFrame(rafId);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
  }, [burstKey, variant]);

  const isTribute = variant === 'tribute';
  const isFebFair = variant === 'febfair';

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
        aria-hidden="true"
      />
      {burstKey > 0 && phase !== 'idle' && message && (
        isTribute ? (
          <div
            key={burstKey}
            ref={pillRef}
            role="status"
            aria-live="polite"
            className={`up-droplet-toast up-droplet-toast-tribute flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-2xl ${
              phase === 'exiting' ? 'up-droplet-exit' : 'up-droplet-enter'
            }`}
            style={{
              backgroundColor: 'var(--up-maroon-solid)',
              borderColor: '#F3AA2C',
              boxShadow:
                '0 14px 32px -6px rgba(123, 17, 19, 0.55), 0 0 0 1px rgba(243, 170, 44, 0.35)',
            }}
          >
            <Heart className="h-4 w-4 shrink-0 fill-[#F3AA2C] text-[#F3AA2C]" />
            <span className="leading-snug">{message}</span>
            <button
              type="button"
              onClick={handleDismiss}
              className="ml-1 shrink-0 rounded-lg p-1 text-white/75 transition-colors hover:bg-white/15 hover:text-white"
              aria-label="Dismiss note"
              title="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div
            key={burstKey}
            ref={pillRef}
            role="status"
            aria-live="polite"
            className={`up-droplet-toast rounded-full border px-4 py-2 text-xs font-bold text-white shadow-lg ${
              phase === 'exiting' ? 'up-droplet-exit' : 'up-droplet-enter'
            }`}
            style={
              isFebFair
                ? {
                    background:
                      'linear-gradient(90deg, #7B1113 0%, #9f1239 100%)',
                    borderColor: '#FB7185',
                  }
                : {
                    backgroundColor: 'var(--up-green-solid)',
                    borderColor: '#F3AA2C',
                  }
            }
          >
            {message}
          </div>
        )
      )}
    </>
  );
}
