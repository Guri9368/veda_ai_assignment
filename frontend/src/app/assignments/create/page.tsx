'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Upload, Plus, X, Calendar, FileText, Loader2, Sparkles } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import Sidebar from '../../../components/Sidebar';
import TopBar from '../../../components/TopBar';
import QuestionTypeRow from '../../../components/QuestionTypeRow';
import { useAssessmentStore } from '../../../store/assessmentStore';
import { createAssignment } from '../../../lib/api';
type QuestionTypeConfig = any;

const STEP_LABELS = ['Assignment Details', 'Review & Generate'];

export default function CreateAssignmentPage() {
  const router = useRouter();
  const { form, setForm, resetForm, addAssignment } = useAssessmentStore();
  const [step, setStep]           = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors]       = useState<Record<string, string>>({});

  // ── File drop ──────────────────────────────────────────────────────────────
  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) setForm({ file: accepted[0] });
  }, [setForm]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'text/plain': ['.txt'] },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
    onDropRejected: () => toast.error('File too large or unsupported format. Max 10MB, PDF or TXT.'),
  });

  // ── Question type handlers ─────────────────────────────────────────────────
  const addQuestionType = () => {
    setForm({
      questionTypes: [
        ...form.questionTypes,
        { type: 'short', label: 'Short Questions', numQuestions: 3, marks: 2 },
      ],
    });
  };

  const updateQuestionType = (index: number, updates: Partial<QuestionTypeConfig>) => {
    const updated = form.questionTypes.map((qt, i) =>
      i === index ? { ...qt, ...updates } : qt
    );
    setForm({ questionTypes: updated });
  };

  const removeQuestionType = (index: number) => {
    setForm({ questionTypes: form.questionTypes.filter((_, i) => i !== index) });
  };

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (form.title.length > 200) e.title = 'Title must be under 200 characters';
    if (!form.dueDate) e.dueDate = 'Due date is required';
    if (new Date(form.dueDate) < new Date()) e.dueDate = 'Due date must be in the future';
    if (form.questionTypes.length === 0) e.questionTypes = 'Add at least one question type';
    for (const qt of form.questionTypes) {
      if (qt.numQuestions < 1) { e.questionTypes = 'Number of questions must be at least 1'; break; }
      if (qt.marks < 1) { e.questionTypes = 'Marks must be at least 1'; break; }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Totals ─────────────────────────────────────────────────────────────────
  const totalQuestions = form.questionTypes.reduce((s, qt) => s + qt.numQuestions, 0);
  const totalMarks     = form.questionTypes.reduce((s, qt) => s + qt.numQuestions * qt.marks, 0);

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const result = await createAssignment(form);
      toast.success('Assignment created! Generating question paper...');
      resetForm();
      router.push(`/assignments/${result.assignmentId}?jobId=${result.jobId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create assignment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />

      <div className="flex-1 ml-[260px] flex flex-col min-h-screen">
        <TopBar title="Create Assignment" breadcrumb="Assignment" />

        <main className="flex-1 p-6 max-w-3xl">
          {/* Back + Title */}
          <div className="flex items-center gap-3 mb-6">
            <Link href="/assignments" className="p-2 rounded-xl hover:bg-white transition-colors">
              <ArrowLeft size={18} className="text-gray-500" />
            </Link>
            <div>
              <h1 className="text-base font-bold text-gray-900">Create Assignment</h1>
              <p className="text-xs text-gray-400">Set up a new assignment for your students</p>
            </div>
          </div>

          {/* Progress steps */}
          <div className="flex items-center gap-3 mb-6">
            {STEP_LABELS.map((label, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className={clsx(
                  'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all',
                  i <= step ? 'bg-[#1a1a1a] text-white' : 'bg-gray-200 text-gray-500'
                )}>
                  {i + 1}
                </div>
                <span className={clsx(
                  'text-xs font-medium transition-colors',
                  i === step ? 'text-gray-900' : 'text-gray-400'
                )}>
                  {label}
                </span>
                {i < STEP_LABELS.length - 1 && (
                  <div className={clsx('h-px w-8', i < step ? 'bg-gray-800' : 'bg-gray-200')} />
                )}
              </div>
            ))}
          </div>

          <div className="card p-6 space-y-6">
            {/* ── STEP 0: Details ────────────────────────────────────────── */}
            {step === 0 && (
              <>
                {/* File Upload */}
                <div>
                  <label className="label">Upload Material <span className="text-gray-400 font-normal normal-case">(optional)</span></label>
                  <div
                    {...getRootProps()}
                    className={clsx(
                      'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
                      isDragActive
                        ? 'border-[#E85D2B] bg-orange-50'
                        : form.file
                        ? 'border-emerald-400 bg-emerald-50'
                        : 'border-gray-200 hover:border-gray-300 bg-gray-50/50'
                    )}
                  >
                    <input {...getInputProps()} />
                    {form.file ? (
                      <div className="flex items-center justify-center gap-3">
                        <FileText size={20} className="text-emerald-600" />
                        <div className="text-left">
                          <p className="text-sm font-medium text-gray-800">{form.file.name}</p>
                          <p className="text-xs text-gray-400">{(form.file.size / 1024).toFixed(0)} KB</p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setForm({ file: null }); }}
                          className="ml-2 p-1 rounded-full hover:bg-gray-100 text-gray-400"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload size={22} className="mx-auto mb-2 text-gray-400" />
                        <p className="text-sm text-gray-600">
                          {isDragActive ? 'Drop file here...' : 'Choose a file or drag & drop it here'}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">JPG, PNG, upto 10MB</p>
                        <button
                          type="button"
                          className="mt-3 px-4 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:bg-white transition-colors bg-white"
                        >
                          Browse Files
                        </button>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-1.5">Upload images of your preferred document/image</p>
                </div>

                {/* Due Date */}
                <div>
                  <label className="label">Due Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={form.dueDate}
                      onChange={(e) => setForm({ dueDate: e.target.value })}
                      className={clsx('input pr-10', errors.dueDate && 'border-red-400')}
                      min={new Date().toISOString().split('T')[0]}
                    />
                    <Calendar size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                  {errors.dueDate && <p className="text-xs text-red-500 mt-1">{errors.dueDate}</p>}
                </div>

                {/* Question Types */}
                <div>
                  <label className="label">Question Type</label>
                  {errors.questionTypes && (
                    <p className="text-xs text-red-500 mb-2">{errors.questionTypes}</p>
                  )}
                  <div className="space-y-2">
                    {form.questionTypes.map((qt, i) => (
                      <QuestionTypeRow
                        key={i}
                        config={qt}
                        index={i}
                        onChange={updateQuestionType}
                        onRemove={removeQuestionType}
                        canRemove={form.questionTypes.length > 1}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addQuestionType}
                    className="mt-3 flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
                  >
                    <Plus size={15} />
                    Add Question Type
                  </button>

                  {/* Totals */}
                  <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between text-xs">
                    <span className="text-gray-400">Total Questions: <strong className="text-gray-700">{totalQuestions}</strong></span>
                    <span className="text-gray-400">Total Marks: <strong className="text-gray-700">{totalMarks}</strong></span>
                  </div>
                </div>

                {/* Additional Instructions */}
                <div>
                  <label className="label">Additional Information <span className="text-gray-400 font-normal normal-case">(For better output)</span></label>
                  <div className="relative">
                    <textarea
                      value={form.additionalInstructions}
                      onChange={(e) => setForm({ additionalInstructions: e.target.value })}
                      placeholder="e.g. Generate a question paper for 3 hour exam duration..."
                      rows={3}
                      className="input resize-none"
                      maxLength={2000}
                    />
                    <span className="absolute bottom-2 right-3 text-xs text-gray-300">
                      {form.additionalInstructions.length}/2000
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* ── STEP 1: Review ──────────────────────────────────────────── */}
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-gray-700">Review Assignment</h2>

                {/* Assignment title */}
                <div>
                  <label className="label">Assignment Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ title: e.target.value })}
                    placeholder="e.g. Quiz on Electricity"
                    className={clsx('input', errors.title && 'border-red-400')}
                    maxLength={200}
                  />
                  {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
                </div>

                <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Due Date</span>
                    <span className="font-medium">{form.dueDate || '—'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total Questions</span>
                    <span className="font-medium">{totalQuestions}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total Marks</span>
                    <span className="font-medium">{totalMarks}</span>
                  </div>
                  {form.file && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Uploaded File</span>
                      <span className="font-medium text-emerald-600">{form.file.name}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Question Breakdown</p>
                  {form.questionTypes.map((qt, i) => (
                    <div key={i} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                      <span className="text-gray-700">{qt.label}</span>
                      <span className="text-gray-500">{qt.numQuestions}Q × {qt.marks}m = <strong>{qt.numQuestions * qt.marks}m</strong></span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Navigation ────────────────────────────────────────────────── */}
            <div className="flex justify-between pt-2 border-t border-gray-100">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="btn-outline"
                >
                  ← Previous
                </button>
              ) : (
                <div />
              )}

              {step < STEP_LABELS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (step === 0) {
                      // Validate step 0 fields (not title yet)
                      const e: Record<string, string> = {};
                      if (!form.dueDate) e.dueDate = 'Due date is required';
                      if (form.questionTypes.length === 0) e.questionTypes = 'Add at least one question type';
                      setErrors(e);
                      if (Object.keys(e).length > 0) return;
                    }
                    setStep(step + 1);
                  }}
                  className="btn-primary"
                >
                  Next →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="btn-brand min-w-[140px] justify-center"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} />
                      Generate Paper
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
