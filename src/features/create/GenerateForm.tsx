import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, FolderOpen, Sparkles, Wand2 } from 'lucide-react';
import { useSettings } from '../../store/settings';
import { useData } from '../../store/data';
import { generateExam, generateQuiz, generateStudySheet, generateWorksheet } from '../../lib/generators';
import { aiAvailability } from '../../lib/ai';
import { topicsForSubject } from '../../lib/knowledge';
import { GRADE_LEVELS, SUBJECTS, type Difficulty } from '../../lib/types';
import { Badge, Button, Card, Divider, Field, InlineNote, Input, Select, Textarea, useToast } from '../../components/ui';
import { DocumentPicker } from '../../components/DocumentPicker';
import { cn } from '../../lib/utils';

export type GenerateKind = 'exam' | 'worksheet' | 'studysheet' | 'cards' | 'quiz';

const KIND_META: Record<GenerateKind, { title: string; description: string; countLabel: string; defaultCount: number; action: string }> = {
  exam: {
    title: 'Klassenarbeit erstellen',
    description: 'Deckblatt, Aufgaben mit Punkten, Antwortflächen, Erwartungshorizont und Bewertungsraster.',
    countLabel: 'Anzahl Aufgaben',
    defaultCount: 6,
    action: 'Klassenarbeit erstellen',
  },
  worksheet: {
    title: 'Arbeitsblatt erstellen',
    description: 'Aufgaben mit ansteigender Schwierigkeit und separatem Lösungsteil.',
    countLabel: 'Anzahl Aufgaben',
    defaultCount: 8,
    action: 'Arbeitsblatt erstellen',
  },
  studysheet: {
    title: 'Lernzettel erstellen',
    description: 'Kernaussagen, Definitionen, Formeln, Beispiele, Merkhilfe und Selbstkontrolle.',
    countLabel: '',
    defaultCount: 1,
    action: 'Lernzettel erstellen',
  },
  cards: {
    title: 'Lernkarten erstellen',
    description: 'Karteikarten mit Frage und Antwort für das verteilte Wiederholen (SRS).',
    countLabel: 'Anzahl Karten',
    defaultCount: 12,
    action: 'Lernkarten erstellen',
  },
  quiz: {
    title: 'Quiz erstellen',
    description: 'Gemischte Fragen mit Auswertung, Erklärungen und Wiederholung.',
    countLabel: 'Anzahl Fragen',
    defaultCount: 8,
    action: 'Quiz erstellen',
  },
};

