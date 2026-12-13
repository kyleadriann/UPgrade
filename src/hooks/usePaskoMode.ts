import { useCallback, useEffect, useState } from 'react';

const PASKO_STORAGE_KEY = 'upgrade:pasko:v1';
const BANNER_DISMISSED_KEY = 'upgrade:pasko:banner-dismissed';

export function isDecemberDate(date: Date = new Date()): boolean {
  return date.getMonth() === 11;
}

function getInitialPaskoState(inDecember: boolean): boolean {
  if (!inDecember) return false;
  try {
    const stored = localStorage.getItem(PASKO_STORAGE_KEY);
    if (stored === 'off') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function getInitialBannerDismissed(): boolean {
  try {
    return sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function usePaskoMode() {
  const isDecember = isDecemberDate();
  const [paskoPref, setPaskoPref] = useState<boolean>(() =>
    getInitialPaskoState(isDecember)
  );
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(
    getInitialBannerDismissed
  );

  // Outside December, all Pasko features are completely disabled/removed.
  const paskoEnabled = isDecember && paskoPref;

  useEffect(() => {
    document.documentElement.dataset.pasko = paskoEnabled ? 'true' : 'false';
  }, [paskoEnabled]);

  const togglePasko = useCallback(() => {
    if (!isDecember) return;
    setPaskoPref((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PASKO_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // ignore
      }
      if (next) {
        setBannerDismissed(false);
        try {
          sessionStorage.removeItem(BANNER_DISMISSED_KEY);
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, [isDecember]);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  return {
    isDecember,
    paskoEnabled,
    togglePasko,
    bannerDismissed,
    dismissBanner,
  };
}
