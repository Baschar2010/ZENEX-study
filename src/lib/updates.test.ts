import { afterEach, describe, expect, it, vi } from 'vitest';
import { compareVersions, CURRENT_VERSION, parseLatestRelease, UPDATE_CHECK_INTERVAL_MS, UPDATE_REPOSITORY, useUpdateStore } from './updates';

const release = (tag: string) => ({
  tag_name: tag,
  draft: false,
  prerelease: false,
  html_url: `https://github.com/${UPDATE_REPOSITORY}/releases/tag/${tag}`,
  body: 'Fehlerbehebungen und Verbesserungen.',
  published_at: '2026-12-07T12:00:00Z',
  assets: [{ name: `ZENEX-study-${tag.replace(/^v/, '')}-debug.apk`, browser_download_url: `https://github.com/${UPDATE_REPOSITORY}/releases/download/${tag}/ZENEX-study-${tag.replace(/^v/, '')}-debug.apk`, digest: `sha256:${'a'.repeat(64)}` }],
});

afterEach(() => { vi.unstubAllGlobals(); useUpdateStore.setState({ update: null, error: null, checkedAt: null, checking: false }); });

describe('update checks', () => {
  it('compares semantic versions including prereleases', () => {
    expect(compareVersions('v1.0.0', '1.0.0')).toBe(0);
    expect(compareVersions('1.0.0', '1.0.1')).toBeLessThan(0);
    expect(compareVersions('2.0.0', '1.99.99')).toBeGreaterThan(0);
    expect(compareVersions('1.0.0-rc.2', '1.0.0')).toBeLessThan(0);
    expect(() => compareVersions('latest', '1.0.0')).toThrow();
  });

  it('shows only newer stable releases with a trusted HTTPS APK and SHA-256 digest', () => {
    expect(CURRENT_VERSION).toBe('1.2.0');
    expect(parseLatestRelease(release('v1.0.0'))).toBeNull();
    expect(parseLatestRelease(release('v1.2.0'))).toBeNull();
    expect(parseLatestRelease(release('v1.2.1'))).toMatchObject({ version: '1.2.1', sha256: 'a'.repeat(64), notes: 'Fehlerbehebungen und Verbesserungen.' });
    expect(parseLatestRelease({ ...release('v1.2.1'), prerelease: true })).toBeNull();
    expect(() => parseLatestRelease({ ...release('v1.2.1'), html_url: 'https://evil.example/release' })).toThrow(/Repository/);
    expect(() => parseLatestRelease({ ...release('v1.2.1'), assets: [] })).toThrow(/SHA-256/);
  });

  it('checks the public repository and produces no update alert when current', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(release('v1.0.0')), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    expect(await useUpdateStore.getState().check()).toBeNull();
    expect(fetch.mock.calls[0]?.[0]).toBe(`https://api.github.com/repos/${UPDATE_REPOSITORY}/releases/latest`);
    expect(useUpdateStore.getState().checkedAt).toBeTruthy();
    expect(useUpdateStore.getState().update).toBeNull();
    expect(UPDATE_CHECK_INTERVAL_MS).toBe(21_600_000);
  });
});
