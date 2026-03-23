'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Download, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import Sidebar from '../../../components/Sidebar';
import TopBar from '../../../components/TopBar';
import ProgressTracker from '../../../components/ProgressTracker';
import { useAssessmentStore, useAllJobProgress } from '../../../store/assessmentStore';
import { fetchAssignment, fetchPaper, regeneratePaper } from '../../../lib/api';
import { useWebSocket } from '../../../hooks/useWebSocket';
type Difficulty = 'easy' | 'moderate' | 'hard';
type QuestionPaper = any;
type AssignmentDocument = any;
const DIFFICULTY_CLASSES: Record<Difficulty, string> = {
  easy:     'badge-easy',
  moderate: 'badge-moderate',
  hard:     'badge-hard',
};

function DifficultyBadge({ d }: { d: Difficulty }) {
  return (
    <span className={DIFFICULTY_CLASSES[d] || 'badge-moderate'}>
      {d.charAt(0).toUpperCase() + d.slice(1)}
    </span>
  );
}

export default function AssignmentDetailPage() {
  const params       = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const jobIdParam   = searchParams.get('jobId');

  const [assignment,    setAssignment]    = useState<AssignmentDocument | null>(null);
  const [paper,         setPaper]         = useState<QuestionPaper | null>(null);
  const [loading,       setLoading]       = useState(true);
  const [regenerating,  setRegenerating]  = useState(false);
  const [activeJobId,   setActiveJobId]   = useState<string | null>(jobIdParam);
  const paperRef = useRef<HTMLDivElement>(null);

  const jobProgress = useAllJobProgress();
  const currentJob  = activeJobId ? jobProgress[activeJobId] : null;

  // Subscribe to WS updates for this assignment
  useWebSocket({ assignmentId: params.id });

  // Load initial data
  useEffect(() => {
    (async () => {
      try {
        const { assignment: a, paper: p } = await fetchAssignment(params.id);
        setAssignment(a);
        if (p) setPaper(p);
      } catch {
        toast.error('Failed to load assignment');
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  // Watch job progress for completion
  useEffect(() => {
    if (currentJob?.status === 'completed' && currentJob.paper) {
      setPaper(currentJob.paper);
     setAssignment((prev: any) => prev ? { ...prev, status: 'completed' } : prev);
    }
  }, [currentJob]);

  // ── Regenerate ────────────────────────────────────────────────────────────
  const handleRegenerate = async () => {
    if (!confirm('Regenerate the question paper? The current one will be replaced.')) return;
    setRegenerating(true);
    try {
      const { jobId } = await regeneratePaper(params.id);
      setActiveJobId(jobId);
      setPaper(null);
      setAssignment((prev: any) => prev ? { ...prev, status: 'processing' } : prev);
      toast.success('Regeneration started!');
    } catch {
      toast.error('Failed to start regeneration');
    } finally {
      setRegenerating(false);
    }
  };

  // ── PDF Download ──────────────────────────────────────────────────────────
  const handleDownloadPDF = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[#f5f5f5]">
        <Sidebar />
        <div className="flex-1 ml-[260px] flex items-center justify-center">
          <Loader2 size={28} className="animate-spin text-gray-300" />
        </div>
      </div>
    );
  }

  const isGenerating = assignment?.status === 'pending' || assignment?.status === 'processing';

  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />

      <div className="flex-1 ml-[260px] flex flex-col min-h-screen">
        <TopBar title="Assignment" />

        <main className="flex-1 p-6">
          {/* Back + Actions */}
          <div className="flex items-center justify-between mb-6 no-print">
            <div className="flex items-center gap-3">
              <Link href="/assignments" className="p-2 rounded-xl hover:bg-white transition-colors">
                <ArrowLeft size={18} className="text-gray-500" />
              </Link>
              <div>
                <h1 className="text-base font-bold text-gray-900">{assignment?.title}</h1>
                <p className="text-xs text-gray-400">
                  {assignment?.status === 'completed' ? '✓ Generated' : assignment?.status}
                </p>
              </div>
            </div>

            {paper && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating || isGenerating}
                  className="btn-outline text-sm gap-2"
                >
                  {regenerating ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  Regenerate
                </button>
                <button
                  onClick={handleDownloadPDF}
                  className="btn-primary"
                >
                  <Download size={14} />
                  Download PDF
                </button>
              </div>
            )}
          </div>

          {/* Progress tracker */}
          {(isGenerating || currentJob) && !paper && (
            <div className="max-w-md mb-6 no-print">
              {currentJob ? (
                <ProgressTracker progress={currentJob} />
              ) : (
                <div className="card p-5 flex items-center gap-3">
                  <Loader2 size={18} className="animate-spin text-orange-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-800">Generating question paper...</p>
                    <p className="text-xs text-gray-400">This may take a moment</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Failed state */}
          {assignment?.status === 'failed' && !paper && (
            <div className="max-w-md mb-6 no-print">
              <div className="card p-5 flex items-center gap-3 border-red-100">
                <AlertCircle size={18} className="text-red-500 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">Generation failed</p>
                  <p className="text-xs text-gray-400">Try regenerating the paper.</p>
                </div>
                <button
                  onClick={handleRegenerate}
                  className="btn-outline text-xs"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* ── Question Paper Output ─────────────────────────────────── */}
          {paper && (
            <div ref={paperRef} className="print-paper">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden max-w-4xl">
                {/* AI intro message */}
                <div className="bg-gray-900 text-white px-6 py-4 flex items-start justify-between gap-4 no-print">
                  <p className="text-sm leading-relaxed">
                    Certainly! Here are customized Question Paper for your{' '}
                    <strong>{paper.className}</strong> {paper.subject} classes on the NCERT chapters:
                  </p>
                  <button
                    onClick={handleDownloadPDF}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs whitespace-nowrap transition-colors"
                  >
                    <Download size={12} />
                    Download as PDF
                  </button>
                </div>

                {/* Paper content */}
                <div className="p-8 sm:p-12" id="paper-content">
                  {/* Header */}
                  <div className="text-center mb-8 pb-6 border-b border-gray-200">
                    <h1 className="text-xl font-bold text-gray-900 mb-1">{paper.schoolName}</h1>
                    <p className="text-base font-semibold text-gray-700">Subject: {paper.subject}</p>
                    <p className="text-sm text-gray-600">Class: {paper.className}</p>
                  </div>

                  {/* Meta row */}
                  <div className="flex justify-between text-sm text-gray-700 mb-6">
                    <span>Time Allowed: <strong>{paper.timeAllowed}</strong></span>
                    <span>Maximum Marks: <strong>{paper.maximumMarks}</strong></span>
                  </div>

                  {/* General instructions */}
                  <p className="text-sm text-gray-700 mb-6 italic">
                    All questions are compulsory unless stated otherwise.
                  </p>

                  {/* Student info */}
                  <div className="grid grid-cols-3 gap-6 mb-8 text-sm text-gray-700">
                    <div>Name: <span className="border-b border-gray-400 inline-block w-32 ml-1" /></div>
                    <div>Roll Number: <span className="border-b border-gray-400 inline-block w-20 ml-1" /></div>
                    <div>Class: {paper.className} Section: <span className="border-b border-gray-400 inline-block w-12 ml-1" /></div>
                  </div>

                  {/* Sections */}
                 {paper.sections.map((section: any, si: number) => (
                    <div key={si} className="mb-10">
                      <h2 className="text-base font-bold text-gray-900 mb-1 text-center">{section.title}</h2>
                      <p className="text-sm text-gray-600 mb-4 text-center italic">{section.instruction}</p>

                      {/* Questions */}
                      <ol className="space-y-4">
                      {section.questions.map((q: any, qi: number) => (
                          <li key={q.id} className="flex gap-3">
                            <span className="text-sm font-semibold text-gray-700 flex-shrink-0 mt-0.5">
                              {qi + 1}.
                            </span>
                            <div className="flex-1">
                              <div className="flex items-start justify-between gap-3 mb-1">
                                <p className="text-sm text-gray-800 leading-relaxed">{q.text}</p>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <DifficultyBadge d={q.difficulty} />
                                  <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">
                                    [{q.marks} Marks]
                                  </span>
                                </div>
                              </div>

                              {/* MCQ options */}
                              {q.options && q.options.length > 0 && (
                                <div className="mt-2 grid grid-cols-2 gap-1 pl-2">
                                 {q.options.map((opt: any, oi: number) => (
                                    <p key={oi} className="text-sm text-gray-700">{opt}</p>
                                  ))}
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}

                  <div className="border-t border-gray-200 pt-4 mt-8 text-center">
                    <p className="text-xs font-bold text-gray-700">End of Question Paper</p>
                  </div>

                  {/* Answer Key */}
                  <div className="mt-10 pt-6 border-t-2 border-gray-300">
                    <h2 className="text-base font-bold text-gray-900 mb-4">Answer Key:</h2>
                    <div className="space-y-3">
                    {paper.sections.map((section: any) =>
                        section.questions
                         .filter((q: any) => q.answer)
                          .map((q: any, qi: number) => (
                            <div key={q.id} className="flex gap-3 text-sm text-gray-700">
                              <span className="font-semibold flex-shrink-0">{qi + 1}.</span>
                              <p>{q.answer}</p>
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
