import { Check, Copy, Download, Eye, EyeOff, Share2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { TranscriptState, TranscriptSummary } from '../engine/types';
import {
  formatGwa,
  getAcademicStanding,
  getIskolarQuip,
} from '../engine/upRules';
import { useDialogModal } from '../hooks/useDialogModal';

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: TranscriptState;
  summary: TranscriptSummary;
  isDecember: boolean;
  defaultPasko: boolean;
}

type CardFormat = 'story' | 'square';
type CardTheme = 'light' | 'dark' | 'pasko';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawSunflower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#F3AA2C';
  for (let i = 0; i < 10; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 10);
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.68, radius * 0.2, radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#4B2810';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function ShareCardModal({
  isOpen,
  onClose,
  state,
  summary,
  isDecember,
  defaultPasko,
}: ShareCardModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useDialogModal(dialogRef, isOpen, onClose);

  const [format, setFormat] = useState<CardFormat>('square');
  const [theme, setTheme] = useState<CardTheme>(
    isDecember && defaultPasko ? 'pasko' : 'light'
  );
  const [programLine, setProgramLine] = useState('University of the Philippines');
  const [hideSemesters, setHideSemesters] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTheme(isDecember && defaultPasko ? 'pasko' : 'light');
      setStatusMsg(null);
    }
  }, [isOpen, isDecember, defaultPasko]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1080;
    const height = format === 'story' ? 1920 : 1080;
    canvas.width = width;
    canvas.height = height;

    const isDark = theme === 'dark' || theme === 'pasko';
    const bgCanvas =
      theme === 'pasko' ? '#0e1913' : theme === 'dark' ? '#121316' : '#FAF9F7';
    const cardBg =
      theme === 'pasko' ? '#16241c' : theme === 'dark' ? '#1b1d22' : '#ffffff';
    const cardMuted =
      theme === 'pasko' ? '#1e3026' : theme === 'dark' ? '#23262d' : '#f4f2ee';
    const textPrimary = isDark ? '#f3f1ed' : '#111111';
    const textSecondary = isDark ? '#b5b2ab' : '#4a4742';
    const borderCol = isDark ? 'rgba(255,255,255,0.14)' : '#e3dfd8';

    ctx.fillStyle = bgCanvas;
    ctx.fillRect(0, 0, width, height);

    if (theme === 'pasko') {
      // Soft snowfall dots on Pasko card background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 193) % 980) + 50;
        const sy = ((i * 271) % (height - 100)) + 50;
        const sr = (i % 3) + 2;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const padX = 76;
    const padY = format === 'story' ? 170 : 72;
    const cardW = width - padX * 2;
    const cardH = height - padY * 2;

    // Outer card surface
    ctx.save();
    drawRoundedRect(ctx, padX, padY, cardW, cardH, 34);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme === 'pasko' ? 'rgba(243, 170, 44, 0.45)' : borderCol;
    ctx.stroke();
    ctx.clip();

    // Top UP Green UPLB AMIS Header Bar
    const barH = 148;
    ctx.fillStyle = '#014421';
    ctx.fillRect(padX, padY, cardW, barH);

    // Subtle UP Maroon bottom accent rule inside header (or Pasko bulbs)
    if (theme === 'pasko') {
      const bulbColors = ['#F3AA2C', '#ef4444', '#fff7d6', '#4ade80'];
      const bulbCount = 16;
      for (let i = 0; i < bulbCount; i++) {
        const bx = padX + 46 + (i * (cardW - 92)) / (bulbCount - 1);
        const by = padY + barH - 4;
        ctx.fillStyle = bulbColors[i % bulbColors.length];
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#7B1113';
      ctx.fillRect(padX, padY + barH - 6, cardW, 6);
    }

    // UPgrade wordmark on header (inside light ivory pill for crystal contrast)
    drawRoundedRect(ctx, padX + 44, padY + 38, 224, 68, 16);
    ctx.fillStyle = '#FAF9F7';
    ctx.fill();

    ctx.font = 'bold 42px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7B1113';
    ctx.fillText('UP', padX + 74, padY + 74);
    const upWidth = ctx.measureText('UP').width;
    ctx.fillStyle = '#014421';
    ctx.fillText('grade', padX + 74 + upWidth, padY + 74);

    // Right side of UP Green header
    ctx.font = 'bold 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#F3AA2C';
    ctx.textAlign = 'right';
    ctx.fillText(
      theme === 'pasko' ? 'MALIGAYANG PASKO!' : 'ACADEMIC SUMMARY',
      padX + cardW - 44,
      padY + 60
    );
    ctx.font = '22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(programLine.trim() || 'University of the Philippines', padX + cardW - 44, padY + 96);
    ctx.textAlign = 'left';

    const { active } = summary;
    const standing = active.latinHonor ?? getAcademicStanding(active.cwag);
    const totalTarget = Math.max(1, state.totalCurriculumUnits);
    const pct = Math.min(100, Math.round((active.cwagUnits / totalTarget) * 100));
    const quip = getIskolarQuip(active.cwag, pct);

    let cursorY = padY + barH + (format === 'story' ? 110 : 62);

    // Label: Cumulative CWAG
    ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = textSecondary;
    ctx.fillText(
      state.whatIfEnabled ? 'PROJECTED CUMULATIVE CWAG' : 'CUMULATIVE WEIGHTED AVERAGE GRADE',
      padX + 52,
      cursorY
    );
    cursorY += format === 'story' ? 96 : 82;

    // Big CWAG number
    ctx.font = 'bold 124px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = textPrimary;
    ctx.fillText(formatGwa(active.cwag), padX + 48, cursorY);

    // Standing Badge Pill + Quip
    cursorY += format === 'story' ? 105 : 88;
    const badgeLabel = standing ?? 'No Grades Yet';
    let pillBg = '#132E54';
    let pillText = '#ffffff';
    if (standing === 'University Scholar' || standing === 'Summa Cum Laude') {
      pillBg = '#F3AA2C';
      pillText = '#000000';
    } else if (standing === 'College Scholar' || standing === 'Magna Cum Laude') {
      pillBg = '#7B1113';
      pillText = '#ffffff';
    } else if (standing === 'Honor Roll' || standing === 'Cum Laude') {
      pillBg = '#014421';
      pillText = '#ffffff';
    }

    ctx.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
    const badgeW = ctx.measureText(badgeLabel).width + 56;
    drawRoundedRect(ctx, padX + 52, cursorY - 26, badgeW, 56, 14);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.fillStyle = pillText;
    ctx.fillText(badgeLabel, padX + 80, cursorY + 3);

    // Quip badge next to standing pill
    ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
    const quipW = ctx.measureText(quip).width + 40;
    drawRoundedRect(ctx, padX + 52 + badgeW + 18, cursorY - 22, quipW, 48, 12);
    ctx.fillStyle = isDark ? 'rgba(123, 17, 19, 0.35)' : '#f8ecec';
    ctx.fill();
    ctx.fillStyle = isDark ? '#e66a6c' : '#7B1113';
    ctx.fillText(quip, padX + 52 + badgeW + 38, cursorY + 3);

    // Sablay Progress Box
    cursorY += format === 'story' ? 115 : 84;
    const boxW = cardW - 104;
    const boxH = 152;
    drawRoundedRect(ctx, padX + 52, cursorY, boxW, boxH, 22);
    ctx.fillStyle = cardMuted;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = borderCol;
    ctx.stroke();

    drawSunflower(ctx, padX + 92, cursorY + 46, 20);
    ctx.font = 'bold 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = textPrimary;
    ctx.fillText('Sablay Degree Progress', padX + 126, cursorY + 48);

    ctx.textAlign = 'right';
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.fillText(
      `${active.cwagUnits}/${Math.max(active.cwagUnits, totalTarget)}u (${pct}%)`,
      padX + cardW - 84,
      cursorY + 48
    );
    ctx.textAlign = 'left';

    // Sablay bar
    const trackX = padX + 84;
    const trackY = cursorY + 86;
    const trackW = boxW - 64;
    const trackH = 30;
    drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 15);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.stroke();

    const fillW = Math.max(pct > 0 ? 32 : 0, (trackW * pct) / 100);
    if (fillW > 0) {
      ctx.save();
      drawRoundedRect(ctx, trackX, trackY, fillW, trackH, 15);
      ctx.clip();
      const grad = ctx.createLinearGradient(trackX, trackY, trackX + trackW, trackY);
      grad.addColorStop(0, '#7B1113');
      grad.addColorStop(0.5, '#F3AA2C');
      grad.addColorStop(1, '#014421');
      ctx.fillStyle = grad;
      ctx.fillRect(trackX, trackY, fillW, trackH);
      ctx.restore();
    }

    cursorY += boxH + 42;

    // Optional semester GWA summary grid (when privacy toggle is OFF)
    const semRows = summary.orderedSemesters
      .map((s) => ({
        sem: s,
        sum: summary.semesterSummaries[s.id],
      }))
      .filter((item) => item.sum && item.sum.gwa !== null);

    if (!hideSemesters && semRows.length > 0) {
      ctx.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = textSecondary;
      ctx.fillText('SEMESTRAL GWA SUMMARY', padX + 52, cursorY);
      cursorY += 32;

      const maxChips = format === 'story' ? 8 : 4;
      const shown = semRows.slice(0, maxChips);
      const cols = 2;
      const gap = 18;
      const chipW = (boxW - gap) / cols;
      const chipH = 74;

      shown.forEach((item, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = padX + 52 + col * (chipW + gap);
        const cy = cursorY + row * (chipH + 14);
        drawRoundedRect(ctx, cx, cy, chipW, chipH, 14);
        ctx.fillStyle = cardMuted;
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.stroke();

        ctx.font = 'bold 21px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = textSecondary;
        ctx.fillText(
          `${item.sem.academicYear} · ${item.sem.term}`,
          cx + 20,
          cy + 27
        );
        ctx.font = 'bold 26px "JetBrains Mono", monospace';
        ctx.fillStyle = textPrimary;
        ctx.fillText(formatGwa(item.sum.gwa), cx + 20, cy + 54);
      });
    } else {
      // Minimal stat strip when hiding semester breakdown
      const stats = [
        { label: 'CWAG Units', value: `${active.cwagUnits}u` },
        { label: 'Non-GWA', value: `${active.nonGwaUnitsEarned}u` },
        {
          label: active.nextHonor ? `Gap to ${active.nextHonor.tier}` : 'Honor Status',
          value: active.nextHonor ? active.nextHonor.gap.toFixed(4) : 'Summa Range',
        },
      ];
      const gap = 18;
      const statW = (boxW - gap * 2) / 3;
      stats.forEach((st, i) => {
        const sx = padX + 52 + i * (statW + gap);
        drawRoundedRect(ctx, sx, cursorY, statW, 114, 18);
        ctx.fillStyle = cardMuted;
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.stroke();

        ctx.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = textSecondary;
        ctx.fillText(st.label, sx + 22, cursorY + 38);
        ctx.font = 'bold 30px "JetBrains Mono", monospace';
        ctx.fillStyle = textPrimary;
        ctx.fillText(st.value, sx + 22, cursorY + 78);
      });
    }

    // Bottom footer strip inside card
    const footerY = padY + cardH - 52;
    ctx.font = '20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = textSecondary;
    ctx.fillText('UP Code Art. 381–383 · Computed locally in UPgrade', padX + 52, footerY);
    ctx.textAlign = 'right';
    ctx.fillStyle = isDark ? '#3eb874' : '#014421';
    ctx.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Padayon, Iskolar!', padX + cardW - 52, footerY);
    ctx.textAlign = 'left';

    ctx.restore();
  }, [isOpen, format, theme, programLine, hideSemesters, state, summary]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `upgrade-standing-${format}.png`;
    a.click();
    setStatusMsg('Saved PNG card to downloads.');
  };

  const handleCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob || !navigator.clipboard?.write) {
        setStatusMsg('Clipboard image copy unavailable here — use Download PNG.');
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setStatusMsg('Copied card image to clipboard.');
    } catch {
      setStatusMsg('Clipboard permission blocked — use Download PNG instead.');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="share-card-title"
      className="modal-card"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-3.5 text-white"
        style={{ backgroundColor: 'var(--up-green-solid)' }}
      >
        <div className="flex items-center gap-2">
          <Share2 className="h-4 w-4" style={{ color: '#F3AA2C' }} aria-hidden="true" />
          <div>
            <h1 id="share-card-title" className="font-display text-lg font-bold tracking-tight">
              Shareable UP Standing Card
            </h1>
            <p className="text-[11px] text-white/80">
              Export a clean PNG for IG Stories or Discord
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close share card modal"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border text-white hover:bg-white/15"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
            borderColor: 'rgba(255, 255, 255, 0.25)',
          }}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="custom-scroll flex-1 overflow-y-auto p-5 text-sm">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Controls */}
          <div className="space-y-4 md:col-span-5">
            <div>
              <span className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Card Format
              </span>
              <div className="flex gap-2">
                {(
                  [
                    { key: 'square', label: 'Square (1:1)' },
                    { key: 'story', label: 'Story (9:16)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setFormat(opt.key)}
                    className="flex-1 cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                    style={
                      format === opt.key
                        ? {
                            backgroundColor: 'var(--up-maroon-solid)',
                            borderColor: 'var(--up-maroon-solid)',
                            color: '#ffffff',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface-muted)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Card Style
              </span>
              <div className={`grid gap-1.5 ${isDecember ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {(isDecember
                  ? ([
                      { key: 'light', label: 'UP Classic' },
                      { key: 'dark', label: 'UP Dark' },
                      { key: 'pasko', label: 'Pasko' },
                    ] as const)
                  : ([
                      { key: 'light', label: 'UP Classic' },
                      { key: 'dark', label: 'UP Dark' },
                    ] as const)
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setTheme(opt.key)}
                    className="cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors"
                    style={
                      theme === opt.key
                        ? {
                            backgroundColor: 'var(--up-green-solid)',
                            borderColor: 'var(--up-green-solid)',
                            color: '#ffffff',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface-muted)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="share-program-input"
                className="mb-1 block text-xs font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Degree / Campus Subtitle
              </label>
              <input
                id="share-program-input"
                type="text"
                value={programLine}
                maxLength={48}
                onChange={(e) => setProgramLine(e.target.value)}
                placeholder="e.g. BS Computer Science · UPLB"
                className="w-full rounded-lg border px-3 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setHideSemesters((v) => !v)}
              aria-pressed={hideSemesters}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <span className="flex items-center gap-2 font-semibold">
                {hideSemesters ? (
                  <EyeOff className="h-3.5 w-3.5" style={{ color: 'var(--up-maroon)' }} aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" style={{ color: 'var(--up-green)' }} aria-hidden="true" />
                )}
                <span>Hide semester breakdown</span>
              </span>
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                style={{
                  backgroundColor: hideSemesters ? 'var(--up-maroon-soft)' : 'var(--up-green-soft)',
                  color: hideSemesters ? 'var(--up-maroon)' : 'var(--up-green)',
                }}
              >
                {hideSemesters ? 'Private' : 'Shown'}
              </span>
            </button>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--up-maroon-solid)' }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {statusMsg?.includes('Copied') ? (
                  <Check className="h-3.5 w-3.5" style={{ color: 'var(--up-green)' }} aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Copy</span>
              </button>
            </div>

            {statusMsg && (
              <p className="text-[11px] font-medium" style={{ color: 'var(--up-green)' }}>
                {statusMsg}
              </p>
            )}
          </div>

          {/* Live Canvas Preview */}
          <div className="flex items-center justify-center rounded-xl border p-3 md:col-span-7" style={{ backgroundColor: 'var(--bg-surface-muted)', borderColor: 'var(--border-subtle)' }}>
            <canvas
              ref={canvasRef}
              className="max-h-[380px] w-auto max-w-full rounded-xl shadow-md"
              aria-label="Preview of generated UP Standing Card"
            />
          </div>
        </div>
      </div>
    </dialog>
  );
}
