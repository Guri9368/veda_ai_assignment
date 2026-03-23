import { Request, Response } from 'express';
import { getPaperByAssignmentId, getAllPapers, invalidatePaper } from '../services/paper.service';
import { getAssignmentById, updateAssignmentStatus } from '../services/assignment.service';
import { addGenerationJob } from '../queues/generation.queue';
import { setJobStatus } from '../config/redis';

export async function getPaperHandler(req: Request, res: Response): Promise<void> {
  try {
    const { assignmentId } = req.params;
    const paper = await getPaperByAssignmentId(assignmentId);

    if (!paper) {
      res.status(404).json({ success: false, error: 'Paper not found. It may still be generating.' });
      return;
    }

    res.json({ success: true, data: paper });
  } catch (err) {
    console.error('Get paper error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch paper' });
  }
}

export async function regeneratePaperHandler(req: Request, res: Response): Promise<void> {
  try {
    const { assignmentId } = req.params;
    const assignment = await getAssignmentById(assignmentId);

    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }

    await invalidatePaper(assignmentId);
    await updateAssignmentStatus(assignmentId, 'pending');

    const input: any = {
      title: assignment.title,
      dueDate: assignment.dueDate instanceof Date
        ? assignment.dueDate.toISOString()
        : assignment.dueDate,
      additionalInstructions: assignment.additionalInstructions,
      questionTypes: assignment.questionTypes,
      fileUrl: assignment.fileUrl,
    };

    const jobId = await addGenerationJob(assignmentId, {
      assignmentId,
      assignment: input,
      fileContent: assignment.fileContent,
    });

    await updateAssignmentStatus(assignmentId, 'pending', jobId);
    await setJobStatus(jobId, 'pending', {
      assignmentId,
      progress: 0,
      message: 'Regeneration queued',
    });

    res.json({ success: true, data: { jobId, message: 'Regeneration started' } });
  } catch (err) {
    console.error('Regenerate paper error:', err);
    res.status(500).json({ success: false, error: 'Failed to start regeneration' });
  }
}

export async function listPapersHandler(_req: Request, res: Response): Promise<void> {
  try {
    const papers = await getAllPapers();
    res.json({ success: true, data: papers });
  } catch (err) {
    console.error('List papers error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch papers' });
  }
}
