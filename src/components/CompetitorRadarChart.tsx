import React, { useState, useMemo } from 'react';
import {
  Radar,
  Sparkles,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Loader2,
  Trophy,
  BarChart2,
  Eye,
  EyeOff
} from 'lucide-react';
import { FinancialInputs, FullAnalysisResults, CompetitorProfile } from '../types/finance';
import { runFullFinancialAnalysis } from '../utils/calculator';
import { SAMPLE_COMPANIES } from '../data/sampleCompanies';

interface CompetitorRadarChartProps {
  currentInputs: FinancialInputs;
  currentAnalysis: FullAnalysisResults;
  onAskAgentAboutCompetitor?: (prompt: string) => void;
}

const PALETTE = [
  { stroke: '#3b82f6', fill: 'rgba(59, 130, 246, 0.24)', dot: '#60a5fa', name: 'Blue' },
  { stroke: '#8b5cf6', fill: 'rgba(139, 92, 246, 0.24)', dot: '#a78bfa', name: 'Violet' },
  { stroke: '#f59e0b', fill: 'rgba(245, 158, 11, 0.24)', dot: '#fbbf24', name: 'Amber' },
  { stroke: '#10b981', fill: 'rgba(16, 185, 129, 0.24)', dot: '#34d399', name: 'Emerald' },
  { stroke: '#f43f5e', fill: 'rgba(244, 63, 94, 0.24)', dot: '#fb7185', name: 'Rose' },
];

interface MetricDefinition {
  id: string;
  name: string;
  shortName: string;
  category: 'all' | 'liquidity' | 'profitability' | 'solvency';
  unit: string;
  higherIsBetter: boolean;
  extractRaw: (inputs: FinancialInputs, analysis: FullAnalysisResults) => number;
  formatRaw: (val: number) => string;
  normalize: (raw: number) => number;
}