export function GenerateForm({ kind, presetDocumentId }: { kind: GenerateKind; presetDocumentId?: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const profile = useSettings((state) => state.profile);
  const ai = useSettings((state) => state.ai);
  const documents = useData((state) => state.documents);
  const saveGenerated = useData((state) => state.saveGenerated);
  const generateDeck = useData((state) => state.generateDeck);
  const saveQuiz = useData((state) => state.saveQuiz);
  const availability = aiAvailability(ai);
  const meta = KIND_META[kind];

  const preset = presetDocumentId ? documents.find((doc) => doc.id === presetDocumentId) : undefined;
  const [subject, setSubject] = useState(preset?.subject && SUBJECTS.some((item) => item.name === preset.subject) ? preset.subject : 'Mathematik');
  const [gradeLevel, setGradeLevel] = useState(preset?.gradeLevel || profile.gradeLevel || 'Klasse 9');
  const schoolType = profile.schoolType || 'Gymnasium';
  const [topic, setTopic] = useState(preset?.topic && preset.topic !== 'Unbestimmtes Thema' ? preset.topic : '');
  const [difficulty, setDifficulty] = useState<Difficulty>('mittel');
  const [count, setCount] = useState(meta.defaultCount);
  const [duration, setDuration] = useState(90);
  const [extra, setExtra] = useState('');
  const [selectedDocs, setSelectedDocs] = useState<string[]>(preset ? [preset.id] : []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const suggestions = useMemo(() => topicsForSubject(subject).map((entry) => entry.title), [subject]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!topic.trim()) {
      setError('Bitte gib ein Thema an, damit die Aufgaben passend erstellt werden.');
      return;
    }
    setLoading(true);
    const params = {
      subject,
      gradeLevel,
      schoolType,
      topics: topic.trim(),
      difficulty,
      taskCount: count,
      durationMinutes: kind === 'exam' ? duration : undefined,
      extra: extra.trim(),
      documentIds: selectedDocs,
    };
    try {
      if (kind === 'cards') {
        const result = await generateDeck(params);
        toast.push(result.notice, result.usedAi ? 'success' : 'info');
        navigate(`/lernen/karten/${result.deck.id}`);
        return;
      }
      if (kind === 'quiz') {
        const result = await generateQuiz(params);
        if (!result.quiz.questions.length) throw new Error('Es konnten keine Fragen erzeugt werden. Bitte Thema präzisieren oder einen KI-Anbieter verbinden.');
        await saveQuiz(result.quiz);
        toast.push(result.notice, result.usedAi ? 'success' : 'info');
        navigate(`/lernen/quiz/${result.quiz.id}`);
        return;
      }
      const generator = kind === 'exam' ? generateExam : kind === 'worksheet' ? generateWorksheet : generateStudySheet;
      const result = await generator(params);
      await saveGenerated(result.doc);
      setNotice(result.notice);
      toast.push(result.usedAi ? 'Material mit KI erstellt.' : 'Material offline aus der Wissensbasis erstellt.', result.usedAi ? 'success' : 'info');
      navigate(`/erstellen/dok/${result.doc.id}`);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unbekannter Fehler';
      setError(message);
      toast.push(message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-flow">
      <div className="flow-head">
        <div>
          <Badge tone="primary" dot>{availability.ready ? `KI: ${availability.label}` : 'Offline-Modus'}</Badge>
          <h2>{meta.title}</h2>
          <p>{meta.description}</p>
        </div>
        <span className="flow-icon"><Wand2 size={26} /></span>
      </div>

      {!availability.ready ? (
        <InlineNote tone="info" title="Ohne KI nutzbar">
          {availability.reason} ZENEX erstellt in diesem Modus vorlagenbasierte Aufgaben aus der lokalen Wissensbasis.
          Für freie Themen und Dokumentanalyse kannst du unter <button type="button" className="link-btn" onClick={() => navigate('/profil?tab=ki')}>Profil → KI</button> einen Anbieter verbinden.
        </InlineNote>
      ) : null}

      <Card className="form-card">
        <form onSubmit={submit} className="stack">
          <div className="form-grid">
            <Field label="Fach">
              <Select value={subject} onChange={(event) => setSubject(event.target.value)}>
                {SUBJECTS.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </Select>
            </Field>
            <Field label="Klassenstufe">
              <Select value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)}>
                {GRADE_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
              </Select>
            </Field>
          </div>

          <Field label="Thema / Stoffgebiet" hint="Beispiele: Bruchrechnung, Satz des Pythagoras, Zellteilung, present perfect.">
            <Input
              list="topic-suggestions"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="Welches Thema soll behandelt werden?"
              autoComplete="off"
            />
            <datalist id="topic-suggestions">
              {suggestions.map((suggestion) => <option key={suggestion} value={suggestion} />)}
            </datalist>
          </Field>

          <div className={cn('form-grid', kind === 'studysheet' && 'form-grid-single')}>
            <Field label="Schwierigkeit">
              <Select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)}>
                <option value="leicht">Leicht – Grundlagen</option>
                <option value="mittel">Mittel – Standard</option>
                <option value="schwer">Schwer – Transfer</option>
              </Select>
            </Field>
            {kind !== 'studysheet' ? (
              <Field label={meta.countLabel}>
                <Select value={count} onChange={(event) => setCount(Number(event.target.value))}>
                  {[1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((value) => <option key={value} value={value}>{value}</option>)}
                </Select>
              </Field>
            ) : null}
          </div>

          {kind === 'exam' ? (
            <Field label="Bearbeitungszeit (Minuten)">
              <Select value={duration} onChange={(event) => setDuration(Number(event.target.value))}>
                {[45, 60, 75, 90, 120, 135, 180].map((value) => <option key={value} value={value}>{value} Minuten</option>)}
              </Select>
            </Field>
          ) : null}

          <Field label="Zusatzwünsche" optional>
            <Textarea
              rows={3}
              value={extra}
              onChange={(event) => setExtra(event.target.value)}
              placeholder={kind === 'exam'
                ? 'z. B. zwei Textaufgaben, ein Multiple-Choice-Teil, keine Taschenrechner-Aufgaben …'
                : 'z. B. Beispiele aus dem Alltag, bestimmte Aufgabentypen, Umfang …'}
            />
          </Field>

          <div className="doc-source">
            <div className="doc-source-head">
              <span><FolderOpen size={16} /> Dokumente als Grundlage {selectedDocs.length ? `(${selectedDocs.length})` : ''}</span>
              <Button size="sm" variant="soft" onClick={() => setPickerOpen(true)} type="button">
                {selectedDocs.length ? 'Auswahl ändern' : 'Dokumente wählen'}
              </Button>
            </div>
            <p className="field-hint">Optional: Alte Arbeiten oder Arbeitsblätter als Stil- und Niveauvorlage. Wird nur bei verbundener KI verwendet.</p>
            {selectedDocs.length ? (
              <div className="chip-row">
                {selectedDocs.map((id) => {
                  const doc = documents.find((item) => item.id === id);
                  return doc ? (
                    <button key={id} type="button" className="mini-chip" onClick={() => setSelectedDocs(selectedDocs.filter((item) => item !== id))}>
                      {doc.name} ×
                    </button>
                  ) : null;
                })}
              </div>
            ) : null}
          </div>

          {error ? <InlineNote tone="danger" title="Erstellung fehlgeschlagen">{error}</InlineNote> : null}
          {notice ? <InlineNote tone="success">{notice}</InlineNote> : null}

          <Divider />

          <div className="form-actions">
            <Button variant="primary" size="lg" type="submit" loading={loading} icon={kind === 'studysheet' ? <FilePlus2 size={18} /> : <Sparkles size={18} />}>
              {loading ? 'Wird erstellt …' : meta.action}
            </Button>
            <p className="form-footnote">
              {availability.ready
                ? 'Es können Kosten beim gewählten KI-Anbieter entstehen. Prüfe Ergebnisse vor dem Einsatz.'
                : 'Offline: keine Kosten, keine Datenübertragung. Umfang ggf. begrenzt.'}
            </p>
          </div>
        </form>
      </Card>

      <DocumentPicker open={pickerOpen} onClose={() => setPickerOpen(false)} selected={selectedDocs} onChange={setSelectedDocs} />
    </div>
  );
}
