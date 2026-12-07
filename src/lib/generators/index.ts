import type {
  Card,
  Deck,
  Difficulty,
  DocumentRecord,
  ExamPayload,
  GeneratedDocument,
  GeneratedTask,
  Quiz,
  QuizQuestion,
  StudySheetPayload,
  WorksheetPayload,
} from '../types';
import { dbGetAll, dbPut } from '../db';
import { aiAvailability, aiJson } from '../ai';
import {
  examPrompt,
  flashcardsPrompt,
  quizPrompt,
  studySheetPrompt,
  worksheetPrompt,
} from '../ai/prompts';
import {
  buildOfflineTasks,
  allTopics,
  findTopics,
  GENERAL_TOPIC,
  getTopicByTitle,
  pointsSum,
  topicPreview,
} from '../knowledge';
import type { TopicEntry } from '../knowledge';
import { shuffle, uid, clamp } from '../utils';

export interface GenerateParams {
  subject: string;
  gradeLevel: string;
  schoolType?: string;
  topics: string;
  difficulty: Difficulty;
  taskCount: number;
  durationMinutes?: number;
  extra?: string;
  documentIds: string[];
}

export interface GenerateOutcome {
  doc: GeneratedDocument;
  notice: string;
  usedAi: boolean;
}

function gradingScale() {
  return [
    { grade: '1', minPercent: 92 },
    { grade: '2', minPercent: 81 },
    { grade: '3', minPercent: 67 },
    { grade: '4', minPercent: 50 },
    { grade: '5', minPercent: 20 },
    { grade: '6', minPercent: 0 },
  ];
}

async function loadDocuments(ids: string[]): Promise<DocumentRecord[]> {
  if (!ids.length) return [];
  const all = await dbGetAll<DocumentRecord>('documents');
  return all.filter((doc) => ids.includes(doc.id));
}

function taskType(value: unknown): GeneratedTask['type'] {
  const allowed: GeneratedTask['type'][] = ['multiple-choice', 'true-false', 'short-answer', 'text', 'calculation', 'diagram', 'table', 'transfer'];
  return allowed.includes(value as GeneratedTask['type']) ? (value as GeneratedTask['type']) : 'short-answer';
}

function normalizeTask(raw: unknown, index: number): GeneratedTask | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.prompt !== 'string' || !value.prompt.trim()) return null;
  const candidates = [value.solution, value.answer, value.musterloesung];
  const solution = candidates.find((candidate): candidate is string => typeof candidate === 'string' && Boolean(candidate.trim())) ?? '';
  if (!solution.trim()) return null;
  const points = clamp(Number(value.points) || 1, 0.5, 30);
  const type = taskType(value.type);
  const options = Array.isArray(value.options) ? value.options.filter((item): item is string => typeof item === 'string').slice(0, 6) : undefined;
  const rubric = Array.isArray(value.rubric)
    ? value.rubric.filter((item): item is string => typeof item === 'string')
    : Array.isArray(value.erwartungshorizont)
      ? value.erwartungshorizont.filter((item): item is string => typeof item === 'string')
      : [`Vollständige und fachlich richtige Lösung (${points} P.)`];
  const table = value.table && typeof value.table === 'object'
    ? {
        headers: Array.isArray((value.table as Record<string, unknown>).headers)
          ? ((value.table as Record<string, unknown>).headers as unknown[]).map(String)
          : [],
        rows: Array.isArray((value.table as Record<string, unknown>).rows)
          ? ((value.table as Record<string, unknown>).rows as unknown[][]).map((row) => (Array.isArray(row) ? row.map(String) : []))
          : [],
      }
    : undefined;
  const answerSpaceRaw = value.answerSpace;
  const answerSpace = ['none', 'lines', 'box', 'table'].includes(String(answerSpaceRaw)) ? (answerSpaceRaw as GeneratedTask['answerSpace']) : 'lines';
  return {
    id: typeof value.id === 'string' && value.id.trim() ? value.id.trim() : `A${index + 1}`,
    type,
    prompt: value.prompt.trim(),
    points,
    options,
    answerSpace,
    lines: Number(value.lines) > 0 ? clamp(Number(value.lines), 1, 30) : answerSpace === 'lines' ? 4 : 0,
    table,
    material: typeof value.material === 'string' ? value.material : undefined,
    solution,
    rubric: rubric.length ? rubric : [`Vollständige Lösung (${points} P.)`],
  };
}

