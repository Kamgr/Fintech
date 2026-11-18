import React from 'react';
import { MetricItem } from '../types/finance';
import { MetricCard } from './MetricCard';
import { ShieldCheck, Info } from 'lucide-react';

interface CategoryViewProps {
  title: string;
  categoryNumber: number;
  score: number;
  summary: string;
  metrics: MetricItem[];
  formulaNotes?: string[];
  benchmarkGuide?: { label: string; range: string; meaning: string }[];
}

export const CategoryView: React.FC<CategoryViewProps> = ({
  title,
  categoryNumber,
  score,
  summary,
  metrics,
  formulaNotes,
  benchmarkGuide,
}) => {
  const getScoreTone = (s: number) => {
    if (s >= 80) return 'text-emerald-400';
    if (s >= 65) return 'text-blue-400';
    if (s >= 50) return 'text-amber-400';
    return 'text-rose-400';
  };

  return (
    <div className="space-y-8">
      {/* Category Studio Header */}
      <div className="rounded-2xl bg-[#131317] border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#a1a1aa]">
            <span className="font-mono tabular-nums">0{categoryNumber}</span>
            <span aria-hidden="true">·</span>
            <span>Financial Pillar Analysis</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#f5f5f7] tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-[#a1a1aa] max-w-2xl leading-relaxed">
            {summary}
          </p>
        </div>

        <div className="sm:border-l sm:border-white/[0.08] sm:pl-6 flex items-center gap-3 shrink-0">
          <div>
            <span className="text-xs text-[#a1a1aa] block">Pillar Score</span>
            <div className="flex items-baseline gap-1">
              <span className={`font-display text-3xl font-bold tabular-nums ${getScoreTone(score)}`}>
                {score}
              </span>
              <span className="font-mono text-xs text-[#71717a]">/100</span>
            </div>
          </div>
          <ShieldCheck className={`w-6 h-6 ${getScoreTone(score)}`} />
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </div>

      {/* Benchmark Rules & Methodology Guide (Single-elevation hairline grid) */}
      {benchmarkGuide && benchmarkGuide.length > 0 && (
        <div className="rounded-2xl bg-[#131317] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f5f7]">
            <Info className="w-4 h-4 text-blue-400" />
            <span>Evaluation Thresholds & Financial Rulebook</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 pt-2 border-t border-white/[0.06]">
            {benchmarkGuide.map((rule, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#f5f5f7] tabular-nums">
                    {rule.label}
                  </span>
                  <span className="text-blue-400 font-medium shrink-0">{rule.range}</span>
                </div>
                <p className="text-xs text-[#a1a1aa] leading-relaxed">
                  {rule.meaning}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formula Notes */}
      {formulaNotes && formulaNotes.length > 0 && (
        <div className="rounded-2xl bg-[#131317] border border-white/[0.08] p-6 text-xs text-[#a1a1aa] space-y-2">
          <span className="font-semibold text-[#f5f5f7] block text-sm">
            Formula Definitions
          </span>
          <div className="space-y-1.5 font-mono pt-1">
            {formulaNotes.map((note, i) => (
              <p key={i} className="leading-relaxed">
                {note}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
