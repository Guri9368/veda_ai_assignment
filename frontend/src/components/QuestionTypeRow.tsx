'use client';

import { X, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
type QuestionType = 'mcq' | 'short' | 'long' | 'diagram' | 'numerical';
type QuestionTypeConfig = { type: QuestionType; label: string; numQuestions: number; marks: number };
const TYPE_OPTIONS: { value: QuestionType; label: string }[] = [
  { value: 'mcq',       label: 'Multiple Choice Questions' },
  { value: 'short',     label: 'Short Questions' },
  { value: 'long',      label: 'Long Answer Questions' },
  { value: 'diagram',   label: 'Diagram/Graph-Based Questions' },
  { value: 'numerical', label: 'Numerical Problems' },
];

interface QuestionTypeRowProps {
  config: QuestionTypeConfig;
  index: number;
  onChange: (index: number, updates: Partial<QuestionTypeConfig>) => void;
  onRemove: (index: number) => void;
  canRemove: boolean;
}

export default function QuestionTypeRow({
  config, index, onChange, onRemove, canRemove
}: QuestionTypeRowProps) {
  return (
    <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl border border-gray-100 group">
      {/* Type selector */}
      <div className="relative flex-1">
        <select
          value={config.type}
          onChange={(e) => {
            const type = e.target.value as QuestionType;
            const found = TYPE_OPTIONS.find((o) => o.value === type);
            onChange(index, { type, label: found?.label || type });
          }}
          className="w-full appearance-none text-sm bg-white border border-gray-200 rounded-lg px-3 py-2 pr-8
                     focus:outline-none focus:ring-2 focus:ring-[#E85D2B]/20 focus:border-[#E85D2B] cursor-pointer"
        >
          {TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>

      {/* Number of questions */}
      <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2 py-1.5">
        <button
          type="button"
          onClick={() => onChange(index, { numQuestions: Math.max(1, config.numQuestions - 1) })}
          className="w-5 h-5 flex items-center justify-center text-gray-500 hover:text-gray-800 font-bold text-lg leading-none"
        >−</button>
        <input
          type="number"
          min={1}
          max={50}
          value={config.numQuestions}
          onChange={(e) => onChange(index, { numQuestions: Math.max(1, parseInt(e.target.value) || 1) })}
          className="w-8 text-center text-sm font-medium focus:outline-none bg-transparent"
        />
        <button
          type="button"
          onClick={() => onChange(index, { numQuestions: Math.min(50, config.numQuestions + 1) })}
          className="w-5 h-5 flex items-center justify-center text-gray-500 hover:text-gray-800 font-bold text-lg leading-none"
        >+</button>
      </div>

      {/* Marks label */}
      <span className="text-xs text-gray-400 hidden sm:block">marks</span>

      {/* Marks per question */}
      <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2 py-1.5">
        <button
          type="button"
          onClick={() => onChange(index, { marks: Math.max(1, config.marks - 1) })}
          className="w-5 h-5 flex items-center justify-center text-gray-500 hover:text-gray-800 font-bold text-lg leading-none"
        >−</button>
        <input
          type="number"
          min={1}
          max={100}
          value={config.marks}
          onChange={(e) => onChange(index, { marks: Math.max(1, parseInt(e.target.value) || 1) })}
          className="w-8 text-center text-sm font-medium focus:outline-none bg-transparent"
        />
        <button
          type="button"
          onClick={() => onChange(index, { marks: Math.min(100, config.marks + 1) })}
          className="w-5 h-5 flex items-center justify-center text-gray-500 hover:text-gray-800 font-bold text-lg leading-none"
        >+</button>
      </div>

      {/* Subtotal */}
      <div className="text-xs font-semibold text-gray-700 w-14 text-right hidden md:block">
        = {config.numQuestions * config.marks}m
      </div>

      {/* Remove button */}
      <button
        type="button"
        onClick={() => onRemove(index)}
        disabled={!canRemove}
        className={clsx(
          'p-1.5 rounded-lg transition-colors',
          canRemove
            ? 'text-gray-400 hover:text-red-500 hover:bg-red-50'
            : 'text-gray-200 cursor-not-allowed'
        )}
      >
        <X size={14} />
      </button>
    </div>
  );
}
