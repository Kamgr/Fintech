import React, { useState, useMemo } from 'react';
import {
  Radar,
  Sparkles,
  ExternalLink,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Loader2,
  Building2,
  Trophy,
  BarChart2,
  HelpCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { FinancialInputs, FullAnalysisResults, CompetitorProfile } from '../types/finance';
import { runFullFinancialAnalysis, formatCurrency } from '../utils/calculator';
import { SAMPLE_COMPANIES } from '../data/sampleCompanies';

interface CompetitorRadarChartProps {
  currentInputs: FinancialInputs;
  currentAnalysis: FullAnalysisResults;
  onAskAgentAboutCompetitor?: (prompt: string) => void;
}

// Distinct high-contrast palette for multi-company radar chart
const PALETTE = [
  { stroke: '#06b6d4', fill: 'rgba(6, 182, 212, 0.28)', dot: '#22d3ee', name: 'Cyan' },     // Current Company
  { stroke: '#a855f7', fill: 'rgba(168, 85, 247, 0.28)', dot: '#c084fc', name: 'Purple' },   // Competitor 1
  { stroke: '#f59e0b', fill: 'rgba(245, 158, 11, 0.28)', dot: '#fbbf24', name: 'Amber' },    // Competitor 2
  { stroke: '#10b981', fill: 'rgba(16, 185, 129, 0.28)', dot: '#34d399', name: 'Emerald' },  // Competitor 3
  { stroke: '#f43f5e', fill: 'rgba(244, 63, 94, 0.28)', dot: '#fb7185', name: 'Rose' },     // Competitor 4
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
  normalize: (raw: number) => number; // 0 to 100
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

export const CompetitorRadarChart: React.FC<CompetitorRadarChartProps> = ({
  currentInputs,
  currentAnalysis,
  onAskAgentAboutCompetitor,
}) => {
  // Input state for competitor SEC Link or ticker
  const [competitorInput, setCompetitorInput] = useState<string>('');
  const [isLoadingCompetitor, setIsLoadingCompetitor] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Category filter for radar axes
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'liquidity' | 'profitability' | 'solvency'>('all');

  // Interactive hover point
  const [hoveredMetric, setHoveredMetric] = useState<string | null>(null);

  // List of submitted competitors
  const [competitors, setCompetitors] = useState<CompetitorProfile[]>(() => {
    // Provide a sensible default competitor based on active company
    const currentTicker = currentInputs.ticker?.toUpperCase() || 'F';
    let defaultCompKey = 'GM';
    if (currentTicker === 'COST') defaultCompKey = 'WMT';
    else if (currentTicker === 'TSLA') defaultCompKey = 'GM';
    else if (currentTicker === 'AAPL') defaultCompKey = 'MSFT';
    else if (currentTicker === 'MSFT') defaultCompKey = 'GOOGL';
    else if (currentTicker === 'F') defaultCompKey = 'GM';
    else defaultCompKey = 'GM';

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

  // Recommended peer suggestions based on currently loaded active company
  const peerSuggestions = useMemo(() => {
    const cur = currentInputs.ticker?.toUpperCase() || 'F';
    switch (cur) {
      case 'COST':
        return [
          { ticker: 'WMT', label: 'Walmart Inc. (WMT)', url: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0000104169/000010416924000033/wmt-20240131.htm' },
          { ticker: 'TGT', label: 'Target Corp. (TGT)', url: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0000027419/000002741924000014/tgt-20240203.htm' },
        ];
      case 'F':
        return [
          { ticker: 'GM', label: 'General Motors (GM)', url: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0001467858/000146785825000021/gm-20241231.htm' },
          { ticker: 'TSLA', label: 'Tesla, Inc. (TSLA)', url: 'https://www.sec.gov/edgar/data/1318605/000162828025003054/tsla-20241231.htm' },
        ];
      case 'TSLA':
        return [
          { ticker: 'GM', label: 'General Motors (GM)', url: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0001467858/000146785825000021/gm-20241231.htm' },
          { ticker: 'F', label: 'Ford Motor Co. (F)', url: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0000037996/000003799626000015/f-20251231.htm' },
        ];
      case 'AAPL':
        return [
          { ticker: 'MSFT', label: 'Microsoft (MSFT)', url: 'https://www.sec.gov/edgar/data/789019/000078901924000067/msft-20240630.htm' },
          { ticker: 'GOOGL', label: 'Alphabet / Google (GOOGL)', url: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0001652044/000165204425000019/goog-20241231.htm' },
        ];
      case 'MSFT':
        return [
          { ticker: 'AAPL', label: 'Apple Inc. (AAPL)', url: 'https://www.sec.gov/edgar/data/320193/000032019324000106/aapl-20240928.htm' },
          { ticker: 'GOOGL', label: 'Alphabet / Google (GOOGL)', url: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0001652044/000165204425000019/goog-20241231.htm' },
        ];
      default:
        return [
          { ticker: 'GM', label: 'General Motors (GM)', url: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0001467858/000146785825000021/gm-20241231.htm' },
          { ticker: 'COST', label: 'Costco (COST)', url: 'https://www.sec.gov/edgar/data/909832/000090983224000045/cost-20240901.htm' },
        ];
    }
  }, [currentInputs.ticker]);

  // Filtered metrics list for radar axes
  const activeMetrics = useMemo(() => {
    if (selectedCategory === 'all') return METRIC_DEFINITIONS;
    return METRIC_DEFINITIONS.filter((m) => m.category === selectedCategory);
  }, [selectedCategory]);

  // Add a competitor via SEC URL or Ticker
  const handleAddCompetitor = async (inputStr?: string) => {
    const rawTarget = (inputStr || competitorInput).trim();
    if (!rawTarget) return;

    setIsLoadingCompetitor(true);
    setErrorMessage(null);

    try {
      // 1. Direct check in preset data first for immediate speed
      const cleanUpper = rawTarget.toUpperCase();
      if (SAMPLE_COMPANIES[cleanUpper]) {
        const comp = SAMPLE_COMPANIES[cleanUpper];
        addCompetitorToState(comp);
        setCompetitorInput('');
        return;
      }

      // 2. Fetch via SEC EDGAR API endpoint
      const res = await fetch('/api/sec/fetch-filing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawTarget, ticker: rawTarget }),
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
    const nextColorIdx = (competitors.length + 1) % PALETTE.length;
    const newComp: CompetitorProfile = {
      id: `${inputs.ticker}-${Date.now()}`,
      name: inputs.companyName,
      ticker: inputs.ticker || 'COMP',
      filingUrl: inputs.filingUrl,
      year: inputs.year,
      inputs,
      analysis: runFullFinancialAnalysis(inputs),
      color: PALETTE[nextColorIdx].stroke,
      visible: true,
    };

    setCompetitors((prev) => {
      // Avoid duplicate tickers
      const filtered = prev.filter((p) => p.ticker !== inputs.ticker);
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

  // ------------------- RADAR GEOMETRY CALCULATIONS ------------------- //
  const radarRadius = 140;
  const centerX = 200;
  const centerY = 190;
  const totalAxes = activeMetrics.length;

  // Concentric polygon grid levels: 25%, 50%, 75%, 100%
  const gridLevels = [0.25, 0.5, 0.75, 1.0];

  const getAxisAngle = (index: number) => {
    return (2 * Math.PI * index) / totalAxes - Math.PI / 2;
  };

  const getCoordinates = (valueNormalized: number, index: number) => {
    const angle = getAxisAngle(index);
    const r = (Math.max(5, Math.min(100, valueNormalized)) / 100) * radarRadius;
    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);
    return { x, y };
  };

  // Polygon points for a company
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

  // Active visible entities to compare
  const currentCompanyEntity = {
    id: 'current-company',
    name: currentInputs.companyName,
    ticker: currentInputs.ticker,
    year: currentInputs.year,
    inputs: currentInputs,
    analysis: currentAnalysis,
    color: PALETTE[0].stroke,
    fill: PALETTE[0].fill,
    visible: true,
  };

  const visibleCompetitors = competitors.filter((c) => c.visible);

  const handleAskAgentComparison = () => {
    if (!onAskAgentAboutCompetitor) return;
    const compNames = competitors.map((c) => `${c.name} (${c.ticker})`).join(', ');
    const prompt = `Gemini AI Advisor: Conduct a rigorous head-to-head moat and financial statement comparison between ${currentInputs.companyName} (${currentInputs.ticker}) and its peer(s) ${compNames}. Based on the radar chart ratios (Liquidity, Margins, Solvency, ROE), who has the stronger balance sheet and higher investability score?`;
    onAskAgentAboutCompetitor(prompt);
  };

  return (
    <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-7 shadow-2xl space-y-7">
      
      {/* Header & Feature Tag */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shrink-0 ring-1 ring-white/10">
            <Radar className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-semibold uppercase tracking-wider font-mono">
                Competitor Industry Benchmark
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 font-medium">
                Multi-Axis Radar Comparison
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {currentInputs.ticker} vs Industry Competitors Radar Chart
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Paste any competitor's official SEC Form 10-K URL to compare live ratios head-to-head.
            </p>
          </div>
        </div>

        {/* Ask Investability Agent Button */}
        {competitors.length > 0 && onAskAgentAboutCompetitor && (
          <button
            onClick={handleAskAgentComparison}
            className="px-4 py-2.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/60 transition-all cursor-pointer ring-1 ring-white/10 shrink-0"
          >
            <Sparkles className="w-4 h-4 text-cyan-200" />
            <span>Ask Gemini AI Advisor to Evaluate Moat 💬</span>
          </button>
        )}
      </div>

      {/* SEC 10-K Link Input for Competitor */}
      <div className="rounded-2xl bg-slate-950/80 border border-indigo-950/70 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <label className="font-bold text-slate-200 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-cyan-400" />
            <span>Enter Competitor SEC Form 10-K URL or Ticker:</span>
          </label>
          <span className="text-[11px] text-slate-400 font-mono">
            Supported: SEC EDGAR URLs (sec.gov/...), CIK numbers, or Ticker (e.g., GM, WMT, TGT)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={competitorInput}
            onChange={(e) => setCompetitorInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddCompetitor();
            }}
            placeholder="e.g. https://www.sec.gov/ix?doc=/Archives/edgar/data/0001467858/.../gm-20241231.htm or GM"
            className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono"
          />
          <button
            onClick={() => handleAddCompetitor()}
            disabled={!competitorInput.trim() || isLoadingCompetitor}
            className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-950 cursor-pointer shrink-0"
          >
            {isLoadingCompetitor ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Reading 10-K...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Add Competitor to Radar</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Industry Suggestions */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          <span className="text-slate-500 text-[11px] font-semibold mr-1">
            Suggested Peers for {currentInputs.ticker}:
          </span>
          {peerSuggestions.map((peer) => {
            const isAlreadyAdded = competitors.some((c) => c.ticker === peer.ticker);
            return (
              <button
                key={peer.ticker}
                onClick={() => handleAddCompetitor(peer.ticker)}
                disabled={isAlreadyAdded || isLoadingCompetitor}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all flex items-center gap-1.5 cursor-pointer ${
                  isAlreadyAdded
                    ? 'bg-slate-900 text-slate-500 border-slate-800 opacity-60 cursor-default'
                    : 'bg-indigo-950/60 hover:bg-indigo-900/80 text-cyan-300 border-indigo-800/80 hover:border-cyan-500/50'
                }`}
              >
                {isAlreadyAdded ? <Check className="w-3 h-3 text-emerald-400" /> : <Plus className="w-3 h-3 text-cyan-400" />}
                <span>{peer.label}</span>
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-900/60 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Previously Submitted Competitors Management Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
            Companies Compared on Radar:
          </span>

          {/* Current Active Company Pill */}
          <div className="px-3 py-1.5 rounded-xl bg-cyan-950/50 border border-cyan-500/40 text-cyan-300 font-semibold flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50"></span>
            <span>{currentInputs.companyName} ({currentInputs.ticker})</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-200 font-mono">
              Base Active 10-K
            </span>
          </div>

          {/* Submitted Competitor Pills */}
          {competitors.map((comp) => (
            <div
              key={comp.id}
              className={`px-3 py-1.5 rounded-xl border transition-all flex items-center gap-2 ${
                comp.visible
                  ? 'bg-slate-900 border-slate-700 text-slate-200'
                  : 'bg-slate-950/60 border-slate-800 text-slate-500'
              }`}
            >
              <button
                onClick={() => toggleCompetitorVisibility(comp.id)}
                className="w-2.5 h-2.5 rounded-full transition-transform hover:scale-125 cursor-pointer"
                style={{ backgroundColor: comp.color }}
                title={comp.visible ? 'Hide from radar' : 'Show on radar'}
              />
              <span className="font-semibold">{comp.name} ({comp.ticker})</span>

              <button
                onClick={() => toggleCompetitorVisibility(comp.id)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                title={comp.visible ? 'Hide' : 'Show'}
              >
                {comp.visible ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={() => removeCompetitor(comp.id)}
                className="text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                title="Remove competitor"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {competitors.length === 0 && (
            <span className="text-xs text-slate-500 italic">
              No competitors added yet. Use the SEC link bar above or click one of the suggested peers!
            </span>
          )}
        </div>

        {/* Radar Axis Category Filter */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {[
            { id: 'all', label: 'All 10 Ratios' },
            { id: 'liquidity', label: 'Liquidity' },
            { id: 'profitability', label: 'Profitability' },
            { id: 'solvency', label: 'Solvency' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Radar Layout: Left = SVG Radar Chart, Right = Key Ratios & Delta Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        
        {/* Left: Interactive SVG Radar Chart (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center p-4 bg-slate-950/60 rounded-3xl border border-slate-800/80 relative">
          
          <div className="w-full flex items-center justify-between text-xs text-slate-400 mb-2 px-2">
            <span className="flex items-center gap-1.5 font-bold text-slate-300">
              <Radar className="w-4 h-4 text-cyan-400" />
              <span>Multi-Axis Competitor Spider Web</span>
            </span>
            <span className="text-[11px] font-mono text-cyan-400">
              Outer Ring = 100% Industry Benchmark
            </span>
          </div>

          <svg
            viewBox="0 0 400 380"
            className="w-full max-w-[420px] h-auto overflow-visible select-none drop-shadow-2xl"
          >
            {/* Concentric Spider Web Grid Polygons */}
            {gridLevels.map((lvl, idx) => {
              const pts = activeMetrics
                .map((_, i) => {
                  const angle = getAxisAngle(i);
                  const r = lvl * radarRadius;
                  const x = centerX + r * Math.cos(angle);
                  const y = centerY + r * Math.sin(angle);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');

              return (
                <g key={idx}>
                  <polygon
                    points={pts}
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth={idx === gridLevels.length - 1 ? 1.5 : 1}
                    strokeDasharray={idx === gridLevels.length - 1 ? 'none' : '3,3'}
                  />
                  <text
                    x={centerX + 6}
                    y={centerY - lvl * radarRadius + 10}
                    fill="#64748b"
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {(lvl * 100).toFixed(0)}%
                  </text>
                </g>
              );
            })}

            {/* Radial Spokes from Center to each Axis */}
            {activeMetrics.map((m, i) => {
              const angle = getAxisAngle(i);
              const xEnd = centerX + radarRadius * Math.cos(angle);
              const yEnd = centerY + radarRadius * Math.sin(angle);

              // Label Position slightly outside radius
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
                    stroke={isHovered ? '#38bdf8' : '#334155'}
                    strokeWidth={isHovered ? 1.8 : 1}
                  />

                  {/* Axis Label */}
                  <text
                    x={xLabel}
                    y={yLabel}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isHovered ? '#38bdf8' : '#94a3b8'}
                    fontSize="9.5"
                    fontWeight={isHovered ? 'bold' : '600'}
                    className="cursor-pointer transition-colors"
                    onMouseEnter={() => setHoveredMetric(m.id)}
                    onMouseLeave={() => setHoveredMetric(null)}
                  >
                    {m.shortName}
                  </text>
                </g>
              );
            })}

            {/* 1. Base Active Company Polygon (Cyan) */}
            <polygon
              points={buildPolygonPoints(currentCompanyEntity.inputs, currentCompanyEntity.analysis)}
              fill={PALETTE[0].fill}
              stroke={PALETTE[0].stroke}
              strokeWidth="2.5"
              className="transition-all duration-500 drop-shadow-md"
            />

            {/* Base Company Data Nodes */}
            {activeMetrics.map((m, i) => {
              const raw = m.extractRaw(currentCompanyEntity.inputs, currentCompanyEntity.analysis);
              const norm = m.normalize(raw);
              const { x, y } = getCoordinates(norm, i);
              return (
                <circle
                  key={`cur-dot-${m.id}`}
                  cx={x}
                  cy={y}
                  r="3.5"
                  fill="#0b0f17"
                  stroke={PALETTE[0].stroke}
                  strokeWidth="2"
                  className="hover:scale-150 transition-transform cursor-pointer"
                  onMouseEnter={() => setHoveredMetric(m.id)}
                  onMouseLeave={() => setHoveredMetric(null)}
                >
                  <title>{`${currentInputs.ticker} ${m.name}: ${m.formatRaw(raw)}`}</title>
                </circle>
              );
            })}

            {/* 2. Visible Competitors Polygons */}
            {visibleCompetitors.map((comp) => {
              const pts = buildPolygonPoints(comp.inputs, comp.analysis);
              return (
                <g key={comp.id}>
                  <polygon
                    points={pts}
                    fill={comp.color.replace(')', ', 0.22)').replace('rgb', 'rgba')}
                    stroke={comp.color}
                    strokeWidth="2.2"
                    strokeDasharray={comp.id === competitors[0]?.id ? 'none' : '4,2'}
                    className="transition-all duration-500 drop-shadow-md"
                  />
                  {/* Data Nodes */}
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
                        fill="#0b0f17"
                        stroke={comp.color}
                        strokeWidth="2"
                        className="hover:scale-150 transition-transform cursor-pointer"
                        onMouseEnter={() => setHoveredMetric(m.id)}
                        onMouseLeave={() => setHoveredMetric(null)}
                      >
                        <title>{`${comp.ticker} ${m.name}: ${m.formatRaw(raw)}`}</title>
                      </circle>
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {/* Radar Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-cyan-400">
              <span className="w-3 h-3 rounded-full bg-cyan-400"></span>
              <span>{currentInputs.companyName} ({currentInputs.ticker})</span>
            </div>
            {visibleCompetitors.map((comp) => (
              <div
                key={comp.id}
                className="flex items-center gap-1.5 font-bold"
                style={{ color: comp.color }}
              >
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: comp.color }}></span>
                <span>{comp.name} ({comp.ticker})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Focused Ratio Breakdown & Head-to-Head Winner Badges (5 cols) */}
        <div className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Head-to-Head Advantage Breakdown</span>
            </h4>
            <span className="text-[11px] text-slate-400 font-mono">
              {activeMetrics.length} Active Dimensions
            </span>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {activeMetrics.map((metric) => {
              const curVal = metric.extractRaw(currentInputs, currentAnalysis);

              // Compare with the primary visible competitor if available
              const primaryComp = visibleCompetitors[0];
              const compVal = primaryComp ? metric.extractRaw(primaryComp.inputs, primaryComp.analysis) : null;

              const isCurWinner = compVal !== null ? (metric.higherIsBetter ? curVal >= compVal : curVal <= compVal) : true;
              const isCompWinner = compVal !== null && !isCurWinner;

              const spread = compVal !== null ? curVal - compVal : null;

              const isHovered = hoveredMetric === metric.id;

              return (
                <div
                  key={metric.id}
                  onMouseEnter={() => setHoveredMetric(metric.id)}
                  onMouseLeave={() => setHoveredMetric(null)}
                  className={`p-3 rounded-xl border transition-all ${
                    isHovered
                      ? 'bg-slate-800/90 border-cyan-500/60 ring-1 ring-cyan-500/30'
                      : 'bg-slate-950/70 border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-200">{metric.name}</span>
                    {compVal !== null && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                          isCurWinner
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                        }`}
                      >
                        {isCurWinner ? `${currentInputs.ticker} Leader 🏆` : `${primaryComp.ticker} Advantage`}
                      </span>
                    )}
                  </div>

                  {/* Side by side values */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="bg-slate-900/90 p-2 rounded-lg border border-cyan-900/40">
                      <span className="text-[10px] text-cyan-400 font-bold block">{currentInputs.ticker}</span>
                      <span className="text-sm font-black text-white">{metric.formatRaw(curVal)}</span>
                    </div>

                    {primaryComp ? (
                      <div className="bg-slate-900/90 p-2 rounded-lg border border-purple-900/40">
                        <span className="text-[10px] text-purple-400 font-bold block">{primaryComp.ticker}</span>
                        <span className="text-sm font-black text-white">{metric.formatRaw(compVal!)}</span>
                      </div>
                    ) : (
                      <div className="bg-slate-900/40 p-2 rounded-lg border border-slate-800 text-slate-500 text-[11px] flex items-center justify-center">
                        Add competitor above
                      </div>
                    )}
                  </div>

                  {spread !== null && (
                    <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between px-1">
                      <span>Spread ({currentInputs.ticker} vs {primaryComp?.ticker}):</span>
                      <span className={`font-mono font-bold ${spread >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {spread >= 0 ? `+${metric.formatRaw(spread)}` : metric.formatRaw(spread)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>

      </div>

      {/* Comprehensive Side-by-Side Competitor Comparison Table */}
      <div className="pt-5 border-t border-slate-800 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <h4 className="font-bold text-white flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-cyan-400" />
            <span>Complete Metric Comparison Matrix</span>
          </h4>
          <span className="text-[11px] text-slate-400">
            Comparing Form 10-K Audited Financial Statements
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 font-mono text-[11px] uppercase tracking-wider">
              <tr>
                <th className="p-3">Financial Metric</th>
                <th className="p-3 text-cyan-400 font-bold">{currentInputs.companyName} ({currentInputs.ticker})</th>
                {competitors.map((comp) => (
                  <th key={comp.id} className="p-3" style={{ color: comp.color }}>
                    {comp.name} ({comp.ticker})
                  </th>
                ))}
                <th className="p-3 text-right">Industry Winner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {METRIC_DEFINITIONS.map((m) => {
                const curVal = m.extractRaw(currentInputs, currentAnalysis);

                // Find highest scoring company among all visible
                let bestEntityName = currentInputs.ticker;
                let bestScore = m.normalize(curVal);

                competitors.forEach((c) => {
                  if (c.visible) {
                    const cVal = m.extractRaw(c.inputs, c.analysis);
                    const cScore = m.normalize(cVal);
                    if (cScore > bestScore) {
                      bestScore = cScore;
                      bestEntityName = c.ticker;
                    }
                  }
                });

                return (
                  <tr key={m.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="p-3 font-medium text-slate-300">
                      <div>{m.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono uppercase">{m.category}</div>
                    </td>
                    <td className="p-3 font-mono font-bold text-white bg-cyan-950/10">
                      {m.formatRaw(curVal)}
                    </td>
                    {competitors.map((c) => {
                      const cVal = m.extractRaw(c.inputs, c.analysis);
                      return (
                        <td key={c.id} className="p-3 font-mono text-slate-200">
                          {m.formatRaw(cVal)}
                        </td>
                      );
                    })}
                    <td className="p-3 text-right font-mono font-bold">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        {bestEntityName}
                      </span>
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
