import { QuestionPaper } from '../models/questionPaper.model';
import { getCachedPaper, cachePaper, invalidatePaperCache } from '../config/redis';
import type { QuestionPaper as QuestionPaperType } from '../types';

export async function savePaper(
  paperData: QuestionPaperType,
  assignmentId: string
): Promise<any> {
  await QuestionPaper.deleteMany({ assignmentId });

  const paper = new QuestionPaper({
    assignmentId,
    assignmentTitle: paperData.assignmentTitle,
    schoolName: paperData.schoolName || 'Delhi Public School, Bokaro',
    subject: paperData.subject,
    className: paperData.className,
    timeAllowed: paperData.timeAllowed,
    maximumMarks: paperData.maximumMarks,
    sections: paperData.sections,
    generatedAt: new Date(paperData.generatedAt),
  });

  await paper.save();
  await cachePaper(assignmentId, paper.toObject());
  return paper;
}

export async function getPaperByAssignmentId(
  assignmentId: string
): Promise<any | null> {
  const cached = await getCachedPaper(assignmentId);
  if (cached) {
    console.log(`📦 Cache hit for paper: ${assignmentId}`);
    return cached;
  }

  const paper = await QuestionPaper.findOne({ assignmentId }).lean();
  if (paper) {
    await cachePaper(assignmentId, paper);
  }
  return paper;
}

export async function invalidatePaper(assignmentId: string): Promise<void> {
  await invalidatePaperCache(assignmentId);
}

export async function getAllPapers(): Promise<any[]> {
  return QuestionPaper.find().sort({ generatedAt: -1 }).limit(20).lean() as any;
}
