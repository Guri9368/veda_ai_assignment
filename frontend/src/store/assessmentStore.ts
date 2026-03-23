import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
type AssignmentDocument = any;
type QuestionPaper = any;
type QuestionTypeConfig = any;
type WSEvent = any;
type JobStatus = string;

// ─── Assignment Form State ────────────────────────────────────────────────────
export interface AssignmentFormData {
  title: string;
  dueDate: string;
  additionalInstructions: string;
  questionTypes: QuestionTypeConfig[];
  file: File | null;
}

const defaultForm: AssignmentFormData = {
  title: '',
  dueDate: '',
  additionalInstructions: '',
  questionTypes: [
    { type: 'mcq', label: 'Multiple Choice Questions', numQuestions: 5, marks: 1 },
  ],
  file: null,
};

// ─── Job Progress State ───────────────────────────────────────────────────────
export interface JobProgress {
  jobId: string;
  assignmentId: string;
  status: JobStatus;
  progress: number;
  message: string;
  paper?: QuestionPaper;
  error?: string;
}

// ─── Main Store ───────────────────────────────────────────────────────────────
interface AssessmentStore {
  // Form
  form: AssignmentFormData;
  setForm: (updates: Partial<AssignmentFormData>) => void;
  resetForm: () => void;

  // Assignments list
  assignments: AssignmentDocument[];
  setAssignments: (assignments: AssignmentDocument[]) => void;
  addAssignment: (assignment: AssignmentDocument) => void;
  removeAssignment: (id: string) => void;

  // Current paper
  currentPaper: QuestionPaper | null;
  setCurrentPaper: (paper: QuestionPaper | null) => void;

  // Job progress
  jobProgress: Record<string, JobProgress>;
  setJobProgress: (jobId: string, progress: Partial<JobProgress>) => void;
  handleWSEvent: (event: WSEvent) => void;

  // UI state
  isCreating: boolean;
  setIsCreating: (v: boolean) => void;
  isLoadingPaper: boolean;
  setIsLoadingPaper: (v: boolean) => void;

  // Active assignment being viewed
  activeAssignmentId: string | null;
  setActiveAssignmentId: (id: string | null) => void;
}

export const useAssessmentStore = create<AssessmentStore>()(
  devtools(
    (set, get) => ({
      // ── Form ────────────────────────────────────────────────────────────
      form: defaultForm,
      setForm: (updates) =>
        set((state) => ({ form: { ...state.form, ...updates } })),
      resetForm: () => set({ form: defaultForm }),

      // ── Assignments ──────────────────────────────────────────────────────
      assignments: [],
      setAssignments: (assignments) => set({ assignments }),
      addAssignment: (assignment) =>
        set((state) => ({ assignments: [assignment, ...state.assignments] })),
      removeAssignment: (id) =>
        set((state) => ({
          assignments: state.assignments.filter((a) => a._id !== id),
        })),

      // ── Paper ────────────────────────────────────────────────────────────
      currentPaper: null,
      setCurrentPaper: (paper) => set({ currentPaper: paper }),

      // ── Job Progress ─────────────────────────────────────────────────────
      jobProgress: {},
      setJobProgress: (jobId, progress) =>
        set((state) => ({
          jobProgress: {
            ...state.jobProgress,
            [jobId]: { ...state.jobProgress[jobId], ...progress },
          },
        })),

      handleWSEvent: (event: WSEvent) => {
        const { type, assignmentId, jobId, progress, message, data, error } = event;

        set((state) => {
          const newProgress: JobProgress = {
            ...state.jobProgress[jobId],
            jobId,
            assignmentId,
            status:
              type === 'job_completed'
                ? 'completed'
                : type === 'job_failed'
                ? 'failed'
                : 'processing',
            progress: progress ?? state.jobProgress[jobId]?.progress ?? 0,
            message: message ?? '',
            paper: data ?? state.jobProgress[jobId]?.paper,
            error,
          };

          // Update assignment status in list
          const updatedAssignments = state.assignments.map((a) =>
            a._id === assignmentId
              ? { ...a, status: newProgress.status }
              : a
          );

          return {
            jobProgress: { ...state.jobProgress, [jobId]: newProgress },
            assignments: updatedAssignments,
            // Set paper if completed
            currentPaper:
              type === 'job_completed' && data
                ? data
                : state.currentPaper,
          };
        });
      },

      // ── UI ───────────────────────────────────────────────────────────────
      isCreating: false,
      setIsCreating: (v) => set({ isCreating: v }),
      isLoadingPaper: false,
      setIsLoadingPaper: (v) => set({ isLoadingPaper: v }),

      activeAssignmentId: null,
      setActiveAssignmentId: (id) => set({ activeAssignmentId: id }),
    }),
    { name: 'assessment-store' }
  )
);

// ─── Selector Hooks ───────────────────────────────────────────────────────────
export const useForm = () => useAssessmentStore((s) => s.form);
export const useAssignments = () => useAssessmentStore((s) => s.assignments);
export const useCurrentPaper = () => useAssessmentStore((s) => s.currentPaper);
export const useJobProgress = (jobId: string) =>
  useAssessmentStore((s) => s.jobProgress[jobId]);
export const useAllJobProgress = () => useAssessmentStore((s) => s.jobProgress);
