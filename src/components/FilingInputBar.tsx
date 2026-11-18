import React, { useState } from 'react';
import { Globe, Loader2, RefreshCw, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { FinancialInputs, FullAnalysisResults } from '../types/finance';
import { SAMPLE_COMPANIES } from '../data/sampleCompanies';

interface FilingInputBarProps {
  onLoadInputs: (inputs: FinancialInputs, notice?: string) => void;
  currentInputs: FinancialInputs;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  analysis: FullAnalysisResults;
  onOpenDataDrawer: () => void;
}

export const FilingInputBar: React.FC<FilingInputBarProps> = ({
  onLoadInputs,
  currentInputs,
  isLoading,
  setIsLoading,
  onOpenDataDrawer,
}) => {
  const [urlInput, setUrlInput] = useState<string>(
    'https://www.sec.gov/ix?doc=/Archives/edgar/data/0000104169/000010416926000025/wmt-20260131.htm'
  );
  const [statusMessage, setStatusMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const handleFetchFiling = async (targetUrl?: string, ticker?: string) => {
    setIsLoading(true);
    setStatusMessage(null);
    const urlToUse = targetUrl !== undefined ? targetUrl : urlInput;

    try {
      const response = await fetch('/api/sec/fetch-filing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlToUse, ticker }),
      });

      const resData = await response.json();
      if (resData.success && resData.data) {
        onLoadInputs(resData.data, resData.notice);
        setStatusMessage({
          text: resData.notice || `Loaded Form 10-K filing for ${resData.data.companyName}`,
        });
      } else {
        setStatusMessage({ text: resData.error || 'Failed to parse SEC filing.', isError: true });
      }
    } catch (err: any) {
      console.error(err);
      setStatusMessage({
        text: err.message || 'Error connecting to filing analysis server.',
        isError: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectPreset = (key: string) => {
    const preset = SAMPLE_COMPANIES[key];
    if (preset) {
      if (preset.filingUrl) setUrlInput(preset.filingUrl);
      onLoadInputs(preset, `Loaded verified 10-K filing for ${preset.companyName} (${preset.ticker})`);
      setStatusMessage({ text: `Loaded ${preset.companyName} (FY${preset.year})` });
    }
  };

  return (
    <div className="bg-[#101014] border-b border-white/[0.07]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-3.5 space-y-3">
        {/* Command Input Row */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Globe className="w-4 h-4 text-[#71717a]" />
            </div>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleFetchFiling();
              }}
              aria-label="SEC EDGAR Form 10-K URL"
              placeholder="Paste any SEC EDGAR Form 10-K URL (https://www.sec.gov/ix?doc=...)"
              className="w-full pl-10 pr-4 py-2.5 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-xs sm:text-sm text-[#f5f5f7] placeholder-[#71717a] focus:outline-none focus:border-blue-500 transition-colors font-mono"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleFetchFiling()}
              disabled={isLoading}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Extracting 10-K...</span>
                </>
              ) : (
                <span>Analyze 10-K</span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenDataDrawer}
              className="px-3.5 py-2.5 bg-[#18181d] hover:bg-[#202027] text-[#f5f5f7] border border-white/[0.09] rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Inspect or edit 10-K Balance Sheet, Liabilities, Income Statement & Cash Flow inputs"
            >
              <FileText className="w-4 h-4 text-[#a1a1aa]" />
              <span>Statement Inputs</span>
            </button>

            <button
              type="button"
              onClick={() => handleFetchFiling(urlInput)}
              disabled={isLoading}
              title="Re-extract active filing"
              aria-label="Re-extract active filing"
              className="p-2.5 bg-[#18181d] hover:bg-[#202027] text-[#a1a1aa] hover:text-[#f5f5f7] rounded-xl border border-white/[0.09] transition-colors shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Workspace Quick Filing Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-xs text-[#71717a] mr-1.5 whitespace-nowrap shrink-0">
              Verified Filings
            </span>
            {[
              { id: 'WMT', label: 'WMT · Walmart' },
              { id: 'COST', label: 'COST · Costco' },
              { id: 'F', label: 'F · Ford' },
              { id: 'AAPL', label: 'AAPL · Apple' },
              { id: 'MSFT', label: 'MSFT · Microsoft' },
              { id: 'TSLA', label: 'TSLA · Tesla' },
              { id: 'APLE', label: 'APLE · Hospitality REIT' },
            ].map((preset) => {
              const isSelected = currentInputs.ticker === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#22222a] text-[#f5f5f7] border border-white/[0.16]'
                      : 'text-[#a1a1aa] hover:text-[#f5f5f7] hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {statusMessage && (
            <div
              className={`inline-flex items-center gap-1.5 text-xs ${
                statusMessage.isError ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {statusMessage.isError ? (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate max-w-md">{statusMessage.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
