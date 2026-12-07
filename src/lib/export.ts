import { Capacitor } from '@capacitor/core';
import { downloadBlob } from './utils';

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(blob);
  });
}

export type SaveResult = 'downloaded' | 'shared';

/**
 * Saves the PDF on the web as a download and on Android through the cache
 * directory plus the system share sheet. No network access is involved.
 */
export async function savePdf(blob: Blob, filename: string, mode: 'download' | 'share' = 'download'): Promise<SaveResult> {
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const data = await blobToBase64(blob);
    const written = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache, recursive: true });
    await Share.share({ title: filename, url: written.uri, dialogTitle: 'ZENEX study PDF' });
    return 'shared';
  }

  if (mode === 'share' && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([blob], filename, { type: 'application/pdf' });
    const shareData: ShareData = { files: [file], title: filename, text: 'Erstellt mit ZENEX study' };
    if (!navigator.canShare || navigator.canShare({ files: [file] })) {
      try {
        await navigator.share(shareData);
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
      }
    }
  }

  downloadBlob(blob, filename);
  return 'downloaded';
}