function normalizeSections(raw: unknown): ExamPayload['sections'] {
  if (!Array.isArray(raw)) return [];
  type NormSection = ExamPayload['sections'][number];
  const sections: NormSection[] = [];
  raw.forEach((section, sectionIndex) => {
    if (!section || typeof section !== 'object') return;
    const value = section as Record<string, unknown>;
    const tasksRaw = Array.isArray(value.tasks) ? value.tasks : [];
    const tasks = tasksRaw.map((task, index) => normalizeTask(task, sectionIndex * 20 + index)).filter((task): task is GeneratedTask => Boolean(task));
    if (!tasks.length) return;
    sections.push({
      title: typeof value.title === 'string' && value.title.trim() ? value.title.trim() : `Aufgabe ${sectionIndex + 1}`,
      description: typeof value.description === 'string' ? value.description : undefined,
      tasks,
    });
  });
  // unique IDs
  const seen = new Set<string>();
  sections.forEach((section) => section.tasks.forEach((task, index) => {
    let id = task.id || `A${index + 1}`;
    while (seen.has(id)) id = `${id}b`;
    seen.add(id);
    task.id = id;
  }));
  return sections;
}

function normalizeExam(raw: unknown, params: GenerateParams): ExamPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const sections = normalizeSections(value.sections);
  const tasks = sections.flatMap((section) => section.tasks);
  if (!tasks.length) return null;
  const total = pointsSum(tasks);
  return {
    title: typeof value.title === 'string' && value.title.trim() ? value.title.trim() : `Klassenarbeit ${params.subject}`,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    schoolType: params.schoolType ?? '',
    durationMinutes: clamp(Number(value.durationMinutes) || params.durationMinutes || 90, 15, 300),
    totalPoints: total,
    instructions: typeof value.instructions === 'string' && value.instructions.trim()
      ? value.instructions.trim()
      : 'Bearbeite alle Aufgaben sorgfältig. Achte auf Rechenwege, Begründungen und Einheiten.',
    sections,
    gradingScale: Array.isArray(value.gradingScale) ? gradingScale() : gradingScale(),
    notes: typeof value.notes === 'string' ? value.notes : undefined,
  };
}

function normalizeWorksheet(raw: unknown, params: GenerateParams): WorksheetPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const sections = normalizeSections(value.sections);
  const tasks = sections.flatMap((section) => section.tasks);
  if (!tasks.length) return null;
  const solutions = tasks.map((task) => ({ taskId: task.id, solution: task.solution, rubric: task.rubric }));
  return {
    title: typeof value.title === 'string' && value.title.trim() ? value.title.trim() : `Arbeitsblatt ${params.subject}`,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    difficulty: params.difficulty,
    intro: typeof value.intro === 'string' ? value.intro : '',
    sections,
    solutions,
  };
}

