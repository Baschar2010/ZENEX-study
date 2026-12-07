import type { Difficulty } from '../types';
import { normalizeText } from '../utils';
import type { QuickQuestion, TaskFactory, TopicEntry } from './types';
import { mathTopics } from './math';
import { physicsTopics } from './science';
import { germanTopics, englishTopics } from './languages';
import { biologyTopics, chemistryTopics, computerScienceTopics, geographyTopics, historyTopics } from './social';
import { createRng, fmt, makeTask } from './types';

export * from './types';

export const allTopics: TopicEntry[] = [
  ...mathTopics,
  ...germanTopics,
  ...englishTopics,
  ...physicsTopics,
  ...chemistryTopics,
  ...biologyTopics,
  ...historyTopics,
  ...geographyTopics,
  ...computerScienceTopics,
];

export const GENERAL_TOPIC: TopicEntry = {
  id: 'lernstrategie',
  subject: 'Sonstiges',
  title: 'Lernstrategien und Arbeitstechniken',
  aliases: ['lernen', 'lernplan', 'motivation', 'konzentration', 'zusammenfassung', 'prüfung'],
  gradeLevels: [5, 6, 7, 8, 9, 10, 11, 12, 13],
  summary: 'Gutes Lernen ist aktiv, verteilt und regelmäßig. Techniken wie Abfragen, Zusammenfassen und verteiltes Wiederholen helfen mehr als reines Lesen.',
  keyPoints: [
    'Aktives Abrufen (Active Recall) festigt Wissen besser als erneutes Lesen.',
    'Verteiltes Lernen über mehrere Tage ist effektiver als ein langer Block.',
    'Kurze Pausen und ausreichend Schlaf unterstützen die Konsolidierung.',
    'Lernziele sollten konkret und überprüfbar formuliert sein.',
    'Fehler sind Lernchancen: Ursache verstehen und gezielt wiederholen.',
  ],
  definitions: [
    { term: 'Active Recall', definition: 'Aktives Abrufen von Wissen aus dem Gedächtnis, z. B. durch Selbsttests.' },
    { term: 'Spaced Repetition', definition: 'Verteiltes Wiederholen in wachsenden Abständen.' },
    { term: 'Interleaving', definition: 'Abwechselndes Üben verschiedener Themen oder Aufgabentypen.' },
  ],
  examples: [
    { title: '45-Minuten-Lernblock', steps: ['5 Min. Ziel festlegen', '15 Min. aktiv erarbeiten', '10 Min. Selbsttest ohne Unterlagen', '10 Min. Fehler analysieren', '5 Min. Zusammenfassung notieren'] },
  ],
  mnemonic: '„Nicht lesen, sondern abrufen“ – teste dich selbst.',
  misconceptions: [
    'Mehr Stunden bedeuten nicht automatisch mehr Lernen.',
    'Markieren und Abschreiben sind oft passiv und ersetzen kein Abrufen.',
  ],
  quickQuestions: [
    { q: 'Was ist Active Recall?', a: 'Das aktive Abrufen von Wissen aus dem Gedächtnis, z. B. durch Selbsttests.', type: 'short-answer' },
    { q: 'Warum ist verteiltes Lernen effektiv?', a: 'Weil Wiederholungen über Zeit die Erinnerung festigen.', type: 'short-answer' },
    { q: 'Was bedeutet Spaced Repetition?', a: 'Wiederholen in wachsenden Zeitabständen.', options: ['Wiederholen in wachsenden Abständen', 'Einmalig alles lesen', 'Nur vor der Prüfung lernen', 'Nur mit Musik lernen'], type: 'multiple-choice' },
    { q: 'Wie formuliert man ein gutes Lernziel?', a: 'Konkret, messbar und mit Zeitbezug, z. B. „Ich kann 10 Vokabeln fehlerfrei schreiben“.', type: 'short-answer' },
    { q: 'Was sind Fehler beim Lernen?', a: 'Hinweise auf Wissenslücken, die gezielt wiederholt werden sollten.', type: 'short-answer' },
    { q: 'Wie lange sollte ein konzentrierter Lernblock ungefähr dauern?', a: 'Etwa 25–45 Minuten mit kurzen Pausen.', type: 'short-answer' },
  ],
};

