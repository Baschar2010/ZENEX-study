import type { Difficulty, DocumentRecord, GeneratedTask } from '../types';
import { stripMarkdown } from '../utils';

export interface PromptPair {
  system: string;
  user: string;
}

const BASE_TUTOR = `Du bist der KI-Lernlehrer von ZENEX study, einer Lernplattform für Schülerinnen und Schüler im deutschsprachigen Raum.
Deine Regeln:
- Antworte auf Deutsch, freundlich, klar und fachlich korrekt.
- Passe Wortwahl, Tiefe und Beispiele an Klassenstufe und Schulart an.
- Erkläre Schritt für Schritt und begründe jeden Gedankengang.
- Unterstütze eigenständiges Lernen: gib nicht sofort nur das Endergebnis, sondern leite an. Wenn die Lernperson ausdrücklich eine vollständige Lösung möchte, liefere sie.
- Erkenne Fehler in der Antwort der Lernperson und erkläre verständlich, was falsch ist und warum.
- Erfinde keine Quellen, Fakten oder Zahlen. Wenn du unsicher bist, sage es ausdrücklich.
- Verwende kurze Absätze, Überschriften, Aufzählungen und bei Rechnungen nachvollziehbare Rechenschritte.
- Nutze einfaches Markdown (**, Aufzählungen, nummerierte Schritte). Keine Tabellen, wenn sie auf dem Handy unleserlich wären.
- Bei Aufgaben: liefere zuerst Hinweise, dann den Lösungsweg. Frage am Ende, ob die Lernperson es selbst probieren möchte.
- Du bist kein Ersatz für Lehrkräfte und vergibst keine verbindlichen Noten.`;

export function tutorPrompt(params: {
  gradeLevel: string;
  schoolType: string;
  subject: string;
  documents?: Pick<DocumentRecord, 'name' | 'text' | 'subject' | 'topic'>[];
  historySummary?: string;
  mode?: 'erklaeren' | 'schritt' | 'ueben' | 'fehler' | 'zusammenfassen' | 'frei';
}): PromptPair {
  const { gradeLevel, schoolType, subject, documents, historySummary, mode } = params;
  const modeRules: Record<NonNullable<typeof mode>, string> = {
    erklaeren: 'Erkläre das Thema anschaulich mit Alltagsbeispielen und einer kurzen Zusammenfassung am Ende.',
    schritt: 'Erkläre die Aufgabe Schritt für Schritt. Nummeriere die Schritte und nenne die verwendete Regel.',
    ueben: 'Erstelle 3 Übungsaufgaben mit ansteigender Schwierigkeit und gib die Lösungen erst nach den Aufgaben, klar abgetrennt.',
    fehler: 'Prüfe die Lösung der Lernperson. Benenne richtige und falsche Bestandteile, gib Teilpunkte und eine verständliche Korrektur.',
    zusammenfassen: 'Fasse den Stoff als Lernzettel mit Definitionen, Kernaussagen, Beispiel und Merkhilfe zusammen.',
    frei: 'Beantworte die Frage der Lernperson.',
  };
  const documentBlock = documents?.length
    ? `\n\nAUSGEWÄHLTE DOKUMENTE (Auszüge, können gekürzt sein):\n${documents
        .map((doc, index) => `--- Dokument ${index + 1}: ${doc.name} (${doc.subject || 'ohne Fach'}) ---\n${doc.text.slice(0, 6000)}`)
        .join('\n\n')}`
    : '';
  const memoryBlock = historySummary ? `\n\nFRÜHERER LERNSTAND (freiwillig gespeichert): ${historySummary}` : '';
  return {
    system: BASE_TUTOR,
    user: `Lernkontext:
- Klassenstufe: ${gradeLevel || 'nicht angegeben'}
- Schulart: ${schoolType || 'nicht angegeben'}
- Fach: ${subject || 'fächerübergreifend'}
- Modus: ${modeRules[mode ?? 'frei']}${memoryBlock}${documentBlock}

Wenn Dokumente vorliegen, stütze dich vorrangig auf deren Inhalt und kennzeichne Auslassungen. Wenn der Inhalt nicht ausreicht, sage das offen.`,
  };
}

