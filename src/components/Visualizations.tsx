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

  const ca = inputs.currentAssets;
  const cl = inputs.currentLiabilities;
  const quick = Math.max(0, inputs.currentAssets - inputs.inventory);
  const cash = inputs.cashAndEquivalents;
  const ocf = liquidity.operatingCashFlow;

  const maxLiquidityVal = Math.max(ca, cl, quick, cash, Math.abs(ocf), 1);

  const rev = inputs.revenueCurr;
  const gp = inputs.grossProfit;
  const ebit = inputs.operatingIncome;
  const ni = inputs.netIncome;

  const liabilities = inputs.totalLiabilities;
  const equity = Math.max(0, inputs.shareholdersEquityCurr);
  const totalCapital = liabilities + equity || 1;
  const liabPct = (liabilities / totalCapital) * 100;
  const eqPct = (equity / totalCapital) * 100;

  return (
    <div className="space-y-8">
      {/* Competitor Industry Benchmark Radar Chart */}
      <CompetitorRadarChart
        currentInputs={inputs}
        currentAnalysis={analysis}
        onAskAgentAboutCompetitor={onAskAgentAboutCompetitor}
      />

      {/* Visualizations 2x2 Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Liquidity Buffer & Working Capital Chart */}
        <div className="rounded-2xl bg-[#131317] border border-white/[0.08] p-6 space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4 text-blue-400 shrink-0" />
                <div>
                  <h3 className="text-sm font-display font-semibold text-[#f5f5f7]">
                    Liquidity & Short-Term Obligations
                  </h3>
                  <p className="text-xs text-[#a1a1aa]">
                    Current assets & cash relative to 12-month liabilities
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-blue-400 shrink-0">
                CR {liquidity.currentRatio?.toFixed(2) || 'N/A'}x
              </span>
            </div>

            <div className="space-y-3.5 pt-4">
              {[
                { label: 'Current Assets', value: ca, color: 'bg-blue-500', note: 'Short-term resources' },
                { label: 'Current Liabilities', value: cl, color: 'bg-rose-500', note: 'Due within 12 months' },
                { label: 'Quick Assets (ex-inv)', value: quick, color: 'bg-violet-500', note: 'Liquid minus inventory' },
                { label: 'Cash & Equivalents', value: cash, color: 'bg-emerald-500', note: 'Immediate cash buffer' },
                { label: 'Operating Cash Flow', value: Math.max(0, ocf), color: 'bg-amber-500', note: 'Annual cash generation' },
              ].map((item, idx) => {
                const widthPct = Math.min(100, Math.max(2, (item.value / maxLiquidityVal) * 100));
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#d4d4d8] font-medium">{item.label}</span>
                      <span className="font-mono tabular-nums text-[#f5f5f7]">
                        {formatCurrency(item.value, inputs.unitMultiplier)}
                      </span>
                    </div>
                    <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color} transition-all duration-500`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-[#71717a] flex justify-between">
                      <span>{item.note}</span>
                      <span className="font-mono tabular-nums">
                        {((item.value / (cl || 1)) * 100).toFixed(0)}% of CL
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06] text-xs text-[#a1a1aa]">
            <span className="font-semibold text-[#f5f5f7]">Working Capital: </span>
            <span className="font-mono tabular-nums text-[#f5f5f7]">
              {formatCurrency(liquidity.workingCapital, inputs.unitMultiplier)}
            </span>
            {' · '}
            {liquidity.workingCapital >= 0
              ? 'Surplus buffer covers obligations'
              : 'Negative cash-conversion timing'}
          </div>
        </div>

        {/* 2. Efficiency: Operating Cash Cycle (DSO & DIO) */}
        <div className="rounded-2xl bg-[#131317] border border-white/[0.08] p-6 space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <h3 className="text-sm font-display font-semibold text-[#f5f5f7]">
                    Efficiency & Turnover Cycles
                  </h3>
                  <p className="text-xs text-[#a1a1aa]">
                    Collection speed and inventory holding velocity
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-emerald-400 shrink-0">
                Score {efficiency.score}/100
              </span>
            </div>

            <div className="space-y-5 pt-4">
              {/* DSO Meter */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#d4d4d8] font-medium">Days Sales Outstanding (DSO)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#f5f5f7]">
                    {efficiency.dso !== null ? `${efficiency.dso.toFixed(1)} Days` : 'N/A'}
                  </span>
                </div>
                <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      (efficiency.dso || 0) < 30
                        ? 'bg-emerald-500'
                        : (efficiency.dso || 0) < 60
                        ? 'bg-blue-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(100, ((efficiency.dso || 0) / 90) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-[#71717a]">
                  <span>Fast (&lt;30d)</span>
                  <span>Normal (30–60d)</span>
                  <span>Slow (&gt;60d)</span>
                </div>
              </div>

              {/* DIO Meter */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#d4d4d8] font-medium">Days Inventory Outstanding (DIO)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#f5f5f7]">
                    {efficiency.dio !== null ? `${efficiency.dio.toFixed(1)} Days` : 'N/A (Asset-Light)'}
                  </span>
                </div>
                <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      (efficiency.dio || 0) < 40
                        ? 'bg-emerald-500'
                        : (efficiency.dio || 0) < 90
                        ? 'bg-blue-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(100, ((efficiency.dio || 0) / 120) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-[#71717a]">
                  <span>Fast (&lt;40d)</span>
                  <span>Normal (40–90d)</span>
                  <span>Overstocked (&gt;90d)</span>
                </div>
              </div>
            </div>
          </div>

          {/* PPE Turnover unboxed hairline row */}
          <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
            <div>
              <span className="text-xs text-[#f5f5f7] font-medium block">
                PPE Turnover (Asset Utilization)
              </span>
              <span className="text-[11px] text-[#a1a1aa]">
                Revenue generated per dollar of fixed plant & property
              </span>
            </div>
            <span className="font-mono text-lg font-bold tabular-nums text-emerald-400 shrink-0">
              {efficiency.ppet !== null ? `${efficiency.ppet.toFixed(2)}x` : 'N/A'}
            </span>
          </div>
        </div>

        {/* 3. Profitability Margin Cascade */}
        <div className="rounded-2xl bg-[#131317] border border-white/[0.08] p-6 space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4 text-violet-400 shrink-0" />
                <div>
                  <h3 className="text-sm font-display font-semibold text-[#f5f5f7]">
                    Income Statement Margin Cascade
                  </h3>
                  <p className="text-xs text-[#a1a1aa]">
                    Topline conversion into operating & net profit
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-violet-400 shrink-0">
                Net {profitability.pm ? (profitability.pm * 100).toFixed(1) + '%' : 'N/A'}
              </span>
            </div>

            <div className="space-y-3.5 pt-4">
              {[
                { label: 'Revenue / Sales (100%)', val: rev, pct: 100, color: 'bg-violet-500' },
                {
                  label: `Gross Profit (${profitability.gpm ? (profitability.gpm * 100).toFixed(1) + '%' : 'N/A'})`,
                  val: gp,
                  pct: (gp / (rev || 1)) * 100,
                  color: 'bg-blue-500',
                },
                {
                  label: `Operating EBIT (${profitability.operatingMargin ? (profitability.operatingMargin * 100).toFixed(1) + '%' : 'N/A'})`,
                  val: ebit,
                  pct: (ebit / (rev || 1)) * 100,
                  color: 'bg-emerald-500',
                },
                {
                  label: `Net Income (${profitability.pm ? (profitability.pm * 100).toFixed(1) + '%' : 'N/A'})`,
                  val: ni,
                  pct: (ni / (rev || 1)) * 100,
                  color: 'bg-amber-400',
                },
              ].map((row, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#d4d4d8] font-medium">{row.label}</span>
                    <span className="font-mono tabular-nums text-[#f5f5f7]">
                      {formatCurrency(row.val, inputs.unitMultiplier)}
                    </span>
                  </div>
                  <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color} transition-all duration-500`}
                      style={{ width: `${Math.max(1, Math.min(100, row.pct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.06]">
            <div>
              <span className="text-[11px] text-[#a1a1aa] block">Expense to Sales (ETS)</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#f5f5f7]">
                {profitability.ets !== null ? `${profitability.ets.toFixed(1)}%` : 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#a1a1aa] block">Return on Assets (ROA)</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#f5f5f7]">
                {profitability.roa !== null ? `${(profitability.roa * 100).toFixed(1)}%` : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Solvency & Capital Structure */}
        <div className="rounded-2xl bg-[#131317] border border-white/[0.08] p-6 space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div className="flex items-center gap-2.5">
                <PieChart className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <h3 className="text-sm font-display font-semibold text-[#f5f5f7]">
                    Capital Structure & Leverage
                  </h3>
                  <p className="text-xs text-[#a1a1aa]">
                    Total Liabilities vs Shareholders&apos; Equity
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-amber-400 shrink-0">
                L/E {solvency.de?.toFixed(2) || 'N/A'}x
              </span>
            </div>

            <div className="space-y-2.5 pt-4">
              <div className="flex justify-between text-xs font-medium tabular-nums">
                <span className="text-rose-400">Liabilities {liabPct.toFixed(1)}%</span>
                <span className="text-emerald-400">Equity {eqPct.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-white/[0.06] h-3 rounded-full overflow-hidden flex">
                <div
                  className="bg-rose-500 h-full transition-all duration-500"
                  style={{ width: `${liabPct}%` }}
                  title={`Liabilities: ${formatCurrency(liabilities, inputs.unitMultiplier)}`}
                />
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${eqPct}%` }}
                  title={`Equity: ${formatCurrency(equity, inputs.unitMultiplier)}`}
                />
              </div>
              <div className="flex justify-between text-xs text-[#a1a1aa] font-mono tabular-nums">
                <span>{formatCurrency(liabilities, inputs.unitMultiplier)}</span>
                <span>{formatCurrency(equity, inputs.unitMultiplier)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#d4d4d8] font-medium inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Times Interest Earned (TIE)</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#f5f5f7]">
                {solvency.tie !== null ? `${solvency.tie.toFixed(2)}x` : 'Minimal Debt'}
              </span>
            </div>
            <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  (solvency.tie || 0) > 5
                    ? 'bg-emerald-500'
                    : (solvency.tie || 0) > 2
                    ? 'bg-blue-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${Math.min(100, ((solvency.tie || 0) / 8) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-[#a1a1aa]">
              {solvency.metrics.find((m) => m.id === 'tie')?.interpretation}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
