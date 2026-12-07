import { describe, expect, it } from 'vitest';
import { isMobileNavActive, parentPathForBack } from './AppShell';

describe('Android back navigation', () => {
  it('returns from a focused AI chat to learning and from detail pages to their lists', () => {
    expect(parentPathForBack('/lernen/chat')).toBe('/lernen');
    expect(parentPathForBack('/lernen/karten/deck-1')).toBe('/lernen/karten');
    expect(parentPathForBack('/lernen/quiz/quiz-1')).toBe('/lernen/quiz');
    expect(parentPathForBack('/erstellen/dok/doc-1')).toBe('/erstellen');
    expect(parentPathForBack('/dokumente/doc-1')).toBe('/dokumente');
  });

  it('clears nested settings before returning home and minimizes at the home screen', () => {
    expect(parentPathForBack('/profil', '?tab=ki')).toBe('/profil');
    expect(parentPathForBack('/fortschritt')).toBe('/');
    expect(parentPathForBack('/')).toBeNull();
  });

  it('keeps the selected mobile section aligned with nested routes', () => {
    expect(isMobileNavActive('/lernen', '/lernen/karten')).toBe(true);
    expect(isMobileNavActive('/lernen', '/lernen/chat')).toBe(false);
    expect(isMobileNavActive('/dokumente', '/dokumente/doc-1')).toBe(true);
    expect(isMobileNavActive('/fortschritt', '/fortschritt')).toBe(true);
  });
});