const SUBJECT_ALIASES: Record<string, string> = {
  mathe: 'Mathematik',
  math: 'Mathematik',
  deutsch: 'Deutsch',
  german: 'Deutsch',
  englisch: 'Englisch',
  english: 'Englisch',
  physik: 'Physik',
  physics: 'Physik',
  chemie: 'Chemie',
  chemistry: 'Chemie',
  biologie: 'Biologie',
  bio: 'Biologie',
  geschichte: 'Geschichte',
  history: 'Geschichte',
  erdkunde: 'Erdkunde',
  geografie: 'Erdkunde',
  geographie: 'Erdkunde',
  informatik: 'Informatik',
  computer: 'Informatik',
};

export function canonicalSubject(subject: string): string {
  const normalized = normalizeText(subject);
  return SUBJECT_ALIASES[normalized] ?? subject;
}

export function topicsForSubject(subject: string): TopicEntry[] {
  const canonical = canonicalSubject(subject);
  const matches = allTopics.filter((topic) => topic.subject === canonical);
  return matches.length ? matches : allTopics;
}

function scoreTopic(topic: TopicEntry, query: string): number {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return 0;
  const tokens = normalizedQuery.split(' ').filter((token) => token.length > 2);
  let score = 0;
  const haystack = normalizeText(`${topic.title} ${topic.aliases.join(' ')} ${topic.summary} ${topic.keyPoints.join(' ')} ${topic.definitions.map((d) => d.term).join(' ')}`);
  for (const token of tokens) {
    if (normalizeText(topic.title).includes(token)) score += 6;
    if (topic.aliases.some((alias) => normalizeText(alias).includes(token))) score += 5;
    if (haystack.includes(token)) score += 2;
  }
  return score;
}

