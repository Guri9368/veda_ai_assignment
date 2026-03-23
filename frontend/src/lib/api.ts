import axios from 'axios';
import type { AssignmentFormData } from '../store/assessmentStore';

type AssignmentDocument = any;
type CreateAssignmentResponse = any;
type QuestionPaper = any;
type ApiResponse<T = any> = { success: boolean; data?: T; error?: string; message?: string };

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 30000,
});

// ─── Request interceptor ──────────────────────────────────────────────────────
api.interceptors.request.use((config) => {
  return config;
});

// ─── Response interceptor ─────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'Request failed';
    return Promise.reject(new Error(message));
  }
);

// ─── Assignment API ───────────────────────────────────────────────────────────
export async function createAssignment(
  formData: AssignmentFormData
): Promise<CreateAssignmentResponse> {
  const fd = new FormData();
  fd.append('title', formData.title);
  fd.append('dueDate', formData.dueDate);
  if (formData.additionalInstructions) {
    fd.append('additionalInstructions', formData.additionalInstructions);
  }
  fd.append('questionTypes', JSON.stringify(formData.questionTypes));
  if (formData.file) {
    fd.append('file', formData.file);
  }

  const response = await api.post<ApiResponse<CreateAssignmentResponse>>(
    '/assignments',
    fd,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );

  return response.data.data!;
}

export async function fetchAssignments(): Promise<AssignmentDocument[]> {
  const response = await api.get<ApiResponse<AssignmentDocument[]>>('/assignments');
  return response.data.data || [];
}

export async function fetchAssignment(
  id: string
): Promise<{ assignment: AssignmentDocument; paper: QuestionPaper | null }> {
  const response = await api.get<
    ApiResponse<{ assignment: AssignmentDocument; paper: QuestionPaper | null }>
  >(`/assignments/${id}`);
  return response.data.data!;
}

export async function deleteAssignment(id: string): Promise<void> {
  await api.delete(`/assignments/${id}`);
}

// ─── Paper API ────────────────────────────────────────────────────────────────
export async function fetchPaper(assignmentId: string): Promise<QuestionPaper> {
  const response = await api.get<ApiResponse<QuestionPaper>>(
    `/papers/${assignmentId}`
  );
  return response.data.data!;
}

export async function regeneratePaper(
  assignmentId: string
): Promise<{ jobId: string; message: string }> {
  const response = await api.post<ApiResponse<{ jobId: string; message: string }>>(
    `/papers/${assignmentId}/regenerate`
  );
  return response.data.data!;
}

// ─── Job Status ───────────────────────────────────────────────────────────────
export async function fetchJobStatus(jobId: string): Promise<Record<string, unknown>> {
  const response = await api.get<ApiResponse<Record<string, unknown>>>(
    `/assignments/job/${jobId}/status`
  );
  return response.data.data!;
}

export default api;
