import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type ActiveSeason, FEB_FAIR_CONFIG } from '../config/seasonalConfig';
import type { Semester, TranscriptState, TranscriptSummary } from '../engine/types';
import {
  COURSE_TYPES,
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
  availableSeason: ActiveSeason;
  defaultSeasonActive: boolean;
}

type CardMode = 'overall' | 'semester';
type CardFormat = 'story' | 'square';
type CardTheme = 'light' | 'dark' | 'pasko' | 'febfair';

function getDefaultCardTheme(
  availableSeason: ActiveSeason,
  defaultSeasonActive: boolean
): CardTheme {
  if (!defaultSeasonActive) return 'light';
  if (availableSeason === 'pasko') return 'pasko';
  if (availableSeason === 'febfair') return 'febfair';
  return 'light';
}

interface CardSections {
  showGrade: boolean;
  showStanding: boolean;
  showSablay: boolean;
  showStats: boolean;
  showBreakdown: boolean;
}

const DEFAULT_SECTIONS: CardSections = {
  showGrade: true,
  showStanding: true,
  showSablay: true,
  showStats: true,
  showBreakdown: true,
};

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

function getStandingColors(tier: string | null): { bg: string; text: string } {
  switch (tier) {
    case 'University Scholar':
    case 'Summa Cum Laude':
      return { bg: '#F3AA2C', text: '#000000' };
    case 'College Scholar':
    case 'Magna Cum Laude':
      return { bg: '#7B1113', text: '#ffffff' };
    case 'Honor Roll':
    case 'Cum Laude':
      return { bg: '#014421', text: '#ffffff' };
    case 'Needs Improvement':
      return { bg: '#fef6e6', text: '#9b4d08' };
    case 'Good Standing':
    default:
      return { bg: '#132E54', text: '#ffffff' };
  }
}

/**
 * Draws text clamped within `maxWidth` by scaling down font size first
 * and gracefully truncating with ellipsis only if needed.
 */
function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  buildFont: (sizePx: number) => string,
  baseSize: number,
  minSize: number
) {
  let size = baseSize;
  ctx.font = buildFont(size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = buildFont(size);
  }
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  ctx.fillText(`${clipped}…`, x, y);
}

/**
 * Draws a symmetric geometric Sablay-inspired Maroon, Gold, and UP Green accent strip.
 */
function drawSablayRibbon(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  width: number,
  height: number
) {
  const bands = [
    { ratio: 0.38, color: '#7B1113' },
    { ratio: 0.24, color: '#F3AA2C' },
    { ratio: 0.38, color: '#014421' },
  ];
  ctx.save();
  drawRoundedRect(ctx, centerX - width / 2, y, width, height, height / 2);
  ctx.clip();
  let curX = centerX - width / 2;
  bands.forEach((b) => {
    const bw = width * b.ratio;
    ctx.fillStyle = b.color;
    ctx.fillRect(curX, y, bw + 1, height);
    curX += bw;
  });
  ctx.restore();
}

/**
 * Renders atmospheric Poster Mode backdrop elements: UP ambient glow, privacy-safe
 * ghost watermark, woven Sablay framing lines, and optional Pasko bokeh sparkles.
 */
