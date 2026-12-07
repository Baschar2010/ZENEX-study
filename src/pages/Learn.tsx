import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock3,
  FileCheck2,
  GraduationCap,
  Layers,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useData, dueCardCount } from '../store/data';
import { Badge, Button, Card, ConfirmDialog, EmptyState, PageHeader, Progress, useToast } from '../components/ui';
import { formatRelative } from '../lib/time';
import { percent } from '../lib/utils';

export function LearnPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { chats, decks, cards, quizzes, attempts, deleteChat } = useData();
  const [deleteChatId, setDeleteChatId] = useState<string | null>(null);
  const due = dueCardCount(cards);

  const quizStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const attempt of attempts) map.set(attempt.quizId, (map.get(attempt.quizId) ?? 0) + 1);
    return map;
  }, [attempts]);

  const bestAttempt = (quizId: string): number | null => {
    const related = attempts.filter((attempt) => attempt.quizId === quizId);
    if (!related.length) return null;
    return Math.max(...related.map((attempt) => percent(attempt.points, attempt.maxPoints)));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Deine Lernzentrale"
        title="Lernen"
        subtitle="Erklären lassen, üben, wiederholen und Lösungen prüfen – alles an einem Ort."
        actions={<Button variant="primary" icon={<Sparkles size={17} />} onClick={() => navigate('/lernen/chat')}>Neuer Lernchat</Button>}
      />

      <section className="learn-hero">
        <div className="learn-hero-copy">
          <Badge tone="primary" dot><Brain size={13} /> KI-Lernlehrer</Badge>
          <h2>Erklärungen, die zu dir passen.</h2>
          <p>Frag frei, lass dir Aufgaben Schritt für Schritt zeigen oder übe mit Rückmeldung. Im Offline-Modus erklärt ZENEX aus der lokalen Wissensbasis.</p>
          <div className="learn-hero-actions">
            <Button variant="primary" onClick={() => navigate('/lernen/chat?mode=schritt')} icon={<GraduationCap size={17} />}>Aufgabe Schritt für Schritt</Button>
            <Button variant="secondary" onClick={() => navigate('/lernen/chat?mode=ueben')} icon={<CheckCircle2 size={17} />}>Üben mit Feedback</Button>
          </div>
        </div>
        <div className="learn-hero-tools">
          <button type="button" onClick={() => navigate('/lernen/karten')}>
            <Layers size={20} />
            <span><strong>Lernkarten</strong><small>{due ? `${due} Karten fällig` : 'Alles wiederholt'}</small></span>
            <ArrowRight size={16} />
          </button>
          <button type="button" onClick={() => navigate('/lernen/quiz')}>
            <CheckCircle2 size={20} />
            <span><strong>Quizze</strong><small>{quizzes.length} verfügbar</small></span>
            <ArrowRight size={16} />
          </button>
          <button type="button" onClick={() => navigate('/erstellen?tab=korrektur')}>
            <FileCheck2 size={20} />
            <span><strong>Lösung prüfen</strong><small>Text, Foto oder PDF</small></span>
            <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <div className="learn-grid">
        <Card>
          <div className="card-header">
            <div>
              <h3 className="card-title"><MessageSquare size={17} /> Lernchats</h3>
              <p className="card-subtitle">Deine letzten Gespräche mit dem Lernlehrer.</p>
            </div>
            <Button size="sm" variant="soft" icon={<Plus size={15} />} onClick={() => navigate('/lernen/chat')}>Neu</Button>
          </div>
          {chats.length ? (
            <div className="chat-history">
              {chats.slice(0, 6).map((chat) => (
                <div key={chat.id} className="chat-history-row">
                  <button type="button" className="chat-history-main" onClick={() => navigate(`/lernen/chat?session=${chat.id}`)}>
                    <span className="chat-avatar"><Sparkles size={16} /></span>
                    <span className="chat-copy">
                      <strong>{chat.title}</strong>
                      <span>{chat.subject} · {chat.messages.length} Nachrichten · {formatRelative(chat.updatedAt)}</span>
                    </span>
                  </button>
                  <button type="button" className="icon-btn" aria-label="Chat löschen" onClick={() => setDeleteChatId(chat.id)}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              icon={<MessageSquare size={22} />}
              title="Noch kein Lernchat"
              description="Starte mit einer Frage – zum Beispiel „Erkläre mir lineare Funktionen“."
              action={<Button size="sm" variant="primary" onClick={() => navigate('/lernen/chat')}>Frage stellen</Button>}
            />
          )}
        </Card>

        <Card>
          <div className="card-header">
            <div>
              <h3 className="card-title"><Layers size={17} /> Lernkarten</h3>
              <p className="card-subtitle">Verteilte Wiederholung für langfristiges Wissen.</p>
            </div>
            <Button size="sm" variant="soft" icon={<Plus size={15} />} onClick={() => navigate('/erstellen?tab=karten')}>Erstellen</Button>
          </div>
          {decks.length ? (
            <div className="deck-preview-list">
              {decks.slice(0, 4).map((deck) => {
                const deckCards = cards.filter((card) => card.deckId === deck.id);
                const deckDue = dueCardCount(deckCards);
                return (
                  <button key={deck.id} type="button" className="deck-preview" onClick={() => navigate(`/lernen/karten/${deck.id}`)}>
                    <span className="deck-color" />
                    <span className="deck-copy">
                      <strong>{deck.name}</strong>
                      <span>{deckCards.length} Karten · {deck.subject}</span>
                      <Progress value={deckCards.length - deckDue} max={Math.max(deckCards.length, 1)} />
                    </span>
                    <Badge tone={deckDue ? 'warning' : 'success'}>{deckDue ? `${deckDue} fällig` : 'fertig'}</Badge>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState compact icon={<Layers size={22} />} title="Noch keine Kartensets" description="Lass Karten aus einem Thema erstellen oder lege sie manuell an." action={<Button size="sm" variant="primary" onClick={() => navigate('/erstellen?tab=karten')}>Karten erstellen</Button>} />
          )}
        </Card>

        <Card>
          <div className="card-header">
            <div>
              <h3 className="card-title"><CheckCircle2 size={17} /> Quizze</h3>
              <p className="card-subtitle">Wissen testen und Lücken finden.</p>
            </div>
            <Button size="sm" variant="soft" icon={<Plus size={15} />} onClick={() => navigate('/erstellen?tab=quiz')}>Erstellen</Button>
          </div>
          {quizzes.length ? (
            <div className="quiz-preview-list">
              {quizzes.slice(0, 4).map((quiz) => {
                const best = bestAttempt(quiz.id);
                return (
                  <button key={quiz.id} type="button" className="quiz-preview" onClick={() => navigate(`/lernen/quiz/${quiz.id}`)}>
                    <span className="quiz-score">
                      {best === null ? <Clock3 size={18} /> : <strong>{best}%</strong>}
                    </span>
                    <span className="quiz-copy">
                      <strong>{quiz.title}</strong>
                      <span>{quiz.questions.length} Fragen · {quiz.subject} · {quizStats.get(quiz.id) ?? 0} Versuche</span>
                    </span>
                    <ArrowRight size={16} />
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState compact icon={<CheckCircle2 size={22} />} title="Noch kein Quiz" description="Erstelle ein Quiz zu einem Thema und teste dich selbst." action={<Button size="sm" variant="primary" onClick={() => navigate('/erstellen?tab=quiz')}>Quiz erstellen</Button>} />
          )}
        </Card>

        <Card className="learn-tools-card">
          <h3 className="card-title"><FileCheck2 size={17} /> Weitere Lernwege</h3>
          <div className="learn-tool-list">
            <button type="button" onClick={() => navigate('/erstellen?tab=studysheet')}>
              <span className="tool-icon"><GraduationCap size={18} /></span>
              <span><strong>Lernzettel</strong><small>Zusammenfassung mit Definitionen und Merkhilfen</small></span>
              <ArrowRight size={15} />
            </button>
            <button type="button" onClick={() => navigate('/erstellen?tab=worksheet')}>
              <span className="tool-icon"><FileCheck2 size={18} /></span>
              <span><strong>Arbeitsblatt</strong><small>Aufgaben mit separatem Lösungsteil</small></span>
              <ArrowRight size={15} />
            </button>
            <button type="button" onClick={() => navigate('/erstellen?tab=exam')}>
              <span className="tool-icon"><CheckCircle2 size={18} /></span>
              <span><strong>Klassenarbeit</strong><small>Prüfungssimulation mit Punkten und Raster</small></span>
              <ArrowRight size={15} />
            </button>
            <button type="button" onClick={() => navigate('/fortschritt')}>
              <span className="tool-icon"><Clock3 size={18} /></span>
              <span><strong>Fortschritt</strong><small>Lernzeit, Stärken und Empfehlungen</small></span>
              <ArrowRight size={15} />
            </button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteChatId)}
        title="Lernchat löschen?"
        message="Der Chatverlauf wird von diesem Gerät entfernt. Diese Aktion kann nicht rückgängig gemacht werden."
        confirmLabel="Löschen"
        onClose={() => setDeleteChatId(null)}
        onConfirm={async () => {
          if (deleteChatId) {
            await deleteChat(deleteChatId);
            toast.push('Lernchat gelöscht.', 'info');
          }
          setDeleteChatId(null);
        }}
      />
    </div>
  );
}
