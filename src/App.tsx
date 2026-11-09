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

export default function App() {
  // Default to Walmart Inc. (WMT) with verified FY2026 Form 10-K data
  const [inputs, setInputs] = useState<FinancialInputs>(SAMPLE_COMPANIES['WMT'] || SAMPLE_COMPANIES['F']);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [isDataDrawerOpen, setIsDataDrawerOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [industryOverride, setIndustryOverride] = useState<IndustryProfileKey | undefined>(undefined);

  // Floating Investability Agent Chat Widget state
  const [isAgentOpen, setIsAgentOpen] = useState<boolean>(false);
  const [activeStoryContext, setActiveStoryContext] = useState<RealNewsArticle | null>(null);
  const [agentExternalPrompt, setAgentExternalPrompt] = useState<string | null>(null);

  // Memoized financial analysis using exact Python formulas and industry-aware benchmarks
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

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      
      {/* Top Application Header */}
      <Header
        analysis={analysis}
        inputs={inputs}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenDataDrawer={() => setIsDataDrawerOpen(true)}
      />

      {/* 10-K Filing URL Input & Preset Bar */}
      <FilingInputBar
        onLoadInputs={handleLoadInputs}
        currentInputs={inputs}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* TAB 1: EXECUTIVE DASHBOARD */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <ExecutiveSummary analysis={analysis} onSelectTab={setActiveTab} />
            <div className="border-t border-slate-800/80 pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                  Automated Visualization Previews
                </h3>
                <button
                  onClick={() => setActiveTab('visualizations')}
                  className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
                >
                  View Full Visualizations &rarr;
                </button>
              </div>
              <Visualizations analysis={analysis} inputs={inputs} />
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
              'Accounts Receivable Turnover (ART) = Revenue / Average A/R',
              'Days Sales Outstanding (DSO) = 365 / ART',
              'Inventory Turnover (INVT) = COGS / Average Inventory [ (Inventory_curr + Inventory_prev) / 2 ]',
              'Days Inventory Outstanding (DIO) = 365 / INVT',
              'PPE Turnover (PPET) = Revenue / Average Net PPE'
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
              'Return on Equity (ROE) = Net Income / Average Shareholders Equity (high ROE reflects both pricing power and share repurchase equity contraction)',
              'Return on Assets (ROA) = Net Income / Average Total Assets',
              'Profit Margin (PM) = Net Income / Revenue',
              'Gross Profit Margin (GPM) = Gross Profit / Revenue',
              'Operating Margin = Operating Income / Revenue',
              'Expense-to-Sales (ETS) = (Operating Expenses / Revenue) * 100',
              'Return on Net Operating Assets (RNOA) = Operating Income / Average NOA [Operating Assets (ex-cash/marketables) - Operating Liab (ex-debt)]'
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
              { label: 'Times Interest Earned > 20.0x', range: 'Fortress', meaning: 'Operating income (EBIT) easily satisfies annual debt interest (e.g. Apple 40.22x).' },
              { label: 'Times Interest Earned < 1.5x', range: 'Critical', meaning: 'Earnings are insufficient to cover interest obligations.' },
            ]}
            formulaNotes={[
              'Total Liabilities-to-Equity = Total Liabilities / Average Shareholders Equity (includes accounts payable, deferred revenue, and operating obligations; distinct from financial debt)',
              'Debt Ratio = Total Liabilities / Total Assets',
              'Equity Ratio = Shareholders Equity / Total Assets',
              'Times Interest Earned (TIE) = EBIT / Interest Expense ($158.06B EBIT / $3.93B interest expense in note disclosures = 40.22x)'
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
        onUpdateInputs={handleLoadInputs}
        onResetInputs={handleResetInputs}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 mt-12 text-center text-[11px] text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            FinRisk AI • Form 10-K Financial Ratio & Risk Analytics Engine
          </span>
          <span className="text-slate-600">
            For educational & fundamental risk evaluation purposes. Not financial advice.
          </span>
        </div>
      </footer>

      {/* Floating Bottom Investability Help Chat Box */}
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
