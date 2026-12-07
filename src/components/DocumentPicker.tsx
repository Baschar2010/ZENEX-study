import { Check, FileText, Image as ImageIcon } from 'lucide-react';
import { useData } from '../store/data';
import { Badge, Button, EmptyState, Modal } from './ui';
import { cn, formatBytes, formatDate } from '../lib/utils';

export function DocumentPicker({ open, onClose, selected, onChange }: {
  open: boolean;
  onClose: () => void;
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const documents = useData((state) => state.documents);
  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Dokumente als Grundlage"
      description="Die KI erhält Auszüge der ausgewählten Dateien. Im Offline-Modus werden Dokumente nicht an einen Dienst gesendet."
      size="lg"
      footer={<Button variant="primary" onClick={onClose}>Auswahl übernehmen ({selected.length})</Button>}
    >
      {!documents.length ? (
        <EmptyState
          compact
          icon={<FileText size={22} />}
          title="Noch keine Dokumente"
          description="Lade zuerst ein Arbeitsblatt, eine alte Klassenarbeit oder Notizen hoch."
        />
      ) : (
        <div className="pick-list">
          {documents.map((doc) => {
            const active = selected.includes(doc.id);
            const isImage = doc.mime.startsWith('image/');
            return (
              <button key={doc.id} type="button" className={cn('pick-row', active && 'pick-row-active')} onClick={() => toggle(doc.id)}>
                <span className="pick-icon">{isImage ? <ImageIcon size={17} /> : <FileText size={17} />}</span>
                <span className="pick-copy">
                  <span className="pick-name">{doc.name}</span>
                  <span className="pick-meta">{doc.subject} · {formatBytes(doc.size)} · {formatDate(doc.createdAt)}</span>
                </span>
                <span className={cn('pick-check', active && 'pick-check-on')}>{active ? <Check size={13} /> : null}</span>
              </button>
            );
          })}
        </div>
      )}
      {selected.length ? (
        <div className="pick-selected">
          <Badge tone="primary">{selected.length} ausgewählt</Badge>
          <button type="button" className="link-btn" onClick={() => onChange([])}>Auswahl löschen</button>
        </div>
      ) : null}
    </Modal>
  );
}