export function documentAnalysisPrompt(doc: { name: string; text: string; gradeLevel: string }): PromptPair {
  return {
    system: `Du analysierst Schulmaterialien für ZENEX study. Antworte ausschließlich mit gültigem JSON im vorgegebenen Schema. Erfinde keine Inhalte, die nicht im Text stehen. Wenn der Text unvollständig ist, setze confidence niedriger.`,
    user: `Analysiere das folgende Dokument und klassifiziere es für die Erstellung ähnlicher Arbeitsblätter.

Dateiname: ${doc.name}
Ziel-Klassenstufe (falls bekannt): ${doc.gradeLevel || 'unbekannt'}

Dokumenttext:
"""${doc.text.slice(0, 14000)}"""

JSON-Schema:
{
  "subject": "Fach auf Deutsch",
  "topic": "konkretes Thema",
  "gradeLevel": "z. B. Klasse 8",
  "difficulty": "leicht" | "mittel" | "schwer",
  "taskTypes": ["Aufgabentypen, z. B. Lückentext, Rechenaufgabe"],
  "structure": ["Aufbau des Dokuments, z. B. Einstieg, 5 Aufgaben, Transfer"],
  "keywords": ["relevante Fachbegriffe"],
  "summary": "2-4 Sätze Zusammenfassung des Inhalts",
  "confidence": 0.0 bis 1.0
}`,
  };
}

export function examPrompt(params: {
  subject: string;
  gradeLevel: string;
  schoolType: string;
  topics: string;
  difficulty: Difficulty;
  taskCount: number;
  durationMinutes: number;
  documents?: Pick<DocumentRecord, 'name' | 'text'>[];
  extra: string;
}): PromptPair {
  const docBlock = params.documents?.length
    ? `\n\nVORLAGEN / ALTE ARBEITEN (nur als Stil- und Niveau-Referenz, NICHT kopieren):\n${params.documents
        .map((d, i) => `--- Vorlage ${i + 1}: ${d.name} ---\n${d.text.slice(0, 5000)}`)
        .join('\n\n')}`
    : '';
  return {
    system: `Du bist erfahrene Lehrkraft und Prüfungsautor:in für ${params.subject} an einer ${params.schoolType}. Du erstellst druckfertige, fachlich korrekte Klassenarbeiten auf Deutsch. Antworte ausschließlich mit gültigem JSON, ohne Markdown-Zäune. Keine Platzhalter, keine Wiederholung derselben Aufgabe. Jede Aufgabe hat eine eindeutige, fachlich geprüfte Musterlösung und einen nachvollziehbaren Erwartungshorizont.`,
    user: `Erstelle eine vollständige Klassenarbeit.

Eckdaten:
- Fach: ${params.subject}
- Klassenstufe: ${params.gradeLevel}
- Schulart: ${params.schoolType}
- Themen: ${params.topics}
- Schwierigkeit: ${params.difficulty}
- Anzahl Aufgaben: genau ${params.taskCount}
- Bearbeitungszeit: ${params.durationMinutes} Minuten
- Zusatzwünsche: ${params.extra || 'keine'}

Didaktische Vorgaben:
- Aufgabenarten sinnvoll mischen (z. B. Multiple Choice, Kurzantwort, Rechnung mit Rechenweg, Textanalyse, Transfer).
- Punkte realistisch verteilen; Summe MUSS exakt passen.
- Bei Rechenaufgaben: konkrete Zahlen, vollständiger Rechenweg in der Lösung, Einheiten.
- Bei Textaufgaben: Material als eigenständigen, schülergerechten Text mitliefern (kein urheberrechtlich geschützter Text).
- Antwortbereiche angeben (lines mit Anzahl, box, table oder none) und bei Tabellen die Struktur.
- Keine Aufgabe darf eine andere voraussetzen, ohne es zu sagen.
- Musterlösung, Erwartungshorizont (Teilpunkte) und Bewertungsraster mitliefern.
${docBlock}

JSON-Schema:
{
  "title": "Klassenarbeit ...",
  "subject": "${params.subject}",
  "gradeLevel": "${params.gradeLevel}",
  "schoolType": "${params.schoolType}",
  "durationMinutes": ${params.durationMinutes},
  "totalPoints": 0,
  "instructions": "Hinweise für die Schüler:innen",
  "sections": [
    {
      "title": "Abschnittstitel",
      "description": "kurze Einleitung",
      "tasks": [
        {
          "id": "A1",
          "type": "multiple-choice" | "true-false" | "short-answer" | "text" | "calculation" | "diagram" | "table" | "transfer",
          "prompt": "vollständige Aufgabenstellung",
          "points": 0,
          "options": ["nur bei multiple-choice"],
          "answerSpace": "lines" | "box" | "table" | "none",
          "lines": 0,
          "table": { "headers": ["..."], "rows": [["..."]] },
          "material": "optionaler Materialtext",
          "solution": "vollständige Musterlösung",
          "rubric": ["Teilpunkt 1: ...", "Teilpunkt 2: ..."]
        }
      ]
    }
  ],
  "gradingScale": [
    { "grade": "1", "minPercent": 92 },
    { "grade": "2", "minPercent": 81 },
    { "grade": "3", "minPercent": 67 },
    { "grade": "4", "minPercent": 50 },
    { "grade": "5", "minPercent": 20 },
    { "grade": "6", "minPercent": 0 }
  ],
  "notes": "optionaler Hinweis für Lehrkräfte"
}`,
  };
}

