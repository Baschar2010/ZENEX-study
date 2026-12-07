import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type { QuizQuestion } from '../lib/types';
import { useData } from '../store/data';
import { evaluateAnswer, scoreAttempt } from '../lib/quiz';
import { Badge, Button, Card, EmptyState, Progress, Textarea, InlineNote } from '../components/ui';
import { cn, percent, uid } from '../lib/utils';
import { formatDuration, formatRelative } from '../lib/time';
import { haptic } from '../lib/haptics';

type Phase = 'intro' | 'run' | 'result';

interface ResultState {
  points: number;
  maxPoints: number;
  correctIds: string[];
  wrongIds: string[];
  durationSec: number;
}

export function QuizTakePage() {
  const { quizId = '' } = useParams();
  const navigate = useNavigate();
  const quizzes = useData((state) => state.quizzes);
  const attempts = useData((state) => state.attempts);
  const recordAttempt = useData((state) => state.recordAttempt);

  const quiz = quizzes.find((item) => item.id === quizId);
  const relatedAttempts = useMemo(
    () => attempts.filter((attempt) => attempt.quizId === quizId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [attempts, quizId],
  );
  const lastAttempt = relatedAttempts[0];

  const [phase, setPhase] = useState<Phase>('intro');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ResultState | null>(null);
  const [saving, setSaving] = useState(false);
  const startedAt = useRef(Date.now());

  if (!quiz) {
    return (
      <EmptyState
        icon={<CheckCircle2 size={26} />}
        title="Quiz nicht gefunden"
        description="Das Quiz wurde gelöscht oder ist auf diesem Gerät nicht vorhanden."
        action={<Button variant="primary" onClick={() => navigate('/lernen/quiz')}>Zur Quiz-Übersicht</Button>}
      />
    );
  }

  const start = (subset?: QuizQuestion[]) => {
    setQuestions(subset?.length ? subset : quiz.questions);
    setAnswers({});
    setIndex(0);
    setResult(null);
    setPhase('run');
    startedAt.current = Date.now();
  };

  const current = questions[index];
  const answeredCount = questions.filter((question) => (answers[question.id] ?? '').trim().length > 0).length;

  const finish = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const scoped = { ...quiz, questions };
      const score = scoreAttempt(scoped, answers);
      const durationSec = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
      const resultState: ResultState = { ...score, durationSec };
      haptic(score.maxPoints > 0 && score.points / score.maxPoints >= 0.75 ? 'success' : 'warning');
      setResult(resultState);
      setPhase('result');
      await recordAttempt({
        id: uid('attempt'),
        quizId: quiz.id,
        quizTitle: quiz.title,
        subject: quiz.subject,
        answers,
        points: score.points,
        maxPoints: score.maxPoints,
        correctIds: score.correctIds,
        wrongIds: score.wrongIds,
        createdAt: new Date().toISOString(),
        durationSec,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    if (index + 1 < questions.length) {
      setIndex((value) => value + 1);
      return;
    }
    void finish();
  };

  const answerCurrent = (value: string) => {
    if (!current) return;
    setAnswers((previous) => ({ ...previous, [current.id]: value }));
  };

  const retryWrong = () => {
    if (!result) return;
    const wrong = questions.filter((question) => result.wrongIds.includes(question.id));
    start(wrong);
  };

  if (phase === 'intro') {
    const best = relatedAttempts.length
      ? Math.max(...relatedAttempts.map((attempt) => percent(attempt.points, attempt.maxPoints)))
      : null;
    return (
      <div className="quiz-take">
        <button type="button" className="back-link" onClick={() => navigate('/lernen/quiz')}><ArrowLeft size={15} /> Alle Quizze</button>
        <div className="quiz-intro">
          <Badge tone={quiz.source === 'ai' ? 'info' : 'neutral'} dot>{quiz.source === 'ai' ? 'KI-generiert' : 'Offline-Vorlage'}</Badge>
          <h1>{quiz.title}</h1>
          <p className="quiz-intro-meta">{quiz.subject} · {quiz.gradeLevel} · {quiz.difficulty}</p>
          <div className="quiz-intro-facts">
            <div><strong>{quiz.questions.length}</strong><span>Fragen</span></div>
            <div><strong>{quiz.questions.reduce((sum, question) => sum + question.points, 0)}</strong><span>Punkte</span></div>
            <div><strong>{best === null ? '–' : `${best} %`}</strong><span>bisheriger Bestwert</span></div>
          </div>
          <InlineNote tone="info" title="So funktioniert die Auswertung">
            Multiple-Choice und Wahr/Falsch werden exakt geprüft, Zahlen mit kleiner Toleranz. Bei Freitext zählt die inhaltliche Übereinstimmung – es ist eine Lernhilfe, keine Lehrer:innen-Note.
          </InlineNote>
          {lastAttempt?.wrongIds.length ? (
            <InlineNote tone="warning" title={`${lastAttempt.wrongIds.length} Fragen offen`}>
              Im letzten Versuch ({percent(lastAttempt.points, lastAttempt.maxPoints)} %) waren noch Fragen falsch. Du kannst direkt nur diese wiederholen.
            </InlineNote>
          ) : null}
          <div className="quiz-intro-actions">
            <Button variant="primary" size="lg" icon={<ArrowRight size={18} />} onClick={() => start()}>Quiz starten</Button>
            {lastAttempt?.wrongIds.length ? (
              <Button variant="secondary" icon={<RotateCcw size={17} />} onClick={() => start(quiz.questions.filter((question) => lastAttempt.wrongIds.includes(question.id)))}>
                Falsche wiederholen
              </Button>
            ) : null}
          </div>
          {relatedAttempts.length ? (
            <p className="muted small">Letzter Versuch {formatRelative(lastAttempt.createdAt)} · {relatedAttempts.length} {relatedAttempts.length === 1 ? 'Versuch' : 'Versuche'} gespeichert.</p>
          ) : null}
        </div>
      </div>
    );
  }

  if (phase === 'result' && result) {
    const achieved = percent(result.points, result.maxPoints);
    return (
      <div className="quiz-take">
        <button type="button" className="back-link" onClick={() => navigate('/lernen/quiz')}><ArrowLeft size={15} /> Alle Quizze</button>
        <Card className="quiz-result-hero">
          <div className={cn('quiz-result-ring', achieved >= 75 ? 'ring-success' : achieved >= 50 ? 'ring-warning' : 'ring-danger')} style={{ background: `conic-gradient(var(--accent) ${achieved}%, var(--surface-3) 0)` }}>
            <div><strong>{achieved} %</strong><span>{result.points} / {result.maxPoints} P.</span></div>
          </div>
          <div>
            <Badge tone={achieved >= 75 ? 'success' : achieved >= 50 ? 'warning' : 'danger'}>
              {achieved >= 75 ? 'Stark' : achieved >= 50 ? 'Ausbaufähig' : 'Noch nicht sicher'}
            </Badge>
            <h1>{quiz.title} – Auswertung</h1>
            <p className="muted">
              {result.correctIds.length} von {questions.length} Fragen richtig · {formatDuration(result.durationSec)} gebraucht · Ergebnis gespeichert.
            </p>
            <div className="quiz-result-actions">
              <Button variant="primary" icon={<RefreshCw size={16} />} onClick={() => start()}>Ganzes Quiz wiederholen</Button>
              {result.wrongIds.length ? <Button variant="secondary" icon={<Target size={16} />} onClick={retryWrong}>Nur falsche ({result.wrongIds.length})</Button> : null}
              <Button variant="ghost" onClick={() => navigate('/lernen/quiz')}>Zur Übersicht</Button>
            </div>
          </div>
        </Card>

        <div className="quiz-review">
          {questions.map((question, questionIndex) => {
            const response = answers[question.id] ?? '';
            const evaluation = evaluateAnswer(question, response);
            return (
              <Card key={question.id} className={cn('quiz-review-item', evaluation.correct ? 'review-correct' : 'review-wrong')}>
                <div className="quiz-review-head">
                  <span className={cn('quiz-review-mark', evaluation.correct ? 'mark-correct' : 'mark-wrong')}>
                    {evaluation.correct ? <Check size={15} /> : <X size={15} />}
                  </span>
                  <strong>Frage {questionIndex + 1}</strong>
                  <Badge tone="neutral">{question.points} P.</Badge>
                </div>
                <div className="quiz-review-prompt">{question.prompt}</div>
                <div className="quiz-review-answer">
                  <span className={evaluation.correct ? 'answer-correct' : 'answer-wrong'}>Deine Antwort: {response.trim() || '— keine Antwort —'}</span>
                  {!evaluation.correct ? <span className="answer-expected">Richtig ist: {question.answer}</span> : null}
                </div>
                {question.explanation ? (
                  <div className="quiz-explanation"><Lightbulb size={15} /><span>{question.explanation}</span></div>
                ) : null}
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  if (!current) {
    return <EmptyState title="Keine Fragen vorhanden" description="Dieses Quiz enthält keine Fragen." action={<Button onClick={() => navigate('/lernen/quiz')}>Zurück</Button>} />;
  }

  const isChoice = current.type === 'multiple-choice' || current.type === 'true-false';
  const choiceOptions = current.type === 'true-false' ? ['richtig', 'falsch'] : (current.options ?? []);
  const currentValue = answers[current.id] ?? '';

  return (
    <div className="quiz-take">
      <div className="quiz-run-head">
        <button type="button" className="back-link" onClick={() => setPhase('intro')}><ArrowLeft size={15} /> Abbrechen</button>
        <div className="quiz-run-title">
          <strong>{quiz.title}</strong>
          <span>{quiz.subject}</span>
        </div>
        <Badge tone="neutral"><Clock3 size={13} /> Frage {index + 1} / {questions.length}</Badge>
      </div>
      <Progress value={index} max={questions.length} label="Quizfortschritt" />

      <Card className="quiz-question-card">
        <div className="quiz-question-meta">
          <Badge tone="info">{current.type === 'multiple-choice' ? 'Multiple Choice' : current.type === 'true-false' ? 'Wahr / Falsch' : current.type === 'calculation' ? 'Rechnen' : 'Kurzantwort'}</Badge>
          <span className="muted small">{current.topic} · {current.points} {current.points === 1 ? 'Punkt' : 'Punkte'}</span>
        </div>
        <h2 className="quiz-question-prompt">{current.prompt}</h2>

        {isChoice ? (
          <div className="quiz-options">
            {choiceOptions.map((option, optionIndex) => {
              const active = currentValue === option;
              return (
                <button key={option} type="button" className={cn('quiz-option', active && 'quiz-option-active')} onClick={() => answerCurrent(option)} aria-pressed={active}>
                  <span className="quiz-option-letter">{current.type === 'true-false' ? (optionIndex === 0 ? '✓' : '✕') : String.fromCharCode(65 + optionIndex)}</span>
                  <span>{option}</span>
                  <span className={cn('quiz-option-check', active && 'quiz-option-check-on')}>{active ? <Check size={13} /> : null}</span>
                </button>
              );
            })}
          </div>
        ) : current.type === 'calculation' ? (
          <div className="quiz-input-wrap">
            <label htmlFor="quiz-calc">Dein Ergebnis</label>
            <input
              id="quiz-calc"
              className="input quiz-input"
              value={currentValue}
              onChange={(event) => answerCurrent(event.target.value)}
              placeholder="z. B. 12,5 oder 3/4"
              inputMode="decimal"
              autoComplete="off"
            />
            <p className="field-hint">Dezimalzahlen mit Komma oder Punkt, Brüche wie 3/4. Eine kleine Rundungstoleranz wird akzeptiert.</p>
          </div>
        ) : (
          <div className="quiz-input-wrap">
            <label htmlFor="quiz-text">Deine Antwort</label>
            <Textarea id="quiz-text" rows={4} value={currentValue} onChange={(event) => answerCurrent(event.target.value)} placeholder="Schreibe deine Antwort in eigenen Worten …" />
            <p className="field-hint">Freitext wird inhaltlich geprüft. Kurze, klare Antworten funktionieren am besten.</p>
          </div>
        )}

        <div className="quiz-question-foot">
          <span className="muted small">{answeredCount} von {questions.length} beantwortet</span>
          <div className="row-actions">
            <Button variant="ghost" onClick={() => setIndex((value) => Math.max(0, value - 1))} disabled={index === 0} icon={<ArrowLeft size={15} />}>Zurück</Button>
            {index + 1 < questions.length ? (
              <Button variant="primary" onClick={next} icon={<ArrowRight size={15} />}>Weiter</Button>
            ) : (
              <Button variant="primary" onClick={() => void finish()} loading={saving} icon={<CheckCircle2 size={16} />}>Auswerten</Button>
            )}
          </div>
        </div>
      </Card>

      <div className="quiz-dots" aria-label="Fragenübersicht">
        {questions.map((question, questionIndex) => (
          <button
            key={question.id}
            type="button"
            className={cn('quiz-dot', questionIndex === index && 'quiz-dot-active', (answers[question.id] ?? '').trim() && 'quiz-dot-answered')}
            onClick={() => setIndex(questionIndex)}
            aria-label={`Frage ${questionIndex + 1}`}
          >
            {questionIndex + 1}
          </button>
        ))}
      </div>

      <p className="quiz-footnote"><Sparkles size={13} /> Die Auswertung ist eine Lernhilfe und ersetzt keine Bewertung durch eine Lehrkraft.</p>
    </div>
  );
}
