import { beforeEach, describe, expect, it } from 'vitest';
import { generateExam, generateFlashcards, generateQuiz, generateStudySheet, generateWorksheet } from './index';
import type { GenerateParams } from './index';
import { useSettings, defaultSettings } from '../../store/settings';

const params: GenerateParams = {
  subject: 'Mathematik',
  gradeLevel: 'Klasse 9',
  schoolType: 'Gymnasium',
  topics: 'Bruchrechnung',
  difficulty: 'mittel',
  taskCount: 5,
  durationMinutes: 45,
  documentIds: [],
};

describe('offline generators', () => {
  beforeEach(() => {
    useSettings.setState({ ...defaultSettings, ai: { ...defaultSettings.ai, provider: 'offline', hasKey: false } });
  });

  it('creates an exam with tasks, points and grading scale', async () => {
    const result = await generateExam(params);
    expect(result.usedAi).toBe(false);
    expect(result.notice).toContain('Offline');
    expect(result.doc.kind).toBe('exam');
    expect(result.doc.source).toBe('offline');
    const exam = result.doc.exam;
    expect(exam).toBeDefined();
    const tasks = exam!.sections.flatMap((section) => section.tasks);
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.length).toBeLessThanOrEqual(5);
    expect(exam!.totalPoints).toBeGreaterThan(0);
    expect(exam!.gradingScale.map((entry) => entry.grade)).toContain('4');
    for (const task of tasks) {
      expect(task.prompt.trim()).not.toBe('');
      expect(task.solution.trim()).not.toBe('');
      expect(task.points).toBeGreaterThan(0);
    }
  });

  it('creates a worksheet with a solution for every task', async () => {
    const result = await generateWorksheet(params);
    expect(result.usedAi).toBe(false);
    expect(result.doc.worksheet).toBeDefined();
    const tasks = result.doc.worksheet!.sections.flatMap((section) => section.tasks);
    expect(result.doc.worksheet!.solutions).toHaveLength(tasks.length);
    for (const solution of result.doc.worksheet!.solutions) {
      expect(tasks.some((task) => task.id === solution.taskId)).toBe(true);
      expect(solution.solution.trim()).not.toBe('');
    }
  });

  it('creates a structured study sheet', async () => {
    const result = await generateStudySheet(params);
    expect(result.usedAi).toBe(false);
    const sheet = result.doc.studysheet;
    expect(sheet).toBeDefined();
    expect(sheet!.sections.length).toBeGreaterThan(0);
    expect(sheet!.overview.length).toBeGreaterThan(20);
    expect(sheet!.selfCheck.length).toBeGreaterThan(0);
  });

  it('creates a quiz with reusable questions', async () => {
    const result = await generateQuiz(params);
    expect(result.usedAi).toBe(false);
    expect(result.quiz.questions.length).toBeGreaterThan(0);
    expect(result.quiz.source).toBe('offline');
    for (const question of result.quiz.questions) {
      expect(['multiple-choice', 'true-false', 'short-answer', 'calculation']).toContain(question.type);
      expect(question.answer.trim()).not.toBe('');
      expect(question.explanation.trim()).not.toBe('');
      expect(question.points).toBeGreaterThan(0);
    }
  });

  it('creates flashcards for a new deck', async () => {
    const result = await generateFlashcards(params);
    expect(result.usedAi).toBe(false);
    expect(result.deck.name.length).toBeGreaterThan(0);
    expect(result.cards.length).toBeGreaterThan(0);
    for (const card of result.cards) {
      expect(card.deckId).toBe(result.deck.id);
      expect(card.front.trim()).not.toBe('');
      expect(card.back.trim()).not.toBe('');
      expect(card.reviews).toBe(0);
      expect(new Date(card.due).getTime()).toBeLessThanOrEqual(Date.now());
    }
  });

  it('uses grade-appropriate class 10 Realschule mathematics for a quadratic functions worksheet', async () => {
    const result = await generateWorksheet({
      ...params,
      gradeLevel: 'Klasse 10',
      schoolType: 'Realschule',
      subject: 'Mathematik',
      topics: 'Quadratische Funktionen',
    });
    expect(result.usedAi).toBe(false);
    expect(result.doc.gradeLevel).toBe('Klasse 10');
    expect(result.doc.schoolType).toBe('Realschule');
    expect(result.doc.worksheet?.title).toContain('Quadratische Funktionen');
    const tasks = result.doc.worksheet!.sections.flatMap((section) => section.tasks);
    expect(tasks.length).toBeGreaterThan(0);
    expect(result.doc.worksheet!.solutions).toHaveLength(tasks.length);
    expect(tasks.every((task) => task.prompt.trim() && task.solution.trim() && task.rubric.length > 0)).toBe(true);
  });

  it('creates class 10 Realschule practice on exponentials, trigonometry and probability', async () => {
    const make = (topics: string) => generateWorksheet({
      ...params,
      gradeLevel: 'Klasse 10',
      schoolType: 'Realschule',
      topics,
      taskCount: 5,
    });
    const [growth, trig, probability] = await Promise.all([
      make('Zinseszins exponentielles Wachstum'),
      make('Trigonometrie Tangens'),
      make('Baumdiagramm Wahrscheinlichkeit'),
    ]);
    const getTasks = (result: Awaited<ReturnType<typeof generateWorksheet>>) => result.doc.worksheet!.sections.flatMap((section) => section.tasks);

    expect(growth.doc.worksheet?.title).toContain('Potenzen und exponentielles Wachstum');
    expect(getTasks(growth).some((task) => task.solution.includes('q = 1 +'))).toBe(true);
    expect(trig.doc.worksheet?.title).toContain('Trigonometrie');
    expect(getTasks(trig).some((task) => task.solution.includes('arctan'))).toBe(true);
    expect(probability.doc.worksheet?.title).toContain('Zufallsexperimente');
    expect(getTasks(probability).some((task) => task.solution.includes('P('))).toBe(true);
  });
});
