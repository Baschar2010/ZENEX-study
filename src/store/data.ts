import { create } from 'zustand';
import type {
  Card,
  ChatSession,
  CorrectionResult,
  Deck,
  DocumentRecord,
  GeneratedDocument,
  Quiz,
  QuizAttempt,
  StudyPlanItem,
  StudySession,
} from '../lib/types';
import { dbBulkPut, dbClearAll, dbDelete, dbGetAll, dbPut } from '../lib/db';
import { scheduleCard, type ReviewRating } from '../lib/srs';
import { generateFlashcards, type GenerateParams } from '../lib/generators';
import { analyzeDocument, extractDocument, fileToDataUrl } from '../lib/documents';
import { addDays, extensionOf, titleFromFilename, uid } from '../lib/utils';

type NewPlan = Pick<StudyPlanItem, 'title' | 'subject' | 'topic' | 'goal' | 'dueDate' | 'repeat' | 'priority' | 'minutes'> & {
  notes?: string;
};

interface ImportPayload {
  version?: number;
  documents?: (Omit<DocumentRecord, 'blob'> & { blobDataUrl?: string })[];
  decks?: Deck[];
  cards?: Card[];
  quizzes?: Quiz[];
  attempts?: QuizAttempt[];
  generated?: GeneratedDocument[];
  plans?: StudyPlanItem[];
  corrections?: CorrectionResult[];
  sessions?: StudySession[];
  chats?: ChatSession[];
}

interface DataState {
  initialized: boolean;
  loading: boolean;
  error: string | null;
  documents: DocumentRecord[];
  decks: Deck[];
  cards: Card[];
  quizzes: Quiz[];
  attempts: QuizAttempt[];
  generated: GeneratedDocument[];
  plans: StudyPlanItem[];
  corrections: CorrectionResult[];
  sessions: StudySession[];
  chats: ChatSession[];

  init: () => Promise<void>;

  importDocument: (file: File, meta?: { subject?: string; topic?: string; gradeLevel?: string; tags?: string[] }) => Promise<DocumentRecord>;
  updateDocument: (id: string, patch: Partial<Pick<DocumentRecord, 'name' | 'subject' | 'topic' | 'gradeLevel' | 'tags'>>) => Promise<void>;
  analyzeDocumentById: (id: string) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;

  createDeck: (name: string, subject: string) => Promise<Deck>;
  updateDeck: (id: string, patch: Partial<Pick<Deck, 'name' | 'subject'>>) => Promise<void>;
  deleteDeck: (id: string) => Promise<void>;
  addCard: (deckId: string, front: string, back: string) => Promise<Card>;
  updateCard: (id: string, patch: Partial<Pick<Card, 'front' | 'back'>>) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  reviewCard: (id: string, rating: ReviewRating) => Promise<void>;
  generateDeck: (params: GenerateParams) => Promise<{ deck: Deck; notice: string; usedAi: boolean }>;

  saveQuiz: (quiz: Quiz) => Promise<void>;
  deleteQuiz: (id: string) => Promise<void>;
  recordAttempt: (attempt: QuizAttempt) => Promise<void>;

  saveGenerated: (doc: GeneratedDocument) => Promise<void>;
  deleteGenerated: (id: string) => Promise<void>;

  addPlan: (plan: NewPlan) => Promise<StudyPlanItem>;
  updatePlan: (id: string, patch: Partial<StudyPlanItem>) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;
  togglePlan: (id: string) => Promise<void>;

  saveCorrection: (result: CorrectionResult) => Promise<void>;
  deleteCorrection: (id: string) => Promise<void>;

  logSession: (minutes: number, subject: string, kind: StudySession['kind']) => Promise<void>;
  saveChat: (chat: ChatSession) => Promise<void>;
  deleteChat: (id: string) => Promise<void>;

  exportAll: () => Promise<Blob>;
  importAll: (file: File) => Promise<void>;
  resetAll: () => Promise<void>;
}

function byDateDesc<T extends { createdAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'Unbekannter Fehler';
}

function dataUrlToBlob(dataUrl: string): Blob {
  const match = dataUrl.match(/^data:([^;]+);base64,(.*)$/);
  if (!match) return new Blob([]);
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: match[1] });
}

let initPromise: Promise<void> | null = null;

