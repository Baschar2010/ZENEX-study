import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Flame,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { CorrectionResult, StudyPlanItem } from '../lib/types';
import { SUBJECTS } from '../lib/types';
import { useData } from '../store/data';
import { useSettings } from '../store/settings';
import { buildRecommendations, computeStats, strongestSubject, weakestSubject, weeklyActivity } from '../lib/stats';
import { addDays, daysUntil, formatDate, formatMinutes, percent, todayIso } from '../lib/utils';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Progress, Select, StatTile, Tabs, Textarea, useToast } from '../components/ui';
import { CorrectionResultView } from '../features/correct/Correction';
import { formatRelative } from '../lib/time';
import { haptic } from '../lib/haptics';

type ProgressTab = 'uebersicht' | 'plan';

interface PlanDraft {
  title: string;
  subject: string;
  topic: string;
  goal: string;
  dueDate: string;
  repeat: StudyPlanItem['repeat'];
  priority: StudyPlanItem['priority'];
  minutes: number;
  notes: string;
}

function emptyDraft(subject: string, gradeLevel: string): PlanDraft {
  return {
    title: '',
    subject,
    topic: '',
    goal: gradeLevel ? `Lernziel in ${subject}` : '',
    dueDate: addDays(todayIso(), 3),
    repeat: 'none',
    priority: 'normal',
    minutes: 25,
    notes: '',
  };
}

