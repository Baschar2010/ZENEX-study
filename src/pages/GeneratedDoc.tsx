import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, FilePlus2, FolderOpen, RefreshCw, Trash2 } from 'lucide-react';
import { useData } from '../store/data';
import { GeneratedDocView } from '../components/GeneratedDocView';
import { PdfPreview } from '../components/PdfPreview';
import { Button, Card, ConfirmDialog, EmptyState, useToast } from '../components/ui';

export function GeneratedDocPage() {
  const { docId = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const generated = useData((state) => state.generated);
  const deleteGenerated = useData((state) => state.deleteGenerated);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const doc = generated.find((item) => item.id === docId);

  if (!doc) {
    return (
      <EmptyState
        icon={<FolderOpen size={26} />}
        title="Material nicht gefunden"
        description="Das Dokument wurde gelöscht oder ist auf diesem Gerät nicht vorhanden."
        action={<Button variant="primary" onClick={() => navigate('/erstellen')}>Zur Materialwerkstatt</Button>}
      />
    );
  }

  const tab = doc.kind === 'exam' ? 'exam' : doc.kind === 'worksheet' ? 'worksheet' : 'studysheet';

  return (
    <div className="generated-doc-page">
      <button type="button" className="back-link" onClick={() => navigate('/erstellen')}><ArrowLeft size={15} /> Erstellen</button>
      <GeneratedDocView
        doc={doc}
        actions={
          <>
            <Button variant="secondary" icon={<FolderOpen size={16} />} onClick={() => navigate(`/erstellen?tab=${tab}&doc=${doc.id}`)}>Als Vorlage</Button>
            <Button variant="secondary" icon={<RefreshCw size={16} />} onClick={() => navigate(`/erstellen?tab=${tab}`)}>Neu erstellen</Button>
            <Button variant="primary" icon={<Download size={16} />} onClick={() => setPreviewOpen(true)}>PDF prüfen & speichern</Button>
            <Button variant="ghost" icon={<Trash2 size={16} />} onClick={() => setDeleteOpen(true)}>Löschen</Button>
          </>
        }
      />

      <Card className="doc-pdf-hint">
        <span className="tip-icon"><FilePlus2 size={18} /></span>
        <div>
          <strong>PDF mit Layoutprüfung</strong>
          <p>Die Vorschau rendert das A4-PDF Seite für Seite. So siehst du vor dem Speichern, ob Umbrüche, Tabellen und Antwortflächen sauber gesetzt sind.</p>
        </div>
      </Card>

      <PdfPreview doc={doc} open={previewOpen} onClose={() => setPreviewOpen(false)} />
      <ConfirmDialog
        open={deleteOpen}
        title="Material löschen?"
        message="Das generierte Dokument wird von diesem Gerät entfernt. Ein bereits gespeichertes PDF bleibt bestehen."
        confirmLabel="Löschen"
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await deleteGenerated(doc.id);
          toast.push('Material gelöscht.', 'info');
          navigate('/erstellen');
        }}
      />
    </div>
  );
}
