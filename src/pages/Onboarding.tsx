import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Brain, Check, Lock, Monitor, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { useSettings } from '../store/settings';
import { GRADE_LEVELS, SCHOOL_TYPES, type ThemeMode } from '../lib/types';
import { Logo } from '../components/Logo';
import { Button, Field, Input, Select, Textarea, useToast } from '../components/ui';
import { cn } from '../lib/utils';

const THEMES: { id: ThemeMode; label: string; icon: typeof Sun; hint: string }[] = [
  { id: 'system', label: 'System', icon: Monitor, hint: 'Automatisch' },
  { id: 'light', label: 'Hell', icon: Sun, hint: 'Heller Hintergrund' },
  { id: 'dark', label: 'Dunkel', icon: Moon, hint: 'Augenschonend' },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const settings = useSettings();
  const [name, setName] = useState(settings.profile.name);
  const [gradeLevel, setGradeLevel] = useState(settings.profile.gradeLevel);
  const [schoolType, setSchoolType] = useState(settings.profile.schoolType);
  const [goal, setGoal] = useState(settings.profile.goal);
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);
  const [step, setStep] = useState<1 | 2>(1);

  const finish = (event?: FormEvent) => {
    event?.preventDefault();
    settings.setTheme(theme);
    settings.updateProfile({ name: name.trim(), gradeLevel, schoolType, goal: goal.trim() });
    settings.completeOnboarding();
    toast.push('Willkommen bei ZENEX study!', 'success');
    navigate('/', { replace: true });
  };

  return (
    <div className="onboarding">
      <div className="onboarding-brand">
        <div className="onboarding-glow" aria-hidden />
        <Logo />
        <div className="onboarding-pitch">
          <span className="onboarding-eyebrow"><Sparkles size={14} /> Deine Lernzentrale</span>
          <h1>Verstehen statt nur auswendig lernen.</h1>
          <p>ZENEX study erklärt, prüft und trainiert – mit KI oder komplett offline. Alles bleibt auf deinem Gerät.</p>
          <ul className="onboarding-features">
            <li><span><Brain size={17} /></span> Lernlehrer mit Schritt-für-Schritt-Erklärungen</li>
            <li><span><BookOpen size={17} /></span> Klassenarbeiten, Arbeitsblätter und Lernzettel als PDF</li>
            <li><span><Check size={17} /></span> Lernkarten mit verteilter Wiederholung und Quizze</li>
            <li><span><Lock size={17} /></span> Kein Konto nötig, keine Werbung, kein Cloud-Zwang</li>
          </ul>
        </div>
        <div className="onboarding-foot">
          <ShieldCheck size={15} /> Gastmodus · Daten lokal im Browser/App-Speicher
        </div>
      </div>

      <div className="onboarding-panel">
        <div className="onboarding-card">
          <div className="onboarding-steps">
            <span className={cn('onboarding-step', step === 1 && 'onboarding-step-active')}>1 · Über dich</span>
            <span className={cn('onboarding-step', step === 2 && 'onboarding-step-active')}>2 · Aussehen</span>
          </div>

          {step === 1 ? (
            <form className="stack" onSubmit={(event) => { event.preventDefault(); setStep(2); }}>
              <div>
                <h2>Schön, dass du da bist.</h2>
                <p className="muted">Diese Angaben passen Erklärungen und Aufgaben an. Du kannst alles später ändern.</p>
              </div>
              <Field label="Wie möchtest du angesprochen werden?" optional>
                <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Vorname oder Spitzname" autoFocus />
              </Field>
              <div className="form-grid">
                <Field label="Klassenstufe">
                  <Select value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)}>
                    {GRADE_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
                  </Select>
                </Field>
                <Field label="Schulart">
                  <Select value={schoolType} onChange={(event) => setSchoolType(event.target.value)}>
                    {SCHOOL_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label="Was möchtest du erreichen?" optional hint="Zum Beispiel: „Sicherer in Bruchrechnung werden“ oder „Klasse 10 erfolgreich abschließen“.">
                <Textarea rows={3} value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="Mein Ziel …" />
              </Field>
              <div className="onboarding-actions">
                <Button variant="ghost" type="button" onClick={() => finish()}>Überspringen</Button>
                <Button variant="primary" type="submit" icon={<ArrowRight size={17} />}>Weiter</Button>
              </div>
            </form>
          ) : (
            <form className="stack" onSubmit={finish}>
              <div>
                <h2>Wie soll ZENEX aussehen?</h2>
                <p className="muted">Das Design lässt sich jederzeit oben rechts oder im Profil wechseln.</p>
              </div>
              <div className="theme-options">
                {THEMES.map(({ id, label, icon: Icon, hint }) => (
                  <button key={id} type="button" className={cn('theme-option', theme === id && 'theme-option-active')} onClick={() => setTheme(id)}>
                    <span className="theme-option-icon"><Icon size={20} /></span>
                    <strong>{label}</strong>
                    <small>{hint}</small>
                    {theme === id ? <span className="theme-check"><Check size={13} /></span> : null}
                  </button>
                ))}
              </div>

              <div className="onboarding-ai-note">
                <Sparkles size={18} />
                <div>
                  <strong>KI ist optional</strong>
                  <p>Starte im Offline-Modus mit lokaler Wissensbasis. Einen Anbieter kannst du später unter Profil → KI verbinden.</p>
                </div>
              </div>

              <div className="onboarding-actions">
                <Button variant="ghost" type="button" onClick={() => setStep(1)}>Zurück</Button>
                <Button variant="primary" type="submit" icon={<Sparkles size={17} />}>ZENEX starten</Button>
              </div>
            </form>
          )}
        </div>
        <p className="onboarding-legal">
          Kein Abo, kein Konto. Du kannst alle Daten im Profil exportieren oder löschen. KI-Funktionen nutzen nur den von dir gewählten Anbieter.
        </p>
      </div>
    </div>
  );
}
