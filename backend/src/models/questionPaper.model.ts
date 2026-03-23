import mongoose, { Schema, Document } from 'mongoose';

export interface IQuestionPaper extends Document {
  assignmentId: mongoose.Types.ObjectId | string;
  assignmentTitle: string;
  schoolName: string;
  subject: string;
  className: string;
  timeAllowed: string;
  maximumMarks: number;
  sections: any[];
  generatedAt: Date;
}

const QuestionSchema = new Schema({
  id: { type: String, required: true },
  text: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'moderate', 'hard'], required: true },
  marks: { type: Number, required: true, min: 0 },
  type: { type: String, enum: ['mcq', 'short', 'long', 'diagram', 'numerical'], required: true },
  options: [{ type: String }],
  answer: { type: String },
}, { _id: false });

const SectionSchema = new Schema({
  title: { type: String, required: true },
  instruction: { type: String, required: true },
  type: { type: String, required: true },
  questions: { type: mongoose.Schema.Types.Mixed, required: true },
  totalMarks: { type: Number, required: true },
}, { _id: false });

const QuestionPaperSchema = new Schema<IQuestionPaper>(
  {
    assignmentId: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true, index: true },
    assignmentTitle: { type: String, required: true },
    schoolName: { type: String, default: 'Delhi Public School, Bokaro' },
    subject: { type: String, required: true },
    className: { type: String, default: '10th' },
    timeAllowed: { type: String, required: true },
    maximumMarks: { type: Number, required: true },
   sections: { type: mongoose.Schema.Types.Mixed, required: true },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

export const QuestionPaper = mongoose.model<IQuestionPaper>('QuestionPaper', QuestionPaperSchema);