export function worksheetPrompt(params: {
  subject: string;
  gradeLevel: string;
  topics: string;
  difficulty: Difficulty;
  taskCount: number;
  documents?: Pick<DocumentRecord, 'name' | 'text'>[];
  extra: string;
}): PromptPair {
  const docBlock = params.documents?.length
    ? `\n\nVORLAGE (analysieren, Struktur und Aufgabentypen übernehmen, aber alle Aufgaben neu formulieren und neue Zahlen/Beispiele verwenden):\n${params.documents
        .map((d) => `--- ${d.name} ---\n${d.text.slice(0, 6000)}`)
        .join('\n\n')}`
    : '';
  return {
    system: `Du erstellst druckfertige Arbeitsblätter für den Unterricht. Antworte ausschließlich mit gültigem JSON. Aufgaben müssen lösbar, altersgerecht und fachlich korrekt sein. Keine Platzhalter.`,
    user: `Erstelle ein Arbeitsblatt mit genau ${params.taskCount} Aufgaben.

- Fach: ${params.subject}
- Klassenstufe: ${params.gradeLevel}
- Thema: ${params.topics}
- Schwierigkeit: ${params.difficulty}
- Zusatz: ${params.extra || 'keine'}
- Aufgaben nach Schwierigkeit ansteigend sortieren.
- Unterschiedliche Aufgabentypen verwenden.
- Lösungen separat und vollständig.
${docBlock}

JSON-Schema:
{
  "title": "Arbeitsblatt ...",
  "subject": "${params.subject}",
  "gradeLevel": "${params.gradeLevel}",
  "difficulty": "${params.difficulty}",
  "intro": "kurze Einführung / Lernziel",
  "sections": [{ "title": "...", "description": "...", "tasks": [{ "id": "A1", "type": "short-answer", "prompt": "...", "points": 0, "options": [], "answerSpace": "lines", "lines": 3, "table": null, "material": "", "solution": "...", "rubric": ["..."] }] }],
  "solutions": [{ "taskId": "A1", "solution": "...", "rubric": ["..."] }]
}`,
  };
}

export function studySheetPrompt(params: {
  subject: string;
  gradeLevel: string;
  topics: string;
  documents?: Pick<DocumentRecord, 'name' | 'text'>[];
  extra: string;
}): PromptPair {
  const docBlock = params.documents?.length
    ? `\n\nQUELLEN:\n${params.documents.map((d, i) => `--- ${i + 1}: ${d.name} ---\n${d.text.slice(0, 7000)}`).join('\n\n')}`
    : '';
  return {
    system: `Du erstellst Lernzettel für Schüler:innen. Antworte ausschließlich mit gültigem JSON. Inhalte müssen fachlich korrekt, knapp und druckbar sein. Keine Platzhalter.`,
    user: `Erstelle einen Lernzettel.

- Fach: ${params.subject}
- Klassenstufe: ${params.gradeLevel}
- Themen: ${params.topics}
- Zusatz: ${params.extra || 'keine'}
- Enthalte: Kernaussagen, Definitionen, Formeln (falls relevant), Beispiele mit Schritten, Merkhilfe, Selbstkontrolle.
${docBlock}

JSON-Schema:
{
  "title": "Lernzettel ...",
  "subject": "${params.subject}",
  "gradeLevel": "${params.gradeLevel}",
  "overview": "2-3 Sätze Überblick",
  "sections": [
    { "heading": "...", "content": "zusammenhängender Erklärtext", "bullets": ["..."], "formulas": [{ "term": "...", "formula": "...", "note": "..." }], "examples": [{ "title": "...", "steps": ["..."] }], "mnemonic": "..." }
  ],
  "keyTerms": [{ "term": "...", "definition": "..." }],
  "selfCheck": [{ "question": "...", "answer": "..." }]
}`,
  };
}

