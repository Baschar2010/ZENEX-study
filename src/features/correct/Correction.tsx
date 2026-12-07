import { useMemo, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react';
import { AlertTriangle, Camera, CheckCircle2, FileCheck2, FileText, Paperclip, ShieldAlert, X } from 'lucide-react';
import type { CorrectionResult } from '../../lib/types';
import { checkSolution } from '../../lib/grading';
import { aiAvailability } from '../../lib/ai';
import { useSettings } from '../../store/settings';
import { useData } from '../../store/data';
import { GRADE_LEVELS, SUBJECTS } from '../../lib/types';
import { Badge, Button, Card, Field, InlineNote, Input, Progress, Select, Textarea, useToast } from '../../components/ui';
import { Markdown } from '../../components/Markdown';
import { cn, formatBytes, percent } from '../../lib/utils';

const VERDICT_TONE: Record<CorrectionResult['verdict'], 'success' | 'warning' | 'danger' | 'neutral'> = {
  richtig: 'success',
  teilweise: 'warning',
  falsch: 'danger',
  unklar: 'neutral',
};

export function CorrectionResultView({ result, compact }: { result: CorrectionResult; compact?: boolean }) {
  const scorePercent = percent(result.score, result.maxScore);
  return (
    <div className={cn('correction-result', compact && 'correction-compact')}>
      <div className="correction-hero">
        <div>
          <div className="doc-badges">
            <Badge tone={VERDICT_TONE[result.verdict]}>{result.verdict}</Badge>
            <Badge tone={result.source === 'ai' ? 'info' : 'neutral'}>{result.source === 'ai' ? 'KI-Prüfung' : 'Offline-Abgleich'}</Badge>
            <Badge tone="neutral">{result.mode === 'image' ? 'Foto' : result.mode === 'pdf' ? 'PDF' : 'Text'}</Badge>
          </div>
          <h2 className="doc-title">{result.title}</h2>
          <p className="doc-meta">{result.subject} · {new Date(result.createdAt).toLocaleString('de-DE')}</p>
        </div>
        <div className="score-ring" style={{ '--score': `${scorePercent}%` } as CSSProperties}>
          <strong>{result.score.toLocaleString('de-DE')}</strong>
          <span>von {result.maxScore.toLocaleString('de-DE')} P.</span>
        </div>
      </div>

      <Progress value={result.score} max={result.maxScore} tone={scorePercent >= 80 ? 'success' : scorePercent >= 50 ? 'warning' : 'danger'} />

      {result.uncertain ? (
        <InlineNote tone="warning" title="Teilweise unsicher">
          Mindestens ein Kriterium konnte nicht sicher geprüft werden – zum Beispiel wegen Handschrift, Bildqualität oder fehlender Musterlösung.
          Die Bewertung ist eine Lernhilfe und keine verbindliche Note.
        </InlineNote>
      ) : (
        <InlineNote tone="info" title="Lernhilfe, keine Lehrer:innen-Note">
          Diese Rückmeldung unterstützt dich beim Lernen. Eine Lehrkraft kann anders bewerten.
        </InlineNote>
      )}

      {result.imageDataUrl ? (
        <div className="correction-image">
          <img src={result.imageDataUrl} alt="Geprüfte Schülerlösung" />
        </div>
      ) : null}

      {result.inputText ? (
        <Card className="correction-answer">
          <h3>Erkannte Antwort</h3>
          <p className="pre-wrap">{result.inputText}</p>
        </Card>
      ) : null}

      <div className="criteria-list">
        {result.criteria.map((criterion, index) => (
          <div key={index} className={cn('criterion', `criterion-${criterion.status}`)}>
            <div className="criterion-head">
              <span className="criterion-status">
                {criterion.status === 'ok' ? <CheckCircle2 size={16} /> : criterion.status === 'uncertain' ? <AlertTriangle size={16} /> : <X size={16} />}
              </span>
              <strong>{criterion.label}</strong>
              <span className="criterion-points">{criterion.points} / {criterion.maxPoints} P.</span>
            </div>
            {criterion.comment ? <p>{criterion.comment}</p> : null}
          </div>
        ))}
      </div>

      <Card className="correction-feedback">
        <h3><FileCheck2 size={17} /> Rückmeldung</h3>
        <Markdown text={result.feedback} />
      </Card>

      {result.improvements.length ? (
        <Card className="correction-improvements">
          <h3>So verbesserst du dich</h3>
          <ul>{result.improvements.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </Card>
      ) : null}

      <p className="disclaimer">
        <ShieldAlert size={14} /> ZENEX study ersetzt keine Lehrkraft. Die Prüfung basiert auf erkennbarem Text und kann Fehler enthalten.
      </p>
    </div>
  );
}

export function CorrectionForm({ onSaved }: { onSaved?: (result: CorrectionResult) => void }) {
  const settings = useSettings((state) => state.profile);
  const ai = useSettings((state) => state.ai);
  const saveCorrection = useData((state) => state.saveCorrection);
  const toast = useToast();
  const availability = aiAvailability(ai);
  const [title, setTitle] = useState('Meine Lösung');
  const [subject, setSubject] = useState('Mathematik');
  const [gradeLevel, setGradeLevel] = useState(settings.gradeLevel || 'Klasse 9');
  const [task, setTask] = useState('');
  const [answer, setAnswer] = useState('');
  const [solution, setSolution] = useState('');
  const [maxPoints, setMaxPoints] = useState(10);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CorrectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileSummary = useMemo(() => files.map((file) => `${file.name} (${formatBytes(file.size)})`), [files]);

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith('image/') || file.type === 'application/pdf');
    setFiles((current) => [...current, ...selected].slice(0, 4));
    event.target.value = '';
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!task.trim()) {
      setError('Bitte beschreibe die Aufgabe, damit die Antwort fachlich geprüft werden kann.');
      return;
    }
    if (!answer.trim() && !files.length) {
      setError('Bitte tippe deine Antwort ein oder lade ein Foto bzw. PDF hoch.');
      return;
    }
    setLoading(true);
    try {
      const checked = await checkSolution({
        title: title.trim() || 'Lösungsprüfung',
        subject,
        gradeLevel,
        task: task.trim(),
        answerText: answer,
        solution: solution.trim() || undefined,
        maxPoints,
        files,
      });
      await saveCorrection(checked);
      setResult(checked);
      toast.push(checked.uncertain ? 'Prüfung abgeschlossen – einzelne Teile sind unsicher markiert.' : 'Prüfung abgeschlossen.', checked.uncertain ? 'warning' : 'success');
      onSaved?.(checked);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Die Prüfung ist fehlgeschlagen.';
      setError(message);
      toast.push(message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="stack">
        <div className="flow-actions">
          <Button variant="secondary" onClick={() => setResult(null)}>Neue Prüfung</Button>
        </div>
        <CorrectionResultView result={result} />
      </div>
    );
  }

  return (
    <Card className="form-card">
      <div className="flow-head">
        <div>
          <Badge tone="primary" dot>Lösungsprüfung</Badge>
          <h2>Antwort prüfen lassen</h2>
          <p>Tippe deine Lösung ein oder lade ein Foto/PDF hoch. Du erhältst Teilpunkte, Begründung und Verbesserungsvorschläge.</p>
        </div>
        <span className="flow-icon"><FileCheck2 size={26} /></span>
      </div>

      {!availability.ready ? (
        <InlineNote tone="warning" title="Offline: eingeschränkte Prüfung">
          Ohne KI ist keine Handschrift- oder Bilderkennung möglich. Fotos und PDFs werden im Offline-Modus nicht bewertet.
          Tippe deine Antwort ein und hinterlege eine Musterlösung – dann gleicht ZENEX Stichwörter und Zahlen ab.
        </InlineNote>
      ) : (
        <InlineNote tone="info" title="Foto oder PDF möglich">
          Mit einem multimodalen KI-Anbieter (z. B. Gemini oder ein Vision-fähiges OpenAI-Modell) versucht ZENEX, Handschrift zu lesen.
          Unsichere Passagen werden als unsicher markiert statt als falsch bewertet.
        </InlineNote>
      )}

      <form onSubmit={submit} className="stack">
        <div className="form-grid">
          <Field label="Titel">
            <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="z. B. Aufgabe 3 – Satz des Pythagoras" />
          </Field>
          <Field label="Fach">
            <Select value={subject} onChange={(event) => setSubject(event.target.value)}>
              {SUBJECTS.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
            </Select>
          </Field>
        </div>
        <div className="form-grid">
          <Field label="Klassenstufe">
            <Select value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)}>
              {GRADE_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
            </Select>
          </Field>
          <Field label="Maximale Punkte">
            <Input type="number" min={1} max={100} value={maxPoints} onChange={(event) => setMaxPoints(Math.max(1, Math.min(100, Number(event.target.value) || 1)))} />
          </Field>
        </div>

        <Field label="Aufgabenstellung">
          <Textarea rows={3} value={task} onChange={(event) => setTask(event.target.value)} placeholder="Schreibe hier die komplette Aufgabe ab …" />
        </Field>

        <Field label="Deine Antwort" hint="Tippe deinen Lösungsweg ein – auch wenn du zusätzlich ein Foto hochlädst.">
          <Textarea rows={6} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Meine Lösung …" />
        </Field>

        <Field label="Musterlösung / Erwartungshorizont" optional hint="Verbessert die Prüfung deutlich, besonders im Offline-Modus.">
          <Textarea rows={3} value={solution} onChange={(event) => setSolution(event.target.value)} placeholder="Erwartetes Ergebnis und wichtige Teilschritte …" />
        </Field>

        <div className="upload-zone">
          <div className="upload-head">
            <span><Paperclip size={16} /> Foto oder PDF der Lösung</span>
            <Badge tone={availability.ready ? 'success' : 'warning'}>{availability.ready ? 'Bildprüfung möglich' : 'Offline nicht auswertbar'}</Badge>
          </div>
          <div className="upload-actions">
            <label className="file-button">
              <Camera size={16} /> Datei auswählen
              <input type="file" accept="image/*,application/pdf" multiple onChange={addFiles} />
            </label>
            <span className="field-hint">JPG, PNG oder PDF · max. 4 Dateien</span>
          </div>
          {fileSummary.length ? (
            <ul className="file-list">
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`}>
                  <FileText size={15} />
                  <span>{file.name}</span>
                  <small>{formatBytes(file.size)}</small>
                  <button type="button" onClick={() => setFiles(files.filter((_, fileIndex) => fileIndex !== index))} aria-label="Datei entfernen"><X size={14} /></button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {error ? <InlineNote tone="danger" title="Prüfung nicht möglich">{error}</InlineNote> : null}

        <Button type="submit" variant="primary" size="lg" loading={loading} icon={<FileCheck2 size={18} />}>
          {loading ? 'Antwort wird geprüft …' : 'Antwort prüfen'}
        </Button>
      </form>
    </Card>
  );
}
