export type ActiveSeason = 'none' | 'pasko' | 'febfair';

/**
 * Annual UPLB Feb Fair theme configuration.
 * Update `themeTitlePlaceholder`, `themeBadgePlaceholder`, and the active
 * mid-February day window (`startDay`–`endDay`) each year once UPLB ASCA
 * announces the official Feb Fair title and schedule.
 */
export const FEB_FAIR_CONFIG = {
  themeTitlePlaceholder: 'Feb Fair sa Elbi',
  themeBadgePlaceholder: 'Theme TBD',
  venueLabel: 'Freedom Park · UPLB',
  startDay: 8,
  endDay: 16,
} as const;

export function isDecemberDate(date: Date = new Date()): boolean {
  return date.getMonth() === 11;
}

export function isFebFairDate(date: Date = new Date()): boolean {
  return (
    date.getMonth() === 1 &&
    date.getDate() >= FEB_FAIR_CONFIG.startDay &&
    date.getDate() <= FEB_FAIR_CONFIG.endDay
  );
}

export function isValentinesDay(date: Date = new Date()): boolean {
  return date.getMonth() === 1 && date.getDate() === 14;
}

export function getCalendarSeason(date: Date = new Date()): ActiveSeason {
  if (isDecemberDate(date)) return 'pasko';
  if (isFebFairDate(date)) return 'febfair';
  return 'none';
}

export function getPreviewSeasonOverride(): ActiveSeason | null {
  if (typeof window === 'undefined') return null;
  try {
    const param = new URLSearchParams(window.location.search).get('season');
    if (param === 'pasko' || param === 'febfair' || param === 'none') {
      return param;
    }
  } catch {
    // ignore URL parse errors
  }
  return null;
}

export function getPreviewValentineOverride(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const param = new URLSearchParams(window.location.search).get('valentine');
    return param === '1' || param === 'true';
  } catch {
    return false;
  }
}