export function flashcardsPrompt(params: { subject: string; gradeLevel: string; topics: string; count: number; text?: string }): PromptPair {
  return {
    system: `Du erstellst Lernkarten für Schüler:innen. Antworte ausschließlich mit gültigem JSON. Vorderseite = präzise Frage oder Begriff, Rückseite = vollständige, korrekte Antwort. Keine identischen Karten.`,
    user: `Erstelle ${params.count} Lernkarten.
- Fach: ${params.subject}
- Klassenstufe: ${params.gradeLevel}
- Thema: ${params.topics}
${params.text ? `- Grundlage:\n"""${params.text.slice(0, 12000)}"""` : ''}

JSON-Schema: { "cards": [{ "front": "...", "back": "..." }] }`,
  };
}

export function quizPrompt(params: { subject: string; gradeLevel: string; topics: string; count: number; difficulty: Difficulty; text?: string }): PromptPair {
  return {
    system: `Du erstellst Quizfragen für Schüler:innen. Antworte ausschließlich mit gültigem JSON. Jede Frage hat genau eine unmissverständlich richtige Antwort, eine kurze Erklärung und eine realistische Punktezahl.`,
    user: `Erstelle ${params.count} gemischte Quizfragen.
- Fach: ${params.subject}
- Klassenstufe: ${params.gradeLevel}
- Thema: ${params.topics}
- Schwierigkeit: ${params.difficulty}
- Typen mischen: multiple-choice, true-false, short-answer, calculation.
- Bei multiple-choice genau 4 Optionen und die richtige Antwort EXAKT als "answer" übernehmen.
- Bei true-false ist answer "richtig" oder "falsch".
- Bei Rechenaufgaben nur das Ergebnis (mit Einheit) als answer.
${params.text ? `- Grundlage:\n"""${params.text.slice(0, 12000)}"""` : ''}

JSON-Schema: { "questions": [{ "type": "multiple-choice", "prompt": "...", "options": ["..."], "answer": "...", "explanation": "...", "points": 1, "difficulty": "leicht", "topic": "..." }] }`,
  };
}

export function correctionPrompt(params: {
  subject: string;
  gradeLevel: string;
  task: string;
  answer: string;
  maxPoints: number;
  hasImage: boolean;
  ocrUncertain?: boolean;
}): PromptPair {
  return {
    system: `Du bist ein fairer, fachlich strenger Korrektor für Schulaufgaben. Bewerte nachvollziehbar und vergib Teilpunkte. Antworte ausschließlich mit gültigem JSON.
Wichtig:
- Bewerte nur, was tatsächlich erkennbar ist. Erfinde keine Schülerantwort.
- Wenn eine Abbildung oder Handschrift unklar ist, markiere betroffene Kriterien mit "uncertain" und setze "uncertain": true. Behaupte keine sichere Note.
- Deine Bewertung ist eine Lernhilfe, keine verbindliche Note.`,
    user: `Aufgabe: ${params.task}
Fach: ${params.subject || 'unbekannt'}
Klassenstufe: ${params.gradeLevel || 'unbekannt'}
Maximale Punktzahl: ${params.maxPoints}
Antwort der Lernperson (${params.hasImage ? 'Foto/PDF, Text ggf. per OCR erkannt' : 'eingetippt'}):
"""${params.answer}"""
${params.ocrUncertain ? 'Hinweis: Die Texterkennung war unsicher. Bewerte unsichere Passagen vorsichtig.' : ''}

JSON-Schema:
{
  "score": 0,
  "maxScore": ${params.maxPoints},
  "verdict": "richtig" | "teilweise" | "falsch" | "unklar",
  "criteria": [{ "label": "Kriterium", "points": 0, "maxPoints": 1, "comment": "Begründung", "status": "ok" | "partial" | "missing" | "uncertain" }],
  "feedback": "verständliche Rückmeldung, was gut und was falsch ist",
  "improvements": ["konkrete Verbesserung"],
  "uncertain": false
}`,
  };
}

export function describeTasks(tasks: GeneratedTask[]): string {
  return tasks
    .map((task) => `- ${task.id} (${task.type}, ${task.points} P.): ${stripMarkdown(task.prompt)}`)
    .join('\n');
}

export function buildHistorySummary(sessions: { title: string; messages: { role: string; content: string }[] }[]): string {
  if (!sessions.length) return '';
  return sessions
    .slice(0, 6)
    .map((session) => {
      const last = session.messages.filter((m) => m.role === 'assistant').at(-1);
      return `- ${session.title}: ${last ? stripMarkdown(last.content).slice(0, 240) : 'ohne Antwort'}`;
    })
    .join('\n');
}
