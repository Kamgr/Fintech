import React from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { FullAnalysisResults, FinancialInputs } from '../types/finance';
import { generateFinancialCSV, downloadCSV } from '../utils/csvExport';

interface HeaderProps {
  analysis: FullAnalysisResults;
  inputs: FinancialInputs;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  analysis,
  inputs,
  activeTab,
  setActiveTab,
}) => {
  const handleExportCSV = () => {
    const csv = generateFinancialCSV(analysis, inputs);
    const filename = `FinRisk_${analysis.companyInfo.ticker || 'Report'}_${analysis.companyInfo.year}_Analysis.csv`;
    downloadCSV(csv, filename);
  };

  const isRatioActive =
    activeTab === 'liquidity' ||
    activeTab === 'efficiency' ||
    activeTab === 'profitability' ||
    activeTab === 'solvency';

  const navItems = [
    { id: 'overview', label: 'Overview', match: activeTab === 'overview' },
    { id: 'liquidity', label: 'Ratios', match: isRatioActive },
    { id: 'visualizations', label: 'Charts', match: activeTab === 'visualizations' },
    { id: 'news', label: 'News', match: activeTab === 'news' || activeTab === 'on-the-news' || activeTab === 'wsj-news' },
    { id: 'ai-advisor', label: 'Safety Verdict', match: activeTab === 'ai-advisor' },
  ];

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#0b0b0e]/85 backdrop-blur-xl border-b border-white/[0.07]">
      <div className="max-w-[1280px] h-full mx-auto px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className="text-xl font-display font-bold tracking-tight text-[#f5f5f7] hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          FinRisk
        </button>

        {/* Zone 2: 5 Clean Single-Line Text Nav Links */}
        <nav className="flex items-center gap-6 overflow-x-auto no-scrollbar">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                item.match
                  ? 'text-[#f5f5f7]'
                  : 'text-[#a1a1aa] hover:text-[#f5f5f7]'
              }`}
            >
              <span>{item.label}</span>
              {item.match && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-blue-500 rounded-full"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-xl bg-[#f5f5f7] hover:bg-white text-[#0b0b0e] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
};
