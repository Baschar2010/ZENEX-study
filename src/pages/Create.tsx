import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FilePlus2,
  FileText,
  Layers,
  PenLine,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useData } from '../store/data';
import type { CorrectionResult, GeneratedDocument } from '../lib/types';
import { GenerateForm } from '../features/create/GenerateForm';
import { CorrectionForm, CorrectionResultView } from '../features/correct/Correction';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Modal, PageHeader, Tabs, useToast } from '../components/ui';
import { formatRelative } from '../lib/time';

type CreateTab = 'exam' | 'worksheet' | 'studysheet' | 'karten' | 'quiz' | 'korrektur';

const TABS: { id: CreateTab; label: string; icon: typeof FilePlus2 }[] = [
  { id: 'exam', label: 'Klassenarbeit', icon: FilePlus2 },
  { id: 'worksheet', label: 'Arbeitsblatt', icon: FileText },
  { id: 'studysheet', label: 'Lernzettel', icon: BookOpen },
  { id: 'karten', label: 'Lernkarten', icon: Layers },
  { id: 'quiz', label: 'Quiz', icon: CheckCircle2 },
  { id: 'korrektur', label: 'Lösung prüfen', icon: ClipboardCheck },
];

const KIND_LABEL: Record<GeneratedDocument['kind'], string> = {
  exam: 'Klassenarbeit',
  worksheet: 'Arbeitsblatt',
  studysheet: 'Lernzettel',
};

