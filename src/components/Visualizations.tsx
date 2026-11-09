import React from 'react';
import { FullAnalysisResults, FinancialInputs } from '../types/finance';
import { formatCurrency } from '../utils/calculator';
import { BarChart3, PieChart, TrendingUp, ShieldCheck } from 'lucide-react';
import { CompetitorRadarChart } from './CompetitorRadarChart';

interface VisualizationsProps {
  analysis: FullAnalysisResults;
  inputs: FinancialInputs;
  onAskAgentAboutCompetitor?: (prompt: string) => void;
}

export const Visualizations: React.FC<VisualizationsProps> = ({
  analysis,
  inputs,
  onAskAgentAboutCompetitor,
}) => {
  const { liquidity, efficiency, profitability, solvency } = analysis;

  // 1. Liquidity comparison data
  const ca = inputs.currentAssets;
  const cl = inputs.currentLiabilities;
  const quick = Math.max(0, inputs.currentAssets - inputs.inventory);
  const cash = inputs.cashAndEquivalents;
  const ocf = liquidity.operatingCashFlow;

  const maxLiquidityVal = Math.max(ca, cl, quick, cash, Math.abs(ocf), 1);

  // 2. Profitability waterfall
  const rev = inputs.revenueCurr;
  const gp = inputs.grossProfit;
  const ebit = inputs.operatingIncome;
  const ni = inputs.netIncome;
  const opex = inputs.operatingExpenses;

  // 3. Solvency Capital Structure
  const liabilities = inputs.totalLiabilities;
  const equity = Math.max(0, inputs.shareholdersEquityCurr);
  const totalCapital = liabilities + equity || 1;
  const liabPct = (liabilities / totalCapital) * 100;
  const eqPct = (equity / totalCapital) * 100;

  return (
    <div className="space-y-8">

      {/* NEW: Competitor Industry Benchmark Radar Chart */}
      <CompetitorRadarChart
        currentInputs={inputs}
        currentAnalysis={analysis}
        onAskAgentAboutCompetitor={onAskAgentAboutCompetitor}
      />
      
      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* 1. Liquidity Buffer & Working Capital Chart */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Liquidity & Short-Term Obligations</h3>
                <p className="text-[11px] text-slate-400">Current Assets & Cash vs Current Liabilities</p>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
              CR: {liquidity.currentRatio?.toFixed(2) || 'N/A'}x
            </span>
          </div>

          {/* Bar comparison */}
          <div className="space-y-3 pt-2">
            {[
              { label: 'Current Assets', value: ca, color: 'bg-cyan-500', note: 'All short-term resources' },
              { label: 'Current Liabilities', value: cl, color: 'bg-rose-500', note: 'Obligations due within 12 months' },
              { label: 'Quick Assets (ex-inv)', value: quick, color: 'bg-blue-500', note: 'Liquid assets minus inventory' },
              { label: 'Cash & Equivalents', value: cash, color: 'bg-emerald-500', note: 'Pure cash buffer' },
              { label: 'Operating Cash Flow', value: Math.max(0, ocf), color: 'bg-purple-500', note: 'Cash from operations' },
            ].map((item, idx) => {
              const widthPct = Math.min(100, Math.max(2, (item.value / maxLiquidityVal) * 100));
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">{item.label}</span>
                    <span className="font-mono text-slate-200">{formatCurrency(item.value, inputs.unitMultiplier)}</span>
                  </div>
                  <div className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-700`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 flex justify-between">
                    <span>{item.note}</span>
                    <span className="font-mono">{((item.value / (cl || 1)) * 100).toFixed(0)}% of liabilities</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800 text-[11px] text-slate-300">
            <span className="font-semibold text-cyan-400">Working Capital: </span>
            {formatCurrency(liquidity.workingCapital, inputs.unitMultiplier)} (
            {liquidity.workingCapital >= 0 ? 'Surplus buffer covers obligations' : 'Deficit requires financing/rollover'}
            )
          </div>
        </div>

        {/* 2. Efficiency: Operating Cash Cycle (DSO & DIO) */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Efficiency & Turnover Cycles</h3>
                <p className="text-[11px] text-slate-400">Days Sales Outstanding & Inventory Velocity</p>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
              Score: {efficiency.score}/100
            </span>
          </div>

          {/* Days meter comparison */}
          <div className="space-y-4 pt-2">
            
            {/* DSO Meter */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 font-medium">Days Sales Outstanding (DSO)</span>
                <span className="font-mono font-bold text-white">
                  {efficiency.dso !== null ? `${efficiency.dso.toFixed(1)} Days` : 'N/A'}
                </span>
              </div>
              <div className="w-full bg-slate-800 h-3 rounded-full relative overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    (efficiency.dso || 0) < 30 ? 'bg-emerald-500' : (efficiency.dso || 0) < 60 ? 'bg-blue-500' : 'bg-orange-500'
                  }`}
                  style={{ width: `${Math.min(100, ((efficiency.dso || 0) / 90) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Fast (&lt;30d)</span>
                <span>Normal (30-60d)</span>
                <span>Slow (&gt;60d)</span>
              </div>
            </div>

            {/* DIO Meter */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 font-medium">Days Inventory Outstanding (DIO)</span>
                <span className="font-mono font-bold text-white">
                  {efficiency.dio !== null ? `${efficiency.dio.toFixed(1)} Days` : 'N/A (Asset-Light)'}
                </span>
              </div>
              <div className="w-full bg-slate-800 h-3 rounded-full relative overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    (efficiency.dio || 0) < 40 ? 'bg-emerald-500' : (efficiency.dio || 0) < 90 ? 'bg-blue-500' : 'bg-orange-500'
                  }`}
                  style={{ width: `${Math.min(100, ((efficiency.dio || 0) / 120) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Fast (&lt;40d)</span>
                <span>Normal (40-90d)</span>
                <span>Overstocked (&gt;90d)</span>
              </div>
            </div>

            {/* PPE Turnover */}
            <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-300 block font-medium">PPE Turnover (Asset Utilization)</span>
                <span className="text-[10px] text-slate-400">Revenue generated per dollar of fixed plant/property</span>
              </div>
              <span className="font-mono text-base font-bold text-emerald-400">
                {efficiency.ppet !== null ? `${efficiency.ppet.toFixed(2)}x` : 'N/A'}
              </span>
            </div>

          </div>
        </div>

        {/* 3. Profitability Margin Cascade (Revenue -> Gross -> EBIT -> Net) */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Income Statement Margin Cascade</h3>
                <p className="text-[11px] text-slate-400">Topline Conversion into Operating & Net Profit</p>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-indigo-300">
              Net Margin: {profitability.pm ? (profitability.pm * 100).toFixed(1) + '%' : 'N/A'}
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {[
              { label: 'Revenue / Sales (100%)', val: rev, pct: 100, color: 'bg-indigo-500' },
              { label: `Gross Profit (${profitability.gpm ? (profitability.gpm * 100).toFixed(1) + '%' : ''})`, val: gp, pct: (gp / (rev || 1)) * 100, color: 'bg-cyan-500' },
              { label: `Operating Income EBIT (${profitability.operatingMargin ? (profitability.operatingMargin * 100).toFixed(1) + '%' : ''})`, val: ebit, pct: (ebit / (rev || 1)) * 100, color: 'bg-emerald-500' },
              { label: `Net Income (${profitability.pm ? (profitability.pm * 100).toFixed(1) + '%' : ''})`, val: ni, pct: (ni / (rev || 1)) * 100, color: 'bg-teal-400' },
            ].map((row, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300 font-medium">{row.label}</span>
                  <span className="font-mono text-slate-200">{formatCurrency(row.val, inputs.unitMultiplier)}</span>
                </div>
                <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color} transition-all duration-700`}
                    style={{ width: `${Math.max(1, Math.min(100, row.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div className="bg-slate-950/60 p-2 rounded border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Expense to Sales (ETS)</span>
              <span className="font-mono font-bold text-slate-200">
                {profitability.ets !== null ? `${profitability.ets.toFixed(1)}%` : 'N/A'}
              </span>
            </div>
            <div className="bg-slate-950/60 p-2 rounded border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Return on Assets (ROA)</span>
              <span className="font-mono font-bold text-slate-200">
                {profitability.roa !== null ? `${(profitability.roa * 100).toFixed(1)}%` : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Solvency & Capital Structure */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <PieChart className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Capital Structure & Leverage</h3>
                <p className="text-[11px] text-slate-400">Total Liabilities vs Shareholders' Equity</p>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-amber-300">
              D/E: {solvency.de?.toFixed(2) || 'N/A'}x
            </span>
          </div>

          {/* Segmented bar for capital structure */}
          <div className="space-y-2 pt-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-rose-400">Liabilities: {liabPct.toFixed(1)}%</span>
              <span className="text-emerald-400">Equity: {eqPct.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-slate-800 h-4 rounded-full overflow-hidden flex">
              <div
                className="bg-rose-500 h-full transition-all duration-700"
                style={{ width: `${liabPct}%` }}
                title={`Liabilities: ${formatCurrency(liabilities, inputs.unitMultiplier)}`}
              />
              <div
                className="bg-emerald-500 h-full transition-all duration-700"
                style={{ width: `${eqPct}%` }}
                title={`Equity: ${formatCurrency(equity, inputs.unitMultiplier)}`}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>{formatCurrency(liabilities, inputs.unitMultiplier)}</span>
              <span>{formatCurrency(equity, inputs.unitMultiplier)}</span>
            </div>
          </div>

          {/* Times Interest Earned Gauge */}
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                Times Interest Earned (Coverage Buffer)
              </span>
              <span className="font-mono font-bold text-white">
                {solvency.tie !== null ? `${solvency.tie.toFixed(2)}x EBIT / Int` : 'Minimal Debt'}
              </span>
            </div>
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  (solvency.tie || 0) > 5 ? 'bg-emerald-500' : (solvency.tie || 0) > 2 ? 'bg-blue-500' : 'bg-rose-500'
                }`}
                style={{ width: `${Math.min(100, ((solvency.tie || 0) / 8) * 100)}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400">
              {solvency.metrics.find((m) => m.id === 'tie')?.interpretation}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
