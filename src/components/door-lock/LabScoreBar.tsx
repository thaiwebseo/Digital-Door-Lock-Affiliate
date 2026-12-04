import React from 'react';

interface LabScoreBarProps {
  score: number;
  label?: string;
  caption?: string;
  className?: string;
}

/**
 * 10-segment architectural tick progress bar inspired by the Stitch design system.
 */
export function LabScoreBar({
  score,
  label = 'Spec & Popularity Score',
  caption,
  className = '',
}: LabScoreBarProps) {
  const filledTicks = Math.max(0, Math.min(10, Math.round(score)));

  return (
    <div className={`p-4 bg-alabaster rounded border border-hairline ${className}`}>
      <div className="flex justify-between items-center mb-1.5">
        <span className="font-mono text-sm text-slate-muted font-semibold uppercase tracking-wider">
          {label}
        </span>
        <span className="font-mono text-base font-bold text-ink">
          {score.toFixed(1)} / 10
        </span>
      </div>
      <div className="grid grid-cols-10 gap-1 h-2 w-full my-1.5" aria-label={`คะแนน ${score} จาก 10`}>
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className={`h-full rounded-[2px] ${i < filledTicks ? 'bg-ink' : 'bg-hairline'}`}
          />
        ))}
      </div>
      {caption && (
        <p className="text-[15px] text-slate-muted mt-1.5 leading-relaxed">{caption}</p>
      )}
    </div>
  );
}
