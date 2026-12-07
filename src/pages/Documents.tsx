import { useMemo, useRef, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  FileText,
  FileWarning,
  FolderOpen,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useData } from '../store/data';
import { isSupportedFile, SUPPORTED_EXTENSIONS } from '../lib/documents';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Input, PageHeader, Select, useToast } from '../components/ui';
import { cn, formatBytes, formatDate } from '../lib/utils';
import type { DocumentRecord } from '../lib/types';

type KindFilter = 'alle' | 'pdf' | 'bild' | 'text';
type Sort = 'neu' | 'alt' | 'name' | 'groesse';

function docKind(doc: DocumentRecord): KindFilter {
  if (doc.mime.startsWith('image/')) return 'bild';
  if (doc.ext === 'pdf') return 'pdf';
  return 'text';
}

export function DocumentsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const documents = useData((state) => state.documents);
  const importDocument = useData((state) => state.importDocument);
  const deleteDocument = useData((state) => state.deleteDocument);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<KindFilter>('alle');
  const [subject, setSubject] = useState('alle');
  const [sort, setSort] = useState<Sort>('neu');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [deleting, setDeleting] = useState<DocumentRecord | null>(null);

  const subjects = useMemo(() => ['alle', ...new Set(documents.map((doc) => doc.subject))], [documents]);

  const filtered = useMemo(() => {
    const list = documents.filter((doc) => {
      if (kind !== 'alle' && docKind(doc) !== kind) return false;
      if (subject !== 'alle' && doc.subject !== subject) return false;
      if (!query.trim()) return true;
      const haystack = `${doc.name} ${doc.subject} ${doc.topic} ${doc.tags.join(' ')}`.toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    });
    return list.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'de');
      if (sort === 'groesse') return b.size - a.size;
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sort === 'alt' ? diff : -diff;
    });
  }, [documents, kind, subject, query, sort]);

  const importFiles = async (files: File[]) => {
    const supported = files.filter(isSupportedFile);
    const rejected = files.length - supported.length;
    if (rejected) toast.push(`${rejected} Datei(en) haben ein nicht unterstütztes Format.`, 'warning');
    if (!supported.length) return;
    setBusy(true);
    let success = 0;
    for (const file of supported) {
      try {
        await importDocument(file);
        success += 1;
      } catch (cause) {
        toast.push(`${file.name}: ${cause instanceof Error ? cause.message : 'Import fehlgeschlagen'}`, 'danger');
      }
    }
    if (success) toast.push(`${success} ${success === 1 ? 'Dokument' : 'Dokumente'} importiert und analysiert.`, 'success');
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void importFiles(Array.from(event.dataTransfer.files));
  };

  const totalSize = documents.reduce((sum, doc) => sum + doc.size, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Deine Materialien"
        title="Dokumente"
        subtitle={`${documents.length} Dateien · ${formatBytes(totalSize)} · lokal gespeichert`}
        actions={
          <>
            <Button variant="secondary" icon={<Upload size={17} />} onClick={() => inputRef.current?.click()} loading={busy}>Datei importieren</Button>
          </>
        }
      />
      <input
        ref={inputRef}
        type="file"
        hidden
        multiple
        accept=".pdf,.jpg,.jpeg,.png,.txt,.docx"
        onChange={(event) => void importFiles(Array.from(event.target.files ?? []))}
      />

      <div
        className={cn('drop-zone', dragging && 'drop-zone-active')}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click(); }}
      >
        <span className="drop-icon"><Upload size={22} /></span>
        <div>
          <strong>Dateien hierher ziehen oder klicken</strong>
          <p>PDF, JPG, PNG, TXT, DOCX · bis 30 MB pro Datei. Bilder und Scans werden nur mit verbundener KI inhaltlich analysiert.</p>
        </div>
        <Badge tone="neutral">{SUPPORTED_EXTENSIONS.map((ext) => ext.toUpperCase()).join(' · ')}</Badge>
      </div>

      <Card className="filter-bar">
        <div className="search-field">
          <Search size={17} aria-hidden />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Dokumente durchsuchen …" aria-label="Dokumente durchsuchen" />
        </div>
        <Select value={kind} onChange={(event) => setKind(event.target.value as KindFilter)} aria-label="Dateityp">
          <option value="alle">Alle Typen</option>
          <option value="pdf">PDF</option>
          <option value="bild">Bilder</option>
          <option value="text">Text & DOCX</option>
        </Select>
        <Select value={subject} onChange={(event) => setSubject(event.target.value)} aria-label="Fach">
          {subjects.map((item) => <option key={item} value={item}>{item === 'alle' ? 'Alle Fächer' : item}</option>)}
        </Select>
        <Select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Sortierung">
          <option value="neu">Neueste zuerst</option>
          <option value="alt">Älteste zuerst</option>
          <option value="name">Name A–Z</option>
          <option value="groesse">Größte zuerst</option>
        </Select>
      </Card>

      {documents.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FolderOpen size={26} />}
            title="Noch keine Dokumente"
            description="Lade eine alte Klassenarbeit, ein Arbeitsblatt oder deine Notizen hoch. ZENEX erkennt Fach, Thema und Aufgabentypen – und nutzt die Datei auf Wunsch als Grundlage für neue Materialien."
            action={<Button variant="primary" icon={<Upload size={17} />} onClick={() => inputRef.current?.click()}>Erstes Dokument importieren</Button>}
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState compact icon={<FileWarning size={24} />} title="Keine Treffer" description="Passe Suche oder Filter an." action={<Button variant="soft" onClick={() => { setQuery(''); setKind('alle'); setSubject('alle'); }}>Filter zurücksetzen</Button>} />
        </Card>
      ) : (
        <div className="doc-grid">
          {filtered.map((doc) => (
            <Card key={doc.id} className="doc-card">
              <button type="button" className="doc-card-main" onClick={() => navigate(`/dokumente/${doc.id}`)}>
                <span className={cn('doc-file-icon', `file-${docKind(doc)}`)}>
                  {docKind(doc) === 'bild' ? <ImageIcon size={22} /> : <FileText size={22} />}
                </span>
                <span className="doc-card-copy">
                  <strong className="doc-card-name">{doc.name}</strong>
                  <span className="doc-card-meta">{doc.subject} · {doc.topic}</span>
                  <span className="doc-card-sub">{formatBytes(doc.size)} · {formatDate(doc.createdAt)}{doc.pageCount ? ` · ${doc.pageCount} S.` : ''}</span>
                </span>
                <ArrowRight size={16} className="doc-card-arrow" />
              </button>
              <div className="doc-card-foot">
                <div className="doc-badges">
                  <Badge tone="neutral">{doc.ext.toUpperCase()}</Badge>
                  {doc.analysis ? <Badge tone={doc.analysis.source === 'ai' ? 'info' : 'neutral'}>{doc.analysis.source === 'ai' ? 'KI-Analyse' : 'Heuristik'}</Badge> : null}
                  {doc.analysis?.difficulty ? <Badge tone="neutral">{doc.analysis.difficulty}</Badge> : null}
                </div>
                <button type="button" className="icon-btn danger-hover" aria-label="Dokument löschen" onClick={(event) => { event.stopPropagation(); setDeleting(doc); }}><Trash2 size={15} /></button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card className="tip-card">
        <span className="tip-icon"><FileWarning size={18} /></span>
        <div>
          <strong>Datenschutz beim Import</strong>
          <p>Dateien bleiben in IndexedDB auf diesem Gerät. Nur wenn du eine KI-Aktion startest und ein Anbieter verbunden ist, werden Textauszüge oder Bilder an diesen Anbieter gesendet.</p>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Dokument löschen?"
        message={`„${deleting?.name}“ wird inklusive Analyse und extrahiertem Text von diesem Gerät entfernt.`}
        confirmLabel="Dokument löschen"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) {
            await deleteDocument(deleting.id);
            toast.push('Dokument gelöscht.', 'info');
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}
