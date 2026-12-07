import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Brain,
  FileText,
  FolderOpen,
  GraduationCap,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type { ChatMessage, ChatSession } from '../lib/types';
import { GRADE_LEVELS, SUBJECTS } from '../lib/types';
import { useSettings } from '../store/settings';
import { useData } from '../store/data';
import { aiAvailability, aiChat, type AiMessage } from '../lib/ai';
import { buildHistorySummary, tutorPrompt } from '../lib/ai/prompts';
import { answerFromTopics } from '../lib/knowledge';
import { uid, stripMarkdown, cn } from '../lib/utils';
import { Badge, Button, Card, InlineNote, Select, Textarea, useToast } from '../components/ui';
import { Markdown } from '../components/Markdown';
import { DocumentPicker } from '../components/DocumentPicker';

type TutorMode = 'frei' | 'erklaeren' | 'schritt' | 'ueben' | 'fehler' | 'zusammenfassen';

const MODES: { id: TutorMode; label: string; hint: string }[] = [
  { id: 'frei', label: 'Frei fragen', hint: 'Antwort auf deine Frage' },
  { id: 'erklaeren', label: 'Erklären', hint: 'Anschaulich mit Beispielen' },
  { id: 'schritt', label: 'Schritt für Schritt', hint: 'Lösungsweg mit Regeln' },
  { id: 'ueben', label: 'Üben', hint: 'Aufgaben mit Lösung' },
  { id: 'fehler', label: 'Fehler prüfen', hint: 'Rückmeldung zu deiner Lösung' },
  { id: 'zusammenfassen', label: 'Zusammenfassen', hint: 'Lernzettel-Struktur' },
];

const SUGGESTIONS: { title: string; prompt: string; subject: string }[] = [
  { title: 'Bruchrechnung verstehen', prompt: 'Erkläre mir, wie man Brüche addiert und subtrahiert, mit einem Beispiel.', subject: 'Mathematik' },
  { title: 'Lineare Funktionen', prompt: 'Was ist eine lineare Funktion und wie zeichne ich ihren Graphen?', subject: 'Mathematik' },
  { title: 'present perfect', prompt: 'Wann benutze ich im Englischen das present perfect und wann past simple?', subject: 'Englisch' },
  { title: 'Zellteilung', prompt: 'Erkläre mir Mitose und Meiose einfach und mit den Unterschieden.', subject: 'Biologie' },
  { title: 'Erörterung schreiben', prompt: 'Wie baue ich eine gute Erörterung auf? Gib mir ein Beispiel für die Struktur.', subject: 'Deutsch' },
  { title: 'Satz des Pythagoras', prompt: 'Erkläre den Satz des Pythagoras Schritt für Schritt mit einer Beispielaufgabe.', subject: 'Mathematik' },
];

function messageFrom(role: ChatMessage['role'], content: string, source?: ChatMessage['source']): ChatMessage {
  return { id: uid('msg'), role, content, createdAt: new Date().toISOString(), source };
}

