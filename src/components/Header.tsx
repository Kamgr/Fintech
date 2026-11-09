import React from 'react';
import {
  ShieldAlert,
  Download,
  FileSpreadsheet,
  ExternalLink,
  Sparkles,
  FileText,
  Search,
  Building2,
  Layers,
  Newspaper
} from 'lucide-react';
import { FullAnalysisResults, FinancialInputs } from '../types/finance';
import { generateFinancialCSV, downloadCSV } from '../utils/csvExport';

interface HeaderProps {
  analysis: FullAnalysisResults;
  inputs: FinancialInputs;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenDataDrawer: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  analysis,
  inputs,
  activeTab,
  setActiveTab,
  onOpenDataDrawer,
}) => {
  const handleExportCSV = () => {
    const csv = generateFinancialCSV(analysis, inputs);
    const filename = `FinRisk_${analysis.companyInfo.ticker || 'Report'}_${analysis.companyInfo.year}_Analysis.csv`;
    downloadCSV(csv, filename);
  };

  const getScoreBadgeColor = (score: number) => {
    if (score >= 80) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    if (score >= 65) return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
    if (score >= 50) return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
  };

  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3.5 gap-4">
          
          {/* Brand & Active Filing Title */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-950/60 ring-1 ring-white/10 shrink-0 mt-0.5 sm:mt-0">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              {/* BIG COMPANY NAME */}
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight drop-shadow-sm">
                  {analysis.companyInfo.name}
                </h1>
                {analysis.companyInfo.ticker && (
                  <span className="text-xs sm:text-sm px-2.5 py-0.5 rounded-lg bg-indigo-500/25 text-indigo-300 border border-indigo-500/40 font-black font-mono tracking-wider shadow-sm">
                    {analysis.companyInfo.ticker}
                  </span>
                )}
                {inputs.cik && (
                  <span className="text-xs px-2.5 py-0.5 rounded-md bg-slate-800/90 text-slate-400 font-mono border border-slate-700/60">
                    CIK {inputs.cik}
                  </span>
                )}
                {analysis.industryProfile && (
                  <span className="text-xs px-2.5 py-0.5 rounded-md bg-cyan-950/70 text-cyan-300 border border-cyan-500/40 font-semibold flex items-center gap-1.5 shadow-sm">
                    <Building2 className="w-3 h-3 text-cyan-400" />
                    <span>{analysis.industryProfile.name}</span>
                    {analysis.industryProfile.naicsCode && (
                      <span className="text-[11px] font-mono opacity-70">
                        (NAICS {analysis.industryProfile.naicsCode})
                      </span>
                    )}
                  </span>
                )}
                <span className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  SEC 10-K Live Ingested
                </span>
              </div>

              {/* Sub-bar with App Engine, Fiscal Years and SEC Link */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                <span className="font-bold text-cyan-400">FinRisk AI Engine</span>
                <span>•</span>
                <span className="font-medium text-slate-300">Fiscal Year {analysis.companyInfo.year} (vs {analysis.companyInfo.prevYear})</span>
                {inputs.filingUrl && (
                  <>
                    <span>•</span>
                    <a
                      href={inputs.filingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 hover:underline font-mono font-medium"
                    >
                      Official SEC EDGAR Link <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center flex-wrap gap-2.5">
            {/* Overall Score Pill */}
            <div className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-2 ${getScoreBadgeColor(analysis.overallScore)}`}>
              <span>Financial Health Score:</span>
              <span className="font-mono text-sm">{analysis.overallScore}/100</span>
              <span className="capitalize text-[11px] opacity-80">({analysis.overallHealth})</span>
            </div>

            {/* Inspect / Edit Raw Inputs Drawer Button */}
            <button
              onClick={onOpenDataDrawer}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 text-xs font-medium flex items-center gap-1.5 transition-colors"
              title="Inspect or manually adjust 10-K balance sheet & income statement inputs"
            >
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              <span>Statement Inputs</span>
            </button>

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 shadow-md shadow-emerald-950/40 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-900 pt-1 -mb-px">
          {[
            { id: 'overview', label: 'Executive Dashboard', icon: Layers },
            { id: 'news', label: 'News', icon: Newspaper, highlight: true },
            { id: 'liquidity', label: '1. Liquidity', badge: `${analysis.liquidity.score}` },
            { id: 'efficiency', label: '2. Efficiency', badge: `${analysis.efficiency.score}` },
            { id: 'profitability', label: '3. Profitability', badge: `${analysis.profitability.score}` },
            { id: 'solvency', label: '4. Solvency', badge: `${analysis.solvency.score}` },
            { id: 'visualizations', label: 'Charts & Visuals', icon: Download },
            { id: 'ai-advisor', label: 'AI Investment Verdict', icon: Sparkles }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id || ((tab.id === 'news' || tab.id === 'on-the-news') && (activeTab === 'news' || activeTab === 'on-the-news' || activeTab === 'wsj-news'));
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold whitespace-nowrap border-b-2 transition-all ${
                  isActive
                    ? 'border-cyan-400 text-cyan-300 bg-cyan-950/20'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                } ${tab.highlight ? 'text-indigo-300 hover:text-indigo-200' : ''}`}
              >
                {Icon && <Icon className={`w-3.5 h-3.5 ${tab.highlight ? 'text-cyan-400' : ''}`} />}
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive ? 'bg-cyan-500/20 text-cyan-200' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {tab.badge}
                  </span>
                )}
                {tab.highlight && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 font-medium">
                    Google News
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