function normalizeStudySheet(raw: unknown, params: GenerateParams): StudySheetPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const sectionsRaw = Array.isArray(value.sections) ? value.sections : [];
  type SheetSection = StudySheetPayload['sections'][number];
  const sections: SheetSection[] = [];
  for (const entry of sectionsRaw) {
    if (!entry || typeof entry !== 'object') continue;
    const section = entry as Record<string, unknown>;
    if (typeof section.heading !== 'string') continue;
    sections.push({
      heading: section.heading,
      content: typeof section.content === 'string' ? section.content : '',
      bullets: Array.isArray(section.bullets) ? section.bullets.filter((b): b is string => typeof b === 'string') : [],
      formulas: Array.isArray(section.formulas)
        ? section.formulas
            .filter((f): f is Record<string, unknown> => Boolean(f) && typeof f === 'object')
            .map((f) => ({ term: String(f.term ?? ''), formula: String(f.formula ?? ''), note: f.note ? String(f.note) : undefined }))
            .filter((f) => f.term && f.formula)
        : undefined,
      examples: Array.isArray(section.examples)
        ? section.examples
            .filter((e): e is Record<string, unknown> => Boolean(e) && typeof e === 'object')
            .map((e) => ({
              title: String(e.title ?? 'Beispiel'),
              steps: Array.isArray(e.steps) ? e.steps.map(String) : [],
            }))
        : undefined,
      mnemonic: typeof section.mnemonic === 'string' ? section.mnemonic : undefined,
    });
  }
  if (!sections.length) return null;
  return {
    title: typeof value.title === 'string' && value.title.trim() ? value.title.trim() : `Lernzettel ${params.subject}`,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    overview: typeof value.overview === 'string' ? value.overview : '',
    sections,
    keyTerms: Array.isArray(value.keyTerms)
      ? value.keyTerms
          .filter((t): t is Record<string, unknown> => Boolean(t) && typeof t === 'object')
          .map((t) => ({ term: String(t.term ?? ''), definition: String(t.definition ?? '') }))
          .filter((t) => t.term && t.definition)
      : [],
    selfCheck: Array.isArray(value.selfCheck)
      ? value.selfCheck
          .filter((q): q is Record<string, unknown> => Boolean(q) && typeof q === 'object')
          .map((q) => ({ question: String(q.question ?? ''), answer: String(q.answer ?? '') }))
          .filter((q) => q.question && q.answer)
      : [],
  };
}

function baseDoc(kind: GeneratedDocument['kind'], title: string, params: GenerateParams, usedAi: boolean, documentIds: string[]): GeneratedDocument {
  return {
    id: uid('gen'),
    kind,
    title,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    schoolType: params.schoolType ?? '',
    difficulty: params.difficulty,
    createdAt: new Date().toISOString(),
    source: usedAi ? 'ai' : 'offline',
    sourceDocumentIds: documentIds,
  };
}

function offlineTopics(params: GenerateParams): TopicEntry[] {
  const grade = Number(params.gradeLevel.match(/\d+/)?.[0]);
  const inGrade = (topic: TopicEntry) => !Number.isFinite(grade) || topic.gradeLevels.includes(grade);
  const found = findTopics(params.topics, params.subject, 3);
  const gradeMatches = found.filter(inGrade);
  if (gradeMatches.length) return gradeMatches;
  if (grade) {
    const gradeTopics = allTopics.filter((topic) => topic.subject === params.subject && inGrade(topic));
    if (gradeTopics.length) return gradeTopics.slice(0, 3);
  }
  const fromSubject = getTopicByTitle(params.subject, params.topics);
  const subjectMatches = fromSubject.filter(inGrade);
  return subjectMatches.length ? subjectMatches : [GENERAL_TOPIC];
}