function drawPosterBackdrop(
  ctx: CanvasRenderingContext2D,
  opts: {
    padX: number;
    cardW: number;
    topY: number;
    bottomY: number;
    isStory: boolean;
    isDark: boolean;
    theme: CardTheme;
    borderCol: string;
    textSecondary: string;
    watermarkText: string;
    topTag: string;
  }
) {
  const {
    padX,
    cardW,
    topY,
    bottomY,
    isStory,
    isDark,
    theme,
    borderCol,
    textSecondary,
    watermarkText,
    topTag,
  } = opts;
  const centerX = padX + cardW / 2;
  const midY = topY + (bottomY - topY) * 0.46;

  ctx.save();

  // 1. Ambient UP radial spotlight glow
  const isFebFair = theme === 'febfair';
  const mainRadius = isStory ? 520 : 420;
  const emeraldGlow = ctx.createRadialGradient(
    centerX - 90,
    midY - 80,
    24,
    centerX - 90,
    midY - 80,
    mainRadius
  );
  emeraldGlow.addColorStop(
    0,
    isFebFair
      ? 'rgba(244, 63, 94, 0.24)'
      : isDark
        ? 'rgba(1, 68, 33, 0.38)'
        : 'rgba(1, 68, 33, 0.065)'
  );
  emeraldGlow.addColorStop(1, 'rgba(1, 68, 33, 0)');
  ctx.fillStyle = emeraldGlow;
  ctx.fillRect(padX, topY - 40, cardW, bottomY - topY + 80);

  const maroonGlow = ctx.createRadialGradient(
    centerX + 100,
    midY + 90,
    20,
    centerX + 100,
    midY + 90,
    mainRadius * 0.9
  );
  maroonGlow.addColorStop(
    0,
    isFebFair
      ? 'rgba(123, 17, 19, 0.34)'
      : isDark
        ? 'rgba(123, 17, 19, 0.30)'
        : 'rgba(123, 17, 19, 0.055)'
  );
  maroonGlow.addColorStop(1, 'rgba(123, 17, 19, 0)');
  ctx.fillStyle = maroonGlow;
  ctx.fillRect(padX, topY - 40, cardW, bottomY - topY + 80);

  const goldCore = ctx.createRadialGradient(
    centerX,
    midY,
    10,
    centerX,
    midY,
    isStory ? 280 : 220
  );
  goldCore.addColorStop(
    0,
    isFebFair
      ? 'rgba(243, 170, 44, 0.11)'
      : isDark
        ? 'rgba(243, 170, 44, 0.09)'
        : 'rgba(243, 170, 44, 0.075)'
  );
  goldCore.addColorStop(1, 'rgba(243, 170, 44, 0)');
  ctx.fillStyle = goldCore;
  ctx.fillRect(padX, topY - 40, cardW, bottomY - topY + 80);

  // 2. Soft Pasko / Feb Fair bokeh accents inside card margins
  if (theme === 'pasko' || isFebFair) {
    const orbs = isFebFair
      ? [
          { dx: -340, dy: -360, r: 46, c: 'rgba(251, 113, 133, 0.12)' },
          { dx: 350, dy: -290, r: 34, c: 'rgba(243, 170, 44, 0.11)' },
          { dx: -310, dy: 340, r: 54, c: 'rgba(225, 29, 72, 0.10)' },
          { dx: 330, dy: 310, r: 42, c: 'rgba(52, 211, 153, 0.08)' },
          { dx: 240, dy: -390, r: 22, c: 'rgba(253, 230, 138, 0.12)' },
          { dx: -250, dy: 420, r: 24, c: 'rgba(251, 113, 133, 0.11)' },
        ]
      : [
          { dx: -340, dy: -360, r: 46, c: 'rgba(243, 170, 44, 0.11)' },
          { dx: 350, dy: -290, r: 34, c: 'rgba(74, 222, 128, 0.09)' },
          { dx: -310, dy: 340, r: 54, c: 'rgba(239, 68, 68, 0.08)' },
          { dx: 330, dy: 310, r: 42, c: 'rgba(243, 170, 44, 0.10)' },
          { dx: 240, dy: -390, r: 22, c: 'rgba(255, 247, 214, 0.12)' },
          { dx: -250, dy: 420, r: 24, c: 'rgba(74, 222, 128, 0.10)' },
        ];
    orbs.forEach((o) => {
      ctx.fillStyle = o.c;
      ctx.beginPath();
      ctx.arc(centerX + o.dx, midY + o.dy, o.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 3. Giant low-opacity privacy-safe backdrop watermark
  if (watermarkText) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isDark
      ? 'rgba(255, 255, 255, 0.036)'
      : 'rgba(17, 17, 17, 0.035)';
    drawFittedText(
      ctx,
      watermarkText,
      centerX,
      midY,
      cardW - 80,
      (s) => `800 ${s}px "JetBrains Mono", "Plus Jakarta Sans", sans-serif`,
      isStory ? 240 : 190,
      64
    );
  }

  // 4. Top & bottom editorial framing lines + centered Sablay motif
  const ruleMargin = 56;
  const lineStartX = padX + ruleMargin;
  const lineEndX = padX + cardW - ruleMargin;

  ctx.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const tagText = topTag.toUpperCase();
  const tagW = Math.min(cardW - 200, ctx.measureText(tagText).width + 40);
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(lineStartX, topY);
  ctx.lineTo(centerX - tagW / 2, topY);
  ctx.moveTo(centerX + tagW / 2, topY);
  ctx.lineTo(lineEndX, topY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = textSecondary;
  drawFittedText(
    ctx,
    tagText,
    centerX,
    topY + 1,
    tagW - 12,
    (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
    20,
    13
  );

  // Bottom framing line with centered woven Sablay ribbon
  const ribbonW = 190;
  ctx.beginPath();
  ctx.moveTo(lineStartX, bottomY);
  ctx.lineTo(centerX - ribbonW / 2 - 18, bottomY);
  ctx.moveTo(centerX + ribbonW / 2 + 18, bottomY);
  ctx.lineTo(lineEndX, bottomY);
  ctx.stroke();
  drawSablayRibbon(ctx, centerX, bottomY - 3, ribbonW, 6);

  ctx.textAlign = 'left';
  ctx.restore();
}

export function ShareCardModal({
  isOpen,
  onClose,
  state,
  summary,
  availableSeason,
  defaultSeasonActive,
}: ShareCardModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useDialogModal(dialogRef, isOpen, onClose);

  const orderedSemesters = summary.orderedSemesters;
  const defaultSemId = useMemo(() => {
    const withGwa = [...orderedSemesters]
      .reverse()
      .find((s) => summary.semesterSummaries[s.id]?.gwa !== null);
    return withGwa?.id ?? orderedSemesters[orderedSemesters.length - 1]?.id ?? '';
  }, [orderedSemesters, summary.semesterSummaries]);

  const [cardMode, setCardMode] = useState<CardMode>('overall');
  const [selectedSemId, setSelectedSemId] = useState<string>('');
  const [format, setFormat] = useState<CardFormat>('story');
  const [theme, setTheme] = useState<CardTheme>(() =>
    getDefaultCardTheme(availableSeason, defaultSeasonActive)
  );
  const [programLine, setProgramLine] = useState('University of the Philippines');
  const [sections, setSections] = useState<CardSections>(DEFAULT_SECTIONS);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTheme(getDefaultCardTheme(availableSeason, defaultSeasonActive));
      setSelectedSemId((prev) =>
        orderedSemesters.some((s) => s.id === prev) ? prev : defaultSemId
      );
      setStatusMsg(null);
    }
  }, [isOpen, availableSeason, defaultSeasonActive, orderedSemesters, defaultSemId]);

  const activeSemester: Semester | undefined =
    orderedSemesters.find((s) => s.id === selectedSemId) ?? orderedSemesters[0];

  const toggleSection = (key: keyof CardSections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isStory = format === 'story';
    const width = 1080;
    const height = isStory ? 1920 : 1080;
    canvas.width = width;
    canvas.height = height;

    const isDark = theme === 'dark' || theme === 'pasko' || theme === 'febfair';
    const bgCanvas =
      theme === 'febfair'
        ? '#110d1a'
        : theme === 'pasko'
          ? '#0e1913'
          : theme === 'dark'
            ? '#121316'
            : '#FAF9F7';
    const cardBg =
      theme === 'febfair'
        ? '#191426'
        : theme === 'pasko'
          ? '#16241c'
          : theme === 'dark'
            ? '#1b1d22'
            : '#ffffff';
    const cardMuted =
      theme === 'febfair'
        ? '#231c34'
        : theme === 'pasko'
          ? '#1e3026'
          : theme === 'dark'
            ? '#23262d'
            : '#f4f2ee';
    const textPrimary = isDark ? '#f3f1ed' : '#111111';
    const textSecondary = isDark ? '#b5b2ab' : '#4a4742';
    const borderCol =
      theme === 'febfair'
        ? 'rgba(251, 113, 133, 0.22)'
        : isDark
          ? 'rgba(255,255,255,0.14)'
          : '#e3dfd8';

    ctx.fillStyle = bgCanvas;
    ctx.fillRect(0, 0, width, height);

    if (theme === 'pasko' || theme === 'febfair') {
      const dotColors =
        theme === 'febfair'
          ? ['rgba(251, 113, 133, 0.30)', 'rgba(243, 170, 44, 0.28)', 'rgba(255, 255, 255, 0.24)']
          : ['rgba(255, 255, 255, 0.25)'];
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = dotColors[i % dotColors.length];
        const sx = ((i * 193) % 980) + 50;
        const sy = ((i * 271) % (height - 100)) + 50;
        const sr = (i % 3) + 2;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const padX = 64;
    const padY = isStory ? 108 : 56;
    const cardW = width - padX * 2;
    const cardH = height - padY * 2;

    // Outer card surface
    ctx.save();
    drawRoundedRect(ctx, padX, padY, cardW, cardH, 34);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle =
      theme === 'febfair'
        ? 'rgba(251, 113, 133, 0.48)'
        : theme === 'pasko'
          ? 'rgba(243, 170, 44, 0.45)'
          : borderCol;
    ctx.stroke();
    ctx.clip();

    // Top UP Green UPLB AMIS Header Bar
    const barH = isStory ? 156 : 136;
    ctx.fillStyle = '#014421';
    ctx.fillRect(padX, padY, cardW, barH);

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
    } else if (theme === 'febfair') {
      const pennantColors = ['#FB7185', '#F3AA2C', '#9f1239', '#34d399', '#fde68a'];
      const flagCount = 18;
      // Thin golden string across bottom of header bar
      ctx.fillStyle = 'rgba(253, 230, 138, 0.42)';
      ctx.fillRect(padX, padY + barH - 2, cardW, 2);
      for (let i = 0; i < flagCount; i++) {
        const fx = padX + 42 + (i * (cardW - 84)) / (flagCount - 1);
        const fy = padY + barH - 1;
        const col = pennantColors[i % pennantColors.length];
        if (i % 3 === 1) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(fx, fy + 5, 6.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(fx - 11, fy);
          ctx.lineTo(fx + 11, fy);
          ctx.lineTo(fx, fy + 16);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      ctx.fillStyle = '#7B1113';
      ctx.fillRect(padX, padY + barH - 6, cardW, 6);
    }

    // UPgrade wordmark badge
    const badgeBoxY = padY + (barH - 66) / 2;
    drawRoundedRect(ctx, padX + 44, badgeBoxY, 224, 66, 16);
    ctx.fillStyle = '#FAF9F7';
    ctx.fill();

    ctx.font = 'bold 42px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7B1113';
    ctx.fillText('UP', padX + 74, badgeBoxY + 35);
    const upWidth = ctx.measureText('UP').width;
    ctx.fillStyle = '#014421';
    ctx.fillText('grade', padX + 74 + upWidth, badgeBoxY + 35);

    // Header right text
    const headerTopText =
      theme === 'febfair'
        ? FEB_FAIR_CONFIG.themeTitlePlaceholder.toUpperCase()
        : theme === 'pasko'
          ? 'MALIGAYANG PASKO!'
          : cardMode === 'semester' && activeSemester
            ? `AY ${activeSemester.academicYear} · ${activeSemester.term.toUpperCase()}`
            : 'ACADEMIC SUMMARY';
    ctx.textAlign = 'right';
    ctx.fillStyle = theme === 'febfair' ? '#FB7185' : '#F3AA2C';
    drawFittedText(
      ctx,
      headerTopText,
      padX + cardW - 44,
      padY + barH * 0.38,
      cardW - 330,
      (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
      25,
      17
    );
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    drawFittedText(
      ctx,
      programLine.trim() || 'University of the Philippines',
      padX + cardW - 44,
      padY + barH * 0.65,
      cardW - 330,
      (s) => `${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
      21,
      15
    );
    ctx.textAlign = 'left';

    // Data preparation for Overall vs Single Semester
    const { active } = summary;
    const isSingle = cardMode === 'semester' && Boolean(activeSemester);
    const semSummary =
      isSingle && activeSemester ? summary.semesterSummaries[activeSemester.id] : null;

    const totalTarget = Math.max(1, state.totalCurriculumUnits);
    const pct = Math.min(100, Math.round((active.cwagUnits / totalTarget) * 100));
    const quip = getIskolarQuip(active.cwag, pct);

    const primaryGradeStr = isSingle
      ? formatGwa(semSummary?.gwa ?? null)
      : formatGwa(active.cwag);
    const primaryStanding = isSingle
      ? semSummary?.standing ?? null
      : active.latinHonor ?? getAcademicStanding(active.cwag);
    const runningForLaudeNote =
      !isSingle && active.latinHonor
        ? `Running for ${active.latinHonor}`
        : !isSingle && active.nextHonor
          ? `Target: ${active.nextHonor.tier}`
          : isSingle && activeSemester
            ? `AY ${activeSemester.academicYear} · ${activeSemester.term}`
            : null;

    const semRows = orderedSemesters
      .map((s) => ({
        sem: s,
        sum: summary.semesterSummaries[s.id],
      }))
      .filter((item) => item.sum && item.sum.gwa !== null);

    const courseRows = isSingle && activeSemester ? activeSemester.courses : [];

    // Compute active block heights so 9:16 adapts cleanly with zero awkward empty tail
    const innerX = padX + 48;
    const innerW = cardW - 96;
    const footerReserve = 76;
    const contentTopStart = padY + barH + (isStory ? 54 : 36);
    const contentBottomLimit = padY + cardH - footerReserve;
    const availableH = contentBottomLimit - contentTopStart;

    const breakdownItemsCount = isSingle ? courseRows.length : semRows.length;
    const hasBreakdown = sections.showBreakdown && breakdownItemsCount > 0;
    const isPosterMode = !hasBreakdown;

    const hasHero = sections.showGrade || sections.showStanding;
    const heroBaseH = isPosterMode
      ? sections.showGrade && sections.showStanding
        ? isStory
          ? 348
          : 264
        : sections.showGrade
          ? isStory
            ? 238
            : 186
          : isStory
            ? 182
            : 142
      : sections.showGrade && sections.showStanding
        ? isStory
          ? 268
          : 220
        : sections.showGrade
          ? isStory
            ? 182
            : 154
          : isStory
            ? 88
            : 76;
    const sablayBaseH = sections.showSablay
      ? isPosterMode
        ? isStory
          ? 186
          : 148
        : isStory
          ? 168
          : 138
      : 0;
    const statsBaseH = sections.showStats
      ? isPosterMode
        ? isStory
          ? 142
          : 110
        : isStory
          ? 132
          : 104
      : 0;

    let baseTotal = 0;
    let blockCount = 0;
    if (hasHero) {
      baseTotal += heroBaseH;
      blockCount += 1;
    }
    if (sections.showSablay) {
      baseTotal += sablayBaseH;
      blockCount += 1;
    }
    if (sections.showStats) {
      baseTotal += statsBaseH;
      blockCount += 1;
    }

    const baseGap = isPosterMode ? (isStory ? 46 : 26) : isStory ? 34 : 22;
    const minBreakdownH = hasBreakdown ? (isStory ? 280 : 180) : 0;
    const gapsCount = Math.max(0, blockCount + (hasBreakdown ? 1 : 0) - 1);
    const baseWithoutBreakdown = baseTotal + gapsCount * baseGap;

    let gapY = baseGap;

    if (isPosterMode) {
      const posterTopRule = contentTopStart + 10;
      const posterBotRule = contentBottomLimit - 24;
      const posterAvailH = Math.max(200, posterBotRule - posterTopRule);
      const watermarkText =
        sections.showGrade && primaryGradeStr !== '—'
          ? primaryGradeStr
          : sections.showStanding && primaryStanding
            ? primaryStanding.toUpperCase()
            : 'PADAYON';
      const posterTag = isSingle && activeSemester
        ? `AY ${activeSemester.academicYear} · ${activeSemester.term}`
        : state.whatIfEnabled
          ? 'WHAT-IF PROJECTION'
          : 'ACADEMIC STANDING';
      drawPosterBackdrop(ctx, {
        padX,
        cardW,
        topY: posterTopRule,
        bottomY: posterBotRule,
        isStory,
        isDark,
        theme,
        borderCol,
        textSecondary,
        watermarkText,
        topTag: posterTag,
      });

      if (isStory && blockCount > 1) {
        const spare = Math.max(0, posterAvailH - baseTotal - (blockCount - 1) * baseGap);
        gapY = Math.min(76, baseGap + Math.round(spare / (blockCount + 1)));
      }
    } else if (isStory) {
      const remainingAfterBase = Math.max(
        0,
        availableH - baseWithoutBreakdown - minBreakdownH
      );
      if (hasBreakdown) {
        // Reserve ~28% of extra Story height for balanced vertical gaps; breakdown fills the rest
        gapY =
          gapsCount > 0
            ? baseGap + Math.round((remainingAfterBase * 0.28) / gapsCount)
            : baseGap;
      }
    }

    let cursorY = contentTopStart;
    if (isPosterMode && blockCount > 0) {
      const posterTop = contentTopStart + 24;
      const posterBottom = contentBottomLimit - 42;
      const usedH = baseTotal + Math.max(0, blockCount - 1) * gapY;
      cursorY = posterTop + Math.max(0, Math.round((posterBottom - posterTop - usedH) * 0.48));
    }

    // Fallback when all 5 toggles are off
    if (!hasHero && !sections.showSablay && !sections.showStats && !hasBreakdown) {
      const centerX = padX + cardW / 2;
      const midY = padY + cardH * 0.50;
      ctx.textAlign = 'center';
      ctx.font = `bold ${isStory ? 44 : 38}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillStyle = textPrimary;
      drawFittedText(
        ctx,
        programLine.trim() || 'University of the Philippines',
        centerX,
        midY - 12,
        innerW - 40,
        (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
        isStory ? 44 : 38,
        24
      );
      ctx.fillStyle = textSecondary;
      drawFittedText(
        ctx,
        quip || 'Padayon, Iskolar!',
        centerX,
        midY + 38,
        innerW - 40,
        (s) => `${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
        24,
        16
      );
      ctx.textAlign = 'left';
    }

    // Section 1: Hero (Grade & Honor Standing)
    if (hasHero) {
      const heroStartY = cursorY;
      const centerX = padX + cardW / 2;

      if (isPosterMode) {
        // Centered Editorial Poster Hero
        ctx.textAlign = 'center';
        const heroHeading = sections.showGrade
          ? isSingle
            ? activeSemester?.isPlanned
              ? 'PROJECTED SEMESTRAL GWA'
              : 'SEMESTRAL GENERAL WEIGHTED AVERAGE'
            : state.whatIfEnabled
              ? 'PROJECTED CUMULATIVE CWAG'
              : 'CUMULATIVE WEIGHTED AVERAGE GRADE'
          : isSingle
            ? 'SEMESTRAL ACADEMIC STANDING'
            : 'UP HONOR CLASSIFICATION';

        ctx.fillStyle = textSecondary;
        drawFittedText(
          ctx,
          heroHeading,
          centerX,
          cursorY + 14,
          innerW,
          (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
          isStory ? 23 : 20,
          14
        );

        if (sections.showGrade) {
          const numSize = isStory ? 182 : 144;
          ctx.font = `bold ${numSize}px "JetBrains Mono", ui-monospace, monospace`;
          ctx.fillStyle = textPrimary;
          ctx.fillText(primaryGradeStr, centerX, cursorY + (isStory ? 124 : 102));
          cursorY += isStory ? 228 : 176;
        } else {
          cursorY += isStory ? 48 : 38;
        }

        if (sections.showStanding) {
          const badgeLabel = primaryStanding ?? 'No Numeric Grades Yet';
          const pillColors = getStandingColors(primaryStanding);
          const pillFontSize = sections.showGrade
            ? isStory
              ? 32
              : 28
            : isStory
              ? 36
              : 32;
          ctx.font = `bold ${pillFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
          const badgeW = Math.min(innerW, ctx.measureText(badgeLabel).width + 72);
          const pillH = sections.showGrade
            ? isStory
              ? 64
              : 54
            : isStory
              ? 74
              : 62;
          const pillX = centerX - badgeW / 2;
          const pillY = cursorY + (sections.showGrade ? 2 : 6);

          drawRoundedRect(ctx, pillX, pillY, badgeW, pillH, 16);
          ctx.fillStyle = pillColors.bg;
          ctx.fill();
          ctx.fillStyle = pillColors.text;
          drawFittedText(
            ctx,
            badgeLabel,
            centerX,
            pillY + pillH / 2 + 1,
            badgeW - 44,
            (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
            pillFontSize,
            18
          );

          const secondaryLabel = runningForLaudeNote ?? quip;
          if (secondaryLabel) {
            ctx.font = `bold ${isStory ? 22 : 19}px "Plus Jakarta Sans", system-ui, sans-serif`;
            const secW = Math.min(innerW - 40, ctx.measureText(secondaryLabel).width + 44);
            const secH = isStory ? 40 : 34;
            const secY = pillY + pillH + (isStory ? 14 : 10);
            drawRoundedRect(ctx, centerX - secW / 2, secY, secW, secH, 11);
            ctx.fillStyle = isDark ? 'rgba(123, 17, 19, 0.56)' : '#f8ecec';
            ctx.fill();
            if (isDark) {
              ctx.lineWidth = 1;
              ctx.strokeStyle = 'rgba(255, 194, 195, 0.28)';
              ctx.stroke();
            }
            ctx.fillStyle = isDark ? '#ffc2c3' : '#7B1113';
            drawFittedText(
              ctx,
              secondaryLabel,
              centerX,
              secY + secH / 2 + 1,
              secW - 28,
              (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
              isStory ? 21 : 18,
              13
            );
          }
        }
        ctx.textAlign = 'left';
        cursorY = heroStartY + heroBaseH;
      } else {
        if (sections.showGrade) {
          const heroHeading = isSingle
            ? activeSemester?.isPlanned
              ? 'PROJECTED SEMESTRAL GWA'
              : 'SEMESTRAL GENERAL WEIGHTED AVERAGE'
            : state.whatIfEnabled
              ? 'PROJECTED CUMULATIVE CWAG'
              : 'CUMULATIVE WEIGHTED AVERAGE GRADE';
          ctx.fillStyle = textSecondary;
          drawFittedText(
            ctx,
            heroHeading,
            innerX,
            cursorY + 14,
            innerW,
            (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
            isStory ? 24 : 22,
            16
          );
          const numSize = isStory ? 132 : 112;
          ctx.font = `bold ${numSize}px "JetBrains Mono", ui-monospace, monospace`;
          ctx.fillStyle = textPrimary;
          ctx.fillText(primaryGradeStr, innerX - 4, cursorY + (isStory ? 102 : 88));
          cursorY += isStory ? 182 : 154;
        }

        if (sections.showStanding) {
          const badgeLabel = primaryStanding ?? 'No Numeric Grades Yet';
          const pillColors = getStandingColors(primaryStanding);
          const pillFontSize = isStory ? 30 : 28;
          ctx.font = `bold ${pillFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
          const badgeTextW = ctx.measureText(badgeLabel).width;
          const badgeW = Math.min(innerW, badgeTextW + 56);
          const pillH = isStory ? 60 : 54;
          const pillY = sections.showGrade ? cursorY + 6 : cursorY + 18;

          drawRoundedRect(ctx, innerX, pillY, badgeW, pillH, 14);
          ctx.fillStyle = pillColors.bg;
          ctx.fill();
          ctx.fillStyle = pillColors.text;
          drawFittedText(
            ctx,
            badgeLabel,
            innerX + 28,
            pillY + pillH / 2 + 1,
            badgeW - 56,
            (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
            pillFontSize,
            18
          );

          // Secondary chip beside badge (Running for Laude / Quip / Term label)
          const secondaryLabel = runningForLaudeNote ?? quip;
          const remW = innerW - badgeW - 16;
          if (secondaryLabel && remW >= 180) {
            ctx.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
            const secW = Math.min(remW, ctx.measureText(secondaryLabel).width + 40);
            const secH = pillH - 6;
            const secY = pillY + 3;
            drawRoundedRect(ctx, innerX + badgeW + 16, secY, secW, secH, 12);
            ctx.fillStyle = isDark ? 'rgba(123, 17, 19, 0.35)' : '#f8ecec';
            ctx.fill();
            ctx.fillStyle = isDark ? '#e66a6c' : '#7B1113';
            drawFittedText(
              ctx,
              secondaryLabel,
              innerX + badgeW + 36,
              secY + secH / 2 + 1,
              secW - 40,
              (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
              22,
              14
            );
          }

          cursorY = heroStartY + heroBaseH;
        } else {
          cursorY = heroStartY + heroBaseH;
        }
      }

      cursorY += gapY;
    }

    // Section 2: Sablay Progress Bar
    if (sections.showSablay) {
      const boxH = sablayBaseH;
      const boxW = isPosterMode ? Math.min(innerW, isStory ? 820 : 860) : innerW;
      const boxX = isPosterMode ? padX + (cardW - boxW) / 2 : innerX;
      drawRoundedRect(ctx, boxX, cursorY, boxW, boxH, 22);
      ctx.fillStyle = cardMuted;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      drawSunflower(ctx, boxX + 40, cursorY + (isPosterMode ? 50 : 46), isPosterMode ? 22 : 20);
      ctx.font = `bold ${isPosterMode ? 27 : 26}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillStyle = textPrimary;
      ctx.fillText('Sablay Degree Progress', boxX + 74, cursorY + (isPosterMode ? 52 : 48));

      ctx.textAlign = 'right';
      ctx.font = `bold ${isPosterMode ? 27 : 26}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(
        `${active.cwagUnits}/${totalTarget}u (${pct}%)`,
        boxX + boxW - 32,
        cursorY + (isPosterMode ? 52 : 48)
      );
      ctx.textAlign = 'left';

      const trackX = boxX + 32;
      const trackY = cursorY + (isPosterMode ? (isStory ? 108 : 88) : isStory ? 96 : 82);
      const trackW = boxW - 64;
      const trackH = isPosterMode ? (isStory ? 38 : 30) : isStory ? 34 : 28;
      drawRoundedRect(ctx, trackX, trackY, trackW, trackH, trackH / 2);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      const fillW = Math.max(pct > 0 ? 32 : 0, (trackW * pct) / 100);
      if (fillW > 0) {
        ctx.save();
        drawRoundedRect(ctx, trackX, trackY, fillW, trackH, trackH / 2);
        ctx.clip();
        const grad = ctx.createLinearGradient(trackX, trackY, trackX + trackW, trackY);
        grad.addColorStop(0, '#7B1113');
        grad.addColorStop(0.5, '#F3AA2C');
        grad.addColorStop(1, '#014421');
        ctx.fillStyle = grad;
        ctx.fillRect(trackX, trackY, fillW, trackH);
        ctx.restore();
      }

      cursorY += boxH + gapY;
    }

    // Section 3: Units & Stats Strip (auto-fitted text — zero overlap!)
    if (sections.showStats) {
      const stats = isSingle && semSummary
        ? [
            { label: 'Academic Units', value: `${semSummary.academicEnrolledUnits}u` },
            { label: 'Non-GWA', value: `${semSummary.nonGwaUnits}u` },
            {
              label: 'Cumulative CWAG',
              value: sections.showGrade ? formatGwa(active.cwag) : 'Hidden',
            },
          ]
        : [
            { label: 'CWAG Units', value: `${active.cwagUnits}u` },
            { label: 'Non-GWA', value: `${active.nonGwaUnitsEarned}u` },
            {
              label: active.nextHonor ? `Gap to ${active.nextHonor.tier}` : 'Honor Status',
              value: active.nextHonor
                ? sections.showGrade
                  ? active.nextHonor.gap.toFixed(2)
                  : 'Running'
                : 'Summa Range',
            },
          ];

      const stripW = isPosterMode ? Math.min(innerW, isStory ? 820 : 860) : innerW;
      const stripX = isPosterMode ? padX + (cardW - stripW) / 2 : innerX;
      const colGap = 16;
      const statW = (stripW - colGap * 2) / 3;
      const statH = statsBaseH;

      stats.forEach((st, i) => {
        const sx = stripX + i * (statW + colGap);
        drawRoundedRect(ctx, sx, cursorY, statW, statH, 18);
        ctx.fillStyle = cardMuted;
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.stroke();

        ctx.textAlign = isPosterMode ? 'center' : 'left';
        const tx = isPosterMode ? sx + statW / 2 : sx + 20;

        ctx.fillStyle = textSecondary;
        drawFittedText(
          ctx,
          st.label,
          tx,
          cursorY + statH * 0.34,
          statW - 40,
          (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
          19,
          13
        );

        ctx.fillStyle = textPrimary;
        drawFittedText(
          ctx,
          st.value,
          tx,
          cursorY + statH * 0.68,
          statW - 40,
          (s) => `bold ${s}px "JetBrains Mono", ui-monospace, monospace`,
          isPosterMode ? (isStory ? 34 : 30) : isStory ? 30 : 28,
          18
        );
      });
      ctx.textAlign = 'left';

      cursorY += statH + gapY;
    }

    // Section 4: Breakdown (Semesters in Overall mode OR Courses in Single Semester mode)
    if (hasBreakdown) {
      const sectionLabel = isSingle
        ? `COURSES IN ${activeSemester?.academicYear ?? ''} · ${activeSemester?.term.toUpperCase() ?? ''}`
        : 'SEMESTRAL BREAKDOWN';
      const listTop = cursorY + 34;
      const listAvailH = Math.max(0, contentBottomLimit - listTop - 10);

      if (isSingle) {
        // Course rows inside selected semester: 2-column compact grid on tight 1:1 when 4+ courses, 1-column on 9:16
        const useTwoCol = !isStory && courseRows.length >= 4;
        const cols = useTwoCol ? 2 : 1;
        const colGap = 14;
        const rowGap = isStory ? 12 : 8;
        const minCourseH = isStory ? 46 : 42;
        const maxFitRows = Math.max(
          1,
          Math.floor((listAvailH + rowGap) / (minCourseH + rowGap))
        );
        const maxCourses = Math.min(courseRows.length, maxFitRows * cols);
        const shown = courseRows.slice(0, maxCourses);
        const rowsCount = Math.ceil(shown.length / cols);
        const rowH = Math.max(
          38,
          Math.min(
            isStory ? 96 : 54,
            Math.floor((listAvailH - rowGap * Math.max(0, rowsCount - 1)) / Math.max(1, rowsCount))
          )
        );
        const itemW = useTwoCol ? (innerW - colGap) / 2 : innerW;

        ctx.font = 'bold 21px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = textSecondary;
        ctx.fillText(sectionLabel, innerX, cursorY + 12);
        if (courseRows.length > shown.length) {
          ctx.textAlign = 'right';
          ctx.font = 'bold 18px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillText(
            `+${courseRows.length - shown.length} more`,
            innerX + innerW,
            cursorY + 12
          );
          ctx.textAlign = 'left';
        }

        shown.forEach((course, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const rx = innerX + col * (itemW + colGap);
          const ry = listTop + row * (rowH + rowGap);
          drawRoundedRect(ctx, rx, ry, itemW, rowH, useTwoCol ? 12 : 14);
          ctx.fillStyle = cardMuted;
          ctx.fill();
          ctx.strokeStyle = borderCol;
          ctx.stroke();

          const typeColor =
            COURSE_TYPES.find((ct) => ct.type === course.type)?.color ?? '#7B1113';
          ctx.fillStyle = typeColor;
          ctx.beginPath();
          ctx.arc(rx + (useTwoCol ? 18 : 24), ry + rowH / 2, useTwoCol ? 5 : 6, 0, Math.PI * 2);
          ctx.fill();

          if (useTwoCol) {
            ctx.fillStyle = textPrimary;
            drawFittedText(
              ctx,
              course.code.trim() || `Course ${idx + 1}`,
              rx + 34,
              ry + rowH / 2 + 1,
              itemW * 0.36,
              (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
              18,
              13
            );

            ctx.fillStyle = textSecondary;
            drawFittedText(
              ctx,
              `${course.units}u · ${course.type}`,
              rx + itemW * 0.46,
              ry + rowH / 2 + 1,
              itemW * 0.31,
              (s) => `${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
              15,
              11
            );

            if (sections.showGrade) {
              ctx.textAlign = 'right';
              ctx.fillStyle = textPrimary;
              ctx.font = 'bold 18px "JetBrains Mono", ui-monospace, monospace';
              ctx.fillText(
                course.grade === 'PLANNED' ? 'Planned' : course.grade,
                rx + itemW - 16,
                ry + rowH / 2 + 1
              );
              ctx.textAlign = 'left';
            }
          } else {
            ctx.fillStyle = textPrimary;
            drawFittedText(
              ctx,
              course.code.trim() || `Course ${idx + 1}`,
              rx + 44,
              ry + rowH / 2 + 1,
              itemW * 0.36,
              (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
              isStory ? 23 : 20,
              15
            );

            ctx.fillStyle = textSecondary;
            drawFittedText(
              ctx,
              `${course.type} · ${course.units}u`,
              rx + itemW * 0.44,
              ry + rowH / 2 + 1,
              itemW * 0.34,
              (s) => `${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
              isStory ? 20 : 17,
              14
            );

            if (sections.showGrade) {
              ctx.textAlign = 'right';
              ctx.fillStyle = textPrimary;
              ctx.font = `bold ${isStory ? 24 : 21}px "JetBrains Mono", ui-monospace, monospace`;
              ctx.fillText(
                course.grade === 'PLANNED' ? 'Planned' : course.grade,
                rx + itemW - 22,
                ry + rowH / 2 + 1
              );
              ctx.textAlign = 'left';
            }
          }
        });
      } else {
        // Semesters in Overall mode: in Story with <= 4 sems use spacious 1-col rows; otherwise 2-col grid scaled safely inside listAvailH
        const useOneCol = isStory && semRows.length <= 4;
        const cols = useOneCol ? 1 : 2;
        const colGap = 16;
        const rowGap = isStory ? 14 : 10;
        const minChipH = isStory ? 68 : 58;
        const maxFitRows = Math.max(
          1,
          Math.floor((listAvailH + rowGap) / (minChipH + rowGap))
        );
        const maxSems = Math.min(semRows.length, maxFitRows * cols, isStory ? 10 : 6);
        const shown = semRows.slice(0, maxSems);
        const rowsCount = Math.ceil(shown.length / cols);
        const chipW = useOneCol ? innerW : (innerW - colGap) / 2;
        const chipH = Math.max(
          54,
          Math.min(
            isStory ? 140 : 88,
            Math.floor((listAvailH - rowGap * Math.max(0, rowsCount - 1)) / Math.max(1, rowsCount))
          )
        );

        ctx.font = 'bold 21px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = textSecondary;
        ctx.fillText(sectionLabel, innerX, cursorY + 12);
        if (semRows.length > shown.length) {
          ctx.textAlign = 'right';
          ctx.font = 'bold 18px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillText(
            `+${semRows.length - shown.length} more`,
            innerX + innerW,
            cursorY + 12
          );
          ctx.textAlign = 'left';
        }

        shown.forEach((item, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const cx = innerX + col * (chipW + colGap);
          const cy = listTop + row * (chipH + rowGap);

          drawRoundedRect(ctx, cx, cy, chipW, chipH, 16);
          ctx.fillStyle = cardMuted;
          ctx.fill();
          ctx.strokeStyle = borderCol;
          ctx.stroke();

          const semStanding = item.sum.standing;
          const showSemBadge = sections.showStanding && Boolean(semStanding);

          // Top / left label: AY + Term + units
          ctx.fillStyle = textSecondary;
          drawFittedText(
            ctx,
            `${item.sem.academicYear} · ${item.sem.term} (${item.sum.academicEnrolledUnits}u)`,
            cx + 20,
            cy + chipH * (useOneCol ? 0.36 : 0.32),
            chipW - (useOneCol && showSemBadge ? 250 : 40),
            (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
            isStory ? 21 : 18,
            14
          );

          // GWA value (if Grade enabled)
          if (sections.showGrade) {
            ctx.fillStyle = textPrimary;
            ctx.font = `bold ${isStory ? 28 : 24}px "JetBrains Mono", ui-monospace, monospace`;
            ctx.fillText(
              formatGwa(item.sum.gwa),
              cx + 20,
              cy + chipH * (useOneCol ? 0.70 : 0.70)
            );
          }

          // Semestral Standing Pill inside chip (if Standing enabled)
          if (showSemBadge && semStanding) {
            const stColors = getStandingColors(semStanding);
            const pillFont = useOneCol ? 20 : 15;
            ctx.font = `bold ${pillFont}px "Plus Jakarta Sans", system-ui, sans-serif`;
            const maxPillW = useOneCol ? 230 : chipW * 0.56;
            const textW = Math.min(maxPillW - 24, ctx.measureText(semStanding).width);
            const pw = textW + 24;
            const ph = useOneCol ? 42 : 30;
            const px = cx + chipW - pw - 16;
            const py = useOneCol ? cy + (chipH - ph) / 2 : cy + chipH * 0.70 - ph / 2;

            drawRoundedRect(ctx, px, py, pw, ph, 9);
            ctx.fillStyle = stColors.bg;
            ctx.fill();
            ctx.fillStyle = stColors.text;
            drawFittedText(
              ctx,
              semStanding,
              px + 12,
              py + ph / 2 + 1,
              pw - 24,
              (s) => `bold ${s}px "Plus Jakarta Sans", system-ui, sans-serif`,
              pillFont,
              12
            );
          }
        });
      }
    }

    // Bottom footer strip inside card
    const footerY = padY + cardH - 42;
    ctx.font = '19px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = textSecondary;
    ctx.fillText('UP Code Art. 381–383 · Computed locally in UPgrade', padX + 48, footerY);
    ctx.textAlign = 'right';
    ctx.fillStyle = isDark ? '#3eb874' : '#014421';
    ctx.font = 'bold 19px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Padayon, Iskolar!', padX + cardW - 48, footerY);
    ctx.textAlign = 'left';

    ctx.restore();
  }, [
    isOpen,
    cardMode,
    activeSemester,
    format,
    theme,
    programLine,
    sections,
    state,
    summary,
    orderedSemesters,
  ]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `upgrade-${cardMode}-${format}.png`;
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

  const isPrivateMinimal =
    !sections.showGrade && sections.showStanding && !sections.showBreakdown;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="share-card-title"
      className="modal-card"
      style={{ width: 'min(880px, calc(100vw - 2rem))' }}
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
              Export an overall or per-semester PNG for IG Stories or Discord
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
          <div className="space-y-3.5 md:col-span-5">
            {/* Overall vs Single Semester Mode */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Card Scope
              </span>
              <div className="flex gap-2">
                {(
                  [
                    { key: 'overall', label: 'Overall CWAG' },
                    { key: 'semester', label: 'Single Semester' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setCardMode(opt.key)}
                    className="flex-1 cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors"
                    style={
                      cardMode === opt.key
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

            {/* Semester Picker when in Single Semester mode */}
            {cardMode === 'semester' && orderedSemesters.length > 0 && (
              <div>
                <label
                  htmlFor="share-semester-select"
                  className="mb-1 block text-xs font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Spotlight Semester
                </label>
                <select
                  id="share-semester-select"
                  name="shareSemester"
                  value={activeSemester?.id ?? ''}
                  onChange={(e) => setSelectedSemId(e.target.value)}
                  className="up-select w-full cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                >
                  {orderedSemesters.map((s) => {
                    const sum = summary.semesterSummaries[s.id];
                    return (
                      <option key={s.id} value={s.id}>
                        AY {s.academicYear} · {s.term}
                        {sum?.gwa !== null ? ` (${formatGwa(sum.gwa)})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* Format + Style row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-1">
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
                      className="flex-1 cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors"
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
                <div className={`grid gap-1.5 ${availableSeason !== 'none' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {(
                    [
                      { key: 'light', label: 'UP Classic' },
                      { key: 'dark', label: 'UP Dark' },
                      ...(availableSeason === 'pasko'
                        ? [{ key: 'pasko', label: 'Pasko' } as const]
                        : availableSeason === 'febfair'
                          ? [{ key: 'febfair', label: 'Feb Fair' } as const]
                          : []),
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setTheme(opt.key)}
                      className="cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors"
                      style={
                        theme === opt.key
                          ? opt.key === 'febfair'
                            ? {
                                backgroundColor: '#9f1239',
                                borderColor: '#FB7185',
                                color: '#ffffff',
                              }
                            : {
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
            </div>

            {/* Subtitle */}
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

            {/* Toggle Chip Grid */}
            <div
              className="rounded-xl border p-3"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--up-maroon)' }} aria-hidden="true" />
                  <span>Show on Card</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSections(DEFAULT_SECTIONS)}
                    className="cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    All On
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSections({
                        showGrade: false,
                        showStanding: true,
                        showSablay: true,
                        showStats: false,
                        showBreakdown: false,
                      })
                    }
                    className="cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: isPrivateMinimal
                        ? 'var(--up-maroon-solid)'
                        : 'var(--bg-surface)',
                      color: isPrivateMinimal ? '#ffffff' : 'var(--text-secondary)',
                    }}
                  >
                    Private
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    {
                      key: 'showGrade',
                      label: cardMode === 'semester' ? 'GWA' : 'CWAG / GWA',
                    },
                    {
                      key: 'showStanding',
                      label:
                        cardMode === 'semester'
                          ? 'Sem Standing'
                          : 'Laude / Standing',
                    },
                    { key: 'showSablay', label: 'Sablay Bar' },
                    { key: 'showStats', label: 'Units & Gap' },
                    {
                      key: 'showBreakdown',
                      label:
                        cardMode === 'semester' ? 'Course List' : 'Semesters',
                    },
                  ] as const
                ).map((item) => {
                  const active = sections[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSection(item.key)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--up-green-soft)',
                              borderColor: 'var(--up-green-border)',
                              color: 'var(--up-green)',
                            }
                          : {
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-muted)',
                            }
                      }
                    >
                      {active ? (
                        <Eye className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-0.5">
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
          <div
            className="flex items-center justify-center rounded-xl border p-3 md:col-span-7"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <canvas
              ref={canvasRef}
              className="max-h-[450px] w-auto max-w-full rounded-xl shadow-md"
              aria-label="Preview of generated UP Standing Card"
            />
          </div>
        </div>
      </div>
    </dialog>
  );
}