export function TutorPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const profile = useSettings((state) => state.profile);
  const ai = useSettings((state) => state.ai);
  const documents = useData((state) => state.documents);
  const chats = useData((state) => state.chats);
  const saveChat = useData((state) => state.saveChat);
  const deleteChat = useData((state) => state.deleteChat);
  const logSession = useData((state) => state.logSession);
  const availability = aiAvailability(ai);

  const sessionParam = params.get('session');
  const initialQuestion = params.get('q') ?? '';
  const initialMode = (params.get('mode') as TutorMode | null) ?? 'frei';
  const initialSubject = params.get('subject');

  const [subject, setSubject] = useState(initialSubject && SUBJECTS.some((item) => item.name === initialSubject) ? initialSubject : 'Mathematik');
  const [gradeLevel, setGradeLevel] = useState(profile.gradeLevel || 'Klasse 9');
  const [mode, setMode] = useState<TutorMode>(MODES.some((item) => item.id === initialMode) ? initialMode : 'frei');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatId, setChatId] = useState<string | null>(sessionParam);
  const [chatTitle, setChatTitle] = useState('Neuer Lernchat');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loadedSession, setLoadedSession] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeDocs = useMemo(() => documents.filter((doc) => selectedDocs.includes(doc.id)), [documents, selectedDocs]);

  useEffect(() => {
    const target = sessionParam ? chats.find((chat) => chat.id === sessionParam) : undefined;
    if (target && loadedSession !== target.id) {
      setMessages(target.messages);
      setChatId(target.id);
      setChatTitle(target.title);
      setSubject(target.subject || 'Mathematik');
      setGradeLevel(target.gradeLevel || profile.gradeLevel);
      setLoadedSession(target.id);
    }
  }, [sessionParam, chats, loadedSession, profile.gradeLevel]);

  useEffect(() => {
    if (initialQuestion && !sessionParam && messages.length === 0) {
      setInput(initialQuestion);
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.delete('q');
        return next;
      }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const persist = async (nextMessages: ChatMessage[], title: string) => {
    const now = new Date().toISOString();
    const chat: ChatSession = {
      id: chatId ?? uid('chat'),
      title,
      subject,
      gradeLevel,
      messages: nextMessages,
      createdAt: chats.find((item) => item.id === chatId)?.createdAt ?? now,
      updatedAt: now,
    };
    await saveChat(chat);
    if (!chatId) setChatId(chat.id);
    setChatTitle(title);
    return chat;
  };

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    const question = input.trim();
    if (!question || sending) return;
    setError(null);
    setInput('');
    const userMessage = messageFrom('user', question);
    const history = [...messages, userMessage];
    setMessages(history);
    setSending(true);

    const autoTitle = messages.length === 0 ? stripMarkdown(question).slice(0, 52) : chatTitle;

    try {
      let answer: ChatMessage;
      if (availability.ready) {
        const prompt = tutorPrompt({
          gradeLevel,
          schoolType: profile.schoolType,
          subject,
          documents: activeDocs,
          mode,
          historySummary: ai.rememberHistory ? buildHistorySummary(chats.filter((chat) => chat.id !== chatId)) : '',
        });
        const historyMessages: AiMessage[] = history
          .filter((message) => message.role !== 'system')
          .slice(-12)
          .map((message) => ({ role: message.role, content: message.content }));
        const result = await aiChat(
          [
            { role: 'system', content: `${prompt.system}\n\n${prompt.user}` },
            ...historyMessages,
          ],
          { maxTokens: 2000, temperature: ai.temperature },
        );
        answer = messageFrom('assistant', result.text, 'ai');
      } else {
        await new Promise((resolve) => setTimeout(resolve, 260));
        answer = messageFrom('assistant', answerFromTopics(question, subject, gradeLevel), 'offline');
      }
      const complete = [...history, answer];
      setMessages(complete);
      await persist(complete, autoTitle);
      await logSession(2, subject, 'tutor');
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : 'Unbekannter Fehler';
      setError(reason);
      const fallback = messageFrom(
        'assistant',
        `**Die KI-Anfrage ist fehlgeschlagen.**\n\n${reason}\n\nDamit du trotzdem weiterlernen kannst, hier eine Offline-Antwort aus der lokalen Wissensbasis:\n\n---\n\n${answerFromTopics(question, subject, gradeLevel)}`,
        'offline',
      );
      const complete = [...history, fallback];
      setMessages(complete);
      await persist(complete, autoTitle).catch(() => undefined);
      toast.push('KI nicht erreichbar – Offline-Antwort angezeigt.', 'warning');
    } finally {
      setSending(false);
    }
  };

  const newChat = () => {
    setParams({}, { replace: true });
    setMessages([]);
    setChatId(null);
    setChatTitle('Neuer Lernchat');
    setInput('');
    setError(null);
    setLoadedSession(null);
    setSelectedDocs([]);
  };

  const removeChat = async () => {
    if (!chatId) { newChat(); return; }
    await deleteChat(chatId);
    toast.push('Chat gelöscht.', 'info');
    newChat();
  };

  const onComposerKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  };

  return (
    <div className="tutor-page">
      <div className="tutor-top">
        <div>
          <button type="button" className="back-link" onClick={() => navigate('/lernen')}><ArrowLeft size={15} /> Lernen</button>
          <h1 className="tutor-title"><Sparkles size={22} /> Lernlehrer</h1>
          <p className="muted">{availability.ready ? `${availability.label} · Antworten können Fehler enthalten.` : 'Offline-Modus · vorlagenbasierte Erklärungen aus der lokalen Wissensbasis.'}</p>
        </div>
        <div className="tutor-top-actions">
          <Button variant="secondary" size="sm" icon={<MessageSquarePlus size={16} />} onClick={newChat}>Neuer Chat</Button>
          {chatId ? <Button variant="ghost" size="sm" icon={<Trash2 size={16} />} onClick={removeChat}>Löschen</Button> : null}
        </div>
      </div>

      <div className="tutor-layout">
        <Card className="tutor-chat">
          <div className="tutor-context">
            <div className="context-selects">
              <Select value={subject} onChange={(event) => setSubject(event.target.value)} aria-label="Fach">
                {SUBJECTS.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </Select>
              <Select value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)} aria-label="Klassenstufe">
                {GRADE_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
              </Select>
              <Select value={mode} onChange={(event) => setMode(event.target.value as TutorMode)} aria-label="Modus">
                {MODES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </Select>
            </div>
            <div className="context-docs">
              <Button size="sm" variant="soft" icon={<FolderOpen size={15} />} onClick={() => setPickerOpen(true)}>
                Dokumente {selectedDocs.length ? `(${selectedDocs.length})` : ''}
              </Button>
              {activeDocs.map((doc) => (
                <button key={doc.id} type="button" className="mini-chip" onClick={() => setSelectedDocs(selectedDocs.filter((id) => id !== doc.id))}>
                  <FileText size={12} /> {doc.name} ×
                </button>
              ))}
            </div>
          </div>

          <div className="chat-scroll">
            {!messages.length ? (
              <div className="chat-empty">
                <div className="chat-empty-icon"><Brain size={30} /></div>
                <h2>Womit möchtest du starten?</h2>
                <p>Stelle eine Frage oder wähle einen Vorschlag. Du kannst jederzeit Fach, Klassenstufe und Modus ändern.</p>
                <div className="suggestion-grid">
                  {SUGGESTIONS.map((suggestion) => (
                    <button key={suggestion.title} type="button" className="suggestion" onClick={() => { setSubject(suggestion.subject); setInput(suggestion.prompt); }}>
                      <span className="suggestion-subject">{suggestion.subject}</span>
                      <strong>{suggestion.title}</strong>
                      <span>{suggestion.prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="message-list">
                {messages.map((message) => (
                  <div key={message.id} className={cn('message', `message-${message.role}`)}>
                    <div className="message-avatar">
                      {message.role === 'user' ? <User size={16} /> : message.source === 'offline' ? <BookOpen size={16} /> : <Sparkles size={16} />}
                    </div>
                    <div className="message-body">
                      <div className="message-meta">
                        <strong>{message.role === 'user' ? 'Du' : 'ZENEX'}</strong>
                        {message.role === 'assistant' ? <Badge tone={message.source === 'offline' ? 'neutral' : 'primary'}>{message.source === 'offline' ? 'Offline' : 'KI'}</Badge> : null}
                      </div>
                      {message.role === 'assistant'
                        ? <Markdown text={message.content} />
                        : <p className="user-text">{message.content}</p>}
                    </div>
                  </div>
                ))}
                {sending ? (
                  <div className="message message-assistant">
                    <div className="message-avatar"><Sparkles size={16} /></div>
                    <div className="message-body">
                      <div className="message-meta"><strong>ZENEX</strong></div>
                      <div className="typing"><span /><span /><span /></div>
                    </div>
                  </div>
                ) : null}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {error ? <InlineNote tone="warning" title="Hinweis">{error}</InlineNote> : null}

          <form className="composer" onSubmit={send}>
            <Textarea
              rows={2}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onComposerKey}
              placeholder={mode === 'fehler' ? 'Beschreibe Aufgabe und deine Lösung …' : 'Stelle deine Frage … (Enter senden, Shift+Enter neue Zeile)'}
              aria-label="Nachricht"
            />
            <div className="composer-foot">
              <span className="composer-hint">
                {availability.ready ? `${availability.label} · Kosten können beim Anbieter entstehen.` : 'Offline: lokale Wissensbasis, keine Kosten.'}
              </span>
              <Button type="submit" variant="primary" loading={sending} disabled={!input.trim()} icon={<Send size={16} />}>Senden</Button>
            </div>
          </form>
        </Card>

        <aside className="tutor-side">
          <Card>
            <h3 className="card-title"><GraduationCap size={17} /> Lernkontext</h3>
            <dl className="context-list">
              <div><dt>Fach</dt><dd>{subject}</dd></div>
              <div><dt>Klassenstufe</dt><dd>{gradeLevel}</dd></div>
              <div><dt>Schulart</dt><dd>{profile.schoolType || '–'}</dd></div>
              <div><dt>Modus</dt><dd>{MODES.find((item) => item.id === mode)?.label}</dd></div>
            </dl>
            <p className="field-hint">{MODES.find((item) => item.id === mode)?.hint}.</p>
          </Card>
          <Card>
            <h3 className="card-title"><MessageSquarePlus size={17} /> Verlauf</h3>
            {chats.length ? (
              <div className="side-chat-list">
                {chats.slice(0, 8).map((chat) => (
                  <button key={chat.id} type="button" className={cn('side-chat', chat.id === chatId && 'side-chat-active')} onClick={() => { setParams({ session: chat.id }); setLoadedSession(null); }}>
                    <strong>{chat.title}</strong>
                    <span>{chat.subject} · {chat.messages.length} Nachr.</span>
                  </button>
                ))}
              </div>
            ) : <p className="muted small">Noch keine gespeicherten Chats.</p>}
          </Card>
          <Card className="tutor-note">
            <strong>Gut zu wissen</strong>
            <p>ZENEX ersetzt keine Lehrkraft. Prüfe wichtige Fakten und Ergebnisse. Fotos und Dokumente werden nur an den von dir gewählten KI-Anbieter gesendet.</p>
          </Card>
        </aside>
      </div>

      <DocumentPicker open={pickerOpen} onClose={() => setPickerOpen(false)} selected={selectedDocs} onChange={setSelectedDocs} />
    </div>
  );
}