function offlineExam(params: GenerateParams): GenerateOutcome {
  const topics = offlineTopics(params);
  const perTopic = Math.max(2, Math.ceil(params.taskCount / topics.length));
  const tasks = topics.flatMap((topic, index) => buildOfflineTasks(topic, perTopic, params.difficulty, Date.now() + index * 97)).slice(0, params.taskCount);
  while (tasks.length < params.taskCount) {
    const extra = buildOfflineTasks(topics[0], 1, params.difficulty, Date.now() + tasks.length * 131)[0];
    if (!extra) break;
    extra.prompt = `Vertiefung: ${extra.prompt}`;
    tasks.push(extra);
  }
  tasks.forEach((task, index) => { task.id = `A${index + 1}`; });
  const split = Math.max(1, Math.ceil(tasks.length * 0.6));
  const sections = [
    { title: 'Grundlagen und Reproduktion', description: 'Zeige, dass du die Grundlagen sicher beherrschst.', tasks: tasks.slice(0, split) },
    { title: 'Anwendung und Transfer', description: 'Wende dein Wissen in neuen Zusammenhängen an.', tasks: tasks.slice(split) },
  ].filter((section) => section.tasks.length);
  const payload: ExamPayload = {
    title: `Klassenarbeit: ${topics.map((t) => t.title).join(', ')}`,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    schoolType: params.schoolType ?? '',
    durationMinutes: params.durationMinutes ?? 90,
    totalPoints: pointsSum(tasks),
    instructions: 'Bearbeite alle Aufgaben. Schreibe Rechenwege und Begründungen vollständig auf. Achte auf Einheiten und eine lesbare Darstellung. Hilfsmittel nur, wenn angegeben.',
    sections,
    gradingScale: gradingScale(),
    notes: 'Vorlagenbasiert erstellt (Offline-Modus). Aufgaben und Lösungen wurden aus der lokalen Wissensbasis zusammengestellt und sollten vor dem Einsatz fachlich geprüft werden.',
  };
  const doc = baseDoc('exam', payload.title, params, false, params.documentIds);
  doc.exam = payload;
  const requested = params.taskCount;
  const notice = tasks.length < requested
    ? `Offline-Modus: ${tasks.length} statt ${requested} Aufgaben erstellt, weil die lokale Wissensbasis für dieses Thema begrenzt ist. Für mehr Aufgaben und freie Themen einen KI-Anbieter verbinden.`
    : 'Offline-Modus: Aufgaben stammen aus der lokalen Wissensbasis (keine KI). Quelle und Lösungen vor dem Einsatz prüfen.';
  return { doc, notice, usedAi: false };
}

function offlineWorksheet(params: GenerateParams): GenerateOutcome {
  const topics = offlineTopics(params);
  const perTopic = Math.max(2, Math.ceil(params.taskCount / topics.length));
  const tasks = topics.flatMap((topic, index) => buildOfflineTasks(topic, perTopic, params.difficulty, Date.now() + index * 211)).slice(0, params.taskCount);
  tasks.sort((a, b) => a.points - b.points);
  tasks.forEach((task, index) => { task.id = `A${index + 1}`; });
  const payload: WorksheetPayload = {
    title: `Arbeitsblatt: ${topics.map((t) => t.title).join(', ')}`,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    difficulty: params.difficulty,
    intro: `Übe die Grundlagen zu ${topics.map((t) => t.title).join(' und ')}. Die Aufgaben steigen im Schwierigkeitsgrad.`,
    sections: [{ title: 'Aufgaben', description: 'Bearbeite die Aufgaben in der vorgegebenen Reihenfolge.', tasks }],
    solutions: tasks.map((task) => ({ taskId: task.id, solution: task.solution, rubric: task.rubric })),
  };
  const doc = baseDoc('worksheet', payload.title, params, false, params.documentIds);
  doc.worksheet = payload;
  return {
    doc,
    notice: 'Offline-Modus: Arbeitsblatt aus der lokalen Wissensbasis erstellt. Lösungen sind separat enthalten. Vor dem Einsatz fachlich prüfen.',
    usedAi: false,
  };
}

function offlineStudySheet(params: GenerateParams): GenerateOutcome {
  const topics = offlineTopics(params).slice(0, 3);
  const payload: StudySheetPayload = {
    title: `Lernzettel: ${topics.map((t) => t.title).join(', ')}`,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    overview: topics.map((topic) => topic.summary).join(' '),
    sections: topics.map((topic) => ({
      heading: topic.title,
      content: topic.summary,
      bullets: topic.keyPoints,
      formulas: topic.formulas,
      examples: topic.examples.slice(0, 2),
      mnemonic: topic.mnemonic,
    })),
    keyTerms: topics.flatMap((topic) => topic.definitions).slice(0, 18),
    selfCheck: topics.flatMap((topic) => topic.quickQuestions.map((q) => ({ question: q.q, answer: q.a }))).slice(0, 12),
  };
  const doc = baseDoc('studysheet', payload.title, params, false, params.documentIds);
  doc.studysheet = payload;
  return {
    doc,
    notice: 'Offline-Modus: Lernzettel aus der lokalen Wissensbasis. Für eigene Dokumente und freie Themen eine KI verbinden.',
    usedAi: false,
  };
}

