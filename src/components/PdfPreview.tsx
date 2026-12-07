import { useEffect, useState } from 'react';
import { Download, FileWarning, Share2 } from 'lucide-react';
import type { GeneratedDocument } from '../lib/types';
import { buildPdf, pdfFileName, previewPdfPages } from '../lib/pdf';
import { savePdf } from '../lib/export';
import { Button, Modal, Spinner } from './ui';

export function PdfPreview({ doc, open, onClose }: { doc: GeneratedDocument | null; open: boolean; onClose: () => void }) {
  const [pages, setPages] = useState<string[]>([]);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'download' | 'share' | null>(null);

  useEffect(() => {
    if (!open || !doc) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPages([]);
    setBlob(null);
    (async () => {
      try {
        const pdf = buildPdf(doc);
        const output = pdf.output('blob');
        const rendered = await previewPdfPages(output);
        if (cancelled) return;
        setBlob(output);
        setPages(rendered);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Die PDF-Vorschau konnte nicht erstellt werden.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [open, doc]);

  const handleSave = async (mode: 'download' | 'share') => {
    if (!doc) return;
    setBusy(mode);
    try {
      await savePdf(blob ?? buildPdf(doc).output('blob'), pdfFileName(doc), mode);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Das PDF konnte nicht gespeichert werden.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="PDF-Vorschau"
      description={doc ? `${pdfFileName(doc)} · A4 · ${pages.length || '…'} Seiten` : undefined}
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Schließen</Button>
          <Button variant="secondary" icon={<Share2 size={16} />} loading={busy === 'share'} onClick={() => handleSave('share')} disabled={loading || !doc}>
            Teilen
          </Button>
          <Button variant="primary" icon={<Download size={16} />} loading={busy === 'download'} onClick={() => handleSave('download')} disabled={loading || !doc}>
            PDF speichern
          </Button>
        </>
      }
    >
      {loading ? <div className="pdf-loading"><Spinner label="PDF wird gerendert und geprüft …" /></div> : null}
      {error ? (
        <div className="inline-note note-danger">
          <FileWarning size={17} className="note-icon" aria-hidden />
          <div>
            <strong className="note-title">PDF konnte nicht erstellt werden</strong>
            <div className="note-body">{error}</div>
          </div>
        </div>
      ) : null}
      {!loading && pages.length ? (
        <div className="pdf-pages">
          {pages.map((page, index) => (
            <figure key={index} className="pdf-page">
              <img src={page} alt={`PDF Seite ${index + 1}`} loading="lazy" />
              <figcaption>Seite {index + 1} von {pages.length}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}
    </Modal>
  );
}
