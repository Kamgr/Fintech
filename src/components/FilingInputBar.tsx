import React, { useState } from 'react';
import { Search, Globe, Sparkles, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { FinancialInputs } from '../types/finance';
import { SAMPLE_COMPANIES } from '../data/sampleCompanies';

interface FilingInputBarProps {
  onLoadInputs: (inputs: FinancialInputs, notice?: string) => void;
  currentInputs: FinancialInputs;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const FilingInputBar: React.FC<FilingInputBarProps> = ({
  onLoadInputs,
  currentInputs,
  isLoading,
  setIsLoading,
}) => {
  const [urlInput, setUrlInput] = useState<string>(
    'https://www.sec.gov/ix?doc=/Archives/edgar/data/0000104169/000010416926000025/wmt-20260131.htm'
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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
        setStatusMessage(resData.notice || `Successfully loaded 10-K filing for ${resData.data.companyName}`);
      } else {
        setStatusMessage(resData.error || 'Failed to parse SEC filing.');
      }
    } catch (err: any) {
      console.error(err);
      setStatusMessage(err.message || 'Error connecting to filing analysis server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectPreset = (key: string) => {
    const preset = SAMPLE_COMPANIES[key];
    if (preset) {
      if (preset.filingUrl) setUrlInput(preset.filingUrl);
      onLoadInputs(preset, `Loaded verified 10-K filing for ${preset.companyName} (${preset.ticker})`);
      setStatusMessage(`Active: ${preset.companyName} (FY${preset.year})`);
    }
  };

  return (
    <div className="bg-slate-900/90 border-b border-slate-800 py-3 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-2.5">
        
        {/* Main Input Row */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
              <Globe className="w-4 h-4 text-cyan-400" />
            </div>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste SEC EDGAR 10-K filing URL (e.g., https://www.sec.gov/Archives/edgar/data/...)"
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-700/80 rounded-lg text-xs sm:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 transition-colors font-mono"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleFetchFiling()}
              disabled={isLoading}
              className="flex-1 sm:flex-initial px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-cyan-950/40 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Extracting 10-K...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Analyze 10-K</span>
                </>
              )}
            </button>

            <button
              onClick={() => handleFetchFiling(urlInput)}
              disabled={isLoading}
              title="Refresh / Re-calculate"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Quick Sample Presets & Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center flex-wrap gap-1.5">
            <span className="text-slate-400 font-medium">Quick 10-K Presets:</span>
            {[
              { id: 'WMT', label: 'WMT (Walmart Inc.)', highlight: true },
              { id: 'COST', label: 'COST (Costco Wholesale)' },
              { id: 'F', label: 'F (Ford Motor Co)' },
              { id: 'AAPL', label: 'AAPL (Apple)' },
              { id: 'MSFT', label: 'MSFT (Microsoft)' },
              { id: 'TSLA', label: 'TSLA (Tesla)' },
              { id: 'APLE', label: 'APLE (Apple Hospitality)' }
            ].map((preset) => {
              const isSelected = currentInputs.ticker === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-all ${
                    isSelected
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-semibold'
                      : preset.highlight
                      ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/20'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-750'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {statusMessage && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium bg-emerald-950/30 px-2.5 py-0.5 rounded border border-emerald-900/40">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