export function findTopics(query: string, subject?: string, limit = 5): TopicEntry[] {
  const pool = subject ? topicsForSubject(subject) : allTopics;
  const scored = pool
    .map((topic) => ({ topic, score: scoreTopic(topic, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.topic);
  if (scored.length) return scored;
  if (subject) return pool.slice(0, limit);
  return [];
}

export function getTopicByTitle(subject: string, topicQuery: string): TopicEntry[] {
  const canonical = canonicalSubject(subject);
  const normalized = normalizeText(topicQuery);
  if (!normalized) return topicsForSubject(subject).slice(0, 3);
  return findTopics(topicQuery, canonical, 4);
}

function qqToTask(qq: QuickQuestion, _topic: TopicEntry, difficulty: Difficulty): ReturnType<typeof makeTask> {
  const points = difficulty === 'leicht' ? (qq.options ? 2 : 2) : difficulty === 'schwer' ? (qq.options ? 2 : 4) : (qq.options ? 2 : 3);
  const type = qq.type === 'multiple-choice' || qq.options ? 'multiple-choice' : qq.type === 'true-false' ? 'true-false' : qq.type === 'calculation' ? 'calculation' : 'short-answer';
  return makeTask({
    type,
    points,
    prompt: qq.q,
    options: qq.options,
    answerSpace: type === 'multiple-choice' ? 'none' : type === 'true-false' ? 'none' : 'lines',
    lines: type === 'multiple-choice' || type === 'true-false' ? 0 : 3,
    solution: qq.a,
    rubric: [`Fachlich richtige Antwort (${points} P.)`],
    material: undefined,
  });
}

export function buildOfflineTasks(topic: TopicEntry, count: number, difficulty: Difficulty, seed = Date.now()): ReturnType<typeof makeTask>[] {
  const rng = createRng(seed);
  const tasks: ReturnType<typeof makeTask>[] = [];
  const factories: TaskFactory[] = topic.taskFactories ? [...topic.taskFactories] : [];
  // deterministic shuffle
  for (let i = factories.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [factories[i], factories[j]] = [factories[j], factories[i]];
  }
  for (const factory of factories) {
    if (tasks.length >= count) break;
    const task = factory(rng);
    tasks.push(task);
  }
  const questions = [...topic.quickQuestions];
  for (let i = questions.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  for (const question of questions) {
    if (tasks.length >= count) break;
    tasks.push(qqToTask(question, topic, difficulty));
  }
  // Difficulty ordering for worksheets/exams: easy -> hard is handled by caller.
  return tasks.slice(0, count);
}

export function topicDifficultyPoints(difficulty: Difficulty): number {
  return difficulty === 'leicht' ? 2 : difficulty === 'schwer' ? 5 : 3;
}

export function summarizeDifficulty(tasks: { points: number }[]): string {
  const total = tasks.reduce((sum, task) => sum + task.points, 0);
  return `${tasks.length} Aufgaben, ${total} Punkte`;
}

export function offlineTopicLine(subject: string, topics: string): { topics: TopicEntry[]; matched: boolean } {
  const found = findTopics(topics, subject, 3);
  const canonical = canonicalSubject(subject);
  const matched = found.some((entry) => entry.subject === canonical) && found.length > 0;
  if (!matched && found.length === 0) {
    const fallback = topicsForSubject(subject).slice(0, 2);
    return { topics: fallback.length ? fallback : [GENERAL_TOPIC], matched: false };
  }
  return { topics: found, matched };
}

export function topicPreview(entry: TopicEntry): string {
  return `${entry.title}: ${entry.summary}`;
}

export function formulasAsText(entry: TopicEntry): string {
  return (entry.formulas ?? []).map((f) => `${f.term}: ${f.formula}${f.note ? ` (${f.note})` : ''}`).join('; ');
}

export function pointsLabel(points: number): string {
  return `${points} ${points === 1 ? 'Punkt' : 'Punkte'}`;
}

export function explainTopic(entry: TopicEntry): string {
  const lines: string[] = [];
  lines.push(`**${entry.title}**`);
  lines.push(entry.summary);
  lines.push('');
  lines.push('**Das musst du wissen**');
  entry.keyPoints.forEach((point) => lines.push(`- ${point}`));
  if (entry.formulas?.length) {
    lines.push('');
    lines.push('**Formeln**');
    entry.formulas.forEach((formula) => lines.push(`- ${formula.term}: \`${formula.formula}\`${formula.note ? ` – ${formula.note}` : ''}`));
  }
  const example = entry.examples[0];
  if (example) {
    lines.push('');
    lines.push(`**Beispiel: ${example.title}**`);
    example.steps.forEach((step, index) => lines.push(`${index + 1}. ${step}`));
  }
  if (entry.mnemonic) {
    lines.push('');
    lines.push(`**Merkhilfe:** ${entry.mnemonic}`);
  }
  if (entry.misconceptions.length) {
    lines.push('');
    lines.push('**Typische Fehler**');
    entry.misconceptions.forEach((item) => lines.push(`- ${item}`));
  }
  const question = entry.quickQuestions[0];
  if (question) {
    lines.push('');
    lines.push(`**Zum Üben:** ${question.q}`);
    lines.push('');
    lines.push(`_Offline-Modus: Die Lösung steht in den Lernmaterialien. Für eine individuelle Erklärung verbinde einen KI-Anbieter._`);
  }
  return lines.join('\n');
}

export function answerFromTopics(query: string, subject: string, gradeLevel: string): string {
  const found = findTopics(query, subject, 2);
  if (!found.length) {
    return [
      '**Offline-Modus**',
      'Ich habe zu dieser Frage kein passendes Thema in der lokalen Wissensbasis gefunden.',
      'Ich kann dir im Offline-Modus bei diesen Fächern und Themen helfen:',
      ...topicGroups().map((group) => `- **${group.subject}:** ${group.topics.map((topic) => topic.title).join(', ')}`),
      '',
      'Für frei formulierte Fragen, Dokumentanalysen oder Handschrift-Prüfung verbinde bitte einen KI-Anbieter in den Einstellungen.',
    ].join('\n');
  }
  const parts = found.map((topic) => explainTopic(topic));
  if (found.length === 1) {
    return `_Offline-Erklärung${gradeLevel ? ` für ${gradeLevel}` : ''} (vorlagenbasiert, keine KI):_\n\n${parts[0]}`;
  }
  return `_Offline-Erklärung (vorlagenbasiert, keine KI):_\n\n${parts.join('\n\n---\n\n')}`;
}

export function topicGroups(): { subject: string; topics: TopicEntry[] }[] {
  const groups = new Map<string, TopicEntry[]>();
  for (const topic of [...allTopics, GENERAL_TOPIC]) {
    const list = groups.get(topic.subject) ?? [];
    list.push(topic);
    groups.set(topic.subject, list);
  }
  return [...groups.entries()].map(([subject, topics]) => ({ subject, topics }));
}

export function topicCount(): number {
  return allTopics.length + 1;
}

export function difficultyRank(difficulty: Difficulty): number {
  return difficulty === 'leicht' ? 0 : difficulty === 'mittel' ? 1 : 2;
}

export function pointsSum(tasks: { points: number }[]): number {
  return tasks.reduce((sum, task) => sum + task.points, 0);
}

export function formatNumber(value: number): string {
  return fmt(value);
}