export async function generateExam(params: GenerateParams): Promise<GenerateOutcome> {
  const availability = aiAvailability();
  if (!availability.ready) return offlineExam(params);
  const documents = await loadDocuments(params.documentIds);
  try {
    const { data } = await aiJson<unknown>(
      examPrompt({
        subject: params.subject,
        gradeLevel: params.gradeLevel,
        schoolType: params.schoolType ?? 'Schule',
        topics: params.topics,
        difficulty: params.difficulty,
        taskCount: params.taskCount,
        durationMinutes: params.durationMinutes ?? 90,
        documents,
        extra: params.extra ?? '',
      }),
      { maxTokens: 8192 },
    );
    const payload = normalizeExam(data, params);
    if (!payload) throw new Error('Die KI hat keine verwertbaren Aufgaben geliefert.');
    const doc = baseDoc('exam', payload.title, params, true, params.documentIds);
    doc.exam = payload;
    return {
      doc,
      notice: `KI-generiert mit ${availability.label}. Prüfe Aufgaben und Musterlösung vor dem Einsatz.`,
      usedAi: true,
    };
  } catch (error) {
    const fallback = offlineExam(params);
    fallback.notice = `KI nicht verfügbar (${error instanceof Error ? error.message : 'unbekannter Fehler'}). ${fallback.notice}`;
    return fallback;
  }
}

export async function generateWorksheet(params: GenerateParams): Promise<GenerateOutcome> {
  const availability = aiAvailability();
  if (!availability.ready) return offlineWorksheet(params);
  const documents = await loadDocuments(params.documentIds);
  try {
    const { data } = await aiJson<unknown>(
      worksheetPrompt({
        subject: params.subject,
        gradeLevel: params.gradeLevel,
        topics: params.topics,
        difficulty: params.difficulty,
        taskCount: params.taskCount,
        documents,
        extra: params.extra ?? '',
      }),
      { maxTokens: 8192 },
    );
    const payload = normalizeWorksheet(data, params);
    if (!payload) throw new Error('Die KI hat keine verwertbaren Aufgaben geliefert.');
    const doc = baseDoc('worksheet', payload.title, params, true, params.documentIds);
    doc.worksheet = payload;
    return { doc, notice: `KI-generiert mit ${availability.label}. Lösungen vor dem Einsatz prüfen.`, usedAi: true };
  } catch (error) {
    const fallback = offlineWorksheet(params);
    fallback.notice = `KI nicht verfügbar (${error instanceof Error ? error.message : 'unbekannter Fehler'}). ${fallback.notice}`;
    return fallback;
  }
}

export async function generateStudySheet(params: GenerateParams): Promise<GenerateOutcome> {
  const availability = aiAvailability();
  if (!availability.ready) return offlineStudySheet(params);
  const documents = await loadDocuments(params.documentIds);
  try {
    const { data } = await aiJson<unknown>(
      studySheetPrompt({
        subject: params.subject,
        gradeLevel: params.gradeLevel,
        topics: params.topics,
        documents,
        extra: params.extra ?? '',
      }),
      { maxTokens: 8192 },
    );
    const payload = normalizeStudySheet(data, params);
    if (!payload) throw new Error('Die KI hat keinen verwertbaren Lernzettel geliefert.');
    const doc = baseDoc('studysheet', payload.title, params, true, params.documentIds);
    doc.studysheet = payload;
    return { doc, notice: `KI-generiert mit ${availability.label}.`, usedAi: true };
  } catch (error) {
    const fallback = offlineStudySheet(params);
    fallback.notice = `KI nicht verfügbar (${error instanceof Error ? error.message : 'unbekannter Fehler'}). ${fallback.notice}`;
    return fallback;
  }
}

