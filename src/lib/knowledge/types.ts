import type { Difficulty, GeneratedTask, TaskType } from '../types';
import { uid } from '../utils';

export interface QuickQuestion {
  q: string;
  a: string;
  options?: string[];
  type?: 'multiple-choice' | 'short-answer' | 'true-false' | 'calculation';
  difficulty?: Difficulty;
  explanation?: string;
}

export interface TopicExample {
  title: string;
  steps: string[];
}

export interface TopicEntry {
  id: string;
  subject: string;
  title: string;
  aliases: string[];
  gradeLevels: number[];
  summary: string;
  keyPoints: string[];
  definitions: { term: string; definition: string }[];
  formulas?: { term: string; formula: string; note?: string }[];
  examples: TopicExample[];
  mnemonic?: string;
  misconceptions: string[];
  quickQuestions: QuickQuestion[];
  taskFactories?: TaskFactory[];
}

export type TaskFactory = (rng: Rng) => GeneratedTask;

export interface Rng {
  int: (min: number, max: number) => number;
  pick: <T>(items: T[]) => T;
  bool: () => boolean;
}

export function createRng(seed = Date.now()): Rng {
  let value = seed >>> 0;
  const next = () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(items: T[]) => items[Math.floor(next() * items.length)],
    bool: () => next() > 0.5,
  };
}

export function makeTask(input: {
  type: TaskType;
  prompt: string;
  points: number;
  solution: string;
  rubric: string[];
  options?: string[];
  answerSpace?: GeneratedTask['answerSpace'];
  lines?: number;
  table?: GeneratedTask['table'];
  material?: string;
}): GeneratedTask {
  return {
    id: uid('task').slice(-8),
    type: input.type,
    prompt: input.prompt,
    points: input.points,
    options: input.options,
    answerSpace: input.answerSpace ?? (input.options ? 'none' : 'lines'),
    lines: input.lines ?? (input.options ? 0 : 4),
    table: input.table,
    material: input.material,
    solution: input.solution,
    rubric: input.rubric,
  };
}

export function fmt(value: number, digits = 2): string {
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  return String(rounded).replace('.', ',');
}

export function euro(value: number): string {
  return `${fmt(value, 2)} €`;
}
