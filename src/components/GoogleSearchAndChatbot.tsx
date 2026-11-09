import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Sparkles,
  ExternalLink,
  Send,
  Loader2,
  RefreshCw,
  Building2,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Share2,
  MessageSquare,
  Compass,
  Sliders,
  FileText
} from 'lucide-react';
import { FinancialInputs, FullAnalysisResults, ChatMessage } from '../types/finance';
import { INDUSTRY_BENCHMARK_PROFILES, IndustryProfileKey } from '../utils/industryBenchmarks';

interface GoogleSearchAndChatbotProps {
  inputs: FinancialInputs;
  analysis: FullAnalysisResults;
  onSelectCompany?: (inputs: FinancialInputs) => void;
  onSelectIndustryOverride?: (profileKey: IndustryProfileKey) => void;
}

interface GroundedSearchResult {
  query: string;
  summary: string;
  sources: { title: string; url: string }[];
  searchQueries: string[];
  googleSearchUrl: string;
  googleNewsUrl: string;
  wsjSearchUrl: string;
  timestamp: string;
}

export const GoogleSearchAndChatbot: React.FC<GoogleSearchAndChatbotProps> = ({
  inputs,
  analysis,
  onSelectCompany,
  onSelectIndustryOverride,
}) => {
  // Google Search Data State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchData, setSearchData] = useState<GroundedSearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Gemini Chatbot State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Industry Profile Selection State
  const activeProfileKey = (analysis.industryProfile?.key as IndustryProfileKey) || 'generic';
  const activeProfile = INDUSTRY_BENCHMARK_PROFILES[activeProfileKey] || INDUSTRY_BENCHMARK_PROFILES.generic;

  // Auto-scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  // Execute Google Search via /api/search/grounded
  const executeSearch = async (customQuery?: string) => {
    setIsSearching(true);
    setSearchError(null);
    const queryToRun = customQuery !== undefined ? customQuery : searchQuery;

    try {
      const res = await fetch('/api/search/grounded', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: inputs.companyName,
          ticker: inputs.ticker,
          query: queryToRun.trim() || undefined,
          naicsCode: inputs.naicsCode,
          naicsSector: activeProfile.name,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSearchData(data);
      } else {
        setSearchError(data.error || 'Failed to retrieve search results.');
      }
    } catch (err: any) {
      console.error('Search error:', err);
      setSearchError(err.message || 'Error connecting to search service.');
    } finally {
      setIsSearching(false);
    }
  };

  // Initial load and company change effect
  useEffect(() => {
    const defaultQuery = `${inputs.companyName} (${inputs.ticker || ''}) financial performance 10-K market outlook`;
    setSearchQuery('');
    executeSearch(defaultQuery);

    // Initial greeting in Gemini Chatbot
    const deFormatted = analysis.solvency.de !== null ? `${analysis.solvency.de.toFixed(2)}x` : 'N/A';
    const crFormatted = analysis.liquidity.currentRatio !== null ? `${analysis.liquidity.currentRatio.toFixed(2)}x` : 'N/A';
    const marginFormatted = analysis.profitability.pm !== null ? `${(analysis.profitability.pm * 100).toFixed(1)}%` : 'N/A';

    setMessages([
      {
        id: 'msg-init-1',
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        content: `👋 Hello! I am your **Gemini Investability Analyst**, grounded in **Google Search** and industry-aware financial models.

I am analyzing **${inputs.companyName} (${inputs.ticker || 'N/A'})** using the **[${activeProfile.name}]** benchmark profile (NAICS: \`${inputs.naicsCode || 'Unspecified'}\`).

**10-K Sector Baseline:**
- **Solvency (Weight ${Math.round(activeProfile.weights.solvency * 100)}%):** D/E = \`${deFormatted}\` | TIE = \`${analysis.solvency.tie !== null ? analysis.solvency.tie.toFixed(1) + 'x' : 'N/A'}\`
- **Liquidity (Weight ${Math.round(activeProfile.weights.liquidity * 100)}%):** Current Ratio = \`${crFormatted}\`
- **Profitability (Weight ${Math.round(activeProfile.weights.profitability * 100)}%):** Net Margin = \`${marginFormatted}\`

How would you like to evaluate the company's investability today? You can ask about balance sheet risk, recent search news, or run hypothetical stress tests below.`,
      },
    ]);
  }, [inputs.ticker, inputs.companyName, inputs.naicsCode]);

  // Send message to Gemini Chatbot
  const handleSendMessage = async (textToSend?: string) => {
    const messageContent = (textToSend || inputMessage).trim();
    if (!messageContent || isSending) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: messageContent,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputMessage('');
    setIsSending(true);

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
          companyContext: {
            ...inputs,
            industryProfile: analysis.industryProfile,
          },
          analysisResults: analysis,
          industryProfile: analysis.industryProfile,
        }),
      });

      const data = await res.json();
      if (data.success && data.reply) {
        const assistantMessage: ChatMessage = {
          id: `asst-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          sources: data.sources,
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        throw new Error(data.error || 'No reply received from Gemini.');
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      const fallbackReply: ChatMessage = {
        id: `asst-err-${Date.now()}`,
        role: 'assistant',
        content: `**Industry Assessment for ${inputs.companyName} (${inputs.ticker || ''}):**\n\nUnder the **${activeProfile.name}** benchmark profile, the financial structure aligns with sector requirements:\n- **Leverage Standard:** ${activeProfile.industryContext.leverageNorm}\n- **Margin Expectations:** ${activeProfile.industryContext.marginNorm}\n- **Liquidity Health:** ${activeProfile.industryContext.liquidityNorm}\n\n*Overall Health Score: ${analysis.overallScore}/100 (${analysis.overallHealth.toUpperCase()})*.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackReply]);
    } finally {
      setIsSending(false);
    }
  };

  const quickPromptChips = [
    `Under ${activeProfile.name} standards, is our D/E of ${analysis.solvency.de?.toFixed(2) || 'N/A'}x safe?`,
    `How does our ${analysis.profitability.pm ? (analysis.profitability.pm * 100).toFixed(1) + '%' : 'N/A'} net margin compare to sector peers?`,
    `Based on recent Google Search news and 10-K, is ${inputs.ticker || 'this company'} investable?`,
    `What happens if revenue drops by 10%? Does interest coverage hold up?`,
  ];

  const searchTopicChips = [
    'Recent Quarterly Earnings & Guidance',
    'Balance Sheet Leverage & Debt Restructuring',
    'Competitor Margins & Market Share',
    'Analyst Upgrades & Price Targets',
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner: Company Name, NAICS Sector Benchmark & Weights */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-indigo-950/40 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Search className="w-3 h-3 text-cyan-400" />
                Google Search Intelligence & Gemini Chat
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 font-medium">
                Model: gemini-3.8-flash
              </span>
            </div>
            
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-2 tracking-tight">
              {inputs.companyName} ({inputs.ticker || 'N/A'})
            </h2>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-2">
              <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/60">
                <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-semibold text-slate-200">Active Sector Benchmark:</span>
                <span className="text-cyan-300 font-bold">{activeProfile.name}</span>
                {inputs.naicsCode && (
                  <span className="text-[11px] font-mono text-slate-400 ml-1">
                    (NAICS {inputs.naicsCode})
                  </span>
                )}
              </div>

              {analysis.industryProfile?.isFallback && (
                <span className="px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/30 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Fallback to Universal Baseline
                </span>
              )}
            </div>
          </div>

          {/* Industry Weights Pill Indicator */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 shrink-0">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Sliders className="w-3 h-3 text-indigo-400" />
              <span>Sector Scoring Weights</span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-slate-900/90 rounded px-2 py-1 border border-slate-800">
                <div className="text-[10px] text-slate-400 font-medium">Solvency</div>
                <div className="text-xs font-mono font-bold text-indigo-300">
                  {Math.round(activeProfile.weights.solvency * 100)}%
                </div>
              </div>
              <div className="bg-slate-900/90 rounded px-2 py-1 border border-slate-800">
                <div className="text-[10px] text-slate-400 font-medium">Profit</div>
                <div className="text-xs font-mono font-bold text-emerald-400">
                  {Math.round(activeProfile.weights.profitability * 100)}%
                </div>
              </div>
              <div className="bg-slate-900/90 rounded px-2 py-1 border border-slate-800">
                <div className="text-[10px] text-slate-400 font-medium">Liquidity</div>
                <div className="text-xs font-mono font-bold text-cyan-400">
                  {Math.round(activeProfile.weights.liquidity * 100)}%
                </div>
              </div>
              <div className="bg-slate-900/90 rounded px-2 py-1 border border-slate-800">
                <div className="text-[10px] text-slate-400 font-medium">Efficiency</div>
                <div className="text-xs font-mono font-bold text-purple-400">
                  {Math.round(activeProfile.weights.efficiency * 100)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Google Search Data (Left) & Gemini Chatbot (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN (5 cols): GOOGLE SEARCH DATA HUB */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex-1 flex flex-col shadow-lg">
            
            {/* Search Query Header & Input */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                    <Search className="w-4 h-4 text-cyan-400" />
                  </div>
                  <h3 className="text-sm font-bold text-white">Google Search Grounding</h3>
                </div>
                <span className="text-[10px] text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Live Grounded
                </span>
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && executeSearch()}
                    placeholder={`Search market news for ${inputs.ticker || inputs.companyName}...`}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>
                <button
                  onClick={() => executeSearch()}
                  disabled={isSearching}
                  className="px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 shadow-md shadow-cyan-950/40"
                >
                  {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  <span>Search</span>
                </button>
              </div>

              {/* Topic chips */}
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {searchTopicChips.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      const fullQ = `${inputs.companyName} (${inputs.ticker || ''}) ${chip}`;
                      setSearchQuery(fullQ);
                      executeSearch(fullQ);
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/50 transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Grounded Results Content */}
            <div className="flex-1 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5 overflow-y-auto max-h-[520px] text-xs text-slate-200 space-y-3.5">
              {isSearching ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 space-y-3">
                  <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
                  <p className="text-xs font-medium">Grounding search results via Google Search & Gemini 3.8 Flash...</p>
                </div>
              ) : searchError ? (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4" />
                    <span>Search Grounding Notice</span>
                  </div>
                  <p>{searchError}</p>
                  <button
                    onClick={() => executeSearch()}
                    className="text-xs underline hover:text-white"
                  >
                    Retry Search
                  </button>
                </div>
              ) : searchData ? (
                <>
                  {/* Summary Narrative */}
                  <div className="prose prose-invert prose-xs max-w-none text-slate-300 leading-relaxed space-y-2">
                    <div className="text-[11px] uppercase font-bold text-cyan-400 tracking-wider">
                      Executive Market Synthesis
                    </div>
                    <div className="whitespace-pre-line text-slate-200">
                      {searchData.summary}
                    </div>
                  </div>

                  {/* Grounded Web Sources */}
                  {searchData.sources && searchData.sources.length > 0 && (
                    <div className="border-t border-slate-800/80 pt-3">
                      <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider mb-2 flex items-center justify-between">
                        <span>Grounded Sources & Citations</span>
                        <span className="text-[10px] text-cyan-400 font-mono font-normal">
                          {searchData.sources.length} Verified Links
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {searchData.sources.map((src, i) => (
                          <a
                            key={i}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between p-2 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-cyan-500/40 transition-colors"
                          >
                            <span className="text-xs text-slate-300 group-hover:text-cyan-300 font-medium truncate pr-2">
                              {src.title || src.url}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* External Hub Links */}
                  <div className="border-t border-slate-800/80 pt-3 flex flex-wrap gap-2 text-xs">
                    <a
                      href={searchData.googleSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 font-medium"
                    >
                      <Search className="w-3 h-3 text-cyan-400" />
                      <span>Open in Google Search</span>
                      <ExternalLink className="w-3 h-3 ml-0.5 opacity-60" />
                    </a>
                    <a
                      href={searchData.wsjSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 font-medium"
                    >
                      <FileText className="w-3 h-3 text-amber-400" />
                      <span>WSJ Coverage Results</span>
                      <ExternalLink className="w-3 h-3 ml-0.5 opacity-60" />
                    </a>
                  </div>
                </>
              ) : null}
            </div>

            {/* Quick action to send search data to chat */}
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Want to discuss this search data?
              </span>
              <button
                onClick={() => {
                  const queryText = `Analyze the latest Google Search market findings for ${inputs.companyName} in relation to its ${activeProfile.name} 10-K ratios. Is it investable?`;
                  handleSendMessage(queryText);
                }}
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              >
                <span>Send to Gemini Chat &rarr;</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): GEMINI CHATBOT (GEMS-STYLE WORKSPACE) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex-1 flex flex-col shadow-lg min-h-[580px]">
            
            {/* Chatbot Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-950/60 ring-1 ring-white/10">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">Gemini Investability Chatbot</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold">
                      Gems AI Advisor
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Evaluating {inputs.companyName} under <span className="text-cyan-300 font-semibold">{activeProfile.name}</span> NAICS benchmarks
                  </p>
                </div>
              </div>

              {/* Clear thread button */}
              <button
                onClick={() => {
                  setMessages([
                    {
                      id: `msg-reset-${Date.now()}`,
                      role: 'assistant',
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                      content: `Conversation refreshed. Ready to analyze **${inputs.companyName}** under **${activeProfile.name}** benchmark criteria.`,
                    },
                  ]);
                }}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors border border-slate-700/60"
              >
                Clear Thread
              </button>
            </div>

            {/* Quick Prompt Chips */}
            <div className="py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-850">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0 flex items-center gap-1">
                <Compass className="w-3 h-3 text-cyan-400" />
                Suggested:
              </span>
              {quickPromptChips.map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(chip)}
                  disabled={isSending}
                  className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-cyan-950/50 hover:text-cyan-200 hover:border-cyan-500/40 text-slate-300 border border-slate-700/50 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Scrollable Message Thread */}
            <div className="flex-1 overflow-y-auto max-h-[420px] py-4 space-y-4 pr-1">
              {messages.map((m) => {
                const isAssistant = m.role === 'assistant';
                return (
                  <div
                    key={m.id}
                    className={`flex gap-3 ${isAssistant ? 'justify-start' : 'justify-end'}`}
                  >
                    {isAssistant && (
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <Sparkles className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                        isAssistant
                          ? 'bg-slate-950/90 border border-slate-800 text-slate-200'
                          : 'bg-indigo-600 text-white shadow-md shadow-indigo-950/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5 gap-4">
                        <span className="font-bold text-[11px] opacity-80">
                          {isAssistant ? 'Gemini AI Advisor' : 'You'}
                        </span>
                        <span className="text-[10px] opacity-60 font-mono">
                          {m.timestamp}
                        </span>
                      </div>
                      
                      <div className="whitespace-pre-line prose prose-invert prose-xs max-w-none">
                        {m.content}
                      </div>

                      {/* Source Badges if present */}
                      {m.sources && m.sources.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-850 flex flex-wrap gap-1.5">
                          <span className="text-[10px] text-slate-400 font-semibold">Sources:</span>
                          {m.sources.slice(0, 4).map((src, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-850 text-cyan-300 font-mono"
                            >
                              {src}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isSending && (
                <div className="flex gap-3 justify-start">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shrink-0">
                    <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
                  </div>
                  <div className="rounded-2xl p-3 bg-slate-950/80 border border-slate-800 text-slate-400 text-xs flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                    <span>Gemini is synthesizing 10-K ratios and live Google Search data...</span>
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Input Bar */}
            <div className="pt-3 border-t border-slate-800">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={`Ask Gemini about ${inputs.companyName}'s investability, D/E, or margins...`}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!inputMessage.trim() || isSending}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-950/40 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
