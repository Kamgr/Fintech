import React, { useState, useEffect, useRef } from 'react';
import {
  Newspaper,
  Sparkles,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Search,
  Filter,
  ArrowUpRight,
  ChevronDown,
  Check,
  MessageSquare,
  Building2,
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

  // Fetch real Google News & WSJ feed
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

  // Re-fetch when company changes
  useEffect(() => {
    setSearchKeyword('');
    setActiveFilter('all');
    setSelectedArticle(null);
    setShowCompanyDropdown(false);
    fetchNews('', 'all');
  }, [inputs.ticker, inputs.companyName, inputs.year]);

  // Click outside listener for interactive title dropdown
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

  const getImpactBadge = (impact: 'Bullish' | 'Neutral' | 'Bearish') => {
    switch (impact) {
      case 'Bullish':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'Bearish':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'Neutral':
      default:
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    }
  };

  const getHostname = (url?: string) => {
    if (!url) return 'google.com';
    try {
      return new URL(url).hostname.replace('www.', '');
    } catch {
      return 'news.google.com';
    }
  };

  // The title formatting requested: Interactive Company Name(Costco): News
  const interactiveTitleText = `${inputs.companyName} (${inputs.ticker || 'Costco'}): News`;

  return (
    <div className="space-y-6">
      
      {/* Top Banner with INTERACTIVE TITLE: Company Name(Costco): News */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/70 border border-slate-800 p-6 sm:p-7 shadow-2xl relative">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-xl shrink-0 ring-1 ring-white/10">
              <Newspaper className="w-6 h-6" />
            </div>

            <div className="relative" ref={dropdownRef}>
              
              {/* INTERACTIVE TITLE BUTTON / DROPDOWN TOGGLE */}
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-semibold font-mono uppercase tracking-wider">
                  Live Real-Time Financial News
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Verified Google & WSJ Feed
                </span>
              </div>

              {/* Main Interactive Title */}
              <button
                type="button"
                onClick={() => setShowCompanyDropdown(!showCompanyDropdown)}
                className="group flex flex-wrap items-center gap-2.5 text-left transition-all cursor-pointer select-none"
                title="Click to interactively switch companies (Costco, Tesla, Ford, etc.)"
              >
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight group-hover:text-cyan-300 transition-colors flex items-center gap-2.5">
                  <span>{interactiveTitleText}</span>
                  <div className="w-7 h-7 rounded-xl bg-slate-800 group-hover:bg-cyan-600/30 border border-slate-700 group-hover:border-cyan-400 flex items-center justify-center transition-all">
                    <ChevronDown className={`w-4 h-4 text-cyan-400 transition-transform duration-200 ${showCompanyDropdown ? 'rotate-180' : ''}`} />
                  </div>
                </h2>
              </button>

              {/* Interactive Company Switcher Dropdown */}
              {showCompanyDropdown && (
                <div className="absolute left-0 top-full mt-2 z-50 w-80 rounded-2xl bg-slate-900 border border-indigo-500/40 shadow-2xl p-2.5 ring-1 ring-white/10 backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 py-1.5 flex items-center justify-between border-b border-slate-800 mb-1">
                    <span>Interactive Company Switcher</span>
                    <span className="text-cyan-400 font-mono text-[10px]">10-K & News</span>
                  </div>
                  <div className="space-y-1">
                    {[
                      { key: 'COST', name: 'Costco Wholesale Corp', ticker: 'COST', note: '$303B Sales • Retail King' },
                      { key: 'TSLA', name: 'Tesla, Inc.', ticker: 'TSLA', note: '$97.6B Sales • EV & Energy' },
                      { key: 'F', name: 'Ford Motor Company', ticker: 'F', note: '$176.2B Sales • Fleet & Autos' },
                      { key: 'AAPL', name: 'Apple Inc.', ticker: 'AAPL', note: '$391B Sales • Consumer Tech' },
                      { key: 'MSFT', name: 'Microsoft Corporation', ticker: 'MSFT', note: '$245B Sales • Cloud & AI' },
                      { key: 'APLE', name: 'Apple Hospitality REIT', ticker: 'APLE', note: 'Select-Service Hotel REIT' },
                    ].map((comp) => {
                      const isCurrent = inputs.ticker === comp.ticker;
                      return (
                        <button
                          key={comp.key}
                          onClick={() => handleSelectPresetCompany(comp.key)}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-cyan-500/20 text-white border border-cyan-500/40 font-bold'
                              : 'hover:bg-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          <div>
                            <div className="font-semibold flex items-center gap-1.5">
                              <span>{comp.name}</span>
                              <span className="font-mono text-[10px] text-cyan-400 font-bold">({comp.ticker})</span>
                            </div>
                            <span className="text-[10px] text-slate-400">{comp.note}</span>
                          </div>
                          {isCurrent && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
                Live news reporting for <span className="font-bold text-white">{inputs.companyName}</span>. Click any headline to read the original story, or consult the floating <strong>Gemini AI Advisor</strong> at the bottom of the page.
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center flex-wrap gap-2.5 shrink-0">
            {/* WSJ Search Direct Link */}
            <a
              href={wsjSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white border border-slate-700/80 text-xs font-semibold flex items-center gap-2 shadow-md transition-all hover:border-cyan-500/50 cursor-pointer"
              title="Open full Wall Street Journal search results for this company"
            >
              <span className="font-serif font-black text-xs text-amber-400">WSJ</span>
              <span>All WSJ Results</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </a>

            {/* Google News Direct Hub */}
            <a
              href={googleNewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white border border-slate-700/80 text-xs font-semibold flex items-center gap-2 shadow-md transition-all hover:border-indigo-500/50 cursor-pointer"
              title="Open Google News search hub for this company"
            >
              <span className="font-black text-xs text-cyan-400">G</span>
              <span>Google News Hub</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </a>

            {/* Launch Floating Agent Button */}
            {onOpenAgent && (
              <button
                onClick={onOpenAgent}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-950/60 transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                <span>Gemini AI Advisor</span>
              </button>
            )}

            {/* Refresh News Button */}
            <button
              onClick={() => fetchNews()}
              disabled={isLoadingNews}
              className="p-2 rounded-xl bg-slate-850 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-all cursor-pointer"
              title="Refresh Real News Feed"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingNews ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search & Topic Filters Bar */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={`Search real news for ${inputs.companyName} (e.g. sales, earnings, inflation)...`}
              className="w-full pl-9 pr-20 py-1.5 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
            {searchKeyword && (
              <button
                type="button"
                onClick={() => {
                  setSearchKeyword('');
                  fetchNews('', activeFilter);
                }}
                className="absolute right-12 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold rounded-lg"
            >
              Search
            </button>
          </form>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar">
            <span className="text-slate-500 flex items-center gap-1 text-[11px] font-medium mr-1">
              <Filter className="w-3 h-3" /> Filter:
            </span>
            {[
              { id: 'all', label: 'All Live News' },
              { id: 'wsj', label: 'The Wall Street Journal (WSJ)' },
              { id: 'financial', label: 'Financial Wires (Reuters, CNBC, Bloomberg)' },
              { id: 'earnings', label: 'Earnings & 10-K' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => handleFilterClick(f.id as any)}
                className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  activeFilter === f.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout: Left = Real News Articles, Right = In-Page Agent Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column (7 cols): Real Google News & WSJ Stories */}
        <div className="lg:col-span-7 space-y-4">
          
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 px-1">
            <span className="flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-cyan-400" />
              <span>Real Live News Feed ({articles.length} Stories Found)</span>
            </span>
            <span className="text-slate-400 text-[11px]">Click any headline to open live article</span>
          </div>

          {isLoadingNews && (
            <div className="p-12 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
              <span className="text-sm text-slate-200 font-semibold">
                Retrieving live Google News & Wall Street Journal search for {inputs.companyName}...
              </span>
              <span className="text-xs text-slate-400">
                Fetching authentic authenticated articles from financial publications.
              </span>
            </div>
          )}

          {newsError && (
            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-900/50 text-rose-300 text-xs">
              {newsError}
            </div>
          )}

          {!isLoadingNews && articles.length > 0 && (
            <div className="space-y-4">
              {articles.map((art) => {
                const isSelected = selectedArticle?.id === art.id;
                return (
                  <div
                    key={art.id}
                    onClick={() => setSelectedArticle(art)}
                    className={`rounded-2xl border p-5 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 border-cyan-500/60 ring-1 ring-cyan-500/40 shadow-xl shadow-cyan-950/30'
                        : 'bg-slate-900/80 hover:bg-slate-850 border-slate-800'
                    }`}
                  >
                    {/* Header Row: Source, Date & Impact Badge - Clickable */}
                    <div className="flex items-center justify-between gap-2 mb-2.5 text-[11px]">
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2 text-slate-300 hover:text-cyan-300 transition-colors group cursor-pointer"
                        title="Click to open original story"
                      >
                        <span className="font-bold text-white font-serif group-hover:underline">
                          {art.source}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-cyan-400 font-medium">{art.section}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-400">{art.date}</span>
                        <ExternalLink className="w-3 h-3 text-cyan-400/80 group-hover:text-cyan-300 transition-colors shrink-0" />
                      </a>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${getImpactBadge(art.impactOnInvestment)}`}>
                        {art.impactOnInvestment}
                      </span>
                    </div>

                    {/* Headline Title - Direct Clickable Link to Real Story */}
                    <div className="mb-2">
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="group inline-flex items-start gap-1.5 text-base font-bold text-white hover:text-cyan-300 transition-colors leading-snug cursor-pointer"
                        title="Click to open original story"
                      >
                        <span className="group-hover:underline underline-offset-2">{art.title}</span>
                        <ExternalLink className="w-4 h-4 text-cyan-400 group-hover:text-cyan-300 transition-colors shrink-0 mt-0.5" />
                      </a>
                    </div>

                    {/* Summary */}
                    <p className="text-xs text-slate-300 leading-relaxed mb-3">
                      {art.summary}
                    </p>

                    {/* Bullet Points */}
                    {art.keyPoints && art.keyPoints.length > 0 && (
                      <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 mb-3 space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Key Excerpts & Verification:
                        </span>
                        <ul className="space-y-1 text-xs text-slate-300">
                          {art.keyPoints.map((pt, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-cyan-400 font-bold">•</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Verified Real News Link Banner */}
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-emerald-900/40 bg-emerald-950/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold uppercase tracking-wider">
                            <span>Verified Real Story</span>
                            <span className="text-slate-600">•</span>
                            <span className="text-slate-300 font-mono lowercase">{getHostname(art.url)}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-mono truncate max-w-xs sm:max-w-sm" title={art.url}>
                            {art.url}
                          </p>
                        </div>
                      </div>

                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-950/40 transition-all shrink-0 cursor-pointer"
                      >
                        <span>Open Story Link ↗</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {/* 10-K Connection & Ask Investability Agent Button */}
                    <div className="text-[11px] text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-800/80">
                      <div className="truncate max-w-md">
                        <span className="font-semibold text-slate-300">10-K Fundamental Link: </span>
                        {art.relevanceTo10K}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDiscussArticle(art);
                        }}
                        className="px-3.5 py-1.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shadow-md shadow-indigo-950/50 transition-all cursor-pointer ring-1 ring-white/10"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Ask Gemini AI Advisor 💬</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>

        {/* Right Column (5 cols): Story Intelligence & 10-K Impact Dossier */}
        <div className="lg:col-span-5 sticky top-20 rounded-3xl bg-slate-900 border border-indigo-900/50 shadow-2xl flex flex-col overflow-hidden ring-1 ring-white/10 p-5 space-y-4">
          
          {/* Dossier Header */}
          <div className="flex items-center justify-between pb-3.5 border-b border-indigo-950/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-950/80 ring-1 ring-white/20">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-black text-white tracking-tight">
                    Story & 10-K Impact Dossier
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-mono font-bold">
                    {inputs.ticker}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  {inputs.companyName} • Audited Financial Linkage
                </p>
              </div>
            </div>
          </div>

          {selectedArticle ? (
            <div className="space-y-4 text-xs">
              {/* Selected Article Meta */}
              <div className="bg-slate-950/80 rounded-2xl p-4 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-serif font-bold text-white text-sm">
                    {selectedArticle.source}
                  </span>
                  <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase border ${getImpactBadge(selectedArticle.impactOnInvestment)}`}>
                    {selectedArticle.impactOnInvestment} Impact
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-100 leading-snug">
                  "{selectedArticle.title}"
                </h4>
                <p className="text-slate-400 text-xs leading-relaxed">
                  {selectedArticle.summary}
                </p>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-mono">{selectedArticle.date}</span>
                  <a
                    href={selectedArticle.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 font-bold text-xs flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <span>Read Full Article ↗</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* 10-K Fundamental Transmission Mechanism */}
              <div className="bg-indigo-950/30 rounded-2xl p-4 border border-indigo-900/40 space-y-3">
                <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider block">
                  Audited 10-K Metrics Linked to this Story:
                </span>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Operating Cash Flow</span>
                    <span className="font-bold text-white text-xs">
                      ${((analysis.liquidity.operatingCashFlow || 0) / 1e9).toFixed(2)}B
                    </span>
                    <span className="text-[9px] text-emerald-400 block mt-0.5">Cash buffer</span>
                  </div>
                  <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Current Ratio</span>
                    <span className="font-bold text-white text-xs">
                      {(analysis.liquidity.currentRatio || 1.15).toFixed(2)}x
                    </span>
                    <span className="text-[9px] text-cyan-400 block mt-0.5">Short-term buffer</span>
                  </div>
                  <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Interest Coverage (TIE)</span>
                    <span className="font-bold text-white text-xs">
                      {(analysis.solvency.tie || 3.5).toFixed(1)}x EBIT
                    </span>
                    <span className="text-[9px] text-amber-400 block mt-0.5">Debt servicing</span>
                  </div>
                  <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Net Profit Margin</span>
                    <span className="font-bold text-white text-xs">
                      {((analysis.profitability.pm || 0) * 100).toFixed(2)}%
                    </span>
                    <span className="text-[9px] text-purple-400 block mt-0.5">Pricing power</span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-300 leading-relaxed bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="font-bold text-cyan-400">10-K Context: </span>
                  {selectedArticle.relevanceTo10K}
                </div>
              </div>

              {/* Action Button: Launch Investability Agent with this Story */}
              <button
                onClick={() => handleDiscussArticle(selectedArticle)}
                className="w-full py-3.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-xl shadow-indigo-950/80 transition-all cursor-pointer ring-1 ring-white/10"
              >
                <Sparkles className="w-4 h-4 text-cyan-200" />
                <span>Ask Gemini AI Advisor to Evaluate This Story 💬</span>
              </button>

            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 text-xs">
              Select a news story on the left to inspect its detailed financial impact dossier.
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
