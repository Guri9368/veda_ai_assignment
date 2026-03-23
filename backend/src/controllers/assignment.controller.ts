import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { createAssignment, getAllAssignments, getAssignmentById, deleteAssignment } from '../services/assignment.service';
import { getPaperByAssignmentId } from '../services/paper.service';
import { getJobStatus } from '../config/redis';

const uploadDir = process.env.UPLOAD_DIR || 'uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

export const upload = multer({
  dest: uploadDir,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') },
  fileFilter: (_req: any, file: any, cb: any) => {
    const allowed = ['.pdf', '.txt', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error(`File type ${ext} not allowed`));
  },
});

export async function createAssignmentHandler(req: Request, res: Response): Promise<void> {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ success: false, error: 'Validation failed', details: errors.array() });
    return;
  }

  try {
    const body = req.body;
    let questionTypes;

    try {
      questionTypes = typeof body.questionTypes === 'string'
        ? JSON.parse(body.questionTypes)
        : body.questionTypes;
    } catch {
      res.status(400).json({ success: false, error: 'Invalid questionTypes format' });
      return;
    }

    if (!Array.isArray(questionTypes) || questionTypes.length === 0) {
      res.status(400).json({ success: false, error: 'At least one question type is required' });
      return;
    }

    for (const qt of questionTypes) {
      if (!qt.type || !qt.numQuestions || !qt.marks) {
        res.status(400).json({ success: false, error: 'Invalid question type configuration' });
        return;
      }
      if (qt.numQuestions < 1 || qt.marks < 1) {
        res.status(400).json({ success: false, error: 'numQuestions and marks must be at least 1' });
        return;
      }
    }

    const input: any = {
      title: body.title,
      dueDate: body.dueDate,
      additionalInstructions: body.additionalInstructions,
      questionTypes,
      fileUrl: req.file ? `/uploads/${req.file.filename}` : undefined,
    };

    let fileContent: string | undefined;
    if (req.file) {
      try {
        if (req.file.mimetype === 'text/plain') {
          fileContent = fs.readFileSync(req.file.path, 'utf-8');
        } else if (req.file.mimetype === 'application/pdf') {
          const pdfParse = await import('pdf-parse');
          const buffer = fs.readFileSync(req.file.path);
          const data = await (pdfParse.default || pdfParse)(buffer);
          fileContent = data.text;
        }
      } catch (err) {
        console.warn('Could not extract file content:', err);
      }
    }

    const { assignment, jobId } = await createAssignment(input, fileContent);

    res.status(201).json({
      success: true,
      data: {
        assignmentId: assignment.id || assignment._id,
        jobId,
        message: 'Assignment created. Generating question paper...',
      },
    });
  } catch (err) {
    console.error('Create assignment error:', err);
    res.status(500).json({ success: false, error: 'Failed to create assignment' });
  }
}

export async function listAssignmentsHandler(_req: Request, res: Response): Promise<void> {
  try {
    const assignments = await getAllAssignments();
    res.json({ success: true, data: assignments });
  } catch (err) {
    console.error('List assignments error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch assignments' });
  }
}

export async function getAssignmentHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const assignment = await getAssignmentById(id);

    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }

    let paper = null;
    if (assignment.status === 'completed') {
      paper = await getPaperByAssignmentId(id);
    }

    res.json({ success: true, data: { assignment, paper } });
  } catch (err) {
    console.error('Get assignment error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch assignment' });
  }
}

export async function getJobStatusHandler(req: Request, res: Response): Promise<void> {
  try {
    const { jobId } = req.params;
    const status = await getJobStatus(jobId);

    if (!status) {
      res.status(404).json({ success: false, error: 'Job not found' });
      return;
    }

    res.json({ success: true, data: status });
  } catch (err) {
    console.error('Get job status error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch job status' });
  }
}

export async function deleteAssignmentHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const deleted = await deleteAssignment(id);

    if (!deleted) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }

    res.json({ success: true, message: 'Assignment deleted' });
  } catch (err) {
    console.error('Delete assignment error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete assignment' });
  }
}
