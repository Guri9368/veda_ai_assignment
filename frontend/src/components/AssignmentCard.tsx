'use client';

import Link from 'next/link';
import { MoreVertical, Eye, Trash2, Clock } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';
import { format } from 'date-fns';
type AssignmentDocument = any;

interface AssignmentCardProps {
  assignment: AssignmentDocument;
  onDelete?: (id: string) => void;
}

const STATUS_STYLES = {
  pending:    'bg-gray-100 text-gray-600',
  processing: 'bg-orange-100 text-orange-700',
  completed:  'bg-emerald-100 text-emerald-700',
  failed:     'bg-red-100 text-red-700',
};

export default function AssignmentCard({ assignment, onDelete }: AssignmentCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const totalQ = assignment.questionTypes.reduce((s: number, qt: any) => {
  return s + qt.numQuestions;
}, 0);

const totalM = assignment.questionTypes.reduce((s: number, qt: any) => {
  return s + qt.numQuestions * qt.marks;
}, 0);

  const formattedDate = assignment.dueDate
    ? format(new Date(assignment.dueDate), 'dd-MM-yyyy')
    : '—';

  const createdDate = assignment.createdAt
    ? format(new Date(assignment.createdAt), 'dd-MM-yyyy')
    : '—';

  return (
    <div className="card p-4 hover:shadow-card-hover transition-all duration-200 group relative">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <Link
          href={`/assignments/${assignment._id}`}
          className="text-sm font-semibold text-gray-900 hover:text-[#E85D2B] transition-colors line-clamp-2 flex-1 pr-2"
        >
          {assignment.title}
        </Link>

        {/* Context Menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1 rounded-lg hover:bg-gray-100 transition-colors text-gray-400"
          >
            <MoreVertical size={16} />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-7 z-20 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 min-w-[140px] animate-fade-in">
                <Link
                  href={`/assignments/${assignment._id}`}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  onClick={() => setMenuOpen(false)}
                >
                  <Eye size={14} className="text-gray-400" />
                  View Assignment
                </Link>
                {onDelete && (
                  <button
                    onClick={() => { setMenuOpen(false); onDelete(assignment._id); }}
                    className="flex items-center gap-2.5 w-full px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Status badge */}
      <span className={clsx(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mb-3',
        STATUS_STYLES[assignment.status as keyof typeof STATUS_STYLES]
      )}>
        {assignment.status === 'processing' && (
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mr-1.5 animate-pulse" />
        )}
        {assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
      </span>

      {/* Meta */}
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>
          <span className="font-medium text-gray-600">{totalQ}Q</span> · {totalM} marks
        </span>
        <div className="flex items-center gap-1">
          <Clock size={11} />
          <span>Due {formattedDate}</span>
        </div>
      </div>

      <p className="text-[11px] text-gray-400 mt-1">
        Assigned on: {createdDate}
      </p>
    </div>
  );
}
