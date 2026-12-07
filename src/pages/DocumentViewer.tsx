import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  FilePlus2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Pencil,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useData } from '../store/data';
import { useSettings } from '../store/settings';
import { aiAvailability } from '../lib/ai';
import { pdfToImageDataUrls } from '../lib/documents';
import { GRADE_LEVELS, SUBJECTS } from '../lib/types';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, Modal, Select, Spinner, useToast } from '../components/ui';
import { cn, countWords, formatBytes, formatDate } from '../lib/utils';

export function DocumentViewerPage() {
  const { docId = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const documents = useData((state) => state.documents);
  const updateDocument = useData((state) => state.updateDocument);
  const deleteDocument = useData((state) => state.deleteDocument);
  const analyzeDocumentById = useData((state) => state.analyzeDocumentById);
  const ai = useSettings((state) => state.ai);
  const availability = aiAvailability(ai);

  const doc = documents.find((item) => item.id === docId);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [pdfPages, setPdfPages] = useState<string[]>([]);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [showText, setShowText] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('Sonstiges');
  const [topic, setTopic] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [tags, setTags] = useState('');

  const isImage = Boolean(doc?.mime.startsWith('image/'));
  const isPdf = doc?.ext === 'pdf';

  useEffect(() => {
    if (!doc || !isImage) {
      setImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(doc.blob);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [doc, isImage]);

  useEffect(() => {
    if (!doc || !isPdf) {
      setPdfPages([]);
      return;
    }
    let cancelled = false;
    setLoadingPdf(true);
    setPdfError(null);
    pdfToImageDataUrls(doc.blob, 8, 1.5)
      .then((pages) => { if (!cancelled) setPdfPages(pages); })
      .catch((cause) => { if (!cancelled) setPdfError(cause instanceof Error ? cause.message : 'PDF-Vorschau fehlgeschlagen.'); })
      .finally(() => { if (!cancelled) setLoadingPdf(false); });
    return () => { cancelled = true; };
  }, [doc, isPdf]);

  const analysis = doc?.analysis;
  const textWords = useMemo(() => (doc ? countWords(doc.text) : 0), [doc]);

  if (!doc) {
    return (
      <EmptyState
        icon={<FolderOpen size={26} />}
        title="Dokument nicht gefunden"
        description="Die Datei wurde gelöscht oder ist auf diesem Gerät nicht vorhanden."
        action={<Button variant="primary" onClick={() => navigate('/dokumente')}>Zur Dokumentenübersicht</Button>}
      />
    );
  }

  const openEdit = () => {
    setName(doc.name);
    setSubject(doc.subject);
    setTopic(doc.topic);
    setGradeLevel(doc.gradeLevel);
    setTags(doc.tags.join(', '));
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await updateDocument(doc.id, {
        name: name.trim(),
        subject,
        topic: topic.trim(),
        gradeLevel,
        tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      setEditOpen(false);
      toast.push('Dokument aktualisiert.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const analyze = async () => {
    setAnalyzing(true);
    try {
      await analyzeDocumentById(doc.id);
      const next = useData.getState().documents.find((item) => item.id === doc.id);
      toast.push(
        next?.analysis?.source === 'ai' ? 'Analyse mit KI aktualisiert.' : 'Analyse aktualisiert – ohne KI heuristisch aus dem erkannten Text.',
        next?.analysis?.source === 'ai' ? 'success' : 'info',
      );
    } catch (cause) {
      toast.push(cause instanceof Error ? cause.message : 'Analyse fehlgeschlagen.', 'danger');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="doc-viewer">
      <button type="button" className="back-link" onClick={() => navigate('/dokumente')}><ArrowLeft size={15} /> Alle Dokumente</button>

      <header className="doc-viewer-head">
        <div className="doc-viewer-title">
          <span className={cn('doc-file-icon', isImage ? 'file-bild' : 'file-pdf')}>
            {isImage ? <ImageIcon size={24} /> : <FileText size={24} />}
          </span>
          <div>
            <div className="doc-badges">
              <Badge tone="neutral">{doc.ext.toUpperCase()}</Badge>
              <Badge tone={analysis?.source === 'ai' ? 'info' : 'neutral'}>{analysis?.source === 'ai' ? 'KI-Analyse' : 'Heuristische Analyse'}</Badge>
              {analysis?.confidence ? <Badge tone="neutral">{Math.round(analysis.confidence * 100)} % Sicherheit</Badge> : null}
            </div>
            <h1 className="doc-title">{doc.name}</h1>
            <p className="doc-meta">{doc.subject} · {doc.topic} · {formatBytes(doc.size)} · importiert {formatDate(doc.createdAt)}</p>
          </div>
        </div>
        <div className="doc-viewer-actions">
          <Button variant="ghost" icon={<Pencil size={16} />} onClick={openEdit}>Bearbeiten</Button>
          <Button variant="secondary" icon={<RefreshCw size={16} />} loading={analyzing} onClick={() => void analyze()}>Neu analysieren</Button>
          <Button variant="primary" icon={<FilePlus2 size={16} />} onClick={() => navigate(`/erstellen?tab=exam&doc=${doc.id}`)}>Als Grundlage</Button>
          <Button variant="ghost" icon={<Trash2 size={16} />} onClick={() => setDeleteOpen(true)}>Löschen</Button>
        </div>
      </header>

      <div className="doc-viewer-layout">
        <div className="doc-viewer-main">
          <Card className="preview-card">
            <div className="card-header">
              <div>
                <h3 className="card-title"><FileText size={17} /> Vorschau</h3>
                <p className="card-subtitle">{isImage ? 'Bildvorschau' : isPdf ? `${doc.pageCount ?? pdfPages.length ?? '–'} Seiten · erste 8 gerendert` : 'Textvorschau der extrahierten Inhalte'}</p>
              </div>
              {doc.text ? (
                <Button size="sm" variant="soft" icon={<ChevronDown size={15} />} onClick={() => setShowText((value) => !value)}>
                  {showText ? 'Text ausblenden' : 'Extrahierter Text'}
                </Button>
              ) : null}
            </div>

            {isImage && imageUrl ? (
              <div className="image-preview"><img src={imageUrl} alt={doc.name} /></div>
            ) : isPdf ? (
              loadingPdf ? <Spinner label="PDF-Seiten werden gerendert …" /> : pdfError ? (
                <p className="muted">Die PDF-Vorschau konnte nicht gerendert werden: {pdfError}. Der Text wurde trotzdem extrahiert.</p>
              ) : (
                <div className="pdf-pages doc-pdf-pages">
                  {pdfPages.map((page, index) => (
                    <figure key={index} className="pdf-page">
                      <img src={page} alt={`Seite ${index + 1}`} loading="lazy" />
                      <figcaption>Seite {index + 1}</figcaption>
                    </figure>
                  ))}
                </div>
              )
            ) : (
              <div className="text-preview">
                {doc.text ? <pre>{doc.text.slice(0, 6000)}{doc.text.length > 6000 ? '\n\n… (gekürzt)' : ''}</pre> : <p className="muted">Kein Text extrahierbar. Bei Bildern ist dafür eine KI-Analyse nötig.</p>}
              </div>
            )}

            {showText && doc.text ? (
              <div className="extracted-text">
                <div className="extracted-text-head">
                  <strong>Extrahierter Text</strong>
                  <span className="muted small">{textWords} Wörter · {doc.text.length} Zeichen</span>
                </div>
                <pre>{doc.text}</pre>
              </div>
            ) : null}
          </Card>
        </div>

        <aside className="doc-viewer-side">
          <Card>
            <h3 className="card-title"><Sparkles size={17} /> Analyse</h3>
            {analysis ? (
              <div className="analysis-block">
                <p className="analysis-summary">{analysis.summary}</p>
                <dl className="context-list">
                  <div><dt>Fach</dt><dd>{analysis.subject}</dd></div>
                  <div><dt>Thema</dt><dd>{analysis.topic}</dd></div>
                  <div><dt>Niveau</dt><dd>{analysis.difficulty}</dd></div>
                  <div><dt>Quelle</dt><dd>{analysis.source === 'ai' ? 'KI' : 'Heuristik (lokal)'}</dd></div>
                </dl>
                {analysis.taskTypes.length ? (
                  <div className="analysis-tags">
                    <span className="analysis-label">Aufgabentypen</span>
                    <div className="chip-row">{analysis.taskTypes.map((type) => <Badge key={type} tone="neutral">{type}</Badge>)}</div>
                  </div>
                ) : null}
                {analysis.structure.length ? (
                  <div className="analysis-tags">
                    <span className="analysis-label">Struktur</span>
                    <div className="chip-row">{analysis.structure.map((entry) => <Badge key={entry} tone="neutral">{entry}</Badge>)}</div>
                  </div>
                ) : null}
                {analysis.keywords.length ? (
                  <div className="analysis-tags">
                    <span className="analysis-label">Schlüsselbegriffe</span>
                    <div className="chip-row">{analysis.keywords.map((keyword) => <span key={keyword} className="keyword-chip">{keyword}</span>)}</div>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="muted small">Noch keine Analyse gespeichert.</p>
            )}
            {!availability.ready ? (
              <div className="inline-note note-info">
                <ShieldAlert size={16} className="note-icon" />
                <div><strong className="note-title">Lokale Analyse</strong><div className="note-body">Ohne KI werden nur eingebetteter Text und einfache Muster ausgewertet. Bilder und Handschrift bleiben unerkannt.</div></div>
              </div>
            ) : null}
          </Card>

          <Card>
            <h3 className="card-title"><FolderOpen size={17} /> Metadaten</h3>
            <dl className="context-list">
              <div><dt>Dateiname</dt><dd className="break-word">{doc.name}</dd></div>
              <div><dt>Format</dt><dd>{doc.ext.toUpperCase()}</dd></div>
              <div><dt>Größe</dt><dd>{formatBytes(doc.size)}</dd></div>
              <div><dt>Seiten</dt><dd>{doc.pageCount ?? '–'}</dd></div>
              <div><dt>Klassenstufe</dt><dd>{doc.gradeLevel || '–'}</dd></div>
              <div><dt>Aktualisiert</dt><dd>{formatDate(doc.updatedAt)}</dd></div>
            </dl>
            {doc.tags.length ? <div className="chip-row">{doc.tags.map((tag) => <span key={tag} className="keyword-chip">#{tag}</span>)}</div> : null}
          </Card>
        </aside>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Dokument bearbeiten"
        description="Name, Fach und Thema helfen bei Suche und beim Erstellen neuer Materialien."
        size="md"
        footer={<><Button variant="ghost" onClick={() => setEditOpen(false)}>Abbrechen</Button><Button variant="primary" onClick={saveEdit} loading={busy} disabled={!name.trim()}>Speichern</Button></>}
      >
        <div className="stack">
          <Field label="Name"><Input value={name} onChange={(event) => setName(event.target.value)} /></Field>
          <div className="form-grid">
            <Field label="Fach">
              <Select value={subject} onChange={(event) => setSubject(event.target.value)}>
                {SUBJECTS.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </Select>
            </Field>
            <Field label="Klassenstufe">
              <Select value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)}>
                <option value="">Nicht angegeben</option>
                {GRADE_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Thema"><Input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="z. B. Bruchrechnung" /></Field>
          <Field label="Tags" hint="Mehrere Tags mit Komma trennen."><Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="klausur, übung, kapitel 3" /></Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Dokument löschen?"
        message={`„${doc.name}“ wird inklusive Analyse und extrahiertem Text von diesem Gerät entfernt.`}
        confirmLabel="Dokument löschen"
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await deleteDocument(doc.id);
          toast.push('Dokument gelöscht.', 'info');
          navigate('/dokumente');
        }}
      />
    </div>
  );
}