export const useData = create<DataState>()((set, get) => ({
  initialized: false,
  loading: false,
  error: null,
  documents: [],
  decks: [],
  cards: [],
  quizzes: [],
  attempts: [],
  generated: [],
  plans: [],
  corrections: [],
  sessions: [],
  chats: [],

  init: async () => {
    if (get().initialized) return;
    if (initPromise) return initPromise;
    set({ loading: true });
    initPromise = (async () => {
      try {
        const [documents, decks, cards, quizzes, attempts, generated, plans, corrections, sessions, chats] = await Promise.all([
          dbGetAll<DocumentRecord>('documents'),
          dbGetAll<Deck>('decks'),
          dbGetAll<Card>('cards'),
          dbGetAll<Quiz>('quizzes'),
          dbGetAll<QuizAttempt>('attempts'),
          dbGetAll<GeneratedDocument>('generated'),
          dbGetAll<StudyPlanItem>('plans'),
          dbGetAll<CorrectionResult>('corrections'),
          dbGetAll<StudySession>('sessions'),
          dbGetAll<ChatSession>('chats'),
        ]);
        set({
          documents: byDateDesc(documents),
          decks: byDateDesc(decks),
          cards,
          quizzes: byDateDesc(quizzes),
          attempts: byDateDesc(attempts),
          generated: byDateDesc(generated),
          plans: plans.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
          corrections: byDateDesc(corrections),
          sessions: byDateDesc(sessions),
          chats: byDateDesc(chats),
          initialized: true,
          loading: false,
          error: null,
        });
      } catch (error) {
        set({ loading: false, error: message(error), initialized: true });
      } finally {
        initPromise = null;
      }
    })();
    return initPromise;
  },

  importDocument: async (file, meta) => {
    const extracted = await extractDocument(file);
    const analysis = await analyzeDocument({
      name: file.name,
      text: extracted.text,
      gradeLevel: meta?.gradeLevel ?? '',
      blob: file,
      mime: file.type,
    });
    const now = new Date().toISOString();
    const record: DocumentRecord = {
      id: uid('doc'),
      name: file.name,
      mime: file.type || 'application/octet-stream',
      ext: extensionOf(file.name),
      size: file.size,
      subject: meta?.subject || analysis.subject || 'Sonstiges',
      topic: meta?.topic || analysis.topic || titleFromFilename(file.name),
      gradeLevel: meta?.gradeLevel || analysis.gradeLevel || '',
      tags: meta?.tags ?? [],
      blob: file,
      text: extracted.text,
      pageCount: extracted.pageCount,
      analysis,
      createdAt: now,
      updatedAt: now,
    };
    await dbPut('documents', record);
    set({ documents: byDateDesc([record, ...get().documents]) });
    return record;
  },

  updateDocument: async (id, patch) => {
    const existing = get().documents.find((doc) => doc.id === id);
    if (!existing) return;
    const next: DocumentRecord = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    await dbPut('documents', next);
    set({ documents: get().documents.map((doc) => (doc.id === id ? next : doc)) });
  },

  analyzeDocumentById: async (id) => {
    const doc = get().documents.find((item) => item.id === id);
    if (!doc) return;
    const analysis = await analyzeDocument({
      name: doc.name,
      text: doc.text,
      gradeLevel: doc.gradeLevel,
      blob: doc.blob,
      mime: doc.mime,
    });
    const next: DocumentRecord = {
      ...doc,
      analysis,
      subject: doc.subject === 'Sonstiges' ? analysis.subject : doc.subject,
      updatedAt: new Date().toISOString(),
    };
    await dbPut('documents', next);
    set({ documents: get().documents.map((item) => (item.id === id ? next : item)) });
  },

  deleteDocument: async (id) => {
    await dbDelete('documents', id);
    set({ documents: get().documents.filter((doc) => doc.id !== id) });
  },

  createDeck: async (name, subject) => {
    const now = new Date().toISOString();
    const deck: Deck = { id: uid('deck'), name: name.trim() || 'Neues Set', subject, createdAt: now, updatedAt: now };
    await dbPut('decks', deck);
    set({ decks: byDateDesc([deck, ...get().decks]) });
    return deck;
  },

  updateDeck: async (id, patch) => {
    const existing = get().decks.find((deck) => deck.id === id);
    if (!existing) return;
    const next: Deck = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    await dbPut('decks', next);
    set({ decks: get().decks.map((deck) => (deck.id === id ? next : deck)) });
  },

  deleteDeck: async (id) => {
    await dbDelete('decks', id);
    const cards = get().cards.filter((card) => card.deckId === id);
    for (const card of cards) await dbDelete('cards', card.id);
    set({
      decks: get().decks.filter((deck) => deck.id !== id),
      cards: get().cards.filter((card) => card.deckId !== id),
    });
  },

  addCard: async (deckId, front, back) => {
    const card: Card = {
      id: uid('card'),
      deckId,
      front: front.trim(),
      back: back.trim(),
      ease: 2.5,
      interval: 0,
      due: new Date().toISOString(),
      reviews: 0,
      lapses: 0,
      createdAt: new Date().toISOString(),
    };
    await dbPut('cards', card);
    set({ cards: [...get().cards, card] });
    return card;
  },

  updateCard: async (id, patch) => {
    const existing = get().cards.find((card) => card.id === id);
    if (!existing) return;
    const next = { ...existing, ...patch };
    await dbPut('cards', next);
    set({ cards: get().cards.map((card) => (card.id === id ? next : card)) });
  },

  deleteCard: async (id) => {
    await dbDelete('cards', id);
    set({ cards: get().cards.filter((card) => card.id !== id) });
  },

  reviewCard: async (id, rating) => {
    const existing = get().cards.find((card) => card.id === id);
    if (!existing) return;
    const next = scheduleCard(existing, rating);
    await dbPut('cards', next);
    set({ cards: get().cards.map((card) => (card.id === id ? next : card)) });
    await get().logSession(0.5, '', 'cards');
  },

  generateDeck: async (params) => {
    const outcome = await generateFlashcards(params);
    await dbPut('decks', outcome.deck);
    await dbBulkPut('cards', outcome.cards);
    set({
      decks: byDateDesc([outcome.deck, ...get().decks]),
      cards: [...get().cards, ...outcome.cards],
    });
    return { deck: outcome.deck, notice: outcome.notice, usedAi: outcome.usedAi };
  },

  saveQuiz: async (quiz) => {
    await dbPut('quizzes', quiz);
    set({ quizzes: byDateDesc([quiz, ...get().quizzes]) });
  },

  deleteQuiz: async (id) => {
    await dbDelete('quizzes', id);
    set({ quizzes: get().quizzes.filter((quiz) => quiz.id !== id) });
  },

  recordAttempt: async (attempt) => {
    await dbPut('attempts', attempt);
    set({ attempts: byDateDesc([attempt, ...get().attempts]) });
    await get().logSession(Math.max(1, Math.round(attempt.durationSec / 60)), attempt.subject, 'quiz');
  },

  saveGenerated: async (doc) => {
    await dbPut('generated', doc);
    set({ generated: byDateDesc([doc, ...get().generated]) });
  },

  deleteGenerated: async (id) => {
    await dbDelete('generated', id);
    set({ generated: get().generated.filter((doc) => doc.id !== id) });
  },

  addPlan: async (plan) => {
    const item: StudyPlanItem = {
      id: uid('plan'),
      status: 'open',
      createdAt: new Date().toISOString(),
      ...plan,
    };
    await dbPut('plans', item);
    set({ plans: [...get().plans, item].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()) });
    return item;
  },

  updatePlan: async (id, patch) => {
    const existing = get().plans.find((plan) => plan.id === id);
    if (!existing) return;
    const next = { ...existing, ...patch };
    await dbPut('plans', next);
    set({
      plans: get().plans
        .map((plan) => (plan.id === id ? next : plan))
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
    });
  },

  deletePlan: async (id) => {
    await dbDelete('plans', id);
    set({ plans: get().plans.filter((plan) => plan.id !== id) });
  },

  togglePlan: async (id) => {
    const existing = get().plans.find((plan) => plan.id === id);
    if (!existing) return;
    const done = existing.status === 'open';
    const next: StudyPlanItem = {
      ...existing,
      status: done ? 'done' : 'open',
      completedAt: done ? new Date().toISOString() : undefined,
    };
    await dbPut('plans', next);
    const plans = get().plans.map((plan) => (plan.id === id ? next : plan));
    if (done && existing.repeat !== 'none') {
      const recurrence: StudyPlanItem = {
        ...existing,
        id: uid('plan'),
        status: 'open',
        completedAt: undefined,
        createdAt: new Date().toISOString(),
        dueDate: addDays(existing.dueDate, existing.repeat === 'daily' ? 1 : 7),
      };
      await dbPut('plans', recurrence);
      plans.push(recurrence);
    }
    set({ plans: plans.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()) });
  },

  saveCorrection: async (result) => {
    await dbPut('corrections', result);
    set({ corrections: byDateDesc([result, ...get().corrections]) });
    await get().logSession(3, result.subject, 'correction');
  },

  deleteCorrection: async (id) => {
    await dbDelete('corrections', id);
    set({ corrections: get().corrections.filter((item) => item.id !== id) });
  },

  logSession: async (minutes, subject, kind) => {
    const session: StudySession = {
      id: uid('session'),
      minutes,
      subject,
      kind,
      createdAt: new Date().toISOString(),
    };
    await dbPut('sessions', session);
    set({ sessions: byDateDesc([session, ...get().sessions]) });
  },

  saveChat: async (chat) => {
    await dbPut('chats', chat);
    set({ chats: byDateDesc([chat, ...get().chats.filter((item) => item.id !== chat.id)]) });
  },

  deleteChat: async (id) => {
    await dbDelete('chats', id);
    set({ chats: get().chats.filter((item) => item.id !== id) });
  },

  exportAll: async () => {
    const documents = await Promise.all(
      get().documents.map(async ({ blob: _blob, ...rest }) => ({
        ...rest,
        blobDataUrl: await fileToDataUrl(_blob),
      })),
    );
    const payload = {
      version: 1,
      app: 'ZENEX study',
      exportedAt: new Date().toISOString(),
      documents,
      decks: get().decks,
      cards: get().cards,
      quizzes: get().quizzes,
      attempts: get().attempts,
      generated: get().generated,
      plans: get().plans,
      corrections: get().corrections,
      sessions: get().sessions,
      chats: get().chats,
    };
    return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  },

  importAll: async (file) => {
    const raw = JSON.parse(await file.text()) as ImportPayload;
    if (!raw || typeof raw !== 'object') throw new Error('Die Datei ist keine gültige ZENEX-Sicherung.');
    await dbClearAll();
    const documents: DocumentRecord[] = (raw.documents ?? []).map((doc) => ({
      ...doc,
      blob: doc.blobDataUrl ? dataUrlToBlob(doc.blobDataUrl) : new Blob([]),
    }));
    if (documents.length) await dbBulkPut('documents', documents);
    if (raw.decks?.length) await dbBulkPut('decks', raw.decks);
    if (raw.cards?.length) await dbBulkPut('cards', raw.cards);
    if (raw.quizzes?.length) await dbBulkPut('quizzes', raw.quizzes);
    if (raw.attempts?.length) await dbBulkPut('attempts', raw.attempts);
    if (raw.generated?.length) await dbBulkPut('generated', raw.generated);
    if (raw.plans?.length) await dbBulkPut('plans', raw.plans);
    if (raw.corrections?.length) await dbBulkPut('corrections', raw.corrections);
    if (raw.sessions?.length) await dbBulkPut('sessions', raw.sessions);
    if (raw.chats?.length) await dbBulkPut('chats', raw.chats);
    set({
      initialized: false,
      documents: byDateDesc(documents),
      decks: byDateDesc(raw.decks ?? []),
      cards: raw.cards ?? [],
      quizzes: byDateDesc(raw.quizzes ?? []),
      attempts: byDateDesc(raw.attempts ?? []),
      generated: byDateDesc(raw.generated ?? []),
      plans: (raw.plans ?? []).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
      corrections: byDateDesc(raw.corrections ?? []),
      sessions: byDateDesc(raw.sessions ?? []),
      chats: byDateDesc(raw.chats ?? []),
    });
    await get().init();
  },

  resetAll: async () => {
    await dbClearAll();
    set({
      documents: [],
      decks: [],
      cards: [],
      quizzes: [],
      attempts: [],
      generated: [],
      plans: [],
      corrections: [],
      sessions: [],
      chats: [],
      initialized: true,
      error: null,
    });
  },
}));

export function cardsForDeck(cards: Card[], deckId: string): Card[] {
  return cards.filter((card) => card.deckId === deckId);
}

export function dueCardCount(cards: Card[]): number {
  const now = Date.now();
  return cards.filter((card) => new Date(card.due).getTime() <= now).length;
}

export function attemptsForQuiz(attempts: QuizAttempt[], quizId: string): QuizAttempt[] {
  return attempts.filter((attempt) => attempt.quizId === quizId);
}
