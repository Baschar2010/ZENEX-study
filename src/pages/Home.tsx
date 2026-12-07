import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  FolderOpen,
  GraduationCap,
  Layers,
  PenLine,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useSettings } from '../store/settings';
import { useData, dueCardCount } from '../store/data';
import { computeStats, weeklyActivity, buildRecommendations } from '../lib/stats';
import { percent, formatMinutes, todayIso, daysUntil } from '../lib/utils';
import { Badge, Button, Card, EmptyState, Progress, StatTile } from '../components/ui';
import { SubjectGrid } from '../components/SubjectGrid';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Guten Morgen';
  if (hour < 18) return 'Guten Tag';
  return 'Guten Abend';
}

export function HomePage() {
  const navigate = useNavigate();
  const profile = useSettings((state) => state.profile);
  const { attempts, sessions, cards, corrections, plans, generated, chats, documents } = useData();
  const [question, setQuestion] = useState('');
  const [subject, setSubject] = useState('Mathematik');

  const stats = useMemo(() => computeStats({ attempts, sessions, cards, corrections }), [attempts, sessions, cards, corrections]);
  const week = useMemo(() => weeklyActivity(sessions, attempts), [sessions, attempts]);
  const due = dueCardCount(cards);
  const openPlans = plans.filter((plan) => plan.status === 'open').slice(0, 3);
  const recommendations = useMemo(() => buildRecommendations({ stats, dueCards: due, plans, subjectStats: stats.subjectStats }), [stats, due, plans]);
  const maxWeek = Math.max(30, ...week.map((day) => day.minutes));
  const weekMinutes = week.reduce((sum, day) => sum + day.minutes, 0);
  const avgScore = attempts.length
    ? Math.round(attempts.reduce((sum, attempt) => sum + percent(attempt.points, attempt.maxPoints), 0) / attempts.length)
    : 0;

  const recent = useMemo(() => {
    type Item = { id: string; kind: string; title: string; meta: string; to: string; createdAt: string; icon: 'doc' | 'chat' | 'quiz' | 'correction' };
    const items: Item[] = [
      ...generated.slice(0, 4).map((doc) => ({
        id: doc.id,
        kind: doc.kind === 'exam' ? 'Klassenarbeit' : doc.kind === 'worksheet' ? 'Arbeitsblatt' : 'Lernzettel',
        title: doc.title,
        meta: `${doc.subject} · ${doc.gradeLevel}`,
        to: `/erstellen/dok/${doc.id}`,
        createdAt: doc.createdAt,
        icon: 'doc' as const,
      })),
      ...chats.slice(0, 3).map((chat) => ({
        id: chat.id,
        kind: 'Lernchat',
        title: chat.title,
        meta: `${chat.messages.length} Nachrichten`,
        to: `/lernen/chat?session=${chat.id}`,
        createdAt: chat.updatedAt,
        icon: 'chat' as const,
      })),
      ...attempts.slice(0, 3).map((attempt) => ({
        id: attempt.id,
        kind: 'Quiz',
        title: attempt.quizTitle,
        meta: `${percent(attempt.points, attempt.maxPoints)} % erreicht`,
        to: `/lernen/quiz/${attempt.quizId}`,
        createdAt: attempt.createdAt,
        icon: 'quiz' as const,
      })),
      ...corrections.slice(0, 2).map((item) => ({
        id: item.id,
        kind: 'Lösungsprüfung',
        title: item.title,
        meta: `${item.score} / ${item.maxScore} P. · ${item.verdict}`,
        to: '/erstellen?tab=korrektur',
        createdAt: item.createdAt,
        icon: 'correction' as const,
      })),
    ];
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4);
  }, [generated, chats, attempts, corrections]);

  const ask = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams({ subject });
    if (question.trim()) params.set('q', question.trim());
    navigate(`/lernen/chat?${params.toString()}`);
  };

  return (
    <div className="home">
      <header className="home-head">
        <div>
          <span className="page-eyebrow">{new Date().toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long' })}</span>
          <h1 className="home-title">{greeting()}{profile.name ? `, ${profile.name.split(' ')[0]}` : ''}.</h1>
          <p className="home-subtitle">Was möchtest du heute verstehen?</p>
        </div>
        <div className="home-head-actions">
          <Button variant="secondary" icon={<PenLine size={17} />} onClick={() => navigate('/erstellen')}>Material erstellen</Button>
          <Button variant="primary" icon={<Sparkles size={17} />} onClick={() => navigate('/lernen/chat')}>Lernlehrer</Button>
        </div>
      </header>

      <section className="home-hero">
        <div className="hero-main">
          <div className="hero-copy">
            <Badge tone="primary" dot>KI-Lernlehrer</Badge>
            <h2>Frag einfach. Schritt für Schritt erklärt.</h2>
            <p>Stelle eine Frage, lade dein Material hoch oder lass dir eine Aufgabe vorrechnen – angepasst an deine Klassenstufe.</p>
          </div>
          <form className="hero-form" onSubmit={ask}>
            <div className="hero-input">
              <Sparkles size={18} aria-hidden />
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="z. B. Erkläre mir den Satz des Pythagoras …"
                aria-label="Frage an den Lernlehrer"
              />
              <button type="submit" aria-label="Frage senden"><ArrowRight size={18} /></button>
            </div>
            <SubjectGrid value={subject} onChange={setSubject} compact />
          </form>
        </div>
        <div className="hero-side">
          <div className="streak-block">
            <span className="streak-icon"><Flame size={24} /></span>
            <div>
              <strong>{stats.streak}</strong>
              <span>{stats.streak === 1 ? 'Tag Serie' : 'Tage Serie'}</span>
            </div>
          </div>
          <div className="week-chart" aria-label="Lernminuten der letzten sieben Tage">
            {week.map((day) => (
              <div key={day.date} className="week-bar">
                <span className="week-track">
                  <span className="week-fill" style={{ height: `${Math.max(6, (day.minutes / maxWeek) * 100)}%` }} title={`${day.minutes} Min.`} />
                </span>
                <small>{day.label}</small>
              </div>
            ))}
          </div>
          <p className="hero-week-total"><Clock3 size={14} /> {formatMinutes(weekMinutes)} in dieser Woche</p>
        </div>
      </section>

      <section className="stat-grid">
        <StatTile label="Lernzeit gesamt" value={formatMinutes(stats.totalMinutes)} icon={<Clock3 size={18} />} hint="Tutor, Quiz, Karten & Prüfungen" />
        <StatTile label="Fällige Karten" value={due} icon={<Layers size={18} />} hint={due ? 'Jetzt wiederholen' : 'Alles im Zeitplan'} tone={due ? 'warning' : 'success'} />
        <StatTile label="Quiz-Schnitt" value={attempts.length ? `${avgScore} %` : '–'} icon={<Target size={18} />} hint={attempts.length ? `${attempts.length} Versuche` : 'Noch kein Quiz'} tone="info" />
        <StatTile label="Materialien" value={generated.length + documents.length} icon={<FolderOpen size={18} />} hint={`${generated.length} erstellt · ${documents.length} importiert`} tone="success" />
      </section>

      <div className="home-columns">
        <div className="home-main-col">
          <Card className="recommend-card">
            <div className="card-header">
              <div>
                <h3 className="card-title"><Sparkles size={17} /> Für dich empfohlen</h3>
                <p className="card-subtitle">Basierend auf deinem Lernstand – ohne Bewertung deiner Person.</p>
              </div>
            </div>
            <div className="recommend-list">
              {recommendations.map((item, index) => (
                <button key={`${item.kind}-${index}`} type="button" className="recommend-row" onClick={() => navigate(item.to)}>
                  <span className={`recommend-icon recommend-${item.kind}`}>
                    {item.kind === 'review' ? <Layers size={18} /> : item.kind === 'plan' ? <CalendarDays size={18} /> : item.kind === 'weak' ? <TrendingUp size={18} /> : <GraduationCap size={18} />}
                  </span>
                  <span className="recommend-copy">
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                  </span>
                  <span className="recommend-action">{item.action} <ArrowRight size={14} /></span>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <div className="card-header">
              <div>
                <h3 className="card-title"><BookOpen size={17} /> Zuletzt verwendet</h3>
                <p className="card-subtitle">Deine letzten Lernmaterialien und Aktivitäten.</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => navigate('/dokumente')}>Alle ansehen</Button>
            </div>
            {recent.length ? (
              <div className="recent-list">
                {recent.map((item) => (
                  <button key={`${item.icon}-${item.id}`} type="button" className="recent-row" onClick={() => navigate(item.to)}>
                    <span className="recent-icon">
                      {item.icon === 'doc' ? <FileIcon /> : item.icon === 'chat' ? <Sparkles size={18} /> : item.icon === 'quiz' ? <CheckCircle2 size={18} /> : <Target size={18} />}
                    </span>
                    <span className="recent-copy">
                      <strong>{item.title}</strong>
                      <span>{item.kind} · {item.meta}</span>
                    </span>
                    <ArrowRight size={16} className="recent-arrow" />
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState
                compact
                icon={<FolderOpen size={22} />}
                title="Noch keine Aktivität"
                description="Erstelle dein erstes Material oder stelle dem Lernlehrer eine Frage."
                action={<Button variant="primary" size="sm" onClick={() => navigate('/erstellen')}>Jetzt starten</Button>}
              />
            )}
          </Card>
        </div>

        <div className="home-side-col">
          <Card>
            <div className="card-header">
              <div>
                <h3 className="card-title"><CalendarDays size={17} /> Lernplan</h3>
                <p className="card-subtitle">Was als Nächstes ansteht.</p>
              </div>
              <Button size="sm" variant="ghost" icon={<Plus size={15} />} onClick={() => navigate('/fortschritt?tab=plan')}>Planen</Button>
            </div>
            {openPlans.length ? (
              <div className="plan-mini-list">
                {openPlans.map((plan) => {
                  const days = daysUntil(plan.dueDate);
                  return (
                    <button key={plan.id} type="button" className="plan-mini" onClick={() => navigate('/fortschritt?tab=plan')}>
                      <span className="plan-mini-date">
                        <strong>{new Date(plan.dueDate).getDate()}</strong>
                        <small>{new Date(plan.dueDate).toLocaleDateString('de-DE', { month: 'short' })}</small>
                      </span>
                      <span className="plan-mini-copy">
                        <strong>{plan.title}</strong>
                        <span>{plan.subject} · {plan.minutes} Min.</span>
                      </span>
                      <Badge tone={days < 0 ? 'danger' : days === 0 ? 'warning' : 'neutral'}>{days < 0 ? 'überfällig' : days === 0 ? 'heute' : `in ${days} T.`}</Badge>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="plan-empty">
                <p className="muted">Noch keine Ziele geplant. Ein kleiner Plan hilft, dranzubleiben.</p>
                <Button size="sm" variant="soft" icon={<Plus size={15} />} onClick={() => navigate('/fortschritt?tab=plan')}>Lernziel anlegen</Button>
              </div>
            )}
          </Card>

          <Card className="quick-card">
            <h3 className="card-title">Schnellstart</h3>
            <div className="quick-grid">
              <button type="button" className="quick-tile" onClick={() => navigate('/lernen/karten')}><Layers size={20} /><span>Karten</span><small>{due} fällig</small></button>
              <button type="button" className="quick-tile" onClick={() => navigate('/lernen/quiz')}><CheckCircle2 size={20} /><span>Quiz</span><small>Wissen testen</small></button>
              <button type="button" className="quick-tile" onClick={() => navigate('/erstellen?tab=korrektur')}><Target size={20} /><span>Prüfen</span><small>Lösung abgeben</small></button>
              <button type="button" className="quick-tile" onClick={() => navigate('/dokumente')}><FolderOpen size={20} /><span>Dokumente</span><small>{documents.length} Dateien</small></button>
            </div>
          </Card>

          <Card className="today-card">
            <div className="today-head"><span className="today-dot" /><span>Heute</span><span className="muted">{todayIso() === new Date().toISOString().slice(0, 10) ? 'aktuell' : ''}</span></div>
            <Progress value={Math.min(100, weekMinutes ? (week[week.length - 1]?.minutes ?? 0) / 30 * 100 : 0)} />
            <p className="muted small">Ein 20-Minuten-Block reicht für einen guten Start. Kurz wiederholen wirkt oft mehr als lange lesen.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function FileIcon() {
  return <FolderOpen size={18} />;
}
