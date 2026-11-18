import React from 'react';
import { X, RotateCcw, Save, FileSpreadsheet } from 'lucide-react';
import { FinancialInputs, FullAnalysisResults } from '../types/finance';
import { generateFinancialCSV, downloadCSV } from '../utils/csvExport';

interface FinancialStatementsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  inputs: FinancialInputs;
  analysis?: FullAnalysisResults;
  onUpdateInputs: (updated: FinancialInputs) => void;
  onResetInputs: () => void;
}

export const FinancialStatementsDrawer: React.FC<FinancialStatementsDrawerProps> = ({
  isOpen,
  onClose,
  inputs,
  analysis,
  onUpdateInputs,
  onResetInputs,
}) => {
  if (!isOpen) return null;

  const handleChange = (field: keyof FinancialInputs, value: string) => {
    const num = parseFloat(value) || 0;
    onUpdateInputs({
      ...inputs,
      [field]: num,
    });
  };

  const handleStringChange = (field: keyof FinancialInputs, value: string) => {
    onUpdateInputs({
      ...inputs,
      [field]: value,
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/70 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-2xl bg-[#131317] border-l border-white/[0.1] h-full flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#0b0b0e]">
          <div>
            <h2 className="text-base font-display font-bold text-[#f5f5f7] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-400" />
              <span>10-K Statement Inputs & Sensitivity Simulation</span>
            </h2>
            <p className="text-xs text-[#a1a1aa] mt-0.5">
              Edit values directly to test stress scenarios; ratios update instantaneously.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetInputs}
              className="p-2 text-[#a1a1aa] hover:text-[#f5f5f7] hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
              title="Reset to original 10-K filing values"
              aria-label="Reset to original values"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#a1a1aa] hover:text-[#f5f5f7] hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 text-xs">
          {/* Metadata Section */}
          <section className="space-y-3">
            <h3 className="font-display font-semibold text-sm text-[#f5f5f7]">
              Company & Filing Metadata
            </h3>
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="text-[#a1a1aa] block mb-1">Company Name</label>
                <input
                  type="text"
                  value={inputs.companyName}
                  onChange={(e) => handleStringChange('companyName', e.target.value)}
                  className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-[#f5f5f7] focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-[#a1a1aa] block mb-1">Ticker</label>
                <input
                  type="text"
                  value={inputs.ticker}
                  onChange={(e) => handleStringChange('ticker', e.target.value)}
                  className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-[#f5f5f7] font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-[#a1a1aa] block mb-1">Current Fiscal Year</label>
                <input
                  type="number"
                  value={inputs.year}
                  onChange={(e) => handleChange('year', e.target.value)}
                  className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-[#f5f5f7] font-mono tabular-nums focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-[#a1a1aa] block mb-1">Comparison Fiscal Year</label>
                <input
                  type="number"
                  value={inputs.prevYear}
                  onChange={(e) => handleChange('prevYear', e.target.value)}
                  className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-[#f5f5f7] font-mono tabular-nums focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </section>

          {/* Balance Sheet Inputs */}
          <section className="space-y-3 pt-6 border-t border-white/[0.07]">
            <h3 className="font-display font-semibold text-sm text-blue-400">
              Balance Sheet Line Items ($)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                { label: 'Current Assets (Current Year)', key: 'currentAssets' },
                { label: 'Current Liabilities (Current Year)', key: 'currentLiabilities' },
                { label: 'Inventory (Current Year)', key: 'inventory' },
                { label: 'Inventory (Previous Year)', key: 'inventoryPrev' },
                { label: 'Cash & Cash Equivalents', key: 'cashAndEquivalents' },
                { label: 'Total Assets (Current Year)', key: 'totalAssets' },
                { label: 'Total Assets (Previous Year)', key: 'totalAssetsPrev' },
                { label: 'Total Liabilities (Current Year)', key: 'totalLiabilities' },
                { label: 'Total Shareholders Equity (Consolidated)', key: 'shareholdersEquityCurr' },
                { label: 'Parent Shareholders Equity', key: 'parentShareholdersEquityCurr' },
                { label: 'Shareholders Equity (Previous Year)', key: 'shareholdersEquityPrev' },
                { label: 'PPE (Property, Plant, Equip - Curr)', key: 'ppeCurr' },
                { label: 'PPE (Property, Plant, Equip - Prev)', key: 'ppePrev' },
                { label: 'Accounts Receivable (Current Year)', key: 'accountsReceivableCurr' },
                { label: 'Accounts Receivable (Previous Year)', key: 'accountsReceivablePrev' },
                { label: 'Net Operating Assets NOA (Curr)', key: 'noaCurr' },
                { label: 'Net Operating Assets NOA (Prev)', key: 'noaPrev' },
              ].map((item) => (
                <div key={item.key}>
                  <label className="text-[#a1a1aa] block mb-1 text-[11px] truncate" title={item.label}>
                    {item.label}
                  </label>
                  <input
                    type="number"
                    value={(inputs as any)[item.key] ?? ''}
                    onChange={(e) => handleChange(item.key as any, e.target.value)}
                    className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-[#f5f5f7] font-mono tabular-nums text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Income Statement Inputs */}
          <section className="space-y-3 pt-6 border-t border-white/[0.07]">
            <h3 className="font-display font-semibold text-sm text-violet-400">
              Income Statement Line Items ($)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                { label: 'Total Revenues (Current Year)', key: 'revenueCurr' },
                { label: 'Net Sales (Merchandise Sales)', key: 'netSales' },
                { label: 'Total Revenues (Previous Year)', key: 'revenuePrev' },
                { label: 'Cost of Goods Sold (COGS)', key: 'cogs' },
                { label: 'Gross Profit', key: 'grossProfit' },
                { label: 'Operating Expenses (SG&A)', key: 'operatingExpenses' },
                { label: 'Operating Income / EBIT', key: 'operatingIncome' },
                { label: 'Consolidated Net Income', key: 'netIncome' },
                { label: 'Net Income Attributable to Parent', key: 'netIncomeParent' },
                { label: 'Total Gross Interest Expense (Debt+Lease)', key: 'interestExpense' },
              ].map((item) => (
                <div key={item.key}>
                  <label className="text-[#a1a1aa] block mb-1 text-[11px] truncate" title={item.label}>
                    {item.label}
                  </label>
                  <input
                    type="number"
                    value={(inputs as any)[item.key] ?? ''}
                    onChange={(e) => handleChange(item.key as any, e.target.value)}
                    className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-[#f5f5f7] font-mono tabular-nums text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Cash Flow Statement Inputs */}
          <section className="space-y-3 pt-6 border-t border-white/[0.07]">
            <h3 className="font-display font-semibold text-sm text-emerald-400">
              Cash Flow Statement Line Items ($)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                { label: 'Net Cash from Operating Activities', key: 'operatingCashInflows' },
                { label: 'Cash Paid for Operations (if separate)', key: 'operatingCashOutflows' },
              ].map((item) => (
                <div key={item.key}>
                  <label className="text-[#a1a1aa] block mb-1 text-[11px] truncate" title={item.label}>
                    {item.label}
                  </label>
                  <input
                    type="number"
                    value={(inputs as any)[item.key] ?? ''}
                    onChange={(e) => handleChange(item.key as any, e.target.value)}
                    className="w-full px-3 py-2 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-[#f5f5f7] font-mono tabular-nums text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-white/[0.08] bg-[#0b0b0e] flex flex-wrap justify-between items-center gap-3">
          <span className="text-[#a1a1aa] text-xs">
            Calculations update instantaneously across all charts and pillars.
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            {analysis && (
              <button
                type="button"
                onClick={() => {
                  const csv = generateFinancialCSV(analysis, inputs);
                  const filename = `FinRisk_${analysis.companyInfo.ticker || 'Report'}_${analysis.companyInfo.year}_Analysis.csv`;
                  downloadCSV(csv, filename);
                }}
                className="px-4 py-2 bg-[#18181d] hover:bg-[#222229] text-[#f5f5f7] border border-white/[0.1] rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#f5f5f7] hover:bg-white text-[#0b0b0e] rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Apply & Close</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