export function CreatePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const generated = useData((state) => state.generated);
  const corrections = useData((state) => state.corrections);
  const deleteGenerated = useData((state) => state.deleteGenerated);
  const deleteCorrection = useData((state) => state.deleteCorrection);
  const [deleting, setDeleting] = useState<GeneratedDocument | null>(null);
  const [deletingCorrection, setDeletingCorrection] = useState<CorrectionResult | null>(null);
  const [viewingCorrection, setViewingCorrection] = useState<CorrectionResult | null>(null);

  const tabParam = params.get('tab');
  const tab: CreateTab = TABS.some((item) => item.id === tabParam) ? (tabParam as CreateTab) : 'exam';
  const presetDocumentId = params.get('doc') ?? undefined;

  const recent = useMemo(() => generated.slice(0, 6), [generated]);

  const changeTab = (next: CreateTab) => {
    setParams((current) => {
      const copy = new URLSearchParams(current);
      copy.set('tab', next);
      copy.delete('doc');
      return copy;
    }, { replace: true });
  };

  return (
    <div className="create-page">
      <PageHeader
        eyebrow="Materialwerkstatt"
        title="Erstellen"
        subtitle="Klassenarbeiten, Arbeitsblätter, Lernzettel, Karten, Quizze – oder eine Lösung prüfen lassen."
        actions={<Badge tone="primary" dot><Sparkles size={13} /> KI optional</Badge>}
      />

      <Tabs items={TABS.map(({ id, label, icon: Icon }) => ({ id, label, icon: <Icon size={16} /> }))} value={tab} onChange={changeTab} className="create-tabs" />

      <div className="create-layout">
        <div className="create-main">
          {tab === 'korrektur' ? (
            <CorrectionForm onSaved={(result) => setViewingCorrection(result)} />
          ) : (
            <GenerateForm key={`${tab}-${presetDocumentId ?? ''}`} kind={tab === 'karten' ? 'cards' : tab} presetDocumentId={presetDocumentId} />
          )}
        </div>

        <aside className="create-side">
          <Card>
            <div className="card-header">
              <div>
                <h3 className="card-title"><FileText size={17} /> Zuletzt erstellt</h3>
                <p className="card-subtitle">Deine letzten Materialien.</p>
              </div>
            </div>
            {recent.length ? (
              <div className="side-doc-list">
                {recent.map((doc) => (
                  <div key={doc.id} className="side-doc-row">
                    <button type="button" className="side-doc-main" onClick={() => navigate(`/erstellen/dok/${doc.id}`)}>
                      <span className="side-doc-icon"><FileText size={16} /></span>
                      <span className="side-doc-copy">
                        <strong>{doc.title}</strong>
                        <small>{KIND_LABEL[doc.kind]} · {formatRelative(doc.createdAt)}</small>
                      </span>
                      <ArrowRight size={14} />
                    </button>
                    <button type="button" className="icon-btn danger-hover" aria-label="Material löschen" onClick={() => setDeleting(doc)}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted small">Noch nichts erstellt. Dein erstes Material erscheint hier.</p>
            )}
          </Card>

          <Card>
            <div className="card-header">
              <div>
                <h3 className="card-title"><FileCheck2 size={17} /> Lösungsprüfungen</h3>
                <p className="card-subtitle">Gespeicherte Rückmeldungen.</p>
              </div>
            </div>
            {corrections.length ? (
              <div className="side-doc-list">
                {corrections.slice(0, 5).map((item) => (
                  <div key={item.id} className="side-doc-row">
                    <button type="button" className="side-doc-main" onClick={() => setViewingCorrection(item)}>
                      <span className={cnTone(item.verdict)}>{item.verdict === 'richtig' ? <CheckCircle2 size={16} /> : <FileCheck2 size={16} />}</span>
                      <span className="side-doc-copy">
                        <strong>{item.title}</strong>
                        <small>{item.score} / {item.maxScore} P. · {formatRelative(item.createdAt)}</small>
                      </span>
                      <ArrowRight size={14} />
                    </button>
                    <button type="button" className="icon-btn danger-hover" aria-label="Prüfung löschen" onClick={() => setDeletingCorrection(item)}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted small">Noch keine Lösung geprüft.</p>
            )}
          </Card>

          <Card className="create-help">
            <span className="tip-icon"><PenLine size={18} /></span>
            <div>
              <strong>Qualität vor Menge</strong>
              <p>Prüfe generierte Aufgaben und Lösungen immer fachlich. Besonders bei Offline-Vorlagen ist der Umfang begrenzt und die Auswahl kuratiert.</p>
            </div>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Material löschen?"
        message="Das Material wird von diesem Gerät entfernt. Ein bereits exportiertes PDF bleibt erhalten."
        confirmLabel="Löschen"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) {
            await deleteGenerated(deleting.id);
            toast.push('Material gelöscht.', 'info');
          }
          setDeleting(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingCorrection)}
        title="Lösungsprüfung löschen?"
        message="Die gespeicherte Rückmeldung wird von diesem Gerät entfernt."
        confirmLabel="Löschen"
        onClose={() => setDeletingCorrection(null)}
        onConfirm={async () => {
          if (deletingCorrection) {
            await deleteCorrection(deletingCorrection.id);
            toast.push('Prüfung gelöscht.', 'info');
          }
          setDeletingCorrection(null);
        }}
      />

      <Modal
        open={Boolean(viewingCorrection)}
        onClose={() => setViewingCorrection(null)}
        title="Lösungsprüfung"
        size="xl"
        footer={<Button variant="primary" onClick={() => setViewingCorrection(null)}>Schließen</Button>}
      >
        {viewingCorrection ? <CorrectionResultView result={viewingCorrection} compact /> : null}
      </Modal>
    </div>
  );
}

function cnTone(verdict: CorrectionResult['verdict']): string {
  const tone = verdict === 'richtig' ? 'success' : verdict === 'teilweise' ? 'warning' : verdict === 'falsch' ? 'danger' : 'neutral';
  return `side-doc-icon side-doc-${tone}`;
}

export function CreateEmptyState({ onStart }: { onStart: () => void }) {
  return (
    <EmptyState
      icon={<FilePlus2 size={26} />}
      title="Noch kein Material"
      description="Wähle oben einen Typ und erstelle dein erstes Dokument."
      action={<Button variant="primary" onClick={onStart}>Jetzt starten</Button>}
    />
  );
}
