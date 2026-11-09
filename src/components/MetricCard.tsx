import React from 'react';
import { MetricItem, HealthRating } from '../types/finance';
import { AlertTriangle, CheckCircle, Info, ShieldCheck, Zap } from 'lucide-react';

interface MetricCardProps {
  metric: MetricItem;
  highlight?: boolean;
}

export const MetricCard: React.FC<MetricCardProps> = ({ metric, highlight }) => {
  const getRatingStyle = (rating: HealthRating) => {
    switch (rating) {
      case 'strong':
        return {
          badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          indicator: 'bg-emerald-500',
          icon: CheckCircle,
          border: 'border-slate-800 hover:border-emerald-500/40',
        };
      case 'adequate':
        return {
          badge: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
          indicator: 'bg-blue-500',
          icon: ShieldCheck,
          border: 'border-slate-800 hover:border-blue-500/40',
        };
      case 'moderate':
        return {
          badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
          indicator: 'bg-amber-500',
          icon: Info,
          border: 'border-slate-800 hover:border-amber-500/40',
        };
      case 'weak':
        return {
          badge: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
          indicator: 'bg-orange-500',
          icon: AlertTriangle,
          border: 'border-slate-800 hover:border-orange-500/40',
        };
      case 'critical':
        return {
          badge: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
          indicator: 'bg-rose-500',
          icon: AlertTriangle,
          border: 'border-rose-900/50 hover:border-rose-500/50 bg-rose-950/10',
        };
      case 'distorted':
        return {
          badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
          indicator: 'bg-purple-500',
          icon: Zap,
          border: 'border-slate-800 hover:border-purple-500/40',
        };
      default:
        return {
          badge: 'bg-slate-800 text-slate-400 border-slate-700',
          indicator: 'bg-slate-500',
          icon: Info,
          border: 'border-slate-800',
        };
    }
  };

  const style = getRatingStyle(metric.rating);
  const IconComponent = style.icon;

  return (
    <div
      className={`rounded-xl bg-slate-900/90 border p-4 transition-all duration-200 flex flex-col justify-between ${
        style.border
      } ${highlight ? 'ring-1 ring-cyan-500/40 shadow-lg shadow-cyan-950/20' : ''}`}
    >
      <div>
        {/* Top Header: Short Name & Rating Badge */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${style.indicator}`} />
            <h3 className="font-semibold text-xs text-slate-300 tracking-wide uppercase">
              {metric.shortName}
            </h3>
          </div>
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border capitalize flex items-center gap-1 ${
              style.badge
            }`}
          >
            <IconComponent className="w-3 h-3" />
            {metric.rating}
          </span>
        </div>

        {/* Big Calculated Number */}
        <div className="my-2">
          <div className="text-2xl font-bold font-mono text-white tracking-tight">
            {metric.formattedValue}
          </div>
          <div className="text-[11px] text-slate-400 font-medium mt-0.5">
            Benchmark Target: <span className="font-mono text-slate-300">{metric.benchmark}</span>
          </div>
        </div>
      </div>

      {/* Python Interpretation & Formula */}
      <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-1.5">
        <p className="text-xs text-slate-300 font-medium leading-relaxed">
          {metric.interpretation}
        </p>
        <div className="text-[10px] text-slate-500 font-mono truncate" title={metric.formula}>
          Formula: {metric.formula}
        </div>
      </div>
    </div>
  );
};
