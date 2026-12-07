import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Layers, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useData, dueCardCount } from '../store/data';
import { useSettings } from '../store/settings';
import { SUBJECTS } from '../lib/types';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Progress, Select, useToast } from '../components/ui';

export function DecksPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const deckList = useData((state) => state.decks);
  const cards = useData((state) => state.cards);
  const createDeck = useData((state) => state.createDeck);
  const deleteDeck = useData((state) => state.deleteDeck);
  const profile = useSettings((state) => state.profile);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('Mathematik');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const totalDue = dueCardCount(cards);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const deck = await createDeck(name, subject);
      toast.push('Kartenset erstellt.', 'success');
      setCreateOpen(false);
      setName('');
      navigate(`/lernen/karten/${deck.id}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Aktives Erinnern"
        title="Lernkarten"
        subtitle={`${deckList.length} Sets · ${cards.length} Karten · ${totalDue} heute fällig`}
        actions={
          <>
            <Button variant="secondary" icon={<Sparkles size={17} />} onClick={() => navigate('/erstellen?tab=karten')}>Mit KI/Offline erstellen</Button>
            <Button variant="primary" icon={<Plus size={17} />} onClick={() => setCreateOpen(true)}>Leeres Set</Button>
          </>
        }
      />

      {deckList.length ? (
        <div className="deck-grid">
          {deckList.map((deck) => {
            const deckCards = cards.filter((card) => card.deckId === deck.id);
            const deckDue = dueCardCount(deckCards);
            const newCards = deckCards.filter((card) => card.reviews === 0).length;
            return (
              <Card key={deck.id} className="deck-card">
                <div className="deck-card-top">
                  <span className="deck-glyph"><Layers size={20} /></span>
                  <Badge tone={deckDue ? 'warning' : deckCards.length ? 'success' : 'neutral'}>{deckDue ? `${deckDue} fällig` : deckCards.length ? 'im Plan' : 'leer'}</Badge>
                </div>
                <h3 className="deck-name">{deck.name}</h3>
                <p className="deck-meta">{deck.subject} · {deckCards.length} Karten · {newCards} neu</p>
                <Progress value={deckCards.length - deckDue} max={Math.max(deckCards.length, 1)} />
                <div className="deck-card-foot">
                  <Button size="sm" variant="primary" onClick={() => navigate(`/lernen/karten/${deck.id}`)} disabled={!deckCards.length}>
                    {deckDue ? 'Jetzt lernen' : deckCards.length ? 'Üben' : 'Karten hinzufügen'} <ArrowRight size={14} />
                  </Button>
                  <button type="button" className="icon-btn danger-hover" aria-label="Set löschen" onClick={() => setDeleting(deck.id)}><Trash2 size={16} /></button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Layers size={26} />}
            title="Noch keine Lernkarten"
            description="Erstelle ein Set aus einem Thema oder lege Karten manuell an. Verteiltes Wiederholen sorgt dafür, dass du langfristig behältst, was du lernst."
            action={
              <div className="row-actions">
                <Button variant="primary" icon={<Sparkles size={17} />} onClick={() => navigate('/erstellen?tab=karten')}>Karten generieren</Button>
                <Button variant="secondary" icon={<Plus size={17} />} onClick={() => setCreateOpen(true)}>Leeres Set</Button>
              </div>
            }
          />
        </Card>
      )}

      <Card className="tip-card">
        <span className="tip-icon">SRS</span>
        <div>
          <strong>So funktioniert die Wiederholung</strong>
          <p>Jede Karte hat einen nächsten Fälligkeitstermin. Bewertest du eine Karte als leicht, wächst der Abstand – bei „Nochmal“ kommt sie in wenigen Minuten zurück. Das ist kein Makel, sondern der Kern des Lernens.</p>
        </div>
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Neues Kartenset"
        description="Ein leeres Set, das du selbst mit Karten füllst."
        size="sm"
        footer={<><Button variant="ghost" onClick={() => setCreateOpen(false)}>Abbrechen</Button><Button variant="primary" onClick={submit} loading={busy} disabled={!name.trim()}>Erstellen</Button></>}
      >
        <form className="stack" onSubmit={submit}>
          <Field label="Name des Sets">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="z. B. Vokabeln Unit 4" autoFocus />
          </Field>
          <Field label="Fach">
            <Select value={subject} onChange={(event) => setSubject(event.target.value)}>
              {SUBJECTS.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
            </Select>
          </Field>
          <p className="field-hint">Startfach: {profile.gradeLevel}. Karten kannst du anschließend einzeln hinzufügen.</p>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Kartenset löschen?"
        message="Alle Karten dieses Sets und ihr Lernfortschritt werden von diesem Gerät entfernt."
        confirmLabel="Set löschen"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) {
            await deleteDeck(deleting);
            toast.push('Kartenset gelöscht.', 'info');
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}
