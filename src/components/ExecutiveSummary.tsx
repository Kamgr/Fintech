import React from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Activity,
  AlertOctagon,
  CheckCircle2,
  DollarSign,
  ArrowRight,
  Sparkles,
  Building2
} from 'lucide-react';
import { FullAnalysisResults } from '../types/finance';

interface ExecutiveSummaryProps {
  analysis: FullAnalysisResults;
  onSelectTab: (tab: string) => void;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({ analysis, onSelectTab }) => {
  const { overallScore, overallHealth, liquidity, efficiency, profitability, solvency, redFlags, strengths } = analysis;

  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: 'text-emerald-400', stroke: '#10b981', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' };
    if (score >= 65) return { text: 'text-blue-400', stroke: '#3b82f6', bg: 'bg-blue-500/10', border: 'border-blue-500/30' };
    if (score >= 50) return { text: 'text-amber-400', stroke: '#f59e0b', bg: 'bg-amber-500/10', border: 'border-amber-500/30' };
    return { text: 'text-rose-400', stroke: '#f43f5e', bg: 'bg-rose-500/10', border: 'border-rose-500/30' };
  };

  const scoreTheme = getScoreColor(overallScore);

  // SVG Gauge calculations
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallScore / 100) * circumference;

  return (
    <div className="space-y-6">
      
      {/* Prominent Company Banner & NAICS Industry Profile */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {analysis.companyInfo.name}
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-lg bg-indigo-500/25 text-indigo-300 border border-indigo-500/40 font-mono font-bold">
              {analysis.companyInfo.ticker}
            </span>
            {analysis.industryProfile && (
              <span className="text-xs px-2.5 py-0.5 rounded-lg bg-cyan-950/70 text-cyan-300 border border-cyan-500/30 font-semibold flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Sector: {analysis.industryProfile.name}</span>
                {analysis.industryProfile.naicsCode && (
                  <span className="text-[11px] font-mono text-slate-400">
                    (NAICS {analysis.industryProfile.naicsCode})
                  </span>
                )}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Form 10-K Fundamental Financial Ratio Health & Solvency Analysis (FY{analysis.companyInfo.year} vs FY{analysis.companyInfo.prevYear})
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
          <span className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-2">
            <span>Overall Score:</span>
            <span className="font-mono text-cyan-400 font-black text-sm">{overallScore}/100</span>
          </span>
        </div>
      </div>

      {/* Fallback Warning if Industry is Generic */}
      {analysis.industryProfile?.isFallback && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
          <AlertOctagon className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Industry Benchmark Notice: </span>
            <span>{analysis.industryProfile.warning || 'Industry-specific NAICS benchmarks were unavailable for this filing. Generic baseline thresholds were applied.'}</span>
          </div>
        </div>
      )}

      {/* Industry-Aware Weighting & Context Card */}
      {analysis.industryProfile && (
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-bold text-cyan-400">
                Industry-Aware Calibration Engine
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                10 Sector Benchmarks
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl">
              {analysis.industryProfile.description}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-[11px] text-slate-400 font-semibold mr-1">Sector Weights:</div>
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-indigo-300" title="Solvency Weight">
                Solv: {Math.round(analysis.industryProfile.weights.solvency * 100)}%
              </span>
              <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-emerald-400" title="Profitability Weight">
                Prof: {Math.round(analysis.industryProfile.weights.profitability * 100)}%
              </span>
              <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-cyan-400" title="Liquidity Weight">
                Liq: {Math.round(analysis.industryProfile.weights.liquidity * 100)}%
              </span>
              <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-purple-400" title="Efficiency Weight">
                Eff: {Math.round(analysis.industryProfile.weights.efficiency * 100)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Top Banner: Overall Risk Meter + Category Quick-Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Radial Overall Gauge Card (4 cols) */}
        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 p-6 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Composite Financial Health
              </span>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${scoreTheme.bg} ${scoreTheme.text} ${scoreTheme.border}`}>
                {overallHealth}
              </span>
            </div>

            {/* Circular Gauge */}
            <div className="flex flex-col items-center justify-center my-6 relative">
              <svg className="w-36 h-36 transform -rotate-90">
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  className="stroke-slate-800"
                  strokeWidth="10"
                  fill="transparent"
                />
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  stroke={scoreTheme.stroke}
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-4xl font-extrabold font-mono text-white tracking-tight">
                  {overallScore}
                </span>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mt-0.5">
                  out of 100
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 text-center">
            <p className="text-xs text-slate-400 leading-relaxed">
              Synthesized from SEC 10-K balance sheet, income statement, and cash flow fundamentals.
            </p>
          </div>
        </div>

        {/* 4 Pillars Breakdown (8 cols) */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          
          {/* 1. Liquidity Pillar */}
          <div
            onClick={() => onSelectTab('liquidity')}
            className="group rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 p-4 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-semibold text-white">1. Liquidity</h4>
                </div>
                <span className="font-mono text-base font-bold text-cyan-400">
                  {liquidity.score}/100
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden my-2">
                <div
                  className="bg-cyan-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${liquidity.score}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs my-2 font-mono">
                <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Current Ratio</span>
                  <span className="font-semibold text-slate-200">
                    {liquidity.currentRatio !== null ? `${liquidity.currentRatio.toFixed(2)}x` : 'N/A'}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Cash Ratio</span>
                  <span className="font-semibold text-slate-200">
                    {liquidity.cashRatio !== null ? `${liquidity.cashRatio.toFixed(2)}x` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
              <span className="truncate max-w-[200px]">{liquidity.metrics[0]?.interpretation}</span>
              <ArrowRight className="w-3.5 h-3.5 text-cyan-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* 2. Efficiency Pillar */}
          <div
            onClick={() => onSelectTab('efficiency')}
            className="group rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 p-4 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Activity className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-semibold text-white">2. Efficiency</h4>
                </div>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {efficiency.score}/100
                </span>
              </div>

              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden my-2">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${efficiency.score}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs my-2 font-mono">
                <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">DSO (Collection)</span>
                  <span className="font-semibold text-slate-200">
                    {efficiency.dso !== null ? `${efficiency.dso.toFixed(1)}d` : 'N/A'}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">PPE Turnover</span>
                  <span className="font-semibold text-slate-200">
                    {efficiency.ppet !== null ? `${efficiency.ppet.toFixed(2)}x` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
              <span className="truncate max-w-[200px]">{efficiency.summary}</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* 3. Profitability Pillar */}
          <div
            onClick={() => onSelectTab('profitability')}
            className="group rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 p-4 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-semibold text-white">3. Profitability</h4>
                </div>
                <span className="font-mono text-base font-bold text-indigo-400">
                  {profitability.score}/100
                </span>
              </div>

              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden my-2">
                <div
                  className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${profitability.score}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs my-2 font-mono">
                <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Net Margin</span>
                  <span className="font-semibold text-slate-200">
                    {profitability.pm !== null ? `${(profitability.pm * 100).toFixed(1)}%` : 'N/A'}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Operating Margin</span>
                  <span className="font-semibold text-slate-200">
                    {profitability.operatingMargin !== null ? `${(profitability.operatingMargin * 100).toFixed(1)}%` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
              <span className="truncate max-w-[200px]">{profitability.metrics[0]?.interpretation}</span>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* 4. Solvency Pillar */}
          <div
            onClick={() => onSelectTab('solvency')}
            className="group rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 p-4 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-semibold text-white">4. Solvency</h4>
                </div>
                <span className="font-mono text-base font-bold text-amber-400">
                  {solvency.score}/100
                </span>
              </div>

              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden my-2">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${solvency.score}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs my-2 font-mono">
                <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Debt Ratio</span>
                  <span className="font-semibold text-slate-200">
                    {solvency.debtRatio !== null ? `${(solvency.debtRatio * 100).toFixed(1)}%` : 'N/A'}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">TIE (Coverage)</span>
                  <span className="font-semibold text-slate-200">
                    {solvency.tie !== null ? `${solvency.tie.toFixed(1)}x` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
              <span className="truncate max-w-[200px]">{solvency.summary}</span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

        </div>
      </div>

      {/* Red Flags & Core Strengths Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Red Flags Card */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
            <AlertOctagon className="w-4 h-4" />
            <span>Identified Risk Factors & Vulnerabilities</span>
          </div>
          {redFlags.length === 0 ? (
            <p className="text-xs text-slate-400">No critical threshold breaches detected in current ratios.</p>
          ) : (
            <ul className="space-y-2">
              {redFlags.map((flag, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 flex-shrink-0" />
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Strengths Card */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4" />
            <span>Balance Sheet & Operating Strengths</span>
          </div>
          {strengths.length === 0 ? (
            <p className="text-xs text-slate-400">Operating at standard baseline levels without outsized ratio moats.</p>
          ) : (
            <ul className="space-y-2">
              {strengths.map((str, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                  <span>{str}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

      </div>

      {/* On The News & Gemini Gem Feature Card */}
      <div className="rounded-xl bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-indigo-900/50 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white flex items-center gap-2">
              <span>On The News — Real Google News & Gemini Gem</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-medium font-mono uppercase">
                Live Feed
              </span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Read real-time Google News and Wall Street Journal search stories for {analysis.companyInfo.name}, and chat live with the dedicated {analysis.companyInfo.ticker} Gemini Gem.
            </p>
          </div>
        </div>
        <button
          onClick={() => onSelectTab('on-the-news')}
          className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-950/40 whitespace-nowrap transition-all cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
          <span>Open On The News & Gem</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Executive Summary Narrative */}
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 text-xs text-slate-300 leading-relaxed font-sans">
        <span className="font-semibold text-slate-200">Analyst Synthesis: </span>
        {analysis.executiveSummary}
      </div>

    </div>
  );
};