export async function generateQuiz(params: GenerateParams): Promise<{ quiz: Quiz; notice: string; usedAi: boolean }> {
  const availability = aiAvailability();
  const documents = await loadDocuments(params.documentIds);
  let aiFailure = '';
  if (availability.ready) {
    try {
      const { data } = await aiJson<{ questions?: unknown[] }>(
        quizPrompt({
          subject: params.subject,
          gradeLevel: params.gradeLevel,
          topics: params.topics,
          count: params.taskCount,
          difficulty: params.difficulty,
          text: documents.map((doc) => doc.text).join('\n\n').slice(0, 12000),
        }),
        { maxTokens: 6000 },
      );
      const questions = (data.questions ?? [])
        .map((raw, index) => normalizeQuestion(raw, index, params))
        .filter((question): question is QuizQuestion => Boolean(question))
        .slice(0, params.taskCount);
      if (questions.length) {
        const quiz: Quiz = {
          id: uid('quiz'),
          title: `Quiz: ${params.topics || params.subject}`,
          subject: params.subject,
          gradeLevel: params.gradeLevel,
          difficulty: params.difficulty,
          questions,
          createdAt: new Date().toISOString(),
          source: 'ai',
        };
        return { quiz, notice: `KI-generiert mit ${availability.label}.`, usedAi: true };
      }
      aiFailure = 'Die KI-Antwort enthielt keine gültigen Quizfragen.';
    } catch (error) {
      aiFailure = error instanceof Error ? error.message : 'unbekannter Fehler';
    }
  }
  const topics = offlineTopics(params);
  const questions: QuizQuestion[] = [];
  for (const topic of topics) {
    for (const qq of topic.quickQuestions) {
      if (questions.length >= params.taskCount) break;
      const options = qq.options;
      const type: QuizQuestion['type'] = options ? 'multiple-choice' : qq.type === 'calculation' ? 'calculation' : qq.type === 'true-false' ? 'true-false' : 'short-answer';
      questions.push({
        id: uid('q'),
        type,
        prompt: qq.q,
        options: options ? shuffle(options) : undefined,
        answer: qq.a,
        explanation: qq.explanation ?? qq.a,
        points: options ? 1 : qq.type === 'calculation' ? 2 : 2,
        difficulty: qq.difficulty ?? params.difficulty,
        topic: topic.title,
      });
    }
  }
  const selected = shuffle(questions).slice(0, params.taskCount);
  const quiz: Quiz = {
    id: uid('quiz'),
    title: `Quiz: ${params.topics || params.subject}`,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    difficulty: params.difficulty,
    questions: selected,
    createdAt: new Date().toISOString(),
    source: 'offline',
  };
  return {
    quiz,
    notice: `${aiFailure ? `KI nicht verfügbar (${aiFailure}). ` : ''}Offline-Modus: ${selected.length} Fragen aus der lokalen Wissensbasis. Für freie Themen eine KI verbinden.`,
    usedAi: false,
  };
}

function normalizeQuestion(raw: unknown, _index: number, params: GenerateParams): QuizQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const prompt = typeof value.prompt === 'string' ? value.prompt.trim() : '';
  let answer = typeof value.answer === 'string' ? value.answer.trim() : '';
  if (!prompt || !answer) return null;
  const options = Array.isArray(value.options) ? value.options.filter((o): o is string => typeof o === 'string') : undefined;
  let type: QuizQuestion['type'] = ['multiple-choice', 'true-false', 'short-answer', 'calculation'].includes(String(value.type))
    ? (value.type as QuizQuestion['type'])
    : options ? 'multiple-choice' : 'short-answer';
  if (type === 'multiple-choice') {
    if (!options || options.length < 2) type = 'short-answer';
    else if (!options.includes(answer)) {
      // Try case-insensitive match, otherwise fall back to short answer rather than a broken quiz.
      const match = options.find((option) => option.toLowerCase() === answer.toLowerCase());
      if (match) answer = match;
      else type = 'short-answer';
    }
  }
  if (type === 'true-false') {
    const normalized = answer.toLowerCase();
    if (['wahr', 'true', 'ja'].includes(normalized)) answer = 'richtig';
    else if (['falsch', 'false', 'nein'].includes(normalized)) answer = 'falsch';
    else type = 'short-answer';
  }
  return {
    id: uid('q'),
    type,
    prompt,
    options: type === 'multiple-choice' ? options : undefined,
    answer,
    explanation: typeof value.explanation === 'string' ? value.explanation : '',
    points: clamp(Number(value.points) || 1, 0.5, 10),
    difficulty: ['leicht', 'mittel', 'schwer'].includes(String(value.difficulty)) ? (value.difficulty as Difficulty) : params.difficulty,
    topic: typeof value.topic === 'string' ? value.topic : params.topics,
  };
}

