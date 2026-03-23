import mongoose, { Schema, Document } from 'mongoose';

export interface IAssignment extends Document {
  title: string;
  dueDate: Date;
  additionalInstructions?: string;
  questionTypes: any[];
  fileUrl?: string;
  fileContent?: string;
  status: string;
  jobId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionTypeConfigSchema = new Schema({
  type: { type: String, required: true },
  label: { type: String, required: true },
  numQuestions: { type: Number, required: true, min: 1 },
  marks: { type: Number, required: true, min: 1 },
}, { _id: false });

const AssignmentSchema = new Schema<IAssignment>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    dueDate: { type: Date, required: true },
    additionalInstructions: { type: String, trim: true, maxlength: 2000 },
    questionTypes: { type: mongoose.Schema.Types.Mixed, required: true },
    fileUrl: { type: String },
    fileContent: { type: String },
    status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending' },
    jobId: { type: String },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

AssignmentSchema.index({ status: 1, createdAt: -1 });
AssignmentSchema.index({ jobId: 1 });

export const Assignment = mongoose.model<IAssignment>('Assignment', AssignmentSchema);
