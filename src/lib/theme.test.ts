import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, initTheme, resolveTheme, systemPrefersDark } from './theme';
import { useSettings, defaultSettings } from '../store/settings';

const originalMatchMedia = window.matchMedia;

function mockDark(dark: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: dark && query.includes('dark'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

describe('theme resolution', () => {
  beforeEach(() => {
    useSettings.setState({ ...defaultSettings, theme: 'system', accent: 'iris' });
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: originalMatchMedia });
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-accent');
  });

  it('resolves explicit light and dark modes without the system', () => {
    mockDark(true);
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
  });

  it('follows the system preference in system mode', () => {
    mockDark(true);
    expect(systemPrefersDark()).toBe(true);
    expect(resolveTheme('system')).toBe('dark');
    mockDark(false);
    expect(systemPrefersDark()).toBe(false);
    expect(resolveTheme('system')).toBe('light');
  });

  it('applies theme and accent to the document root', () => {
    mockDark(false);
    const resolved = applyTheme('dark', 'mint');
    expect(resolved).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.accent).toBe('mint');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('reacts to store changes and cleans up', () => {
    mockDark(false);
    const cleanup = initTheme();
    expect(document.documentElement.dataset.theme).toBe('light');
    useSettings.getState().setTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    useSettings.getState().setAccent('rose');
    expect(document.documentElement.dataset.accent).toBe('rose');
    cleanup();
  });
});
