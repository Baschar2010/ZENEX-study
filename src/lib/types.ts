export type ThemeMode = 'light' | 'dark' | 'system';
export type Difficulty = 'leicht' | 'mittel' | 'schwer';

export type AiProviderId = 'offline' | 'openai' | 'gemini' | 'anthropic' | 'ollama';

export interface AiConfig {
  provider: AiProviderId;
  model: string;
  baseUrl: string;
  /** true when a key is persisted (never the key itself) */
  hasKey: boolean;
  keyStorage: 'device' | 'session';
  temperature: number;
  rememberHistory: boolean;
}

export interface Profile {
  name: string;
  gradeLevel: string;
  schoolType: string;
  goal: string;
  createdAt: string;
}

export interface Settings {
  theme: ThemeMode;
  accent: 'iris' | 'mint' | 'amber' | 'rose';
  profile: Profile;
  ai: AiConfig;
  onboarded: boolean;
  compactMode: boolean;
  haptics: boolean;
}

export interface Subject {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export const SUBJECTS: Subject[] = [
  { id: 'mathematik', name: 'Mathematik', icon: '∑', color: '#7C6BFF' },
  { id: 'deutsch', name: 'Deutsch', icon: 'Aa', color: '#F59E0B' },
  { id: 'englisch', name: 'Englisch', icon: 'EN', color: '#38BDF8' },
  { id: 'physik', name: 'Physik', icon: '⚛', color: '#22D3EE' },
  { id: 'chemie', name: 'Chemie', icon: '⚗', color: '#34D399' },
  { id: 'biologie', name: 'Biologie', icon: '🧬', color: '#4ADE80' },
  { id: 'geschichte', name: 'Geschichte', icon: '🏛', color: '#F87171' },
  { id: 'erdkunde', name: 'Erdkunde', icon: '🌍', color: '#60A5FA' },
  { id: 'informatik', name: 'Informatik', icon: '</>', color: '#A78BFA' },
  { id: 'sonstiges', name: 'Sonstiges', icon: '✦', color: '#94A3B8' },
];

export const GRADE_LEVELS = [
  'Klasse 1', 'Klasse 2', 'Klasse 3', 'Klasse 4', 'Klasse 5', 'Klasse 6',
  'Klasse 7', 'Klasse 8', 'Klasse 9', 'Klasse 10', 'Klasse 11', 'Klasse 12', 'Klasse 13',
  'Studium', 'Ausbildung',
];

export const SCHOOL_TYPES = [
  'Grundschule', 'Hauptschule', 'Realschule', 'Gesamtschule', 'Gymnasium', 'Berufsschule', 'Studium', 'Sonstiges',
];

export interface DocumentRecord {
  id: string;
  name: string;
  mime: string;
  ext: string;
  size: number;
  subject: string;
  topic: string;
  gradeLevel: string;
  tags: string[];
  blob: Blob;
  text: string;
  pageCount?: number;
  analysis?: DocumentAnalysis;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentAnalysis {
  subject: string;
  topic: string;
  gradeLevel: string;
  difficulty: Difficulty;
  taskTypes: string[];
  structure: string[];
  keywords: string[];
  summary: string;
  confidence: number;
  source: 'ai' | 'heuristic';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  source?: 'ai' | 'offline';
  documentIds?: string[];
}

export interface ChatSession {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export type TaskType =
  | 'multiple-choice'
  | 'true-false'
  | 'short-answer'
  | 'text'
  | 'calculation'
  | 'diagram'
  | 'table'
  | 'transfer';

export interface TaskTable {
  headers: string[];
  rows: string[][];
}

export interface GeneratedTask {
  id: string;
  type: TaskType;
  prompt: string;
  points: number;
  options?: string[];
  answerSpace?: 'none' | 'lines' | 'box' | 'table';
  lines?: number;
  table?: TaskTable;
  material?: string;
  solution: string;
  rubric: string[];
}

export interface GeneratedDocument {
  id: string;
  kind: 'exam' | 'worksheet' | 'studysheet';
  title: string;
  subject: string;
  gradeLevel: string;
  schoolType: string;
  difficulty: Difficulty;
  createdAt: string;
  source: 'ai' | 'offline';
  sourceDocumentIds: string[];
  exam?: ExamPayload;
  worksheet?: WorksheetPayload;
  studysheet?: StudySheetPayload;
}

export interface ExamPayload {
  title: string;
  subject: string;
  gradeLevel: string;
  schoolType: string;
  durationMinutes: number;
  totalPoints: number;
  instructions: string;
  sections: { title: string; description?: string; tasks: GeneratedTask[] }[];
  gradingScale: { grade: string; minPercent: number }[];
  notes?: string;
}

export interface WorksheetPayload {
  title: string;
  subject: string;
  gradeLevel: string;
  difficulty: Difficulty;
  intro: string;
  sections: { title: string; description?: string; tasks: GeneratedTask[] }[];
  solutions: { taskId: string; solution: string; rubric: string[] }[];
}

export interface StudySheetPayload {
  title: string;
  subject: string;
  gradeLevel: string;
  overview: string;
  sections: {
    heading: string;
    content: string;
    bullets: string[];
    formulas?: { term: string; formula: string; note?: string }[];
    examples?: { title: string; steps: string[] }[];
    mnemonic?: string;
  }[];
  keyTerms: { term: string; definition: string }[];
  selfCheck: { question: string; answer: string }[];
}

export interface Deck {
  id: string;
  name: string;
  subject: string;
  createdAt: string;
  updatedAt: string;
}

export interface Card {
  id: string;
  deckId: string;
  front: string;
  back: string;
  ease: number;
  interval: number;
  due: string;
  reviews: number;
  lapses: number;
  createdAt: string;
}

export type QuestionType = 'multiple-choice' | 'true-false' | 'short-answer' | 'calculation';

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  answer: string;
  explanation: string;
  points: number;
  difficulty: Difficulty;
  topic: string;
}

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  difficulty: Difficulty;
  questions: QuizQuestion[];
  createdAt: string;
  source: 'ai' | 'offline';
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  subject: string;
  answers: Record<string, string>;
  points: number;
  maxPoints: number;
  correctIds: string[];
  wrongIds: string[];
  createdAt: string;
  durationSec: number;
}

export interface StudyPlanItem {
  id: string;
  title: string;
  subject: string;
  topic: string;
  goal: string;
  dueDate: string;
  repeat: 'none' | 'daily' | 'weekly';
  status: 'open' | 'done';
  priority: 'low' | 'normal' | 'high';
  minutes: number;
  createdAt: string;
  completedAt?: string;
  notes?: string;
}

export interface PlanTemplate {
  id: string;
  title: string;
  subject: string;
  topic: string;
  createdAt: string;
}

export interface CorrectionResult {
  id: string;
  title: string;
  subject: string;
  mode: 'text' | 'image' | 'pdf';
  inputText: string;
  score: number;
  maxScore: number;
  verdict: 'richtig' | 'teilweise' | 'falsch' | 'unklar';
  criteria: { label: string; points: number; maxPoints: number; comment: string; status: 'ok' | 'partial' | 'missing' | 'uncertain' }[];
  feedback: string;
  improvements: string[];
  uncertain: boolean;
  source: 'ai' | 'heuristic';
  createdAt: string;
  imageDataUrl?: string;
}

export interface StudySession {
  id: string;
  minutes: number;
  subject: string;
  kind: 'tutor' | 'quiz' | 'cards' | 'correction' | 'reading' | 'plan';
  createdAt: string;
}

export interface SubjectStat {
  subject: string;
  attempts: number;
  points: number;
  maxPoints: number;
}

export interface AppStats {
  totalMinutes: number;
  quizAttempts: number;
  cardsReviewed: number;
  corrections: number;
  streak: number;
  subjectStats: SubjectStat[];
}