export async function generateFlashcards(params: GenerateParams): Promise<{ deck: Deck; cards: Card[]; notice: string; usedAi: boolean }> {
  const availability = aiAvailability();
  const documents = await loadDocuments(params.documentIds);
  const deck: Deck = {
    id: uid('deck'),
    name: `${params.topics || params.subject} – Lernkarten`,
    subject: params.subject,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  let aiFailure = '';
  const makeCard = (front: string, back: string): Card => ({
    id: uid('card'),
    deckId: deck.id,
    front,
    back,
    ease: 2.5,
    interval: 0,
    due: new Date().toISOString(),
    reviews: 0,
    lapses: 0,
    createdAt: new Date().toISOString(),
  });
  if (availability.ready) {
    try {
      const { data } = await aiJson<{ cards?: { front?: string; back?: string }[] }>(
        flashcardsPrompt({
          subject: params.subject,
          gradeLevel: params.gradeLevel,
          topics: params.topics,
          count: params.taskCount,
          text: documents.map((doc) => doc.text).join('\n\n').slice(0, 12000),
        }),
        { maxTokens: 5000 },
      );
      const cards = (data.cards ?? [])
        .filter((card) => card && typeof card.front === 'string' && typeof card.back === 'string' && card.front.trim() && card.back.trim())
        .map((card) => makeCard(card.front!.trim(), card.back!.trim()))
        .slice(0, params.taskCount);
      if (cards.length) return { deck, cards, notice: `KI-generiert mit ${availability.label}.`, usedAi: true };
      aiFailure = 'Die KI-Antwort enthielt keine gültigen Lernkarten.';
    } catch (error) {
      aiFailure = error instanceof Error ? error.message : 'unbekannter Fehler';
    }
  }
  const topics = offlineTopics(params);
  const cards: Card[] = [];
  for (const topic of topics) {
    for (const definition of topic.definitions) {
      if (cards.length >= params.taskCount) break;
      cards.push(makeCard(`${definition.term} – was bedeutet das?`, definition.definition));
    }
    for (const formula of topic.formulas ?? []) {
      if (cards.length >= params.taskCount) break;
      cards.push(makeCard(`${topic.title}: ${formula.term}`, `${formula.formula}${formula.note ? `\n\n${formula.note}` : ''}`));
    }
    for (const question of topic.quickQuestions) {
      if (cards.length >= params.taskCount) break;
      cards.push(makeCard(question.q, question.a));
    }
    if (topic.mnemonic && cards.length < params.taskCount) {
      cards.push(makeCard(`Merkhilfe zu ${topic.title}`, topic.mnemonic));
    }
  }
  return {
    deck,
    cards,
    notice: `${aiFailure ? `KI nicht verfügbar (${aiFailure}). ` : ''}Offline-Modus: ${cards.length} Karten aus der lokalen Wissensbasis.`,
    usedAi: false,
  };
}

export async function persistGeneratedDoc(doc: GeneratedDocument): Promise<void> {
  await dbPut('generated', doc);
}

export function documentContextSummary(topics: TopicEntry[]): string {
  return topics.map(topicPreview).join('\n');
}

export function topicTitlesFor(subject: string, query: string): string[] {
  return findTopics(query, subject, 4).map((topic) => topic.title);
}
