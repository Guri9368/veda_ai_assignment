'use client';

import { CheckCircle2, XCircle, Loader2, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import type { JobProgress } from '../store/assessmentStore';

interface ProgressTrackerProps {
  progress: JobProgress;
  className?: string;
}

const STEPS = [
  { label: 'Building prompt',   threshold: 10 },
  { label: 'Sending to AI',     threshold: 25 },
  { label: 'Generating paper',  threshold: 60 },
  { label: 'Parsing response',  threshold: 80 },
  { label: 'Saving paper',      threshold: 90 },
  { label: 'Done!',             threshold: 100 },
];

export default function ProgressTracker({ progress, className }: ProgressTrackerProps) {
  const { status, progress: pct, message } = progress;

  const isFailed    = status === 'failed';
  const isCompleted = status === 'completed';

  return (
    <div className={clsx('card p-6', className)}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className={clsx(
          'w-9 h-9 rounded-xl flex items-center justify-center',
          isCompleted ? 'bg-emerald-50' : isFailed ? 'bg-red-50' : 'bg-orange-50'
        )}>
          {isCompleted ? (
            <CheckCircle2 size={18} className="text-emerald-600" />
          ) : isFailed ? (
            <XCircle size={18} className="text-red-600" />
          ) : (
            <Sparkles size={18} className="text-orange-600 animate-pulse" />
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">
            {isCompleted ? 'Paper Generated!' : isFailed ? 'Generation Failed' : 'Generating Paper...'}
          </p>
          <p className="text-xs text-gray-500">{message}</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-5">
        <div className="flex justify-between mb-1.5">
          <span className="text-xs text-gray-500">Progress</span>
          <span className="text-xs font-semibold text-gray-700">{pct}%</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={clsx(
              'h-full rounded-full transition-all duration-700',
              isCompleted ? 'bg-emerald-500' : isFailed ? 'bg-red-500' : 'bg-gradient-to-r from-orange-500 to-red-500'
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-2">
        {STEPS.map((step, i) => {
          const done    = pct >= step.threshold;
          const current = !done && pct >= (STEPS[i - 1]?.threshold ?? 0);

          return (
            <div key={step.label} className="flex items-center gap-2.5">
              <div className={clsx(
                'w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all',
                done    ? 'bg-emerald-500' :
                current ? 'bg-orange-100 border-2 border-orange-500' :
                          'bg-gray-100'
              )}>
                {done ? (
                  <CheckCircle2 size={12} className="text-white" />
                ) : current ? (
                  <Loader2 size={10} className="text-orange-500 animate-spin" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                )}
              </div>
              <span className={clsx(
                'text-xs',
                done    ? 'text-gray-700 font-medium' :
                current ? 'text-orange-600 font-medium' :
                          'text-gray-400'
              )}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {isFailed && progress.error && (
        <div className="mt-4 p-3 bg-red-50 rounded-xl border border-red-100">
          <p className="text-xs text-red-600">{progress.error}</p>
        </div>
      )}
    </div>
  );
}
