import React, { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Newspaper,
} from 'lucide-react';
import { FullAnalysisResults, FinancialInputs } from '../types/finance';
import studioCanvasBg from '../assets/images/procreate_studio_canvas_1794958791792.jpg';

interface ExecutiveSummaryProps {
  analysis: FullAnalysisResults;
  inputs: FinancialInputs;
  onSelectTab: (tab: string) => void;
  onOpenDataDrawer?: () => void;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  analysis,
  inputs,
  onSelectTab,
  onOpenDataDrawer,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const {
    overallScore,
    overallHealth,
    liquidity,
    efficiency,
    profitability,
    solvency,
    redFlags,
    strengths,
  } = analysis;

  const getScoreTone = (score: number) => {
    if (score >= 80) return { text: 'text-emerald-400', stroke: '#10b981', label: 'Strong Health' };
    if (score >= 65) return { text: 'text-blue-400', stroke: '#3b82f6', label: 'Adequate Health' };
    if (score >= 50) return { text: 'text-amber-400', stroke: '#f59e0b', label: 'Moderate Risk' };
    return { text: 'text-rose-400', stroke: '#f43f5e', label: 'Critical Risk' };
  };

  const scoreTheme = getScoreTone(overallScore);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallScore / 100) * circumference;

  const pillars = [
    {
      id: 'liquidity',
      index: '01',
      title: 'Liquidity',
      score: liquidity.score,
      barColor: 'bg-blue-500',
      accentText: 'text-blue-400',
      statA: {
        label: 'Current Ratio',
        value: liquidity.currentRatio !== null ? `${liquidity.currentRatio.toFixed(2)}x` : 'N/A',
      },
      statB: {
        label: 'Cash Ratio',
        value: liquidity.cashRatio !== null ? `${liquidity.cashRatio.toFixed(2)}x` : 'N/A',
      },
      note: liquidity.metrics[0]?.interpretation || liquidity.summary,
    },
    {
      id: 'efficiency',
      index: '02',
      title: 'Efficiency',
      score: efficiency.score,
      barColor: 'bg-emerald-500',
      accentText: 'text-emerald-400',
      statA: {
        label: 'DSO Collection',
        value: efficiency.dso !== null ? `${efficiency.dso.toFixed(1)}d` : 'N/A',
      },
      statB: {
        label: 'PPE Turnover',
        value: efficiency.ppet !== null ? `${efficiency.ppet.toFixed(2)}x` : 'N/A',
      },
      note: efficiency.summary,
    },
    {
      id: 'profitability',
      index: '03',
      title: 'Profitability',
      score: profitability.score,
      barColor: 'bg-violet-500',
      accentText: 'text-violet-400',
      statA: {
        label: 'Net Margin',
        value: profitability.pm !== null ? `${(profitability.pm * 100).toFixed(1)}%` : 'N/A',
      },
      statB: {
        label: 'Operating Margin',
        value:
          profitability.operatingMargin !== null
            ? `${(profitability.operatingMargin * 100).toFixed(1)}%`
            : 'N/A',
      },
      note: profitability.metrics[0]?.interpretation || profitability.summary,
    },
    {
      id: 'solvency',
      index: '04',
      title: 'Solvency',
      score: solvency.score,
      barColor: 'bg-amber-500',
      accentText: 'text-amber-400',
      statA: {
        label: 'Debt Ratio',
        value: solvency.debtRatio !== null ? `${(solvency.debtRatio * 100).toFixed(1)}%` : 'N/A',
      },
      statB: {
        label: 'Interest Coverage',
        value: solvency.tie !== null ? `${solvency.tie.toFixed(1)}x` : 'N/A',
      },
      note: solvency.summary,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Studio Hero Canvas Showcase */}
      <section className="relative rounded-[24px] bg-[#131317] border border-white/[0.08] overflow-hidden">
        {/* Background Artwork & Contrast Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#16161d] via-[#131317] to-[#0f131f]"
        >
          {!imgFailed && (
            <img
              src={studioCanvasBg}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover opacity-75"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#131317] via-[#131317]/90 to-[#131317]/45" />
        </div>

        <div className="relative z-10 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Hero Identity & NAICS Calibration */}
          <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              {/* Unboxed Metadata Line */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#a1a1aa]">
                <span className="font-mono font-semibold text-[#f5f5f7]">
                  {analysis.companyInfo.ticker}
                </span>
                {inputs.cik && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">CIK {inputs.cik}</span>
                  </>
                )}
                {analysis.industryProfile && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{analysis.industryProfile.name}</span>
                    {analysis.industryProfile.naicsCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          NAICS {analysis.industryProfile.naicsCode}
                        </span>
                      </>
                    )}
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  FY{analysis.companyInfo.year} vs FY{analysis.companyInfo.prevYear}
                </span>
                {inputs.filingUrl && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={inputs.filingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 hover:underline transition-colors"
                    >
                      <span>SEC Filing</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                )}
              </div>

              {/* Sculptural Display Company Name */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#f5f5f7] tracking-[-0.025em] leading-[1.08]">
                {analysis.companyInfo.name}
              </h1>

              {/* Concise Analyst Synthesis */}
              <p className="text-sm sm:text-base text-[#d4d4d8] max-w-2xl leading-relaxed">
                {analysis.executiveSummary}
              </p>
            </div>

            {/* NAICS Industry Calibration Weights Bar (Unboxed Hairline Row) */}
            {analysis.industryProfile && (
              <div className="pt-5 border-t border-white/[0.08] space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#a1a1aa]">
                    Industry Calibration Weights · {analysis.industryProfile.name}
                  </span>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#f5f5f7]">
                    <span>
                      Solvency{' '}
                      <strong className="text-amber-400">
                        {Math.round(analysis.industryProfile.weights.solvency * 100)}%
                      </strong>
                    </span>
                    <span>
                      Profitability{' '}
                      <strong className="text-violet-400">
                        {Math.round(analysis.industryProfile.weights.profitability * 100)}%
                      </strong>
                    </span>
                    <span>
                      Liquidity{' '}
                      <strong className="text-blue-400">
                        {Math.round(analysis.industryProfile.weights.liquidity * 100)}%
                      </strong>
                    </span>
                    <span>
                      Efficiency{' '}
                      <strong className="text-emerald-400">
                        {Math.round(analysis.industryProfile.weights.efficiency * 100)}%
                      </strong>
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[#a1a1aa] max-w-2xl">
                  {analysis.industryProfile.description}
                </p>
              </div>
            )}
          </div>

          {/* Right Primary Focal Anchor: Composite Health Gauge */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center lg:border-l lg:border-white/[0.08] lg:pl-8 pt-6 lg:pt-0 border-t border-white/[0.08] lg:border-t-0">
            <span className="text-xs font-medium text-[#a1a1aa] mb-4">
              Composite Financial Health
            </span>

            <div className="relative flex items-center justify-center my-1">
              <svg className="w-40 h-40 transform -rotate-90" aria-hidden="true">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  stroke={scoreTheme.stroke}
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-5xl font-display font-bold tabular-nums text-[#f5f5f7] tracking-tight">
                  {overallScore}
                </span>
                <span className="text-xs font-mono tabular-nums text-[#a1a1aa] mt-0.5">
                  / 100
                </span>
              </div>
            </div>

            <div className="mt-4 text-center space-y-1">
              <div className={`text-sm font-semibold capitalize ${scoreTheme.text}`}>
                {overallHealth} · {scoreTheme.label}
              </div>
              <p className="text-xs text-[#a1a1aa] max-w-[220px]">
                Weighted across audited Form 10-K statements
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Fallback Warning if Industry is Generic */}
      {analysis.industryProfile?.isFallback && (
        <div className="p-4 rounded-2xl bg-[#161410] border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
          <AlertOctagon className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Industry Benchmark Notice: </span>
            <span>
              {analysis.industryProfile.warning ||
                'Industry-specific NAICS benchmarks were unavailable for this filing. Generic baseline thresholds were applied.'}
            </span>
          </div>
        </div>
      )}

      {/* 4-Column Pillar Strip (Full-Width Bento Row) */}
      <section aria-label="Financial Ratio Pillars" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {pillars.map((pillar) => (
          <button
            key={pillar.id}
            type="button"
            onClick={() => onSelectTab(pillar.id)}
            className="group text-left rounded-2xl bg-[#131317] hover:bg-[#17171d] border border-white/[0.08] hover:border-white/[0.18] p-5 transition-colors flex flex-col justify-between cursor-pointer"
          >
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-[#f5f5f7]">
                  <span className="font-mono text-xs text-[#71717a] mr-1.5">{pillar.index}.</span>
                  {pillar.title}
                </span>
                <span className={`font-display text-2xl font-bold tabular-nums ${pillar.accentText}`}>
                  {pillar.score}
                </span>
              </div>

              <div className="w-full bg-white/[0.07] h-1 rounded-full overflow-hidden">
                <div
                  className={`${pillar.barColor} h-full rounded-full transition-all duration-500`}
                  style={{ width: `${pillar.score}%` }}
                />
              </div>

              {/* Clean unboxed key-value stats */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-[11px] text-[#a1a1aa] block">{pillar.statA.label}</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#f5f5f7]">
                    {pillar.statA.value}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#a1a1aa] block">{pillar.statB.label}</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#f5f5f7]">
                    {pillar.statB.value}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs text-[#a1a1aa]">
              <span className="truncate">{pillar.note}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#71717a] group-hover:text-[#f5f5f7] group-hover:translate-x-0.5 transition-all shrink-0" />
            </div>
          </button>
        ))}
      </section>

      {/* Editorial Split: Vulnerabilities & Balance Sheet Strengths */}
      <section className="rounded-2xl bg-[#131317] border border-white/[0.08] grid grid-cols-1 md:grid-cols-2 md:divide-x md:divide-white/[0.07] divide-y md:divide-y-0 divide-white/[0.07]">
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-400">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <h3>Identified Risk Factors</h3>
          </div>
          {redFlags.length === 0 ? (
            <p className="text-sm text-[#a1a1aa]">
              No critical threshold breaches detected in current ratios.
            </p>
          ) : (
            <ul className="space-y-2.5 text-sm text-[#d4d4d8]">
              {redFlags.map((flag, idx) => (
                <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="text-rose-400 font-mono text-xs mt-1 shrink-0">—</span>
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <h3>Balance Sheet & Operating Strengths</h3>
          </div>
          {strengths.length === 0 ? (
            <p className="text-sm text-[#a1a1aa]">
              Operating at standard baseline levels without outsized ratio moats.
            </p>
          ) : (
            <ul className="space-y-2.5 text-sm text-[#d4d4d8]">
              {strengths.map((str, idx) => (
                <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="text-emerald-400 font-mono text-xs mt-1 shrink-0">—</span>
                  <span>{str}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Live News & Gemini Research Strip */}
      <section className="rounded-2xl bg-[#131317] border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#a1a1aa]">
            <Newspaper className="w-3.5 h-3.5 text-blue-400" />
            <span>Live Google News & Wall Street Journal Dossier</span>
          </div>
          <h3 className="text-base font-display font-semibold text-[#f5f5f7]">
            Connect real-time market headlines to {analysis.companyInfo.name} ratios
          </h3>
          <p className="text-sm text-[#a1a1aa]">
            Review current coverage and evaluate financial impact with the AI Investment Advisor.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-3 shrink-0">
          {onOpenDataDrawer && (
            <button
              type="button"
              onClick={onOpenDataDrawer}
              className="px-4 py-2.5 rounded-xl bg-[#1c1c22] hover:bg-[#24242c] border border-white/[0.1] text-[#f5f5f7] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Statement Inputs
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectTab('ai-advisor')}
            className="px-4 py-2.5 rounded-xl bg-[#1c1c22] hover:bg-[#24242c] border border-white/[0.1] text-[#f5f5f7] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            Safety Verdict
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('on-the-news')}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Open News Dossier</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
};
