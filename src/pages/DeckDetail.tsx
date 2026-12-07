import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Eye,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useData } from '../store/data';
import { SUBJECTS, type Card } from '../lib/types';
import { dueCards, nextReviewLabel, retentionLabel, type ReviewRating } from '../lib/srs';
import { Badge, Button, Card as UiCard, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Progress, Select, Tabs, Textarea, useToast } from '../components/ui';
import { cn, formatDate } from '../lib/utils';
import { haptic } from '../lib/haptics';

const RATING_META: { id: ReviewRating; label: string; hint: string; className: string }[] = [
  { id: 'again', label: 'Nochmal', hint: 'in 10 Min.', className: 'rating-again' },
  { id: 'hard', label: 'Schwer', hint: 'kurzer Abstand', className: 'rating-hard' },
  { id: 'good', label: 'Gut', hint: 'normaler Abstand', className: 'rating-good' },
  { id: 'easy', label: 'Leicht', hint: 'langer Abstand', className: 'rating-easy' },
];

type TabId = 'lernen' | 'karten';

export function DeckDetailPage() {
  const { deckId = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const decks = useData((state) => state.decks);
  const allCards = useData((state) => state.cards);
  const addCard = useData((state) => state.addCard);
  const updateCard = useData((state) => state.updateCard);
  const deleteCard = useData((state) => state.deleteCard);
  const reviewCard = useData((state) => state.reviewCard);
  const updateDeck = useData((state) => state.updateDeck);
  const deleteDeck = useData((state) => state.deleteDeck);

  const deck = decks.find((item) => item.id === deckId);
  const cards = useMemo(() => allCards.filter((card) => card.deckId === deckId), [allCards, deckId]);
  const due = useMemo(() => dueCards(cards), [cards]);

  const [tab, setTab] = useState<TabId>('lernen');
  const [queue, setQueue] = useState<Card[] | null>(null);
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [ratings, setRatings] = useState<Record<ReviewRating, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const [busy, setBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [editing, setEditing] = useState<Card | null>(null);
  const [editFront, setEditFront] = useState('');
  const [editBack, setEditBack] = useState('');
  const [deletingCard, setDeletingCard] = useState<Card | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deckName, setDeckName] = useState('');
  const [deckSubject, setDeckSubject] = useState('Mathematik');
  const [deleteDeckOpen, setDeleteDeckOpen] = useState(false);

  if (!deck) {
    return (
      <EmptyState
        icon={<Layers size={26} />}
        title="Kartenset nicht gefunden"
        description="Das Set wurde gelöscht oder existiert auf diesem Gerät nicht."
        action={<Button variant="primary" onClick={() => navigate('/lernen/karten')}>Zur Übersicht</Button>}
      />
    );
  }

  const current = queue && position < queue.length ? queue[position] : null;
  const sessionDone = Boolean(queue && position >= queue.length);
  const reviewed = ratings.again + ratings.hard + ratings.good + ratings.easy;

  const startSession = (practiceAll = false) => {
    const source = practiceAll ? [...cards].sort(() => Math.random() - 0.5) : due;
    if (!source.length) {
      toast.push('Alle Karten sind für heute wiederholt.', 'success');
      return;
    }
    setQueue(source);
    setPosition(0);
    setRevealed(false);
    setRatings({ again: 0, hard: 0, good: 0, easy: 0 });
    setTab('lernen');
  };

  const rate = async (rating: ReviewRating) => {
    if (!current || busy) return;
    setBusy(true);
    try {
      await reviewCard(current.id, rating);
      haptic(rating === 'again' ? 'warning' : rating === 'easy' ? 'success' : 'light');
      setRatings((previous) => ({ ...previous, [rating]: previous[rating] + 1 }));
      setRevealed(false);
      setPosition((value) => value + 1);
    } catch {
      toast.push('Die Bewertung konnte nicht gespeichert werden.', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const submitCard = async (event: FormEvent) => {
    event.preventDefault();
    if (!front.trim() || !back.trim()) return;
    setBusy(true);
    try {
      await addCard(deck.id, front, back);
      setFront('');
      setBack('');
      setAddOpen(false);
      toast.push('Karte hinzugefügt.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (card: Card) => {
    setEditing(card);
    setEditFront(card.front);
    setEditBack(card.back);
  };

  const saveEdit = async () => {
    if (!editing || !editFront.trim() || !editBack.trim()) return;
    setBusy(true);
    try {
      await updateCard(editing.id, { front: editFront.trim(), back: editBack.trim() });
      setEditing(null);
      toast.push('Karte aktualisiert.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const openRename = () => {
    setDeckName(deck.name);
    setDeckSubject(deck.subject);
    setRenameOpen(true);
  };

  const saveRename = async () => {
    if (!deckName.trim()) return;
    setBusy(true);
    try {
      await updateDeck(deck.id, { name: deckName.trim(), subject: deckSubject });
      setRenameOpen(false);
      toast.push('Set aktualisiert.', 'success');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="deck-detail">
      <button type="button" className="back-link" onClick={() => navigate('/lernen/karten')}><ArrowLeft size={15} /> Alle Kartensets</button>

      <PageHeader
        eyebrow={deck.subject}
        title={deck.name}
        subtitle={`${cards.length} Karten · ${due.length} heute fällig · erstellt am ${formatDate(deck.createdAt)}`}
        actions={
          <>
            <Button variant="ghost" icon={<Pencil size={16} />} onClick={openRename}>Bearbeiten</Button>
            <Button variant="secondary" icon={<Plus size={17} />} onClick={() => setAddOpen(true)}>Karte hinzufügen</Button>
            <Button variant="primary" icon={<Sparkles size={17} />} onClick={() => startSession(due.length === 0)}>
              {due.length ? 'Fällige Karten lernen' : 'Alle Karten üben'}
            </Button>
          </>
        }
      />

      <div className="deck-stats">
        <div><span>Neu</span><strong>{cards.filter((card) => card.reviews === 0).length}</strong></div>
        <div><span>Fällig</span><strong>{due.length}</strong></div>
        <div><span>Gefestigt</span><strong>{cards.filter((card) => card.interval >= 21).length}</strong></div>
        <div><span>Ø Leichtigkeit</span><strong>{cards.length ? (cards.reduce((sum, card) => sum + card.ease, 0) / cards.length).toFixed(2) : '–'}</strong></div>
      </div>

      <Tabs
        items={[
          { id: 'lernen', label: 'Lernen', count: due.length },
          { id: 'karten', label: 'Karten verwalten', count: cards.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'lernen' ? (
        <div className="study-area">
          {!queue ? (
            <UiCard className="study-start">
              <div className="study-start-icon"><Layers size={28} /></div>
              <h2>{due.length ? `${due.length} Karten warten auf dich` : cards.length ? 'Alles wiederholt' : 'Noch keine Karten'}</h2>
              <p>
                {due.length
                  ? 'Bewerte jede Karte ehrlich. Der Abstand bis zur nächsten Wiederholung passt sich automatisch an.'
                  : cards.length
                    ? 'Für heute ist nichts fällig. Du kannst trotzdem alle Karten als Extra-Runde üben.'
                    : 'Füge deine erste Karte hinzu oder lasse ein Set mit der KI erstellen.'}
              </p>
              <div className="row-actions">
                {cards.length ? (
                  <Button variant="primary" size="lg" icon={<ArrowRight size={17} />} onClick={() => startSession(due.length === 0)}>
                    {due.length ? 'Lernen starten' : 'Extra-Runde starten'}
                  </Button>
                ) : null}
                <Button variant="secondary" icon={<Plus size={17} />} onClick={() => setAddOpen(true)}>Karte hinzufügen</Button>
                <Button variant="ghost" icon={<Sparkles size={17} />} onClick={() => navigate('/erstellen?tab=karten')}>Set generieren</Button>
              </div>
            </UiCard>
          ) : sessionDone ? (
            <UiCard className="study-finish">
              <div className="study-finish-icon"><Trophy size={32} /></div>
              <h2>Runde abgeschlossen</h2>
              <p>{reviewed} {reviewed === 1 ? 'Karte' : 'Karten'} bewertet. Die nächsten Termine sind gespeichert.</p>
              <div className="rating-summary">
                {RATING_META.map((rating) => (
                  <div key={rating.id} className={cn('rating-summary-item', rating.className)}>
                    <strong>{ratings[rating.id]}</strong>
                    <span>{rating.label}</span>
                  </div>
                ))}
              </div>
              <div className="row-actions">
                <Button variant="primary" icon={<RotateCcw size={16} />} onClick={() => startSession(false)}>Fällige wiederholen</Button>
                <Button variant="secondary" onClick={() => startSession(true)}>Alle Karten üben</Button>
                <Button variant="ghost" onClick={() => { setQueue(null); setTab('karten'); }}>Karten verwalten</Button>
              </div>
            </UiCard>
          ) : current ? (
            <div className="study-session">
              <div className="study-progress">
                <span>Karte {position + 1} von {queue?.length ?? 0}</span>
                <Progress value={position} max={queue?.length ?? 1} />
              </div>
              <UiCard className="flashcard">
                <div className="flashcard-top">
                  <Badge tone={retentionLabel(current) === 'Neu' ? 'info' : 'neutral'}>{retentionLabel(current)}</Badge>
                  <span className="muted small">Seit {formatDate(current.createdAt)} · {current.reviews} Wiederholungen</span>
                </div>
                <div className="flashcard-front">
                  <span className="flashcard-label">Frage</span>
                  <p>{current.front}</p>
                </div>
                {revealed ? (
                  <div className="flashcard-back">
                    <span className="flashcard-label">Antwort</span>
                    <p>{current.back}</p>
                  </div>
                ) : null}
                {!revealed ? (
                  <Button variant="primary" size="lg" block icon={<Eye size={17} />} onClick={() => setRevealed(true)}>Antwort anzeigen</Button>
                ) : (
                  <div className="rating-grid">
                    {RATING_META.map((rating) => (
                      <button key={rating.id} type="button" className={cn('rating-btn', rating.className)} onClick={() => void rate(rating.id)} disabled={busy}>
                        <strong>{rating.label}</strong>
                        <span>{rating.hint}</span>
                      </button>
                    ))}
                  </div>
                )}
              </UiCard>
              <button type="button" className="link-btn study-abort" onClick={() => setQueue(null)}>Runde beenden</button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="card-manage">
          <div className="manage-head">
            <p className="muted">{cards.length ? 'Klicke auf eine Karte, um sie zu bearbeiten.' : 'Noch keine Karten in diesem Set.'}</p>
            <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={() => setAddOpen(true)}>Karte hinzufügen</Button>
          </div>
          {cards.length ? (
            <div className="card-list">
              {cards.map((card) => (
                <UiCard key={card.id} className="manage-card">
                  <button type="button" className="manage-card-main" onClick={() => openEdit(card)}>
                    <span className="manage-card-copy">
                      <strong>{card.front}</strong>
                      <span>{card.back}</span>
                    </span>
                    <span className="manage-card-meta">
                      <Badge tone={new Date(card.due).getTime() <= Date.now() ? 'warning' : 'neutral'}>{nextReviewLabel(card)}</Badge>
                      <small>{retentionLabel(card)} · {card.reviews}×</small>
                    </span>
                  </button>
                  <button type="button" className="icon-btn danger-hover" aria-label="Karte löschen" onClick={() => setDeletingCard(card)}><Trash2 size={16} /></button>
                </UiCard>
              ))}
            </div>
          ) : (
            <UiCard><EmptyState compact icon={<Layers size={22} />} title="Leeres Set" description="Füge Karten manuell hinzu oder generiere ein komplettes Set aus einem Thema." /></UiCard>
          )}
        </div>
      )}

      <UiCard className="danger-zone">
        <div>
          <strong>Kartenset löschen</strong>
          <p>Entfernt das Set, alle Karten und den Wiederholungsfortschritt von diesem Gerät.</p>
        </div>
        <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => setDeleteDeckOpen(true)}>Löschen</Button>
      </UiCard>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Neue Karte"
        description="Vorne steht die Frage oder der Begriff, hinten die Antwort."
        size="md"
        footer={<><Button variant="ghost" onClick={() => setAddOpen(false)}>Abbrechen</Button><Button variant="primary" onClick={submitCard} loading={busy} disabled={!front.trim() || !back.trim()}>Karte hinzufügen</Button></>}
      >
        <form className="stack" onSubmit={submitCard}>
          <Field label="Vorderseite"><Textarea rows={3} value={front} onChange={(event) => setFront(event.target.value)} placeholder="Was möchtest du abfragen?" autoFocus /></Field>
          <Field label="Rückseite"><Textarea rows={3} value={back} onChange={(event) => setBack(event.target.value)} placeholder="Antwort, Erklärung oder Beispiel …" /></Field>
          <p className="field-hint"><CalendarClock size={13} /> Neue Karten sind sofort fällig und starten mit einem kurzen Wiederholungsabstand.</p>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Karte bearbeiten"
        size="md"
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>Abbrechen</Button><Button variant="primary" onClick={saveEdit} loading={busy} disabled={!editFront.trim() || !editBack.trim()}>Speichern</Button></>}
      >
        <div className="stack">
          <Field label="Vorderseite"><Textarea rows={3} value={editFront} onChange={(event) => setEditFront(event.target.value)} /></Field>
          <Field label="Rückseite"><Textarea rows={4} value={editBack} onChange={(event) => setEditBack(event.target.value)} /></Field>
        </div>
      </Modal>

      <Modal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="Kartenset bearbeiten"
        size="sm"
        footer={<><Button variant="ghost" onClick={() => setRenameOpen(false)}>Abbrechen</Button><Button variant="primary" onClick={saveRename} loading={busy} disabled={!deckName.trim()}>Speichern</Button></>}
      >
        <div className="stack">
          <Field label="Name"><Input value={deckName} onChange={(event) => setDeckName(event.target.value)} /></Field>
          <Field label="Fach">
            <Select value={deckSubject} onChange={(event) => setDeckSubject(event.target.value)}>
              {SUBJECTS.map((subject) => <option key={subject.id} value={subject.name}>{subject.name}</option>)}
            </Select>
          </Field>
        </div>
      </Modal>

      <Modal open={Boolean(deletingCard)} onClose={() => setDeletingCard(null)} title="Karte löschen?" size="sm" footer={<><Button variant="ghost" onClick={() => setDeletingCard(null)}>Abbrechen</Button><Button variant="danger" onClick={async () => { if (deletingCard) { await deleteCard(deletingCard.id); toast.push('Karte gelöscht.', 'info'); } setDeletingCard(null); }}>Löschen</Button></>}>
        <p className="text-muted">„{deletingCard?.front}“ wird dauerhaft entfernt. Der Wiederholungsverlauf dieser Karte geht verloren.</p>
      </Modal>

      <ConfirmDialog
        open={deleteDeckOpen}
        title="Kartenset löschen?"
        message="Alle Karten und ihr Lernfortschritt werden von diesem Gerät entfernt."
        confirmLabel="Set löschen"
        onClose={() => setDeleteDeckOpen(false)}
        onConfirm={async () => {
          await deleteDeck(deck.id);
          toast.push('Kartenset gelöscht.', 'info');
          navigate('/lernen/karten');
        }}
      />
    </div>
  );
}
