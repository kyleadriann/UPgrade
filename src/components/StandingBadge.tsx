import type { AcademicStandingTier, LatinHonorTier } from '../engine/types';

interface StandingBadgeProps {
  tier: AcademicStandingTier | LatinHonorTier | string;
  size?: 'xs' | 'sm';
  onDarkGreen?: boolean;
}

export function StandingBadge({ tier, size = 'sm', onDarkGreen = false }: StandingBadgeProps) {
  let style: React.CSSProperties;

  switch (tier) {
    case 'University Scholar':
    case 'Summa Cum Laude':
      style = {
        backgroundColor: 'var(--honor-gold-pill-bg)',
        color: 'var(--honor-gold-pill-text)',
      };
      break;
    case 'College Scholar':
    case 'Magna Cum Laude':
      style = {
        backgroundColor: 'var(--up-maroon-solid)',
        color: '#ffffff',
        border: onDarkGreen
          ? '1px solid rgba(255, 255, 255, 0.32)'
          : '1px solid rgba(255, 255, 255, 0.14)',
      };
      break;
    case 'Honor Roll':
    case 'Cum Laude':
      style = onDarkGreen
        ? {
            backgroundColor: '#ffffff',
            color: '#014421',
            border: '1px solid rgba(255, 255, 255, 0.85)',
          }
        : {
            backgroundColor: 'var(--up-green-solid)',
            color: '#ffffff',
            border: '1px solid rgba(255, 255, 255, 0.14)',
          };
      break;
    case 'Good Standing':
      style = {
        backgroundColor: 'var(--standing-blue-pill-bg)',
        color: 'var(--standing-blue-pill-text)',
        border: onDarkGreen
          ? '1px solid rgba(255, 255, 255, 0.32)'
          : '1px solid rgba(255, 255, 255, 0.14)',
      };
      break;
    case 'Needs Improvement':
    default:
      style = onDarkGreen
        ? {
            backgroundColor: '#fef6e6',
            color: '#9b4d08',
            border: '1px solid #ecc67a',
          }
        : {
            backgroundColor: 'var(--warning-amber-bg)',
            color: 'var(--warning-amber)',
            border: '1px solid var(--warning-amber-border)',
          };
      break;
  }

  return (
    <span
      style={style}
      className={`inline-flex items-center rounded-md font-semibold tracking-tight whitespace-nowrap ${
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      {tier}
    </span>
  );
}