const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    id: 'currentRatio',
    name: 'Current Ratio (Liquidity)',
    shortName: 'Current Ratio',
    category: 'liquidity',
    unit: 'x',
    higherIsBetter: true,
    extractRaw: (_, a) => a.liquidity.currentRatio || 1.0,
    formatRaw: (v) => `${v.toFixed(2)}x`,
    normalize: (v) => Math.min(100, Math.max(10, (v / 2.5) * 100)),
  },
  {
    id: 'quickRatio',
    name: 'Quick Ratio (Acid-Test)',
    shortName: 'Quick Ratio',
    category: 'liquidity',
    unit: 'x',
    higherIsBetter: true,
    extractRaw: (_, a) => a.liquidity.quickRatio || 0.8,
    formatRaw: (v) => `${v.toFixed(2)}x`,
    normalize: (v) => Math.min(100, Math.max(10, (v / 1.8) * 100)),
  },
  {
    id: 'cashRatio',
    name: 'Cash Ratio',
    shortName: 'Cash Ratio',
    category: 'liquidity',
    unit: 'x',
    higherIsBetter: true,
    extractRaw: (_, a) => a.liquidity.cashRatio || 0.3,
    formatRaw: (v) => `${v.toFixed(2)}x`,
    normalize: (v) => Math.min(100, Math.max(10, (v / 1.0) * 100)),
  },
  {
    id: 'ocfMargin',
    name: 'OCF Margin (Cash Generation)',
    shortName: 'OCF Margin',
    category: 'liquidity',
    unit: '%',
    higherIsBetter: true,
    extractRaw: (inp, a) => {
      const rev = inp.revenueCurr || 1;
      const ocf = a.liquidity.operatingCashFlow || 0;
      return (ocf / rev) * 100;
    },
    formatRaw: (v) => `${v.toFixed(1)}%`,
    normalize: (v) => Math.min(100, Math.max(10, ((v + 5) / 35) * 100)),
  },
  {
    id: 'grossMargin',
    name: 'Gross Margin (Pricing Power)',
    shortName: 'Gross Margin',
    category: 'profitability',
    unit: '%',
    higherIsBetter: true,
    extractRaw: (_, a) => (a.profitability.gpm || 0) * 100,
    formatRaw: (v) => `${v.toFixed(1)}%`,
    normalize: (v) => Math.min(100, Math.max(10, (v / 65) * 100)),
  },
  {
    id: 'operatingMargin',
    name: 'Operating Margin (EBIT)',
    shortName: 'Operating Margin',
    category: 'profitability',
    unit: '%',
    higherIsBetter: true,
    extractRaw: (_, a) => (a.profitability.operatingMargin || 0) * 100,
    formatRaw: (v) => `${v.toFixed(1)}%`,
    normalize: (v) => Math.min(100, Math.max(10, ((v + 5) / 35) * 100)),
  },
  {
    id: 'roe',
    name: 'Return on Equity (ROE)',
    shortName: 'ROE',
    category: 'profitability',
    unit: '%',
    higherIsBetter: true,
    extractRaw: (_, a) => (a.profitability.roe || 0) * 100,
    formatRaw: (v) => `${v.toFixed(1)}%`,
    normalize: (v) => Math.min(100, Math.max(10, ((v + 5) / 45) * 100)),
  },
  {
    id: 'roa',
    name: 'Return on Assets (ROA)',
    shortName: 'ROA',
    category: 'profitability',
    unit: '%',
    higherIsBetter: true,
    extractRaw: (_, a) => (a.profitability.roa || 0) * 100,
    formatRaw: (v) => `${v.toFixed(1)}%`,
    normalize: (v) => Math.min(100, Math.max(10, ((v + 2) / 22) * 100)),
  },
  {
    id: 'tie',
    name: 'Interest Coverage (TIE)',
    shortName: 'TIE Coverage',
    category: 'solvency',
    unit: 'x',
    higherIsBetter: true,
    extractRaw: (_, a) => Math.min(50, a.solvency.tie || 3.0),
    formatRaw: (v) => `${v.toFixed(1)}x`,
    normalize: (v) => Math.min(100, Math.max(10, (v / 25) * 100)),
  },
  {
    id: 'equityRatio',
    name: 'Equity Shield (Equity / Assets)',
    shortName: 'Equity Shield',
    category: 'solvency',
    unit: '%',
    higherIsBetter: true,
    extractRaw: (_, a) => (a.solvency.equityRatio || 0.4) * 100,
    formatRaw: (v) => `${v.toFixed(1)}%`,
    normalize: (v) => Math.min(100, Math.max(10, (v / 80) * 100)),
  },
];

function looksLikeUrl(val?: string): boolean {
  if (!val) return false;
  const lower = val.toLowerCase();
  return (
    lower.includes('http://') ||
    lower.includes('https://') ||
    lower.includes('sec.gov') ||
    lower.includes('/')
  );
}

