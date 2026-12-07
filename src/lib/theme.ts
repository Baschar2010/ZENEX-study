import type { Settings, ThemeMode } from './types';
import { useSettings } from '../store/settings';

export type ResolvedTheme = 'light' | 'dark';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY).matches
    : true;
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'system') return systemPrefersDark() ? 'dark' : 'light';
  return mode;
}

export function applyTheme(mode: ThemeMode, accent: Settings['accent']): ResolvedTheme {
  const resolved = resolveTheme(mode);
  if (typeof document === 'undefined') return resolved;
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.accent = accent;
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0b1020' : '#f5f6fb');
  return resolved;
}

/** Applies the persisted theme and keeps the system preference in sync. */
export function initTheme(): () => void {
  const apply = () => {
    const state = useSettings.getState();
    applyTheme(state.theme, state.accent);
  };
  apply();

  const unsubscribe = useSettings.subscribe((state, previous) => {
    if (state.theme !== previous.theme || state.accent !== previous.accent) apply();
  });

  let media: MediaQueryList | null = null;
  const onMedia = () => {
    if (useSettings.getState().theme === 'system') apply();
  };
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    media = window.matchMedia(DARK_QUERY);
    media.addEventListener?.('change', onMedia);
  }

  return () => {
    unsubscribe();
    media?.removeEventListener?.('change', onMedia);
  };
}
