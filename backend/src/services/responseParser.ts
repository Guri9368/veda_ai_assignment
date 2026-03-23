import { v4 as uuidv4 } from 'uuid';
import type { QuestionPaper, Section, Question, Difficulty, QuestionType } from '../types';

const VALID_DIFFICULTIES: Difficulty[] = ['easy', 'moderate', 'hard'];
const VALID_TYPES: QuestionType[] = ['mcq', 'short', 'long', 'diagram', 'numerical'];

function sanitizeString(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val.trim();
  return fallback;
}

function sanitizeNumber(val: unknown, fallback = 0, min = 0): number {
  const n = Number(val);
  return isNaN(n) ? fallback : Math.max(min, n);
}

function sanitizeDifficulty(val: unknown): Difficulty {
  const s = String(val || '').toLowerCase();
  if (VALID_DIFFICULTIES.includes(s as Difficulty)) return s as Difficulty;
  return 'moderate';
}

function sanitizeType(val: unknown): QuestionType {
  const s = String(val || '').toLowerCase();
  if (VALID_TYPES.includes(s as QuestionType)) return s as QuestionType;
  return 'short';
}

function parseQuestion(raw: Record<string, unknown>, sectionType: QuestionType, index: number, marks: number): Question {
  const question: Question = {
    id: sanitizeString(raw.id) || `Q${index + 1}`,
    text: sanitizeString(raw.text, `Question ${index + 1}`),
    difficulty: sanitizeDifficulty(raw.difficulty),
    marks: sanitizeNumber(raw.marks, marks, 0),
    type: sanitizeType(raw.type || sectionType),
    answer: sanitizeString(raw.answer),
  };

  // Handle MCQ options
  if (Array.isArray(raw.options) && raw.options.length > 0) {
    question.options = raw.options.map((o) => sanitizeString(o));
  }

  return question;
}

function parseSection(raw: Record<string, unknown>, index: number): Section {
  const SECTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const label = SECTION_LABELS[index] || String.fromCharCode(65 + index);
  const type = sanitizeType(raw.type);

  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  const defaultMarks = sanitizeNumber(raw.marksPerQuestion, 1, 1);

  const questions: Question[] = rawQuestions
    .filter((q) => q && typeof q === 'object')
    .map((q, i) => parseQuestion(q as Record<string, unknown>, type, i, defaultMarks));

  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);

  return {
    title: sanitizeString(raw.title, `Section ${label}`),
    instruction: sanitizeString(raw.instruction, 'Attempt all questions.'),
    type,
    questions,
    totalMarks,
  };
}

export function parseAIResponse(
  raw: string,
  assignmentId: string,
  assignmentTitle: string
): QuestionPaper {
  let parsed: Record<string, unknown>;

  // Strip markdown code fences if present
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`Failed to parse AI response as JSON: ${cleaned.substring(0, 200)}`);
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('AI response is not a valid object');
  }

  const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
  if (rawSections.length === 0) {
    throw new Error('AI response contains no sections');
  }

  const sections: Section[] = rawSections
    .filter((s) => s && typeof s === 'object')
    .map((s, i) => parseSection(s as Record<string, unknown>, i));

  const maximumMarks = sanitizeNumber(
    parsed.maximumMarks,
    sections.reduce((sum, s) => sum + s.totalMarks, 0),
    0
  );

  const paper: QuestionPaper = {
    _id: uuidv4(),
    assignmentId,
    assignmentTitle: sanitizeString(parsed.assignmentTitle, assignmentTitle),
    schoolName: sanitizeString(parsed.schoolName, 'Delhi Public School, Bokaro'),
    subject: sanitizeString(parsed.subject, assignmentTitle),
    className: sanitizeString(parsed.className, '10th'),
    timeAllowed: sanitizeString(parsed.timeAllowed, '3 Hours'),
    maximumMarks,
    sections,
    generatedAt: new Date().toISOString(),
  };

  validatePaper(paper);
  return paper;
}

function validatePaper(paper: QuestionPaper): void {
  if (!paper.assignmentTitle) throw new Error('Paper missing title');
  if (paper.sections.length === 0) throw new Error('Paper has no sections');

  for (const section of paper.sections) {
    if (section.questions.length === 0) {
      throw new Error(`Section "${section.title}" has no questions`);
    }
    for (const q of section.questions) {
      if (!q.text || q.text.trim().length < 5) {
        throw new Error(`Invalid question text in section "${section.title}"`);
      }
      if (q.marks < 0) {
        throw new Error(`Negative marks in section "${section.title}"`);
      }
    }
  }
}
