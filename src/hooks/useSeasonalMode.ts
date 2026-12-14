import { useCallback, useEffect, useState } from 'react';
import {
  type ActiveSeason,
  getCalendarSeason,
  getPreviewSeasonOverride,
  getPreviewValentineOverride,
  isValentinesDay,
} from '../config/seasonalConfig';

const SEASON_STORAGE_KEYS: Record<Exclude<ActiveSeason, 'none'>, string> = {
  pasko: 'upgrade:pasko:v1',
  febfair: 'upgrade:febfair:v1',
};

const BANNER_DISMISSED_KEYS: Record<Exclude<ActiveSeason, 'none'>, string> = {
  pasko: 'upgrade:pasko:banner-dismissed',
  febfair: 'upgrade:febfair:banner-dismissed',
};

function getInitialSeasonPref(season: ActiveSeason): boolean {
  if (season === 'none') return false;
  try {
    const stored = localStorage.getItem(SEASON_STORAGE_KEYS[season]);
    if (stored === 'off') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function getInitialBannerDismissed(season: ActiveSeason): boolean {
  if (season === 'none') return false;
  try {
    return sessionStorage.getItem(BANNER_DISMISSED_KEYS[season]) === '1';
  } catch {
    return false;
  }
}

export function useSeasonalMode() {
  const previewOverride = getPreviewSeasonOverride();
  const availableSeason: ActiveSeason = previewOverride ?? getCalendarSeason();
  const [seasonPref, setSeasonPref] = useState<boolean>(() =>
    getInitialSeasonPref(availableSeason)
  );
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() =>
    getInitialBannerDismissed(availableSeason)
  );

  const seasonEnabled = availableSeason !== 'none' && seasonPref;
  const activeSeason: ActiveSeason = seasonEnabled ? availableSeason : 'none';

  const isDecember = availableSeason === 'pasko';
  const paskoEnabled = activeSeason === 'pasko';
  const isFebFair = availableSeason === 'febfair';
  const febFairEnabled = activeSeason === 'febfair';
  const isValentines = isValentinesDay() || getPreviewValentineOverride();

  useEffect(() => {
    document.documentElement.dataset.pasko = paskoEnabled ? 'true' : 'false';
    document.documentElement.dataset.season = activeSeason;
  }, [paskoEnabled, activeSeason]);

  const toggleSeason = useCallback(() => {
    if (availableSeason === 'none') return;
    setSeasonPref((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SEASON_STORAGE_KEYS[availableSeason], next ? 'on' : 'off');
      } catch {
        // ignore storage errors
      }
      if (next) {
        setBannerDismissed(false);
        try {
          sessionStorage.removeItem(BANNER_DISMISSED_KEYS[availableSeason]);
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
  }, [availableSeason]);

  const dismissBanner = useCallback(() => {
    if (availableSeason === 'none') return;
    setBannerDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISSED_KEYS[availableSeason], '1');
    } catch {
      // ignore storage errors
    }
  }, [availableSeason]);

  return {
    availableSeason,
    activeSeason,
    seasonEnabled,
    isDecember,
    paskoEnabled,
    isFebFair,
    febFairEnabled,
    isValentines,
    toggleSeason,
    bannerDismissed,
    dismissBanner,
  };
}
