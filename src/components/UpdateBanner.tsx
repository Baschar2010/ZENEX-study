import { Download, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from './ui';
import { CURRENT_VERSION, openUpdateDownload, useUpdateStore } from '../lib/updates';

export function UpdateBanner() {
  const update = useUpdateStore((state) => state.update);
  const dismiss = useUpdateStore((state) => state.dismiss);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!update) return null;

  const download = async () => {
    setBusy(true);
    setError('');
    try {
      await openUpdateDownload(update);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Download konnte nicht geöffnet werden.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="update-banner" role="status" aria-live="polite">
      <div className="update-banner-copy">
        <strong>ZENEX study {update.version} ist verfügbar</strong>
        <span>Installiert: {CURRENT_VERSION} · {update.notes.split(/\r?\n/).find((line) => line.trim())?.replace(/^#+\s*/, '').slice(0, 180) || 'Release-Hinweise ansehen.'}</span>
        {error ? <span className="update-error" role="alert">{error}</span> : null}
      </div>
      <Button size="sm" variant="primary" icon={<Download size={15} />} onClick={() => void download()} loading={busy}>Download</Button>
      <button type="button" className="update-dismiss" aria-label="Update-Hinweis schließen" onClick={dismiss}><X size={17} /></button>
    </aside>
  );
}
