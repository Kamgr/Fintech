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
          text: 'text-emerald-400',
          icon: CheckCircle,
          border: 'border-white/[0.08] hover:border-emerald-500/40',
        };
      case 'adequate':
        return {
          text: 'text-blue-400',
          icon: ShieldCheck,
          border: 'border-white/[0.08] hover:border-blue-500/40',
        };
      case 'moderate':
        return {
          text: 'text-amber-400',
          icon: Info,
          border: 'border-white/[0.08] hover:border-amber-500/40',
        };
      case 'weak':
        return {
          text: 'text-orange-400',
          icon: AlertTriangle,
          border: 'border-white/[0.08] hover:border-orange-500/40',
        };
      case 'critical':
        return {
          text: 'text-rose-400',
          icon: AlertTriangle,
          border: 'border-rose-500/35 hover:border-rose-500/60',
        };
      case 'distorted':
        return {
          text: 'text-violet-400',
          icon: Zap,
          border: 'border-white/[0.08] hover:border-violet-500/40',
        };
      default:
        return {
          text: 'text-[#a1a1aa]',
          icon: Info,
          border: 'border-white/[0.08]',
        };
    }
  };

  const style = getRatingStyle(metric.rating);
  const IconComponent = style.icon;

  return (
    <div
      className={`rounded-2xl bg-[#131317] border p-5 transition-colors flex flex-col justify-between ${
        style.border
      } ${highlight ? 'ring-1 ring-blue-500/40' : ''}`}
    >
      <div>
        {/* Clean Unboxed Header Row */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-medium text-xs text-[#a1a1aa] truncate">
            {metric.shortName}
          </h3>
          <span
            className={`text-xs font-medium capitalize inline-flex items-center gap-1 shrink-0 ${style.text}`}
          >
            <IconComponent className="w-3.5 h-3.5" />
            <span>{metric.rating}</span>
          </span>
        </div>

        {/* Sculptural Tabular Ratio Value */}
        <div className="my-2">
          <div className="text-3xl font-display font-bold tabular-nums text-[#f5f5f7] tracking-tight">
            {metric.formattedValue}
          </div>
          <div className="text-xs text-[#71717a] mt-1">
            Target <span className="font-mono tabular-nums text-[#a1a1aa]">{metric.benchmark}</span>
          </div>
        </div>
      </div>

      {/* Interpretation & Formula separated by hairline */}
      <div className="mt-4 pt-3.5 border-t border-white/[0.06] space-y-2">
        <p className="text-xs text-[#d4d4d8] leading-relaxed">
          {metric.interpretation}
        </p>
        <div
          className="text-[11px] text-[#71717a] font-mono tabular-nums truncate"
          title={metric.formula}
        >
          {metric.formula}
        </div>
      </div>
    </div>
  );
};