function getCleanTicker(name?: string, ticker?: string, filingUrl?: string): string {
  if (ticker && !looksLikeUrl(ticker) && ticker.trim().length <= 12) {
    return ticker.trim().toUpperCase();
  }
  const urlMatch = (filingUrl || ticker || '').match(/\/([a-z]{1,6})-(?:20\d{6}|\d{8})\.html?/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  if (name && !looksLikeUrl(name)) {
    const firstWord = name.trim().split(/[\s,]+/)[0]?.replace(/[^A-Za-z0-9]/g, '');
    if (firstWord) return firstWord.toUpperCase();
  }
  return 'PEER';
}

function getCompanyDisplayName(name?: string, ticker?: string, filingUrl?: string): string {
  const cleanName = name && !looksLikeUrl(name) ? name.trim() : '';
  if (cleanName) return cleanName;
  return getCleanTicker(name, ticker, filingUrl);
}

export const CompetitorRadarChart: React.FC<CompetitorRadarChartProps> = ({
  currentInputs,
  currentAnalysis,
  onAskAgentAboutCompetitor,
}) => {
  const [competitorInput, setCompetitorInput] = useState<string>('');
  const [isLoadingCompetitor, setIsLoadingCompetitor] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'liquidity' | 'profitability' | 'solvency'>('all');
  const [hoveredMetric, setHoveredMetric] = useState<string | null>(null);

  const [competitors, setCompetitors] = useState<CompetitorProfile[]>(() => {
    const currentTicker = currentInputs.ticker?.toUpperCase() || 'F';
    let defaultCompKey = 'GM';
    if (currentTicker === 'COST' || currentTicker === 'WMT') defaultCompKey = 'TGT';
    else if (currentTicker === 'AAPL') defaultCompKey = 'MSFT';
    else if (currentTicker === 'MSFT') defaultCompKey = 'GOOGL';

    const compData = SAMPLE_COMPANIES[defaultCompKey];
    if (compData) {
      return [
        {
          id: defaultCompKey,
          name: compData.companyName,
          ticker: compData.ticker,
          filingUrl: compData.filingUrl,
          year: compData.year,
          inputs: compData,
          analysis: runFullFinancialAnalysis(compData),
          color: PALETTE[1].stroke,
          visible: true,
        },
      ];
    }
    return [];
  });

  const peerSuggestions = useMemo(() => {
    const cur = currentInputs.ticker?.toUpperCase() || 'F';
    switch (cur) {
      case 'WMT':
      case 'COST':
        return [
          { ticker: 'WMT', label: 'Walmart (WMT)' },
          { ticker: 'COST', label: 'Costco (COST)' },
          { ticker: 'TGT', label: 'Target (TGT)' },
        ].filter((p) => p.ticker !== cur);
      case 'F':
        return [
          { ticker: 'GM', label: 'General Motors (GM)' },
          { ticker: 'TSLA', label: 'Tesla (TSLA)' },
        ];
      case 'TSLA':
        return [
          { ticker: 'GM', label: 'General Motors (GM)' },
          { ticker: 'F', label: 'Ford (F)' },
        ];
      case 'AAPL':
        return [
          { ticker: 'MSFT', label: 'Microsoft (MSFT)' },
          { ticker: 'GOOGL', label: 'Alphabet (GOOGL)' },
        ];
      case 'MSFT':
        return [
          { ticker: 'AAPL', label: 'Apple (AAPL)' },
          { ticker: 'GOOGL', label: 'Alphabet (GOOGL)' },
        ];
      default:
        return [
          { ticker: 'GM', label: 'General Motors (GM)' },
          { ticker: 'COST', label: 'Costco (COST)' },
        ];
    }
  }, [currentInputs.ticker]);

  const activeMetrics = useMemo(() => {
    if (selectedCategory === 'all') return METRIC_DEFINITIONS;
    return METRIC_DEFINITIONS.filter((m) => m.category === selectedCategory);
  }, [selectedCategory]);

  const handleAddCompetitor = async (inputStr?: string) => {
    const rawTarget = (inputStr || competitorInput).trim();
    if (!rawTarget) return;

    setIsLoadingCompetitor(true);
    setErrorMessage(null);

    try {
      const isUrl = looksLikeUrl(rawTarget);
      const cleanUpper = rawTarget.toUpperCase();
      if (!isUrl && SAMPLE_COMPANIES[cleanUpper]) {
        addCompetitorToState(SAMPLE_COMPANIES[cleanUpper]);
        setCompetitorInput('');
        return;
      }

      const res = await fetch('/api/sec/fetch-filing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isUrl ? { url: rawTarget } : { ticker: rawTarget }),
      });

      const resData = await res.json();
      if (resData.success && resData.data) {
        addCompetitorToState(resData.data);
        setCompetitorInput('');
      } else {
        setErrorMessage(resData.error || 'Unable to parse competitor 10-K from provided link.');
      }
    } catch (e: any) {
      setErrorMessage(e.message || 'Error fetching competitor SEC filing.');
    } finally {
      setIsLoadingCompetitor(false);
    }
  };

  const addCompetitorToState = (inputs: FinancialInputs) => {
    const cleanTicker = getCleanTicker(inputs.companyName, inputs.ticker, inputs.filingUrl);
    const cleanName = getCompanyDisplayName(inputs.companyName, cleanTicker, inputs.filingUrl);
    const normalizedInputs: FinancialInputs = {
      ...inputs,
      companyName: cleanName,
      ticker: cleanTicker,
    };

    const nextColorIdx = (competitors.length + 1) % PALETTE.length;
    const newComp: CompetitorProfile = {
      id: `${cleanTicker}-${Date.now()}`,
      name: cleanName,
      ticker: cleanTicker,
      filingUrl: inputs.filingUrl,
      year: inputs.year,
      inputs: normalizedInputs,
      analysis: runFullFinancialAnalysis(normalizedInputs),
      color: PALETTE[nextColorIdx].stroke,
      visible: true,
    };

    setCompetitors((prev) => {
      const filtered = prev.filter(
        (p) =>
          getCleanTicker(p.name, p.ticker, p.filingUrl) !== cleanTicker &&
          getCompanyDisplayName(p.name, p.ticker, p.filingUrl).toUpperCase() !== cleanName.toUpperCase()
      );
      return [...filtered, newComp];
    });
  };

  const toggleCompetitorVisibility = (id: string) => {
    setCompetitors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c))
    );
  };

  const removeCompetitor = (id: string) => {
    setCompetitors((prev) => prev.filter((c) => c.id !== id));
  };

  const radarRadius = 140;
  const centerX = 200;
  const centerY = 190;
  const totalAxes = activeMetrics.length;
  const gridLevels = [0.25, 0.5, 0.75, 1.0];

  const getAxisAngle = (index: number) => (2 * Math.PI * index) / totalAxes - Math.PI / 2;

  const getCoordinates = (valueNormalized: number, index: number) => {
    const angle = getAxisAngle(index);
    const r = (Math.max(5, Math.min(100, valueNormalized)) / 100) * radarRadius;
    return {
      x: centerX + r * Math.cos(angle),
      y: centerY + r * Math.sin(angle),
    };
  };

  const buildPolygonPoints = (inputs: FinancialInputs, analysis: FullAnalysisResults) => {
    return activeMetrics
      .map((metric, i) => {
        const raw = metric.extractRaw(inputs, analysis);
        const norm = metric.normalize(raw);
        const { x, y } = getCoordinates(norm, i);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const visibleCompetitors = competitors.filter((c) => c.visible);
  const currentCompanyName = getCompanyDisplayName(
    currentInputs.companyName,
    currentInputs.ticker,
    currentInputs.filingUrl
  );
  const currentTicker = getCleanTicker(
    currentInputs.companyName,
    currentInputs.ticker,
    currentInputs.filingUrl
  );

  const handleAskAgentComparison = () => {
    if (!onAskAgentAboutCompetitor) return;
    const compNames = competitors
      .map((c) => {
        const name = getCompanyDisplayName(c.name, c.ticker, c.filingUrl);
        const ticker = getCleanTicker(c.name, c.ticker, c.filingUrl);
        return `${name} (${ticker})`;
      })
      .join(', ');
    const prompt = `Conduct a rigorous head-to-head moat and financial statement comparison between ${currentCompanyName} (${currentTicker}) and its peer(s) ${compNames}. Based on the radar chart ratios (Liquidity, Margins, Solvency, ROE), who has the stronger balance sheet and higher investability safety?`;
    onAskAgentAboutCompetitor(prompt);
  };

  return (
    <div className="rounded-[24px] bg-[#131317] border border-white/[0.08] p-6 sm:p-7 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#a1a1aa] mb-1">
            <span>Peer Comparison</span>
            <span aria-hidden="true">·</span>
            <span>Multi-Axis Benchmark</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-display font-bold text-[#f5f5f7] tracking-tight">
            {currentCompanyName} vs Industry Competitors
          </h3>
          <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">
            Add any competitor SEC Form 10-K URL or ticker to compare ratios head-to-head by company name.
          </p>
        </div>

        {competitors.length > 0 && onAskAgentAboutCompetitor && (
          <button
            type="button"
            onClick={handleAskAgentComparison}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Compare Moats with Advisor</span>
          </button>
        )}
      </div>

      {/* Add Competitor Input Bar */}
      <div className="pb-5 border-b border-white/[0.07] space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={competitorInput}
            onChange={(e) => setCompetitorInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddCompetitor();
            }}
            aria-label="Competitor SEC URL or ticker"
            placeholder="Paste competitor SEC Form 10-K URL or ticker (e.g. GM, WMT, TGT)"
            className="flex-1 px-4 py-2.5 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-xs text-[#f5f5f7] placeholder-[#71717a] focus:outline-none focus:border-blue-500 font-mono"
          />
          <button
            type="button"
            onClick={() => handleAddCompetitor()}
            disabled={!competitorInput.trim() || isLoadingCompetitor}
            className="px-4 py-2.5 bg-[#f5f5f7] hover:bg-white disabled:opacity-40 text-[#0b0b0e] font-semibold text-xs rounded-xl inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLoadingCompetitor ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Reading 10-K...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Add Competitor</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#71717a]">Suggested peers</span>
          {peerSuggestions.map((peer) => {
            const isAlreadyAdded = competitors.some((c) => c.ticker === peer.ticker);
            return (
              <button
                key={peer.ticker}
                type="button"
                onClick={() => handleAddCompetitor(peer.ticker)}
                disabled={isAlreadyAdded || isLoadingCompetitor}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  isAlreadyAdded
                    ? 'bg-[#0b0b0e] text-[#71717a] border-white/[0.06] cursor-default'
                    : 'bg-[#18181d] hover:bg-[#222229] text-[#f5f5f7] border-white/[0.08]'
                }`}
              >
                {isAlreadyAdded ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-blue-400" />
                )}
                <span>{peer.label}</span>
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Active Entities & Category Segmented Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 text-[#f5f5f7] font-semibold max-w-[260px]">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" aria-hidden="true" />
            <span className="truncate" title={currentCompanyName}>
              {currentCompanyName}
            </span>
            <span className="text-[#71717a] font-normal shrink-0">(Active)</span>
          </div>

          {competitors.map((comp) => {
            const compDisplayName = getCompanyDisplayName(comp.name, comp.ticker, comp.filingUrl);
            return (
              <div
                key={comp.id}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border max-w-[280px] ${
                  comp.visible
                    ? 'bg-[#18181d] border-white/[0.1] text-[#f5f5f7]'
                    : 'bg-[#0b0b0e] border-white/[0.05] text-[#71717a]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: comp.color }}
                  aria-hidden="true"
                />
                <span className="font-medium truncate" title={compDisplayName}>
                  {compDisplayName}
                </span>
                <button
                  type="button"
                  onClick={() => toggleCompetitorVisibility(comp.id)}
                  className="text-[#a1a1aa] hover:text-[#f5f5f7] transition-colors cursor-pointer shrink-0"
                  title={comp.visible ? 'Hide from radar' : 'Show on radar'}
                  aria-label={comp.visible ? `Hide ${compDisplayName}` : `Show ${compDisplayName}`}
                >
                  {comp.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => removeCompetitor(comp.id)}
                  className="text-[#71717a] hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                  title="Remove competitor"
                  aria-label={`Remove ${compDisplayName}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0b0b0e] border border-white/[0.08]">
          {[
            { id: 'all', label: 'All 10' },
            { id: 'liquidity', label: 'Liquidity' },
            { id: 'profitability', label: 'Profitability' },
            { id: 'solvency', label: 'Solvency' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#f5f5f7] text-[#0b0b0e] font-semibold'
                  : 'text-[#a1a1aa] hover:text-[#f5f5f7]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Radar Canvas + Advantage List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: SVG Radar Chart */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center p-4 bg-[#0b0b0e] rounded-2xl border border-white/[0.06]">
          <div className="w-full flex items-center justify-between text-xs text-[#a1a1aa] mb-2 px-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#f5f5f7]">
              <Radar className="w-4 h-4 text-blue-400" />
              <span>Multi-Axis Financial Profile</span>
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[#71717a]">
              100% = Benchmark Ceiling
            </span>
          </div>

          <svg viewBox="0 0 400 380" className="w-full max-w-[420px] h-auto overflow-visible select-none">
            {gridLevels.map((lvl, idx) => {
              const pts = activeMetrics
                .map((_, i) => {
                  const angle = getAxisAngle(i);
                  const r = lvl * radarRadius;
                  return `${(centerX + r * Math.cos(angle)).toFixed(1)},${(centerY + r * Math.sin(angle)).toFixed(1)}`;
                })
                .join(' ');
              return (
                <g key={idx}>
                  <polygon
                    points={pts}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth={idx === gridLevels.length - 1 ? 1.4 : 1}
                    strokeDasharray={idx === gridLevels.length - 1 ? 'none' : '3,3'}
                  />
                  <text
                    x={centerX + 6}
                    y={centerY - lvl * radarRadius + 10}
                    fill="#71717a"
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {(lvl * 100).toFixed(0)}%
                  </text>
                </g>
              );
            })}

            {activeMetrics.map((m, i) => {
              const angle = getAxisAngle(i);
              const xEnd = centerX + radarRadius * Math.cos(angle);
              const yEnd = centerY + radarRadius * Math.sin(angle);
              const labelRadius = radarRadius + 24;
              const xLabel = centerX + labelRadius * Math.cos(angle);
              const yLabel = centerY + labelRadius * Math.sin(angle);
              const isHovered = hoveredMetric === m.id;

              return (
                <g key={m.id}>
                  <line
                    x1={centerX}
                    y1={centerY}
                    x2={xEnd}
                    y2={yEnd}
                    stroke={isHovered ? '#60a5fa' : 'rgba(255,255,255,0.1)'}
                    strokeWidth={isHovered ? 1.8 : 1}
                  />
                  <text
                    x={xLabel}
                    y={yLabel}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isHovered ? '#f5f5f7' : '#a1a1aa'}
                    fontSize="9.5"
                    fontWeight={isHovered ? '600' : '500'}
                    className="cursor-pointer transition-colors"
                    onMouseEnter={() => setHoveredMetric(m.id)}
                    onMouseLeave={() => setHoveredMetric(null)}
                  >
                    {m.shortName}
                  </text>
                </g>
              );
            })}

            <polygon
              points={buildPolygonPoints(currentInputs, currentAnalysis)}
              fill={PALETTE[0].fill}
              stroke={PALETTE[0].stroke}
              strokeWidth="2.2"
              className="transition-all duration-500"
            />

            {activeMetrics.map((m, i) => {
              const raw = m.extractRaw(currentInputs, currentAnalysis);
              const norm = m.normalize(raw);
              const { x, y } = getCoordinates(norm, i);
              return (
                <circle
                  key={`cur-dot-${m.id}`}
                  cx={x}
                  cy={y}
                  r="3.5"
                  fill="#0b0b0e"
                  stroke={PALETTE[0].stroke}
                  strokeWidth="2"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredMetric(m.id)}
                  onMouseLeave={() => setHoveredMetric(null)}
                >
                  <title>{`${currentCompanyName} ${m.name}: ${m.formatRaw(raw)}`}</title>
                </circle>
              );
            })}

            {visibleCompetitors.map((comp) => {
              const pts = buildPolygonPoints(comp.inputs, comp.analysis);
              const compDisplayName = getCompanyDisplayName(comp.name, comp.ticker, comp.filingUrl);
              return (
                <g key={comp.id}>
                  <polygon
                    points={pts}
                    fill={`${comp.color}33`}
                    stroke={comp.color}
                    strokeWidth="2"
                    strokeDasharray={comp.id === competitors[0]?.id ? 'none' : '4,2'}
                    className="transition-all duration-500"
                  />
                  {activeMetrics.map((m, i) => {
                    const raw = m.extractRaw(comp.inputs, comp.analysis);
                    const norm = m.normalize(raw);
                    const { x, y } = getCoordinates(norm, i);
                    return (
                      <circle
                        key={`comp-dot-${comp.id}-${m.id}`}
                        cx={x}
                        cy={y}
                        r="3.5"
                        fill="#0b0b0e"
                        stroke={comp.color}
                        strokeWidth="2"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredMetric(m.id)}
                        onMouseLeave={() => setHoveredMetric(null)}
                      >
                        <title>{`${compDisplayName} ${m.name}: ${m.formatRaw(raw)}`}</title>
                      </circle>
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {/* Clean Radar Series Legend */}
          <div className="w-full flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-3 mt-1 border-t border-white/[0.06] text-xs">
            <div className="inline-flex items-center gap-2 text-[#f5f5f7] min-w-0 max-w-[240px]">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" aria-hidden="true" />
              <span className="truncate font-medium" title={currentCompanyName}>
                {currentCompanyName}
              </span>
            </div>
            {visibleCompetitors.map((comp) => {
              const compDisplayName = getCompanyDisplayName(comp.name, comp.ticker, comp.filingUrl);
              return (
                <div
                  key={`legend-${comp.id}`}
                  className="inline-flex items-center gap-2 text-[#d4d4d8] min-w-0 max-w-[240px]"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: comp.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium" title={compDisplayName}>
                    {compDisplayName}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Clean Hairline Advantage List (No nested cards-in-cards, zero overlap) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-display font-semibold text-[#f5f5f7] inline-flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Head-to-Head Breakdown</span>
            </h4>
            <span className="text-xs text-[#71717a] font-mono tabular-nums">
              {activeMetrics.length} axes
            </span>
          </div>

          <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.07] max-h-[420px] overflow-y-auto">
            {activeMetrics.map((metric) => {
              const curVal = metric.extractRaw(currentInputs, currentAnalysis);
              const primaryComp = visibleCompetitors[0];
              const primaryCompName = primaryComp
                ? getCompanyDisplayName(primaryComp.name, primaryComp.ticker, primaryComp.filingUrl)
                : '';
              const compVal = primaryComp
                ? metric.extractRaw(primaryComp.inputs, primaryComp.analysis)
                : null;
              const isCurWinner =
                compVal !== null
                  ? metric.higherIsBetter
                    ? curVal >= compVal
                    : curVal <= compVal
                  : true;
              const spread = compVal !== null ? curVal - compVal : null;
              const isHovered = hoveredMetric === metric.id;
              const winnerName = isCurWinner ? currentCompanyName : primaryCompName;

              return (
                <div
                  key={metric.id}
                  onMouseEnter={() => setHoveredMetric(metric.id)}
                  onMouseLeave={() => setHoveredMetric(null)}
                  className={`py-3 px-2 transition-colors ${
                    isHovered ? 'bg-white/[0.03]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-xs mb-2">
                    <span className="font-medium text-[#f5f5f7] truncate min-w-0">
                      {metric.name}
                    </span>
                    {compVal !== null && (
                      <span
                        title={`${winnerName} leads`}
                        className={`text-xs font-medium shrink-0 max-w-[170px] truncate ${
                          isCurWinner ? 'text-emerald-400' : 'text-violet-400'
                        }`}
                      >
                        {winnerName} leads
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" aria-hidden="true" />
                        <span className="text-[#a1a1aa] truncate" title={currentCompanyName}>
                          {currentCompanyName}
                        </span>
                      </div>
                      <span className="text-[#f5f5f7] font-mono tabular-nums font-semibold shrink-0">
                        {metric.formatRaw(curVal)}
                      </span>
                    </div>

                    {primaryComp && (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: primaryComp.color }}
                            aria-hidden="true"
                          />
                          <span className="text-[#a1a1aa] truncate" title={primaryCompName}>
                            {primaryCompName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                          <span className="text-[#f5f5f7] font-semibold">
                            {metric.formatRaw(compVal!)}
                          </span>
                          {spread !== null && (
                            <span
                              className={`text-[11px] ${
                                spread >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              ({spread >= 0 ? `+${metric.formatRaw(spread)}` : metric.formatRaw(spread)})
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Complete Metric Comparison Table */}
      <div className="pt-5 border-t border-white/[0.07] space-y-3">
        <div className="flex items-center justify-between text-xs">
          <h4 className="font-display font-semibold text-sm text-[#f5f5f7] inline-flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-blue-400" />
            <span>Complete Metric Comparison Matrix</span>
          </h4>
          <span className="text-[#a1a1aa]">Audited Form 10-K Statements</span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0b0b0e]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#131317] text-[#a1a1aa] border-b border-white/[0.08] text-[11px] font-medium">
              <tr>
                <th className="py-2.5 px-4">Financial Metric</th>
                <th
                  className="py-2.5 px-4 text-right text-blue-400 font-semibold max-w-[200px] truncate"
                  title={currentCompanyName}
                >
                  {currentCompanyName}
                </th>
                {competitors.map((comp) => {
                  const compDisplayName = getCompanyDisplayName(comp.name, comp.ticker, comp.filingUrl);
                  return (
                    <th
                      key={comp.id}
                      className="py-2.5 px-4 text-right font-semibold max-w-[200px] truncate"
                      style={{ color: comp.color }}
                      title={compDisplayName}
                    >
                      {compDisplayName}
                    </th>
                  );
                })}
                <th className="py-2.5 px-4 text-right">Leader</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {METRIC_DEFINITIONS.map((m) => {
                const curVal = m.extractRaw(currentInputs, currentAnalysis);
                let bestEntityName = currentCompanyName;
                let bestScore = m.normalize(curVal);

                competitors.forEach((c) => {
                  if (c.visible) {
                    const cVal = m.extractRaw(c.inputs, c.analysis);
                    const cScore = m.normalize(cVal);
                    if (cScore > bestScore) {
                      bestScore = cScore;
                      bestEntityName = getCompanyDisplayName(c.name, c.ticker, c.filingUrl);
                    }
                  }
                });

                return (
                  <tr key={m.id} className="hover:bg-white/[0.02] transition-colors h-10">
                    <td className="py-2 px-4">
                      <span className="font-medium text-[#f5f5f7]">{m.name}</span>
                      <span className="text-[#71717a] ml-2 capitalize">· {m.category}</span>
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold text-[#f5f5f7]">
                      {m.formatRaw(curVal)}
                    </td>
                    {competitors.map((c) => {
                      const cVal = m.extractRaw(c.inputs, c.analysis);
                      return (
                        <td key={c.id} className="py-2 px-4 text-right font-mono tabular-nums text-[#d4d4d8]">
                          {m.formatRaw(cVal)}
                        </td>
                      );
                    })}
                    <td
                      className="py-2 px-4 text-right font-semibold text-emerald-400 max-w-[200px] truncate"
                      title={bestEntityName}
                    >
                      {bestEntityName}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
