import { create } from 'zustand';
import { Browser } from '@capacitor/browser';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

export const UPDATE_REPOSITORY = 'Baschar2010/ZENEX-study';
export const CURRENT_VERSION = '1.2.0';
export const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const RELEASE_API = `https://api.github.com/repos/${UPDATE_REPOSITORY}/releases/latest`;
const TRUSTED_RELEASE_PREFIX = `https://github.com/${UPDATE_REPOSITORY}/releases/`;

export interface AvailableUpdate {
  version: string;
  notes: string;
  releaseUrl: string;
  downloadUrl: string;
  sha256: string;
  publishedAt: string;
}

export function compareVersions(left: string, right: string): number {
  const parse = (version: string) => {
    const match = version.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?$/);
    return match ? { parts: match.slice(1, 4).map(Number), pre: match[4] ?? '' } : null;
  };
  const a = parse(left);
  const b = parse(right);
  if (!a || !b) throw new Error('Versionsnummer hat ein ungültiges Format.');
  for (let i = 0; i < 3; i += 1) if (a.parts[i] !== b.parts[i]) return a.parts[i] - b.parts[i];
  if (a.pre === b.pre) return 0;
  if (!a.pre) return 1;
  if (!b.pre) return -1;
  return a.pre.localeCompare(b.pre, undefined, { numeric: true });
}

export function parseLatestRelease(payload: unknown, currentVersion = CURRENT_VERSION): AvailableUpdate | null {
  if (!payload || typeof payload !== 'object') throw new Error('GitHub hat keine gültige Release-Antwort geliefert.');
  const release = payload as Record<string, unknown>;
  const version = typeof release.tag_name === 'string' ? release.tag_name.replace(/^v/i, '') : '';
  if (release.draft || release.prerelease || !version) return null;
  if (compareVersions(version, currentVersion) <= 0) return null;
  const releaseUrl = typeof release.html_url === 'string' ? release.html_url : '';
  if (!releaseUrl.startsWith(`${TRUSTED_RELEASE_PREFIX}tag/`)) {
    throw new Error('Das Release stammt nicht aus dem erwarteten öffentlichen Repository.');
  }
  const assets = Array.isArray(release.assets) ? release.assets as Record<string, unknown>[] : [];
  const asset = assets.find((candidate) => candidate.name === `ZENEX-study-${version}-debug.apk` || candidate.name === `ZENEX-study-${version}.apk`);
  const downloadUrl = typeof asset?.browser_download_url === 'string' ? asset.browser_download_url : '';
  const digest = typeof asset?.digest === 'string' ? asset.digest : '';
  if (!downloadUrl.startsWith(`${TRUSTED_RELEASE_PREFIX}download/`) || !/^sha256:[a-f0-9]{64}$/i.test(digest)) {
    throw new Error('Das Release enthält keine geprüfte HTTPS-APK mit SHA-256-Prüfsumme.');
  }
  return {
    version,
    notes: typeof release.body === 'string' ? release.body : '',
    releaseUrl,
    downloadUrl,
    sha256: digest.slice('sha256:'.length).toLowerCase(),
    publishedAt: typeof release.published_at === 'string' ? release.published_at : '',
  };
}

interface UpdateState {
  update: AvailableUpdate | null;
  checking: boolean;
  checkedAt: string | null;
  error: string | null;
  check: () => Promise<AvailableUpdate | null>;
  dismiss: () => void;
}

let lastNotificationVersion: string | null = null;
try { lastNotificationVersion = localStorage.getItem('zenex-last-update-notification'); } catch { /* storage unavailable */ }

async function notifyIfAllowed(update: AvailableUpdate): Promise<void> {
  if (!Capacitor.isNativePlatform() || lastNotificationVersion === update.version) return;
  const { display } = await LocalNotifications.checkPermissions();
  if (display !== 'granted') return;
  await LocalNotifications.schedule({ notifications: [{
    id: 1001,
    title: `ZENEX study ${update.version} verfügbar`,
    body: 'Öffne ZENEX study, um die Änderungen zu lesen und das Update herunterzuladen.',
    schedule: { at: new Date(Date.now() + 1000) },
    extra: { releaseUrl: update.releaseUrl },
  }] });
  lastNotificationVersion = update.version;
  try { localStorage.setItem('zenex-last-update-notification', update.version); } catch { /* session-only notification guard */ }
}

export async function requestUpdateNotifications(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  const result = await LocalNotifications.requestPermissions();
  return result.display === 'granted';
}

export async function openUpdateDownload(update: AvailableUpdate): Promise<void> {
  if (!update.downloadUrl.startsWith(`${TRUSTED_RELEASE_PREFIX}download/`)) throw new Error('Unsichere Download-Adresse abgewiesen.');
  await Browser.open({ url: update.downloadUrl });
}

export const useUpdateStore = create<UpdateState>((set, get) => ({
  update: null,
  checking: false,
  checkedAt: null,
  error: null,
  dismiss: () => set({ update: null }),
  check: async () => {
    if (get().checking) return get().update;
    set({ checking: true, error: null });
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(response.status === 404 ? 'Es gibt noch kein öffentliches GitHub-Release.' : `GitHub antwortete mit HTTP ${response.status}.`);
      const update = parseLatestRelease(await response.json());
      set({ update, checkedAt: new Date().toISOString(), error: null });
      if (update) await notifyIfAllowed(update).catch(() => undefined);
      return update;
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Update-Prüfung fehlgeschlagen.' });
      return null;
    } finally {
      window.clearTimeout(timer);
      set({ checking: false });
    }
  },
}));