export function ProgressPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const profile = useSettings((state) => state.profile);
  const attempts = useData((state) => state.attempts);
  const sessions = useData((state) => state.sessions);
  const cards = useData((state) => state.cards);
  const corrections = useData((state) => state.corrections);
  const plans = useData((state) => state.plans);
  const addPlan = useData((state) => state.addPlan);
  const updatePlan = useData((state) => state.updatePlan);
  const deletePlan = useData((state) => state.deletePlan);
  const togglePlan = useData((state) => state.togglePlan);

  const tab: ProgressTab = params.get('tab') === 'plan' ? 'plan' : 'uebersicht';
  const stats = useMemo(() => computeStats({ attempts, sessions, cards, corrections }), [attempts, sessions, cards, corrections]);
  const week = useMemo(() => weeklyActivity(sessions, attempts), [sessions, attempts]);
  const due = cards.filter((card) => new Date(card.due).getTime() <= Date.now()).length;
  const maxWeek = Math.max(30, ...week.map((day) => day.minutes));
  const weekMinutes = week.reduce((sum, day) => sum + day.minutes, 0);
  const average = attempts.length ? Math.round(attempts.reduce((sum, attempt) => sum + percent(attempt.points, attempt.maxPoints), 0) / attempts.length) : 0;
  const strongest = strongestSubject(stats.subjectStats);
  const weakest = weakestSubject(stats.subjectStats);
  const recommendations = useMemo(
    () => buildRecommendations({ stats, dueCards: due, plans, subjectStats: stats.subjectStats }),
    [stats, due, plans],
  );

  const openPlans = plans.filter((plan) => plan.status === 'open');
  const donePlans = plans.filter((plan) => plan.status === 'done');
  const overdue = openPlans.filter((plan) => daysUntil(plan.dueDate) < 0);
  const planProgress = plans.length ? Math.round((donePlans.length / plans.length) * 100) : 0;

  const [draft, setDraft] = useState<PlanDraft>(() => emptyDraft('Mathematik', profile.gradeLevel));
  const [planOpen, setPlanOpen] = useState(false);
  const [editing, setEditing] = useState<StudyPlanItem | null>(null);
  const [deleting, setDeleting] = useState<StudyPlanItem | null>(null);
  const [viewingCorrection, setViewingCorrection] = useState<CorrectionResult | null>(null);
  const [busy, setBusy] = useState(false);

  const changeTab = (next: ProgressTab) => {
    setParams((current) => {
      const copy = new URLSearchParams(current);
      copy.set('tab', next);
      return copy;
    }, { replace: true });
  };

  const openNewPlan = () => {
    setEditing(null);
    setDraft(emptyDraft(profile.gradeLevel ? 'Mathematik' : 'Mathematik', profile.gradeLevel));
    setPlanOpen(true);
  };

  const openEditPlan = (plan: StudyPlanItem) => {
    setEditing(plan);
    setDraft({
      title: plan.title,
      subject: plan.subject,
      topic: plan.topic,
      goal: plan.goal,
      dueDate: plan.dueDate,
      repeat: plan.repeat,
      priority: plan.priority,
      minutes: plan.minutes,
      notes: plan.notes ?? '',
    });
    setPlanOpen(true);
  };

  const savePlan = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.title.trim()) return;
    setBusy(true);
    try {
      if (editing) {
        await updatePlan(editing.id, {
          title: draft.title.trim(),
          subject: draft.subject,
          topic: draft.topic.trim(),
          goal: draft.goal.trim(),
          dueDate: draft.dueDate,
          repeat: draft.repeat,
          priority: draft.priority,
          minutes: draft.minutes,
          notes: draft.notes.trim(),
        });
        toast.push('Lernziel aktualisiert.', 'success');
      } else {
        await addPlan({
          title: draft.title.trim(),
          subject: draft.subject,
          topic: draft.topic.trim(),
          goal: draft.goal.trim(),
          dueDate: draft.dueDate,
          repeat: draft.repeat,
          priority: draft.priority,
          minutes: draft.minutes,
          notes: draft.notes.trim(),
        });
        toast.push('Lernziel angelegt.', 'success');
      }
      setPlanOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const updateDraft = (patch: Partial<PlanDraft>) => setDraft((current) => ({ ...current, ...patch }));

  return (
    <div className="progress-page">
      <PageHeader
        eyebrow="Lernstand"
        title="Fortschritt"
        subtitle="Lernzeit, Stärken, Lücken und dein Plan – ehrlich dargestellt, ohne Notendruck."
        actions={
          <>
            <Button variant="secondary" icon={<CalendarDays size={17} />} onClick={() => { changeTab('plan'); openNewPlan(); }}>Lernziel planen</Button>
            <Button variant="primary" icon={<Sparkles size={17} />} onClick={() => navigate('/lernen/chat')}>Weiterlernen</Button>
          </>
        }
      />

      <Tabs
        items={[
          { id: 'uebersicht', label: 'Übersicht', icon: <TrendingUp size={16} /> },
          { id: 'plan', label: 'Lernplan', icon: <CalendarDays size={16} />, count: openPlans.length },
        ]}
        value={tab}
        onChange={changeTab}
      />

      {tab === 'uebersicht' ? (
        <>
          <section className="stat-grid">
            <StatTile label="Lernzeit gesamt" value={formatMinutes(stats.totalMinutes)} icon={<Clock3 size={18} />} hint={`${formatMinutes(weekMinutes)} diese Woche`} />
            <StatTile label="Serie" value={`${stats.streak} ${stats.streak === 1 ? 'Tag' : 'Tage'}`} icon={<Flame size={18} />} hint={stats.streak ? 'Weiter dranbleiben' : 'Heute starten'} tone={stats.streak ? 'warning' : 'primary'} />
            <StatTile label="Quiz-Schnitt" value={attempts.length ? `${average} %` : '–'} icon={<Target size={18} />} hint={`${attempts.length} Versuche`} tone="info" />
            <StatTile label="Karten wiederholt" value={stats.cardsReviewed} icon={<Layers size={18} />} hint={`${due} heute fällig`} tone="success" />
          </section>

          <div className="progress-columns">
            <div className="progress-main">
              <Card>
                <div className="card-header">
                  <div>
                    <h3 className="card-title"><TrendingUp size={17} /> Lernzeit der letzten 7 Tage</h3>
                    <p className="card-subtitle">Sitzungen aus Tutor, Quiz, Karten und Prüfungen.</p>
                  </div>
                  <Badge tone="primary">{formatMinutes(weekMinutes)}</Badge>
                </div>
                <div className="big-week-chart">
                  {week.map((day) => (
                    <div key={day.date} className="big-week-bar">
                      <span className="big-week-value">{day.minutes ? `${day.minutes}′` : ''}</span>
                      <span className="big-week-track">
                        <span className="big-week-fill" style={{ height: `${Math.max(4, (day.minutes / maxWeek) * 100)}%` }} />
                      </span>
                      <span className="big-week-label">{day.label}</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <div className="card-header">
                  <div>
                    <h3 className="card-title"><Target size={17} /> Fächer im Vergleich</h3>
                    <p className="card-subtitle">Ergebnisse aus Quizzen und Lösungsprüfungen.</p>
                  </div>
                </div>
                {stats.subjectStats.length ? (
                  <div className="subject-stat-list">
                    {stats.subjectStats.map((entry) => {
                      const value = percent(entry.points, entry.maxPoints);
                      return (
                        <div key={entry.subject} className="subject-stat-row">
                          <div className="subject-stat-head">
                            <strong>{entry.subject}</strong>
                            <span>{value} % · {entry.attempts} {entry.attempts === 1 ? 'Wertung' : 'Wertungen'}</span>
                          </div>
                          <Progress value={value} tone={value >= 75 ? 'success' : value >= 50 ? 'warning' : 'danger'} label={`${entry.subject}: ${value} %`} />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState compact icon={<Target size={22} />} title="Noch keine Ergebnisse" description="Mache ein Quiz oder lasse eine Lösung prüfen, um Stärken und Lücken zu sehen." action={<Button size="sm" variant="primary" onClick={() => navigate('/lernen/quiz')}>Quiz starten</Button>} />
                )}
                {strongest || weakest ? (
                  <div className="strength-grid">
                    {strongest ? (
                      <div className="strength-card strength-up">
                        <TrendingUp size={18} />
                        <div><span>Stärkstes Fach</span><strong>{strongest.subject}</strong><small>{percent(strongest.points, strongest.maxPoints)} %</small></div>
                      </div>
                    ) : null}
                    {weakest ? (
                      <div className="strength-card strength-down">
                        <TrendingDown size={18} />
                        <div><span>Meiste Übung nötig</span><strong>{weakest.subject}</strong><small>{percent(weakest.points, weakest.maxPoints)} %</small></div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </Card>

              <Card>
                <div className="card-header">
                  <div>
                    <h3 className="card-title"><ClipboardCheck size={17} /> Letzte Quiz-Versuche</h3>
                    <p className="card-subtitle">Mit Ergebnis und direktem Weg zur Wiederholung.</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => navigate('/lernen/quiz')}>Alle Quizze</Button>
                </div>
                {attempts.length ? (
                  <div className="attempt-list">
                    {attempts.slice(0, 8).map((attempt) => {
                      const value = percent(attempt.points, attempt.maxPoints);
                      return (
                        <button key={attempt.id} type="button" className="attempt-row" onClick={() => navigate(`/lernen/quiz/${attempt.quizId}`)}>
                          <span className={`attempt-score ${value >= 75 ? 'score-good' : value >= 50 ? 'score-mid' : 'score-low'}`}>{value}%</span>
                          <span className="attempt-copy">
                            <strong>{attempt.quizTitle}</strong>
                            <span>{attempt.subject} · {attempt.points} / {attempt.maxPoints} P. · {formatRelative(attempt.createdAt)}</span>
                          </span>
                          <Badge tone={attempt.wrongIds.length ? 'warning' : 'success'}>{attempt.wrongIds.length ? `${attempt.wrongIds.length} offen` : 'alles richtig'}</Badge>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="muted small">Noch keine Quiz-Versuche gespeichert.</p>
                )}
              </Card>
            </div>

            <aside className="progress-side">
              <Card className="recommend-card">
                <h3 className="card-title"><Sparkles size={17} /> Empfehlungen</h3>
                <div className="recommend-list">
                  {recommendations.map((item, index) => (
                    <button key={`${item.kind}-${index}`} type="button" className="recommend-row" onClick={() => navigate(item.to)}>
                      <span className="recommend-copy"><strong>{item.title}</strong><span>{item.description}</span></span>
                      <span className="recommend-action">{item.action} →</span>
                    </button>
                  ))}
                </div>
              </Card>

              <Card>
                <div className="card-header">
                  <h3 className="card-title"><CheckCircle2 size={17} /> Lösungsprüfungen</h3>
                </div>
                {corrections.length ? (
                  <div className="side-doc-list">
                    {corrections.slice(0, 5).map((item) => (
                      <button key={item.id} type="button" className="side-doc-main" onClick={() => setViewingCorrection(item)}>
                        <span className="side-doc-icon"><ClipboardCheck size={16} /></span>
                        <span className="side-doc-copy">
                          <strong>{item.title}</strong>
                          <small>{item.score}/{item.maxScore} P. · {item.verdict}</small>
                        </span>
                        <span className="muted small">{formatRelative(item.createdAt)}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="muted small">Noch keine Lösungen geprüft.</p>
                )}
              </Card>

              <Card className="progress-note">
                <strong>Was diese Zahlen bedeuten</strong>
                <p>Lernzeit und Trefferquoten sind Hinweise, keine Noten. Kleine Serien und regelmäßige Wiederholung sind oft wirksamer als lange einzelne Sitzungen.</p>
              </Card>
            </aside>
          </div>
        </>
      ) : (
        <div className="plan-layout">
          <div className="plan-top">
            <Card className="plan-progress-card">
              <div className="plan-progress-copy">
                <span className="page-eyebrow">Lernplan</span>
                <h2>{openPlans.length ? `${openPlans.length} offene ${openPlans.length === 1 ? 'Aufgabe' : 'Aufgaben'}` : 'Alles erledigt'}</h2>
                <p>{overdue.length ? `${overdue.length} ${overdue.length === 1 ? 'Ziel ist' : 'Ziele sind'} überfällig – kein Drama, plane neu.` : 'Kleine Schritte, feste Termine, sichtbarer Fortschritt.'}</p>
              </div>
              <div className="plan-progress-ring" style={{ background: `conic-gradient(var(--accent) ${planProgress}%, var(--surface-3) 0)` }}>
                <div><strong>{planProgress}%</strong><span>erledigt</span></div>
              </div>
            </Card>
            <div className="plan-mini-stats">
              <div><strong>{openPlans.length}</strong><span>offen</span></div>
              <div><strong>{donePlans.length}</strong><span>erledigt</span></div>
              <div><strong>{overdue.length}</strong><span>überfällig</span></div>
            </div>
          </div>

          <Card>
            <div className="card-header">
              <div>
                <h3 className="card-title"><CalendarDays size={17} /> Offene Lernziele</h3>
                <p className="card-subtitle">Fällige und geplante Aufgaben, sortiert nach Datum.</p>
              </div>
              <Button size="sm" variant="primary" icon={<Plus size={16} />} onClick={openNewPlan}>Neues Ziel</Button>
            </div>
            {openPlans.length ? (
              <div className="plan-list">
                {openPlans.map((plan) => {
                  const days = daysUntil(plan.dueDate);
                  return (
                    <div key={plan.id} className="plan-row">
                      <button type="button" className="plan-check" aria-label="Als erledigt markieren" onClick={() => { haptic('success'); void togglePlan(plan.id); }}><span /></button>
                      <div className="plan-row-copy">
                        <div className="plan-row-title">
                          <strong>{plan.title}</strong>
                          <Badge tone={plan.priority === 'high' ? 'danger' : plan.priority === 'low' ? 'neutral' : 'info'}>{plan.priority === 'high' ? 'wichtig' : plan.priority === 'low' ? 'gering' : 'normal'}</Badge>
                          {plan.repeat !== 'none' ? <Badge tone="neutral">{plan.repeat === 'daily' ? 'täglich' : 'wöchentlich'}</Badge> : null}
                        </div>
                        <p>{plan.subject}{plan.topic ? ` · ${plan.topic}` : ''} · {plan.minutes} Min.{plan.goal ? ` · ${plan.goal}` : ''}</p>
                        {plan.notes ? <p className="plan-notes">{plan.notes}</p> : null}
                      </div>
                      <Badge tone={days < 0 ? 'danger' : days === 0 ? 'warning' : 'neutral'}>{days < 0 ? `${Math.abs(days)} T. überfällig` : days === 0 ? 'heute' : `in ${days} T.`}</Badge>
                      <div className="plan-row-actions">
                        <button type="button" className="icon-btn" aria-label="Ziel bearbeiten" onClick={() => openEditPlan(plan)}><Pencil size={15} /></button>
                        <button type="button" className="icon-btn danger-hover" aria-label="Ziel löschen" onClick={() => setDeleting(plan)}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState compact icon={<CalendarDays size={22} />} title="Keine offenen Ziele" description="Plane ein kleines, konkretes Ziel – zum Beispiel 25 Minuten Bruchrechnung am Donnerstag." action={<Button size="sm" variant="primary" onClick={openNewPlan}>Ziel anlegen</Button>} />
            )}
          </Card>

          {donePlans.length ? (
            <Card>
              <div className="card-header">
                <h3 className="card-title"><CheckCircle2 size={17} /> Erledigt</h3>
                <Badge tone="success">{donePlans.length}</Badge>
              </div>
              <div className="plan-list plan-list-done">
                {donePlans.slice(0, 12).map((plan) => (
                  <div key={plan.id} className="plan-row plan-row-done">
                    <button type="button" className="plan-check plan-check-on" aria-label="Wieder öffnen" onClick={() => { haptic('light'); void togglePlan(plan.id); }}><CheckCircle2 size={15} /></button>
                    <div className="plan-row-copy"><strong>{plan.title}</strong><p>{plan.subject} · erledigt {plan.completedAt ? formatDate(plan.completedAt) : ''}</p></div>
                    <button type="button" className="icon-btn danger-hover" aria-label="Ziel löschen" onClick={() => setDeleting(plan)}><Trash2 size={15} /></button>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      )}

      <Modal
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title={editing ? 'Lernziel bearbeiten' : 'Neues Lernziel'}
        description="Konkrete, kleine Ziele funktionieren besser als vage Vorsätze."
        size="lg"
        footer={<><Button variant="ghost" onClick={() => setPlanOpen(false)}>Abbrechen</Button><Button variant="primary" onClick={savePlan} loading={busy} disabled={!draft.title.trim()}>{editing ? 'Speichern' : 'Ziel anlegen'}</Button></>}
      >
        <form className="stack" onSubmit={savePlan}>
          <Field label="Titel"><Input value={draft.title} onChange={(event) => updateDraft({ title: event.target.value })} placeholder="z. B. Bruchrechnung wiederholen" autoFocus /></Field>
          <div className="form-grid">
            <Field label="Fach">
              <Select value={draft.subject} onChange={(event) => updateDraft({ subject: event.target.value })}>
                {SUBJECTS.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </Select>
            </Field>
            <Field label="Thema" optional><Input value={draft.topic} onChange={(event) => updateDraft({ topic: event.target.value })} placeholder="z. B. Kapitel 4" /></Field>
          </div>
          <Field label="Ziel" optional><Textarea rows={2} value={draft.goal} onChange={(event) => updateDraft({ goal: event.target.value })} placeholder="Was möchtest du danach können?" /></Field>
          <div className="form-grid">
            <Field label="Fällig am"><Input type="date" value={draft.dueDate} onChange={(event) => updateDraft({ dueDate: event.target.value })} /></Field>
            <Field label="Dauer in Minuten">
              <Select value={draft.minutes} onChange={(event) => updateDraft({ minutes: Number(event.target.value) })}>
                {[10, 15, 20, 25, 30, 45, 60, 90].map((value) => <option key={value} value={value}>{value} Min.</option>)}
              </Select>
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Priorität">
              <Select value={draft.priority} onChange={(event) => updateDraft({ priority: event.target.value as PlanDraft['priority'] })}>
                <option value="low">Niedrig</option>
                <option value="normal">Normal</option>
                <option value="high">Hoch</option>
              </Select>
            </Field>
            <Field label="Wiederholung" hint="Erledigte Ziele werden automatisch neu angelegt.">
              <Select value={draft.repeat} onChange={(event) => updateDraft({ repeat: event.target.value as PlanDraft['repeat'] })}>
                <option value="none">Einmalig</option>
                <option value="daily">Täglich</option>
                <option value="weekly">Wöchentlich</option>
              </Select>
            </Field>
          </div>
          <Field label="Notizen" optional><Textarea rows={2} value={draft.notes} onChange={(event) => updateDraft({ notes: event.target.value })} placeholder="Material, Seiten, offene Fragen …" /></Field>
          <p className="field-hint"><Clock3 size={13} /> Empfohlen: {profile.gradeLevel || 'deine Klassenstufe'} · lieber mehrere kurze Blöcke als ein langer.</p>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewingCorrection)}
        onClose={() => setViewingCorrection(null)}
        title="Lösungsprüfung"
        size="xl"
        footer={<Button variant="primary" onClick={() => setViewingCorrection(null)}>Schließen</Button>}
      >
        {viewingCorrection ? <CorrectionResultView result={viewingCorrection} compact /> : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Lernziel löschen?"
        message={`„${deleting?.title}“ wird aus deinem Lernplan entfernt.`}
        confirmLabel="Löschen"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) {
            await deletePlan(deleting.id);
            toast.push('Lernziel gelöscht.', 'info');
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}
