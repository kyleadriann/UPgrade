import { useCallback, useEffect, useState } from 'react';

export type ColorSchemePreference = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'color-scheme';

function getSystemScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredScheme(): ColorSchemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // localStorage disabled
  }
  return 'system';
}

function applyMetaColorScheme(pref: ColorSchemePreference): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = pref === 'system' ? 'light dark' : pref;
  }
}

export function useColorScheme() {
  const [preference, setPreference] = useState<ColorSchemePreference>(() => readStoredScheme());
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(() => getSystemScheme());

  const resolvedScheme: 'light' | 'dark' =
    preference === 'system' ? systemScheme : preference;

  useEffect(() => {
    applyMetaColorScheme(preference);
  }, [preference]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      setSystemScheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setPreference(readStoredScheme());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleScheme = useCallback(() => {
    const currentRendered = preference === 'system' ? systemScheme : preference;
    const target: 'light' | 'dark' = currentRendered === 'dark' ? 'light' : 'dark';

    // Per modern-web-guidance: if target matches current OS preference, remove stored override so it returns to system default
    if (target === systemScheme) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      setPreference('system');
      applyMetaColorScheme('system');
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, target);
      } catch {
        // ignore
      }
      setPreference(target);
      applyMetaColorScheme(target);
    }
  }, [preference, systemScheme]);

  return {
    preference,
    resolvedScheme,
    toggleScheme,
  };
}
