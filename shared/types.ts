// ─── Assignment Types ───────────────────────────────────────────────────────

export type QuestionType = 'mcq' | 'short' | 'long' | 'diagram' | 'numerical';
export type Difficulty = 'easy' | 'moderate' | 'hard';
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface QuestionTypeConfig {
  type: QuestionType;
  label: string;
  numQuestions: number;
  marks: number;
}

export interface AssignmentInput {
  title: string;
  dueDate: string;
  additionalInstructions?: string;
  questionTypes: QuestionTypeConfig[];
  fileUrl?: string;
  fileContent?: string;
}

export interface AssignmentDocument {
  _id: string;
  title: string;
  dueDate: string;
  additionalInstructions?: string;
  questionTypes: QuestionTypeConfig[];
  fileUrl?: string;
  status: JobStatus;
  jobId?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Question Paper Types ────────────────────────────────────────────────────

export interface Question {
  id: string;
  text: string;
  difficulty: Difficulty;
  marks: number;
  type: QuestionType;
  options?: string[]; // for MCQ
  answer?: string;
}

export interface Section {
  title: string;
  instruction: string;
  type: QuestionType;
  questions: Question[];
  totalMarks: number;
}

export interface QuestionPaper {
  _id: string;
  assignmentId: string;
  assignmentTitle: string;
  schoolName: string;
  subject: string;
  className: string;
  timeAllowed: string;
  maximumMarks: number;
  sections: Section[];
  generatedAt: string;
}

// ─── API Response Types ──────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface CreateAssignmentResponse {
  assignmentId: string;
  jobId: string;
  message: string;
}

// ─── WebSocket Event Types ───────────────────────────────────────────────────

export type WSEventType = 'job_started' | 'job_progress' | 'job_completed' | 'job_failed';

export interface WSEvent {
  type: WSEventType;
  assignmentId: string;
  jobId: string;
  progress?: number;
  message?: string;
  data?: QuestionPaper;
  error?: string;
}

// ─── Job Types ───────────────────────────────────────────────────────────────

export interface GenerationJobData {
  assignmentId: string;
  assignment: AssignmentInput;
  fileContent?: string;
}
