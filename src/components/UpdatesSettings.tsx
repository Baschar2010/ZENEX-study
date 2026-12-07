import { useState } from 'react';
import { Bell, Download, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button, Card, InlineNote } from './ui';
import { CURRENT_VERSION, openUpdateDownload, requestUpdateNotifications, useUpdateStore } from '../lib/updates';
import { useToast } from './ui';

export function UpdatesSettings() {
  const toast = useToast();
  const { update, checking, checkedAt, error, check } = useUpdateStore();
  const [downloading, setDownloading] = useState(false);
  const [permissionBusy, setPermissionBusy] = useState(false);
  const [permission, setPermission] = useState<string>('');

  const download = async () => {
    if (!update || !window.confirm(`ZENEX study ${update.version} im Browser herunterladen? Android fragt vor der Installation erneut nach deiner Zustimmung.`)) return;
    setDownloading(true);
    try { await openUpdateDownload(update); }
    catch (cause) { toast.push(cause instanceof Error ? cause.message : 'Download konnte nicht geöffnet werden.', 'danger'); }
    finally { setDownloading(false); }
  };

  const enableNotifications = async () => {
    setPermissionBusy(true);
    try {
      const granted = await requestUpdateNotifications();
      setPermission(granted ? 'Benachrichtigungen sind erlaubt.' : 'Berechtigung wurde nicht erteilt. Update-Hinweise erscheinen weiterhin in der App.');
    } catch (cause) { setPermission(cause instanceof Error ? cause.message : 'Berechtigung konnte nicht geprüft werden.'); }
    finally { setPermissionBusy(false); }
  };

  return (
    <div className="stack-lg">
      <Card>
        <h3 className="card-title"><RefreshCw size={17} /> App-Version</h3>
        <p>Installierte Version: <strong>{CURRENT_VERSION}</strong></p>
        <p className="muted small">Beim App-Start, beim Zurückkehren zur App und danach alle sechs Stunden wird das neueste stabile Release von Baschar2010/ZENEX-study geprüft. Ohne neue Version erscheint kein Hinweis.</p>
        <div className="row-actions">
          <Button variant="secondary" icon={<RefreshCw size={16} />} onClick={() => void check()} loading={checking}>Jetzt prüfen</Button>
          <Button variant="ghost" icon={<Bell size={16} />} onClick={() => void enableNotifications()} loading={permissionBusy}>Android-Benachrichtigungen erlauben</Button>
        </div>
        {checkedAt ? <p className="muted small">Zuletzt geprüft: {new Date(checkedAt).toLocaleString('de-DE')}</p> : null}
        {permission ? <p className="muted small" role="status">{permission}</p> : null}
        {error ? <InlineNote tone="warning" title="Update-Prüfung nicht möglich">{error}</InlineNote> : null}
      </Card>

      <Card>
        <h3 className="card-title"><ShieldCheck size={17} /> Update-Status</h3>
        {update ? (
          <>
            <p><strong>Version {update.version} ist verfügbar.</strong></p>
            <p className="muted small">{update.notes || 'Im GitHub-Release stehen die Versionshinweise.'}</p>
            <p className="muted small">SHA-256 der APK: <code>{update.sha256}</code></p>
            <div className="row-actions">
              <Button variant="primary" icon={<Download size={16} />} onClick={() => void download()} loading={downloading}>APK herunterladen</Button>
              <a className="external-link" href={update.releaseUrl} target="_blank" rel="noopener noreferrer">Release ansehen <ExternalLink size={14} /></a>
            </div>
            <p className="muted small">Der Download wird über HTTPS von github.com geöffnet. Die App installiert nichts im Hintergrund: Android zeigt seine eigene Installationsbestätigung.</p>
          </>
        ) : checking ? <p>GitHub-Releases werden geprüft …</p>
          : checkedAt ? <InlineNote tone="success" title={`Du verwendest Version ${CURRENT_VERSION}`}>Es wurde kein neueres stabiles Release gefunden.</InlineNote>
            : <p className="muted">Noch keine Update-Prüfung durchgeführt.</p>}
      </Card>
    </div>
  );
}
