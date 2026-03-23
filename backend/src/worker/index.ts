import { Worker, Job } from 'bullmq';
import dotenv from 'dotenv';
dotenv.config();

import { connectDatabase } from '../config/database';
import { connectRedis, setJobStatus } from '../config/redis';
import { buildPrompt } from '../services/promptBuilder';
import { generateWithAI } from '../services/aiService';
import { parseAIResponse } from '../services/responseParser';
import { savePaper } from '../services/paper.service';
import { updateAssignmentStatus } from '../services/assignment.service';
import { broadcastToAssignment } from '../websocket/server';
import { initWebSocketServer } from '../websocket/server';
import type { GenerationJobData, WSEvent } from '../types';

const WS_PORT = parseInt(process.env.WS_PORT || '4001');
const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
};

async function processGenerationJob(job: Job<GenerationJobData>): Promise<void> {
  const { assignmentId, assignment, fileContent } = job.data;
  const jobId = job.id!;

  console.log(`⚙️  Processing job ${jobId} for assignment ${assignmentId}`);

  // Helper to emit progress
  const emit = (type: WSEvent['type'], progress: number, message: string, data?: WSEvent['data']) => {
    const event: WSEvent = { type, assignmentId, jobId, progress, message, data };
    broadcastToAssignment(assignmentId, event);
  };

  try {
    // ── Step 1: Job started ──────────────────────────────────────────────
    await setJobStatus(jobId, 'processing', { assignmentId, progress: 10, message: 'Building prompt...' });
    await updateAssignmentStatus(assignmentId, 'processing', jobId);
    emit('job_started', 10, 'Building prompt...');
    await job.updateProgress(10);

    // ── Step 2: Build prompt ─────────────────────────────────────────────
    const prompt = buildPrompt(assignment, fileContent);
    await setJobStatus(jobId, 'processing', { assignmentId, progress: 25, message: 'Sending to AI...' });
    emit('job_progress', 25, 'Sending to AI model...');
    await job.updateProgress(25);

    // ── Step 3: Call AI ──────────────────────────────────────────────────
    const rawResponse = await generateWithAI(prompt);
    await setJobStatus(jobId, 'processing', { assignmentId, progress: 60, message: 'Parsing response...' });
    emit('job_progress', 60, 'Parsing AI response...');
    await job.updateProgress(60);

    // ── Step 4: Parse & validate response ───────────────────────────────
    const paper = parseAIResponse(rawResponse, assignmentId, assignment.title);
    await setJobStatus(jobId, 'processing', { assignmentId, progress: 80, message: 'Saving paper...' });
    emit('job_progress', 80, 'Saving question paper...');
    await job.updateProgress(80);

    // ── Step 5: Save to DB ───────────────────────────────────────────────
    const savedPaper = await savePaper(paper, assignmentId);
    await updateAssignmentStatus(assignmentId, 'completed', jobId);

    // ── Step 6: Mark complete ────────────────────────────────────────────
    await setJobStatus(jobId, 'completed', {
      assignmentId,
      progress: 100,
      message: 'Question paper generated!',
      paperId: savedPaper._id?.toString(),
    });

    emit('job_completed', 100, 'Question paper generated!', {
      ...paper,
      _id: savedPaper._id?.toString() ?? paper._id,
    });

    await job.updateProgress(100);
    console.log(`✅ Job ${jobId} completed for assignment ${assignmentId}`);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(`❌ Job ${jobId} failed:`, errorMessage);

    await setJobStatus(jobId, 'failed', { assignmentId, error: errorMessage });
    await updateAssignmentStatus(assignmentId, 'failed');

    const failEvent: WSEvent = {
      type: 'job_failed',
      assignmentId,
      jobId,
      error: errorMessage,
      message: `Generation failed: ${errorMessage}`,
    };
    broadcastToAssignment(assignmentId, failEvent);

    throw err; // Re-throw so BullMQ marks job as failed
  }
}

// ─── Worker Bootstrap ─────────────────────────────────────────────────────────
async function startWorker() {
  await connectDatabase();
  await connectRedis();

  // Worker needs WS to broadcast events
  initWebSocketServer(WS_PORT + 1); // Use separate port for worker's WS

  const worker = new Worker<GenerationJobData>(
    'question-generation',
    processGenerationJob,
    {
      connection,
      concurrency: 3,
      limiter: { max: 10, duration: 60000 }, // 10 jobs per minute
    }
  );

  worker.on('active', (job) => {
    console.log(`🔄 Job ${job.id} started`);
  });

  worker.on('completed', (job) => {
    console.log(`✅ Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`❌ Job ${job?.id} failed:`, err.message);
  });

  worker.on('error', (err) => {
    console.error('Worker error:', err);
  });

  console.log('🏭 Worker started — listening for jobs...');

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('Worker shutting down...');
    await worker.close();
    process.exit(0);
  });
}

startWorker().catch((err) => {
  console.error('Failed to start worker:', err);
  process.exit(1);
});
