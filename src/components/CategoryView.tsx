import React from 'react';
import { MetricItem, HealthRating } from '../types/finance';
import { MetricCard } from './MetricCard';
import { ShieldCheck, Info, CheckCircle2, AlertTriangle } from 'lucide-react';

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
  const getScoreTheme = (s: number) => {
    if (s >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    if (s >= 65) return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
    if (s >= 50) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    return 'text-rose-400 bg-rose-500/10 border-rose-500/30';
  };

  return (
    <div className="space-y-6">
      
      {/* Category Banner */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-cyan-400">
              MODULE 0{categoryNumber}
            </span>
            <span className="text-slate-600">•</span>
            <h2 className="text-lg font-bold text-white tracking-tight">{title} Analysis</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            {summary}
          </p>
        </div>

        <div className={`px-4 py-2 rounded-xl border flex items-center gap-3 ${getScoreTheme(score)}`}>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider block opacity-80">
              Pillar Score
            </span>
            <span className="font-mono text-xl font-bold">{score}/100</span>
          </div>
          <ShieldCheck className="w-5 h-5" />
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </div>

      {/* Benchmark Rules & Methodology Guide */}
      {benchmarkGuide && benchmarkGuide.length > 0 && (
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Info className="w-4 h-4 text-cyan-400" />
            <span>Evaluation Thresholds & Financial Rulebook (as defined in Python script)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {benchmarkGuide.map((rule, idx) => (
              <div key={idx} className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80 text-xs">
                <div className="flex justify-between font-mono font-semibold text-slate-200">
                  <span>{rule.label}</span>
                  <span className="text-cyan-400">{rule.range}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {rule.meaning}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formula Notes */}
      {formulaNotes && formulaNotes.length > 0 && (
        <div className="rounded-xl bg-slate-950/50 border border-slate-800/60 p-4 text-xs text-slate-400 space-y-1">
          <span className="font-semibold text-slate-300 block mb-1">Methodology Notes:</span>
          {formulaNotes.map((note, i) => (
            <p key={i}>• {note}</p>
          ))}
        </div>
      )}

    </div>
  );
};
