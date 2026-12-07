import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock3, Plus, Sparkles, Target, Trash2, TrendingUp } from 'lucide-react';
import { useData } from '../store/data';
import { Badge, Button, Card, ConfirmDialog, EmptyState, PageHeader, Progress, useToast } from '../components/ui';
import { formatRelative } from '../lib/time';
import { percent } from '../lib/utils';

export function QuizListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const quizzes = useData((state) => state.quizzes);
  const attempts = useData((state) => state.attempts);
  const deleteQuiz = useData((state) => state.deleteQuiz);
  const [deleting, setDeleting] = useState<string | null>(null);

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; best: number; last: string | null; avg: number }>();
    for (const quiz of quizzes) {
      const related = attempts.filter((attempt) => attempt.quizId === quiz.id);
      const scores = related.map((attempt) => percent(attempt.points, attempt.maxPoints));
      const sorted = [...related].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      map.set(quiz.id, {
        count: related.length,
        best: scores.length ? Math.max(...scores) : 0,
        last: sorted[0]?.createdAt ?? null,
        avg: scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0,
      });
    }
    return map;
  }, [quizzes, attempts]);

  const totalAttempts = attempts.length;
  const average = totalAttempts
    ? Math.round(attempts.reduce((sum, attempt) => sum + percent(attempt.points, attempt.maxPoints), 0) / totalAttempts)
    : 0;

  return (
    <div>
      <button type="button" className="back-link" onClick={() => navigate('/lernen')}>← Lernen</button>
      <PageHeader
        eyebrow="Wissen prüfen"
        title="Quizze"
        subtitle={`${quizzes.length} Quizze · ${totalAttempts} Versuche${totalAttempts ? ` · Ø ${average} %` : ''}`}
        actions={<Button variant="primary" icon={<Sparkles size={17} />} onClick={() => navigate('/erstellen?tab=quiz')}>Quiz erstellen</Button>}
      />

      {quizzes.length ? (
        <div className="quiz-grid">
          {quizzes.map((quiz) => {
            const entry = stats.get(quiz.id);
            return (
              <Card key={quiz.id} className="quiz-card">
                <div className="quiz-card-top">
                  <span className="quiz-glyph"><CheckCircle2 size={20} /></span>
                  <div className="doc-badges">
                    <Badge tone={quiz.source === 'ai' ? 'info' : 'neutral'}>{quiz.source === 'ai' ? 'KI' : 'Offline'}</Badge>
                    <Badge tone="neutral">{quiz.difficulty}</Badge>
                  </div>
                </div>
                <h3 className="quiz-title">{quiz.title}</h3>
                <p className="quiz-meta">{quiz.subject} · {quiz.gradeLevel} · {quiz.questions.length} Fragen</p>
                {entry?.count ? (
                  <div className="quiz-score-block">
                    <div className="quiz-score-head">
                      <span><Target size={14} /> Bester Versuch</span>
                      <strong>{entry.best} %</strong>
                    </div>
                    <Progress value={entry.best} tone={entry.best >= 75 ? 'success' : entry.best >= 50 ? 'warning' : 'danger'} />
                    <p className="muted small">{entry.count} {entry.count === 1 ? 'Versuch' : 'Versuche'} · zuletzt {entry.last ? formatRelative(entry.last) : '–'}</p>
                  </div>
                ) : (
                  <p className="quiz-new"><Clock3 size={14} /> Noch nicht versucht</p>
                )}
                <div className="quiz-card-foot">
                  <Button variant="primary" onClick={() => navigate(`/lernen/quiz/${quiz.id}`)}>
                    {entry?.count ? 'Erneut üben' : 'Quiz starten'} <ArrowRight size={14} />
                  </Button>
                  <button type="button" className="icon-btn danger-hover" aria-label="Quiz löschen" onClick={() => setDeleting(quiz.id)}><Trash2 size={16} /></button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<CheckCircle2 size={26} />}
            title="Noch keine Quizze"
            description="Erstelle ein Quiz zu einem Thema. Du erhältst sofort Rückmeldung, Erklärungen und kannst falsche Fragen gezielt wiederholen."
            action={<Button variant="primary" icon={<Plus size={17} />} onClick={() => navigate('/erstellen?tab=quiz')}>Erstes Quiz erstellen</Button>}
          />
        </Card>
      )}

      <Card className="tip-card">
        <span className="tip-icon"><TrendingUp size={18} /></span>
        <div>
          <strong>Wiederholen schlägt neu anfangen</strong>
          <p>Nach einem Quiz kannst du nur die falsch beantworteten Fragen erneut üben. So schließt du Lücken, statt bekanntes Wissen erneut zu testen.</p>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Quiz löschen?"
        message="Das Quiz und die gespeicherten Versuche dieses Quiz werden von diesem Gerät entfernt."
        confirmLabel="Quiz löschen"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) {
            await deleteQuiz(deleting);
            toast.push('Quiz gelöscht.', 'info');
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}
