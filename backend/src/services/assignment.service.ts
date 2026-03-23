import { Assignment } from '../models/assignment.model';
import { addGenerationJob } from '../queues/generation.queue';
import { setJobStatus } from '../config/redis';
import type { AssignmentInput } from '../types';

export async function createAssignment(
  input: AssignmentInput,
  fileContent?: string
): Promise<{ assignment: any; jobId: string }> {
  const assignment = new Assignment({
    title: input.title,
    dueDate: new Date(input.dueDate),
    additionalInstructions: input.additionalInstructions,
    questionTypes: input.questionTypes,
    fileUrl: input.fileUrl,
    fileContent: fileContent?.substring(0, 10000),
    status: 'pending',
  });
  await assignment.save();

  const jobId = await addGenerationJob(assignment.id, {
    assignmentId: assignment.id,
    assignment: input,
    fileContent,
  });

  assignment.jobId = jobId;
  assignment.status = 'pending';
  await assignment.save();

  await setJobStatus(jobId, 'pending', {
    assignmentId: assignment.id,
    progress: 0,
    message: 'Job queued for processing',
  });

  return { assignment, jobId };
}

export async function getAllAssignments(): Promise<any[]> {
  return Assignment.find().sort({ createdAt: -1 }).limit(50).lean() as any;
}

export async function getAssignmentById(id: string): Promise<any | null> {
  return Assignment.findById(id).lean() as any;
}

export async function updateAssignmentStatus(
  assignmentId: string,
  status: string,
  jobId?: string
): Promise<void> {
  const update: any = { status };
  if (jobId) update.jobId = jobId;
  await Assignment.findByIdAndUpdate(assignmentId, update);
}

export async function deleteAssignment(id: string): Promise<boolean> {
  const result = await Assignment.findByIdAndDelete(id);
  return result !== null;
}
