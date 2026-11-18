import React, { useState, useEffect, useRef } from 'react';
import {
  Newspaper,
  Sparkles,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  ArrowUpRight,
  ChevronDown,
  Check,
  X
} from 'lucide-react';
import { FinancialInputs, FullAnalysisResults, RealNewsArticle } from '../types/finance';
import { SAMPLE_COMPANIES } from '../data/sampleCompanies';

interface OnTheNewsSectionProps {
  inputs: FinancialInputs;
  analysis: FullAnalysisResults;
  onSelectCompany?: (inputs: FinancialInputs) => void;
  onOpenAgentWithStory?: (story: RealNewsArticle) => void;
  onOpenAgent?: () => void;
}

export const OnTheNewsSection: React.FC<OnTheNewsSectionProps> = ({
  inputs,
  analysis,
  onSelectCompany,
  onOpenAgentWithStory,
  onOpenAgent,
}) => {
  const [articles, setArticles] = useState<RealNewsArticle[]>([]);
  const [isLoadingNews, setIsLoadingNews] = useState<boolean>(false);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<RealNewsArticle | null>(null);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'wsj' | 'financial' | 'earnings'>('all');
  const [showCompanyDropdown, setShowCompanyDropdown] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [wsjSearchUrl, setWsjSearchUrl] = useState<string>(
    `https://www.wsj.com/search?query=${encodeURIComponent(inputs.ticker || inputs.companyName)}&mod=searchresults_viewallresults`
  );
  const [googleNewsUrl, setGoogleNewsUrl] = useState<string>(
    `https://news.google.com/search?q=${encodeURIComponent(inputs.companyName + ' ' + (inputs.ticker || ''))}`
  );

  const fetchNews = async (customQuery?: string, filterType?: string) => {
    setIsLoadingNews(true);
    setNewsError(null);
    try {
      const res = await fetch('/api/news/real-feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: inputs.companyName,
          ticker: inputs.ticker,
          query: customQuery !== undefined ? customQuery : searchKeyword,
          filter: filterType !== undefined ? filterType : activeFilter,
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.articles)) {
        setArticles(data.articles);
        if (data.wsjSearchUrl) setWsjSearchUrl(data.wsjSearchUrl);
        if (data.googleNewsSearchUrl) setGoogleNewsUrl(data.googleNewsSearchUrl);
        if (data.articles.length > 0 && !selectedArticle) {
          setSelectedArticle(data.articles[0]);
        }
      } else {
        setNewsError(data.error || 'Failed to retrieve live news feed.');
      }
    } catch (e: any) {
      console.error('Error fetching real news feed:', e);
      setNewsError(e.message || 'Error connecting to live Google News feed.');
    } finally {
      setIsLoadingNews(false);
    }
  };

  useEffect(() => {
    setSearchKeyword('');
    setActiveFilter('all');
    setSelectedArticle(null);
    setShowCompanyDropdown(false);
    fetchNews('', 'all');
  }, [inputs.ticker, inputs.companyName, inputs.year]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowCompanyDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDiscussArticle = (article: RealNewsArticle) => {
    setSelectedArticle(article);
    if (onOpenAgentWithStory) {
      onOpenAgentWithStory(article);
    } else if (onOpenAgent) {
      onOpenAgent();
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchNews(searchKeyword, activeFilter);
  };

  const handleFilterClick = (filter: 'all' | 'wsj' | 'financial' | 'earnings') => {
    setActiveFilter(filter);
    fetchNews(searchKeyword, filter);
  };

  const handleSelectPresetCompany = (key: string) => {
    const preset = SAMPLE_COMPANIES[key];
    if (preset && onSelectCompany) {
      onSelectCompany(preset);
      setShowCompanyDropdown(false);
    }
  };

  const getImpactText = (impact: 'Bullish' | 'Neutral' | 'Bearish') => {
    switch (impact) {
      case 'Bullish':
        return 'text-emerald-400';
      case 'Bearish':
        return 'text-rose-400';
      default:
        return 'text-amber-400';
    }
  };

  const getHostname = (url?: string) => {
    if (!url) return 'news.google.com';
    try {
      return new URL(url).hostname.replace('www.', '');
    } catch {
      return 'news.google.com';
    }
  };

  return (
    <div className="space-y-8">
      {/* Studio News Header */}
      <section className="rounded-[24px] bg-[#131317] border border-white/[0.08] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="relative" ref={dropdownRef}>
            <div className="flex items-center gap-2 text-xs text-[#a1a1aa] mb-1.5">
              <span>Live Financial Coverage</span>
              <span aria-hidden="true">·</span>
              <span>Google News & WSJ</span>
            </div>

            <button
              type="button"
              onClick={() => setShowCompanyDropdown(!showCompanyDropdown)}
              className="group flex items-center gap-2.5 text-left cursor-pointer"
              title="Switch company"
            >
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#f5f5f7] group-hover:text-blue-400 transition-colors tracking-tight">
                {inputs.companyName} ({inputs.ticker}): News
              </h2>
              <ChevronDown
                className={`w-5 h-5 text-[#a1a1aa] transition-transform duration-200 shrink-0 ${
                  showCompanyDropdown ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showCompanyDropdown && (
              <div className="absolute left-0 top-full mt-2 z-50 w-80 rounded-2xl bg-[#18181e] border border-white/[0.12] shadow-2xl p-2 space-y-1">
                <div className="text-[11px] font-medium text-[#71717a] px-3 py-1.5 border-b border-white/[0.07]">
                  Switch Company Coverage
                </div>
                {[
                  { key: 'WMT', name: 'Walmart Inc.', ticker: 'WMT', note: 'Retail & Wholesale' },
                  { key: 'COST', name: 'Costco Wholesale', ticker: 'COST', note: 'Warehouse Clubs' },
                  { key: 'TSLA', name: 'Tesla, Inc.', ticker: 'TSLA', note: 'EV & Energy' },
                  { key: 'F', name: 'Ford Motor Company', ticker: 'F', note: 'Automotive & Fleet' },
                  { key: 'AAPL', name: 'Apple Inc.', ticker: 'AAPL', note: 'Consumer Technology' },
                  { key: 'MSFT', name: 'Microsoft Corporation', ticker: 'MSFT', note: 'Cloud & Software' },
                  { key: 'APLE', name: 'Apple Hospitality REIT', ticker: 'APLE', note: 'Hotel Real Estate' },
                ].map((comp) => {
                  const isCurrent = inputs.ticker === comp.ticker;
                  return (
                    <button
                      key={comp.key}
                      type="button"
                      onClick={() => handleSelectPresetCompany(comp.key)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-white/[0.08] text-[#f5f5f7] font-semibold'
                          : 'hover:bg-white/[0.04] text-[#d4d4d8]'
                      }`}
                    >
                      <div>
                        <div className="font-medium">
                          {comp.name} <span className="font-mono text-[#a1a1aa]">({comp.ticker})</span>
                        </div>
                        <span className="text-[11px] text-[#71717a]">{comp.note}</span>
                      </div>
                      {isCurrent && <Check className="w-4 h-4 text-blue-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1.5 max-w-2xl">
              Select a headline to inspect its linkage to audited 10-K balance sheet and margin metrics.
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2.5 shrink-0">
            <a
              href={wsjSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#18181d] hover:bg-[#222229] text-[#f5f5f7] border border-white/[0.09] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <span>WSJ Search</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#a1a1aa]" />
            </a>

            <a
              href={googleNewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#18181d] hover:bg-[#222229] text-[#f5f5f7] border border-white/[0.09] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <span>Google News</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#a1a1aa]" />
            </a>

            {onOpenAgent && (
              <button
                type="button"
                onClick={onOpenAgent}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask Advisor</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fetchNews()}
              disabled={isLoadingNews}
              aria-label="Refresh news feed"
              className="p-2 rounded-xl bg-[#18181d] hover:bg-[#222229] text-[#a1a1aa] hover:text-[#f5f5f7] border border-white/[0.09] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingNews ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search & Filter Segmented Bar */}
        <div className="pt-5 border-t border-white/[0.07] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#71717a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={`Search coverage for ${inputs.companyName}...`}
              className="w-full pl-10 pr-20 py-2 bg-[#0b0b0e] border border-white/[0.1] rounded-xl text-xs text-[#f5f5f7] placeholder-[#71717a] focus:outline-none focus:border-blue-500"
            />
            {searchKeyword && (
              <button
                type="button"
                onClick={() => {
                  setSearchKeyword('');
                  fetchNews('', activeFilter);
                }}
                aria-label="Clear search"
                className="absolute right-14 top-1/2 -translate-y-1/2 text-[#71717a] hover:text-[#f5f5f7] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-[#222229] hover:bg-[#2c2c35] text-[#f5f5f7] text-[11px] font-medium rounded-lg cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0b0b0e] border border-white/[0.08] overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All News' },
              { id: 'wsj', label: 'WSJ' },
              { id: 'financial', label: 'Financial Wires' },
              { id: 'earnings', label: 'Earnings & 10-K' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilterClick(f.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeFilter === f.id
                    ? 'bg-[#f5f5f7] text-[#0b0b0e] font-semibold'
                    : 'text-[#a1a1aa] hover:text-[#f5f5f7]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Feed (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#a1a1aa] px-1">
            <span className="font-medium text-[#f5f5f7]">
              {articles.length} verified articles
            </span>
            <span>Select any card to inspect 10-K impact</span>
          </div>

          {isLoadingNews && (
            <div className="p-12 rounded-2xl bg-[#131317] border border-white/[0.08] flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-7 h-7 text-blue-400 animate-spin" />
              <span className="text-sm text-[#f5f5f7] font-medium">
                Loading live financial news for {inputs.companyName}...
              </span>
            </div>
          )}

          {newsError && (
            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300 text-xs">
              {newsError}
            </div>
          )}

          {!isLoadingNews && articles.length > 0 && (
            <div className="space-y-4">
              {articles.map((art) => {
                const isSelected = selectedArticle?.id === art.id;
                return (
                  <article
                    key={art.id}
                    onClick={() => setSelectedArticle(art)}
                    className={`rounded-2xl border p-5 sm:p-6 transition-colors cursor-pointer space-y-3 ${
                      isSelected
                        ? 'bg-[#17171d] border-blue-500/50'
                        : 'bg-[#131317] hover:bg-[#16161c] border-white/[0.08]'
                    }`}
                  >
                    {/* Unboxed Metadata Row */}
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-[#a1a1aa]">
                        <span className="font-semibold text-[#f5f5f7]">{art.source}</span>
                        <span aria-hidden="true">·</span>
                        <span>{art.section}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{art.date}</span>
                      </div>
                      <span className={`font-semibold shrink-0 ${getImpactText(art.impactOnInvestment)}`}>
                        {art.impactOnInvestment}
                      </span>
                    </div>

                    <div>
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="group inline-flex items-start gap-1.5 text-base font-display font-semibold text-[#f5f5f7] hover:text-blue-400 transition-colors leading-snug"
                      >
                        <span>{art.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#71717a] group-hover:text-blue-400 shrink-0 mt-1" />
                      </a>
                    </div>

                    <p className="text-xs sm:text-sm text-[#d4d4d8] leading-relaxed">
                      {art.summary}
                    </p>

                    {art.keyPoints && art.keyPoints.length > 0 && (
                      <ul className="pt-3 border-t border-white/[0.06] space-y-1.5 text-xs text-[#a1a1aa]">
                        {art.keyPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-blue-400 font-mono">—</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="pt-3 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <span className="text-[#a1a1aa] truncate max-w-md">
                        <strong className="text-[#f5f5f7] font-medium">10-K Link:</strong> {art.relevanceTo10K}
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
                        >
                          <span>{getHostname(art.url)}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDiscussArticle(art);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#1e1e26] hover:bg-[#282832] text-[#f5f5f7] border border-white/[0.09] font-medium whitespace-nowrap cursor-pointer"
                        >
                          Evaluate Story
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Story & 10-K Impact Dossier */}
        <aside className="lg:col-span-5 sticky top-20 rounded-2xl bg-[#131317] border border-white/[0.08] p-6 space-y-5">
          <div className="pb-4 border-b border-white/[0.07]">
            <div className="text-xs text-[#a1a1aa] mb-0.5">
              {inputs.companyName} · Audited Financial Linkage
            </div>
            <h3 className="text-base font-display font-bold text-[#f5f5f7]">
              Story & 10-K Impact Dossier
            </h3>
          </div>

          {selectedArticle ? (
            <div className="space-y-5 text-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#f5f5f7]">{selectedArticle.source}</span>
                  <span className={`font-semibold ${getImpactText(selectedArticle.impactOnInvestment)}`}>
                    {selectedArticle.impactOnInvestment} Impact
                  </span>
                </div>
                <h4 className="text-sm font-display font-semibold text-[#f5f5f7] leading-snug">
                  {selectedArticle.title}
                </h4>
                <p className="text-[#a1a1aa] leading-relaxed">{selectedArticle.summary}</p>
                <div className="pt-2 flex items-center justify-between text-[#71717a]">
                  <span className="font-mono">{selectedArticle.date}</span>
                  <a
                    href={selectedArticle.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
                  >
                    <span>Read source article</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Clean unboxed metric linkage grid */}
              <div className="pt-4 border-t border-white/[0.07] space-y-3">
                <span className="text-xs font-medium text-[#a1a1aa] block">
                  Linked 10-K Balance Sheet & Margin Metrics
                </span>
                <div className="grid grid-cols-2 gap-4 font-mono tabular-nums">
                  <div>
                    <span className="text-[11px] font-sans text-[#71717a] block">Operating Cash Flow</span>
                    <span className="text-sm font-semibold text-[#f5f5f7]">
                      ${((analysis.liquidity.operatingCashFlow || 0) / 1e9).toFixed(2)}B
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-sans text-[#71717a] block">Current Ratio</span>
                    <span className="text-sm font-semibold text-[#f5f5f7]">
                      {(analysis.liquidity.currentRatio || 1.15).toFixed(2)}x
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-sans text-[#71717a] block">Interest Coverage</span>
                    <span className="text-sm font-semibold text-[#f5f5f7]">
                      {(analysis.solvency.tie || 3.5).toFixed(1)}x EBIT
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-sans text-[#71717a] block">Net Profit Margin</span>
                    <span className="text-sm font-semibold text-[#f5f5f7]">
                      {((analysis.profitability.pm || 0) * 100).toFixed(2)}%
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[#d4d4d8] pt-2 border-t border-white/[0.06]">
                  <strong className="text-[#f5f5f7] font-medium">Context: </strong>
                  {selectedArticle.relevanceTo10K}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleDiscussArticle(selectedArticle)}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Evaluate This Story with Advisor</span>
              </button>
            </div>
          ) : (
            <div className="py-8 text-center text-[#71717a] text-xs">
              Select a story on the left to view its financial impact dossier.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
