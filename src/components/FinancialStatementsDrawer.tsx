import React from 'react';
import { X, RotateCcw, Save, FileSpreadsheet, Sparkles } from 'lucide-react';
import { FinancialInputs } from '../types/finance';

interface FinancialStatementsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  inputs: FinancialInputs;
  onUpdateInputs: (updated: FinancialInputs) => void;
  onResetInputs: () => void;
}

export const FinancialStatementsDrawer: React.FC<FinancialStatementsDrawerProps> = ({
  isOpen,
  onClose,
  inputs,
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
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
              10-K Statement Raw Inputs & Simulation
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Edit values to simulate stress-tests; ratios recalculate instantly.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onResetInputs}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
              title="Reset to original 10-K filing values"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body Scrollable */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          
          {/* Metadata Section */}
          <div className="space-y-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
            <h3 className="font-semibold text-slate-300 uppercase tracking-wider text-[11px]">
              Company & Filing Info
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Company Name</label>
                <input
                  type="text"
                  value={inputs.companyName}
                  onChange={(e) => handleStringChange('companyName', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Ticker</label>
                <input
                  type="text"
                  value={inputs.ticker}
                  onChange={(e) => handleStringChange('ticker', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Current Fiscal Year</label>
                <input
                  type="number"
                  value={inputs.year}
                  onChange={(e) => handleChange('year', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Comparison Fiscal Year</label>
                <input
                  type="number"
                  value={inputs.prevYear}
                  onChange={(e) => handleChange('prevYear', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-slate-200 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Balance Sheet Inputs */}
          <div className="space-y-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
            <h3 className="font-semibold text-cyan-400 uppercase tracking-wider text-[11px]">
              Balance Sheet Line Items ($)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                { label: 'Parent Shareholders Equity (Walmart Only)', key: 'parentShareholdersEquityCurr' },
                { label: 'Shareholders Equity (Previous Year)', key: 'shareholdersEquityPrev' },
                { label: 'PPE (Property, Plant, Equip - Curr)', key: 'ppeCurr' },
                { label: 'PPE (Property, Plant, Equip - Prev)', key: 'ppePrev' },
                { label: 'Accounts Receivable (Current Year)', key: 'accountsReceivableCurr' },
                { label: 'Accounts Receivable (Previous Year)', key: 'accountsReceivablePrev' },
                { label: 'Net Operating Assets NOA (Curr)', key: 'noaCurr' },
                { label: 'Net Operating Assets NOA (Prev)', key: 'noaPrev' },
              ].map((item) => (
                <div key={item.key}>
                  <label className="text-slate-400 block mb-1 text-[11px] truncate" title={item.label}>
                    {item.label}
                  </label>
                  <input
                    type="number"
                    value={(inputs as any)[item.key] ?? ''}
                    onChange={(e) => handleChange(item.key as any, e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-slate-200 font-mono text-xs focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Income Statement Inputs */}
          <div className="space-y-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
            <h3 className="font-semibold text-indigo-400 uppercase tracking-wider text-[11px]">
              Income Statement Line Items ($)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  <label className="text-slate-400 block mb-1 text-[11px] truncate" title={item.label}>
                    {item.label}
                  </label>
                  <input
                    type="number"
                    value={(inputs as any)[item.key]}
                    onChange={(e) => handleChange(item.key as any, e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-slate-200 font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Cash Flow Statement Inputs */}
          <div className="space-y-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
            <h3 className="font-semibold text-emerald-400 uppercase tracking-wider text-[11px]">
              Cash Flow Statement Line Items ($)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: 'Net Cash from Operating Activities', key: 'operatingCashInflows' },
                { label: 'Cash Paid for Operations (if reported separately)', key: 'operatingCashOutflows' },
              ].map((item) => (
                <div key={item.key}>
                  <label className="text-slate-400 block mb-1 text-[11px] truncate" title={item.label}>
                    {item.label}
                  </label>
                  <input
                    type="number"
                    value={(inputs as any)[item.key]}
                    onChange={(e) => handleChange(item.key as any, e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-slate-200 font-mono text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex justify-between items-center">
          <span className="text-slate-400 text-xs">
            Calculations automatically updated in real-time.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Apply & Close</span>
          </button>
        </div>

      </div>
    </div>
  );
};
