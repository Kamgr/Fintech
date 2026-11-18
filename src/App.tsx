import React, { useState, useMemo } from 'react';
import { SAMPLE_COMPANIES } from './data/sampleCompanies';
import { runFullFinancialAnalysis } from './utils/calculator';
import { FinancialInputs, RealNewsArticle } from './types/finance';
import { IndustryProfileKey } from './utils/industryBenchmarks';
import { Header } from './components/Header';
import { FilingInputBar } from './components/FilingInputBar';
import { ExecutiveSummary } from './components/ExecutiveSummary';
import { CategoryView } from './components/CategoryView';
import { Visualizations } from './components/Visualizations';
import { InvestmentSafetyAdvisor } from './components/InvestmentSafetyAdvisor';
import { OnTheNewsSection } from './components/OnTheNewsSection';
import { FinancialStatementsDrawer } from './components/FinancialStatementsDrawer';
import { InvestabilityAgentWidget } from './components/InvestabilityAgentWidget';
import { ArrowRight } from 'lucide-react';

export default function App() {
  const [inputs, setInputs] = useState<FinancialInputs>(SAMPLE_COMPANIES['WMT'] || SAMPLE_COMPANIES['F']);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [isDataDrawerOpen, setIsDataDrawerOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [industryOverride, setIndustryOverride] = useState<IndustryProfileKey | undefined>(undefined);

  // Floating Investability Agent Chat Widget state
  const [isAgentOpen, setIsAgentOpen] = useState<boolean>(false);
  const [activeStoryContext, setActiveStoryContext] = useState<RealNewsArticle | null>(null);
  const [agentExternalPrompt, setAgentExternalPrompt] = useState<string | null>(null);

  // Memoized financial analysis using exact deterministic TypeScript formulas and NAICS benchmarks
  const analysis = useMemo(() => {
    return runFullFinancialAnalysis(inputs, industryOverride);
  }, [inputs, industryOverride]);

  const handleLoadInputs = (newInputs: FinancialInputs) => {
    setInputs(newInputs);
    setIndustryOverride(undefined);
  };

  const handleResetInputs = () => {
    const key = inputs.ticker && SAMPLE_COMPANIES[inputs.ticker] ? inputs.ticker : 'F';
    setInputs(SAMPLE_COMPANIES[key] || SAMPLE_COMPANIES['F']);
    setIndustryOverride(undefined);
  };

  const isRatioSubTab =
    activeTab === 'liquidity' ||
    activeTab === 'efficiency' ||
    activeTab === 'profitability' ||
    activeTab === 'solvency';

  return (
    <div className="min-h-screen bg-[#0b0b0e] text-[#f5f5f7] flex flex-col selection:bg-blue-500/30 selection:text-blue-200">
      {/* Top Studio Navigation Bar */}
      <Header
        analysis={analysis}
        inputs={inputs}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Studio Command & Filing Input Bar */}
      <FilingInputBar
        onLoadInputs={handleLoadInputs}
        currentInputs={inputs}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        analysis={analysis}
        onOpenDataDrawer={() => setIsDataDrawerOpen(true)}
      />

      {/* Main Studio Canvas */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-12">
            <ExecutiveSummary
              analysis={analysis}
              inputs={inputs}
              onSelectTab={setActiveTab}
              onOpenDataDrawer={() => setIsDataDrawerOpen(true)}
            />

            <section className="pt-8 border-t border-white/[0.07] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-display font-bold text-[#f5f5f7] tracking-tight">
                    Financial Telemetry & Peer Benchmark
                  </h2>
                  <p className="text-sm text-[#a1a1aa] mt-1">
                    Visual balance sheet breakdown and NAICS-calibrated competitor comparison
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('visualizations')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore full charts</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <Visualizations
                analysis={analysis}
                inputs={inputs}
                onAskAgentAboutCompetitor={(prompt) => {
                  setAgentExternalPrompt(prompt);
                  setIsAgentOpen(true);
                }}
              />
            </section>
          </div>
        )}

        {/* RATIO SUB-DOCK FOR RATIO VIEWS */}
        {isRatioSubTab && (
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
            <div>
              <span className="text-xs text-[#a1a1aa]">Ratio Pillars · {analysis.companyInfo.ticker}</span>
              <h2 className="text-lg font-display font-semibold text-[#f5f5f7] mt-0.5">
                Fundamental Statement Ratios
              </h2>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#131317] border border-white/[0.08] overflow-x-auto no-scrollbar">
              {[
                { id: 'liquidity', label: '01. Liquidity', score: analysis.liquidity.score },
                { id: 'efficiency', label: '02. Efficiency', score: analysis.efficiency.score },
                { id: 'profitability', label: '03. Profitability', score: analysis.profitability.score },
                { id: 'solvency', label: '04. Solvency', score: analysis.solvency.score },
              ].map((item) => {
                const selected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 cursor-pointer ${
                      selected
                        ? 'bg-[#f5f5f7] text-[#0b0b0e] font-semibold'
                        : 'text-[#a1a1aa] hover:text-[#f5f5f7]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className={`font-mono text-[11px] tabular-nums ${selected ? 'text-[#0b0b0e]/70' : 'text-[#71717a]'}`}>
                      {item.score}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: GOOGLE NEWS RESULTS */}
        {(activeTab === 'news' || activeTab === 'on-the-news' || activeTab === 'google-search' || activeTab === 'wsj-news') && (
          <OnTheNewsSection
            inputs={inputs}
            analysis={analysis}
            onSelectCompany={handleLoadInputs}
            onOpenAgentWithStory={(story) => {
              setActiveStoryContext(story);
              setIsAgentOpen(true);
            }}
            onOpenAgent={() => setIsAgentOpen(true)}
          />
        )}

        {/* TAB 2: LIQUIDITY */}
        {activeTab === 'liquidity' && (
          <CategoryView
            title="Liquidity"
            categoryNumber={1}
            score={analysis.liquidity.score}
            summary={analysis.liquidity.summary}
            metrics={analysis.liquidity.metrics}
            benchmarkGuide={[
              { label: 'Current Ratio > 2.0x', range: 'Strong', meaning: 'Substantial liquidity cushion over current obligations.' },
              { label: 'Current Ratio 1.0 - 2.0x', range: 'Adequate', meaning: 'Adequate short-term liquidity buffer.' },
              { label: 'Current Ratio < 1.0x', range: 'Pressure', meaning: 'Potential liquidity pressure; liabilities exceed liquid assets.' },
              { label: 'Quick Ratio > 1.0x', range: 'Strong', meaning: 'Strong quick liquidity independent of selling inventory.' },
              { label: 'Cash Ratio > 0.5x', range: 'Strong', meaning: 'High cash buffer directly against short-term bills.' },
              { label: 'OCF Ratio > 1.0x', range: 'Strong', meaning: 'Operating cash flow alone covers all current liabilities.' },
            ]}
            formulaNotes={[
              'Working Capital = Current Assets - Current Liabilities',
              'Operating Cash Flow (OCF) = Inflows - Outflows',
              'Current Ratio = Current Assets / Current Liabilities',
              'Quick Ratio = (Current Assets - Inventory) / Current Liabilities',
              'Cash Ratio = Cash & Equivalents / Current Liabilities',
              'OCF Ratio = Operating Cash Flow / Current Liabilities'
            ]}
          />
        )}

        {/* TAB 3: EFFICIENCY */}
        {activeTab === 'efficiency' && (
          <CategoryView
            title="Efficiency & Operating Cycle"
            categoryNumber={2}
            score={analysis.efficiency.score}
            summary={analysis.efficiency.summary}
            metrics={analysis.efficiency.metrics}
            benchmarkGuide={[
              { label: 'DSO < 30 Days', range: 'Strong', meaning: 'Strong collections; customers pay cash rapidly.' },
              { label: 'DSO 30 - 60 Days', range: 'Normal', meaning: 'Standard commercial collection cycle.' },
              { label: 'DSO > 60 Days', range: 'Slow', meaning: 'High DSO; collections may be lagging or experiencing payment delays.' },
              { label: 'DIO < 40 Days', range: 'Strong', meaning: 'High inventory turnover velocity; minimal tied-up cash.' },
              { label: 'DIO > 90 Days', range: 'Overstocked', meaning: 'Slow inventory movement; risk of obsolescence or overstocking.' },
              { label: 'PPE Turnover > 5.0x', range: 'Strong', meaning: 'Fixed assets generate exceptionally high revenue volume.' },
            ]}
            formulaNotes={[
              'Accounts Receivable Turnover (ART) = Net Sales / Average A/R',
              'Days Sales Outstanding (DSO) = 365 / ART',
              'Inventory Turnover (INVT) = COGS / Average Inventory [ (Inventory_curr + Inventory_prev) / 2 ]',
              'Days Inventory Outstanding (DIO) = 365 / INVT',
              'PPE Turnover (PPET) = Net Sales / Average Net PPE'
            ]}
          />
        )}

        {/* TAB 4: PROFITABILITY */}
        {activeTab === 'profitability' && (
          <CategoryView
            title="Profitability & Returns"
            categoryNumber={3}
            score={analysis.profitability.score}
            summary={analysis.profitability.summary}
            metrics={analysis.profitability.metrics}
            benchmarkGuide={[
              { label: 'Revenue Growth > 10%', range: 'Strong', meaning: 'Robust topline expansion YoY.' },
              { label: 'Net Profit Margin > 10%', range: 'Strong', meaning: 'Healthy bottom line retention after all costs.' },
              { label: 'Gross Margin > 30%', range: 'Strong', meaning: 'Solid pricing power and gross production efficiency.' },
              { label: 'Operating Margin > 15%', range: 'Strong', meaning: 'Core operations generate high operating surplus.' },
              { label: 'ROE > 15%', range: 'Strong', meaning: 'High return on equity (amplified by share repurchases and lower equity base).' },
              { label: 'ROA > 5%', range: 'Healthy', meaning: 'Profitable utilization of total asset base.' },
            ]}
            formulaNotes={[
              'Revenue Growth YoY = ((Revenue_curr - Revenue_prev) / Revenue_prev) * 100',
              'Return on Equity (ROE) = Parent Net Income / Average Parent Shareholders Equity',
              'Return on Assets (ROA) = Consolidated Net Income / Average Total Assets',
              'Profit Margin (PM) = Consolidated Net Income / Total Revenues',
              'Gross Profit Margin (GPM) = Gross Profit / Net Sales',
              'Operating Margin = Operating Income / Net Sales',
              'Expense-to-Sales (ETS) = (Operating Expenses / Net Sales) * 100',
              'Return on Net Operating Assets (RNOA) = Operating Income / Average NOA'
            ]}
          />
        )}

        {/* TAB 5: SOLVENCY */}
        {activeTab === 'solvency' && (
          <CategoryView
            title="Solvency & Long-Term Leverage"
            categoryNumber={4}
            score={analysis.solvency.score}
            summary={analysis.solvency.summary}
            metrics={analysis.solvency.metrics}
            benchmarkGuide={[
              { label: 'Total Liab / Equity < 1.0x', range: 'Conservative', meaning: 'Financially stable with conservative capital structure.' },
              { label: 'Total Liab / Equity 1.0 - 2.5x', range: 'Moderate', meaning: 'Acceptable leverage ratio common across companies with large vendor payables.' },
              { label: 'Total Liab / Equity > 2.5x', range: 'Elevated Liab', meaning: 'Total liabilities exceed equity; mitigated when operating cash flow and interest coverage are high.' },
              { label: 'Debt Ratio < 40%', range: 'Low', meaning: 'Low reliance on debt; total liabilities are modest compared to assets.' },
              { label: 'Times Interest Earned > 20.0x', range: 'Fortress', meaning: 'Operating income (EBIT) easily satisfies annual debt interest.' },
              { label: 'Times Interest Earned < 1.5x', range: 'Critical', meaning: 'Earnings are insufficient to cover interest obligations.' },
            ]}
            formulaNotes={[
              'Total Liabilities-to-Equity = Total Liabilities / Ending Total Shareholders Equity',
              'Debt Ratio = Total Liabilities / Total Assets',
              'Equity Ratio = Total Shareholders Equity / Total Assets',
              'Times Interest Earned (TIE) = EBIT / Gross Interest Expense (Debt + Finance Lease Interest)'
            ]}
          />
        )}

        {/* TAB 6: DATA VISUALIZATIONS */}
        {activeTab === 'visualizations' && (
          <Visualizations
            analysis={analysis}
            inputs={inputs}
            onAskAgentAboutCompetitor={(prompt) => {
              setAgentExternalPrompt(prompt);
              setIsAgentOpen(true);
            }}
          />
        )}

        {/* TAB 7: AI INVESTMENT ADVISOR & CHAT */}
        {activeTab === 'ai-advisor' && (
          <InvestmentSafetyAdvisor inputs={inputs} analysis={analysis} />
        )}
      </main>

      {/* Raw Statement Inputs / Simulation Drawer */}
      <FinancialStatementsDrawer
        isOpen={isDataDrawerOpen}
        onClose={() => setIsDataDrawerOpen(false)}
        inputs={inputs}
        analysis={analysis}
        onUpdateInputs={handleLoadInputs}
        onResetInputs={handleResetInputs}
      />

      {/* Quiet Studio Footer */}
      <footer className="border-t border-white/[0.07] bg-[#0b0b0e] py-6 mt-12">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#71717a]">
          <span>
            FinRisk · SEC Form 10-K Fundamental Ratio & Industry Calibration Workspace
          </span>
          <span>
            For educational and fundamental risk evaluation purposes. Not financial advice.
          </span>
        </div>
      </footer>

      {/* Floating Investability Advisor */}
      <InvestabilityAgentWidget
        inputs={inputs}
        analysis={analysis}
        isOpen={isAgentOpen}
        setIsOpen={setIsAgentOpen}
        activeStoryContext={activeStoryContext}
        onClearStoryContext={() => setActiveStoryContext(null)}
        externalPrompt={agentExternalPrompt}
        onClearExternalPrompt={() => setAgentExternalPrompt(null)}
      />
    </div>
  );
}
