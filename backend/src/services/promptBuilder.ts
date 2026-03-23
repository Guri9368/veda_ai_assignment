import type { AssignmentInput } from '../types';

const TYPE_LABELS: Record<string, string> = {
  mcq: 'Multiple Choice Questions (MCQ)',
  short: 'Short Answer Questions',
  long: 'Long Answer / Essay Questions',
  diagram: 'Diagram / Graph Based Questions',
  numerical: 'Numerical Problems',
};

const SECTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function describeQuestionType(config: any, index: number): string {
  const sectionLabel = SECTION_LABELS[index] || String.fromCharCode(65 + index);
  return `Section ${sectionLabel}: ${TYPE_LABELS[config.type] || config.type}
  - Number of questions: ${config.numQuestions}
  - Marks per question: ${config.marks}
  - Total marks: ${config.numQuestions * config.marks}`;
}

function estimateTime(totalMarks: number): string {
  const minutes = Math.min(180, Math.max(30, Math.round(totalMarks * 1.5)));
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours} hour${hours > 1 ? 's' : ''} ${mins} minutes` : `${hours} hour${hours > 1 ? 's' : ''}`;
}

export function buildPrompt(assignment: AssignmentInput, fileContent?: string): string {
  const totalQuestions = assignment.questionTypes.reduce((sum: number, qt: any) => sum + qt.numQuestions, 0);
  const totalMarks = assignment.questionTypes.reduce((sum: number, qt: any) => sum + (qt.numQuestions * qt.marks), 0);
  const timeAllowed = estimateTime(totalMarks);

  const sectionsDescription = assignment.questionTypes
    .map((qt: any, i: number) => describeQuestionType(qt, i))
    .join('\n\n');

  const contextSection = fileContent
    ? `\n\nREFERENCE MATERIAL (use this to generate relevant questions):\n${fileContent.substring(0, 3000)}\n`
    : '';

  const instructionsSection = assignment.additionalInstructions
    ? `\n\nADDITIONAL INSTRUCTIONS: ${assignment.additionalInstructions}`
    : '';

  return `You are an expert educator and question paper creator. Generate a professional question paper based on the following specifications.

ASSIGNMENT DETAILS:
- Title: ${assignment.title}
- Total Questions: ${totalQuestions}
- Total Marks: ${totalMarks}
- Time Allowed: ${timeAllowed}
${contextSection}${instructionsSection}

SECTIONS TO GENERATE:
${sectionsDescription}

DIFFICULTY DISTRIBUTION (apply across each section):
- Easy: ~30% of questions
- Moderate: ~50% of questions
- Hard: ~20% of questions

IMPORTANT REQUIREMENTS:
1. Generate EXACTLY the number of questions specified for each section
2. For MCQ: provide exactly 4 options labeled A, B, C, D and indicate the correct answer
3. Include an answer key at the end

RESPONSE FORMAT: Return ONLY valid JSON, no markdown, no explanation:
{
  "assignmentTitle": "${assignment.title}",
  "subject": "inferred from title",
  "className": "10th",
  "timeAllowed": "${timeAllowed}",
  "maximumMarks": ${totalMarks},
  "sections": [
    {
      "title": "Section A",
      "instruction": "Attempt all questions. Each question carries X marks.",
      "type": "mcq",
      "totalMarks": 5,
      "questions": [
        {
          "id": "A1",
          "text": "Question text here",
          "difficulty": "easy",
          "marks": 1,
          "type": "mcq",
          "options": ["A. Option 1", "B. Option 2", "C. Option 3", "D. Option 4"],
          "answer": "A. Option 1"
        }
      ]
    }
  ]
}

Generate exactly ${totalQuestions} questions total across all sections.`;
}

export function buildRegeneratePrompt(assignment: AssignmentInput): string {
  const base = buildPrompt(assignment);
  return `${base}\n\nNote: This is a REGENERATION request. Generate completely DIFFERENT questions from before.`;
}
