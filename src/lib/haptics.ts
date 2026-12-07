import { useSettings } from '../store/settings';

export type HapticPattern = 'light' | 'medium' | 'success' | 'warning';

/**
 * Short vibration feedback. Browsers that do not expose the Vibration API
 * (notably iOS Safari and desktop browsers) simply ignore it.
 */
const PATTERNS: Record<HapticPattern, number | number[]> = {
  light: 10,
  medium: 22,
  success: [12, 45, 14],
  warning: [24, 55, 24],
};

export function haptic(pattern: HapticPattern = 'light'): void {
  if (!useSettings.getState().haptics) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(PATTERNS[pattern]);
  } catch {
    // Vibration is a progressive enhancement; never break the action.
  }
}
