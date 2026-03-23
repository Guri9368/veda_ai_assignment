import { Queue, QueueEvents } from 'bullmq';
import type { GenerationJobData } from '../types';

const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
};

// ─── Main Generation Queue ───────────────────────────────────────────────────
export const generationQueue = new Queue<GenerationJobData>('question-generation', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

// ─── Queue Events (for monitoring) ──────────────────────────────────────────
export const generationQueueEvents = new QueueEvents('question-generation', {
  connection,
});

// ─── Queue Health Check ──────────────────────────────────────────────────────
export async function getQueueStats() {
  const [waiting, active, completed, failed] = await Promise.all([
    generationQueue.getWaitingCount(),
    generationQueue.getActiveCount(),
    generationQueue.getCompletedCount(),
    generationQueue.getFailedCount(),
  ]);
  return { waiting, active, completed, failed };
}

// ─── Add Job ─────────────────────────────────────────────────────────────────
export async function addGenerationJob(
  assignmentId: string,
  data: GenerationJobData
): Promise<string> {
  const job = await generationQueue.add(`generate-${assignmentId}`, data, {
    jobId: `job-${assignmentId}-${Date.now()}`,
    priority: 1,
  });
  return job.id!;
}
