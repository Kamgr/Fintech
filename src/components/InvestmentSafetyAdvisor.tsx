import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Send,
  Loader2,
  Newspaper,
  Compass,
  CheckCircle,
  XCircle,
  HelpCircle,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import {
  FinancialInputs,
  FullAnalysisResults,
  InvestmentSafetyReport,
  ChatMessage
} from '../types/finance';

interface InvestmentSafetyAdvisorProps {
  inputs: FinancialInputs;
  analysis: FullAnalysisResults;
}

export const InvestmentSafetyAdvisor: React.FC<InvestmentSafetyAdvisorProps> = ({
  inputs,
  analysis,
}) => {
  const [report, setReport] = useState<InvestmentSafetyReport | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Auto-fetch investment safety analysis on initial company load or when user requests
  const fetchSafetyReport = async () => {
    setIsLoadingReport(true);
    setReportError(null);
    try {
      const response = await fetch('/api/gemini/analyze-safety', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputs,
          analysisResults: analysis,
        }),
      });

      const data = await response.json();
      if (data.success && data.report) {
        setReport(data.report);
      } else {
        setReportError(data.error || 'Failed to generate investment safety report.');
      }
    } catch (err: any) {
      console.error(err);
      setReportError(err.message || 'Error communicating with Gemini AI service.');
    } finally {
      setIsLoadingReport(false);
    }
  };

  useEffect(() => {
    fetchSafetyReport();
    // Initialize chat with warm introductory greeting
    setMessages([
      {
        id: 'intro',
        role: 'assistant',
        content: `Hello! I am your AI Investment Risk Advisor powered by **Gemini 3.8 Flash** with live Google Search news grounding. I have reviewed the 10-K filings and computed risk metrics for **${inputs.companyName} (${inputs.ticker})**.\n\nAsk me anything: Is it safe to invest? How does their debt load compare? What are the key market catalysts from recent news?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [inputs.ticker, inputs.year]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || isSendingMessage) return;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsSendingMessage(true);

    try {
      const chatHistory = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: chatHistory,
          companyContext: inputs,
          analysisResults: analysis,
        }),
      });

      const resData = await res.json();
      if (resData.success && resData.reply) {
        const assistantMsg: ChatMessage = {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: resData.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          sources: resData.sources,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        const errorMsg: ChatMessage = {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: `Sorry, I encountered an issue analyzing that request: ${resData.error || 'Unknown error'}. Please try again.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, errorMsg]);
      }
    } catch (e: any) {
      const errorMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: 'assistant',
        content: `Error connecting to Gemini API: ${e.message}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const getVerdictStyle = (verdict?: string) => {
    switch (verdict) {
      case 'Strong / Low Risk':
        return { badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40', icon: ShieldCheck };
      case 'Adequate / Stable':
        return { badge: 'bg-blue-500/20 text-blue-400 border-blue-500/40', icon: ShieldCheck };
      case 'Moderate Risk':
        return { badge: 'bg-amber-500/20 text-amber-400 border-amber-500/40', icon: AlertTriangle };
      case 'High Risk':
        return { badge: 'bg-rose-500/20 text-rose-400 border-rose-500/40', icon: ShieldAlert };
      default:
        return { badge: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40', icon: HelpCircle };
    }
  };

  const verdictStyle = getVerdictStyle(report?.safetyVerdict);
  const VerdictIcon = verdictStyle.icon;

  return (
    <div className="space-y-6">
      
      {/* Top Section: AI Investment Verdict Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-900/40 p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-950">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {inputs.companyName}
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-lg bg-indigo-500/25 text-indigo-300 border border-indigo-500/40 font-mono font-bold">
                  {inputs.ticker}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  Gemini AI + Google Search Grounded
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Synthesizing {inputs.companyName} Form 10-K ratios with real-time Wall Street news, market stories, and risk conditions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchSafetyReport}
              disabled={isLoadingReport}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingReport ? 'animate-spin' : ''}`} />
              <span>{isLoadingReport ? 'Analyzing...' : 'Refresh AI Assessment'}</span>
            </button>
          </div>
        </div>

        {/* Loading / Error States */}
        {isLoadingReport && (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
            <p className="text-sm font-medium text-slate-300">
              Gathering recent news stories & evaluating 10-K financial solvency with Gemini...
            </p>
            <p className="text-xs text-slate-500">
              Analyzing liquidity cushion, debt maturity, interest rates, and earnings guidance.
            </p>
          </div>
        )}

        {reportError && (
          <div className="my-4 p-4 rounded-xl bg-rose-950/30 border border-rose-900/50 text-rose-300 text-xs">
            {reportError}
          </div>
        )}

        {/* Report Content */}
        {!isLoadingReport && report && (
          <div className="mt-6 space-y-6">
            
            {/* Verdict Hero Banner */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-950/70 p-5 rounded-xl border border-slate-800/80">
              
              {/* Score & Verdict */}
              <div className="md:col-span-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold font-mono text-white">
                    {report.safetyScore}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Safety</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                    Investment Risk Rating
                  </span>
                  <div className={`mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${verdictStyle.badge}`}>
                    <VerdictIcon className="w-3.5 h-3.5" />
                    <span>{report.safetyVerdict}</span>
                  </div>
                </div>
              </div>

              {/* Recommendation & Suggested Horizon */}
              <div className="md:col-span-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t sm:border-t-0 sm:border-l border-slate-800 sm:pl-6">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                    Analyst Recommendation
                  </span>
                  <span className="text-lg font-bold text-indigo-300">
                    {report.recommendation}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                    Target Time Horizon
                  </span>
                  <span className="text-xs font-mono font-medium text-slate-200">
                    {report.suggestedHorizon || 'Medium to Long-Term'}
                  </span>
                </div>
              </div>

            </div>

            {/* Comprehensive Summary Synthesis */}
            <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/60 text-xs text-slate-300 leading-relaxed space-y-2 whitespace-pre-line font-sans">
              <span className="font-semibold text-white block">Executive Investment Thesis:</span>
              {report.summary}
            </div>

            {/* Recent News & Stories Analysis (Real-time Grounded!) */}
            {report.recentNewsAnalysis && report.recentNewsAnalysis.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Newspaper className="w-4 h-4 text-cyan-400" />
                  <span>Recent News & Market Stories (Live Grounding)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {report.recentNewsAnalysis.map((news, idx) => {
                    const impactColor =
                      news.impact === 'Positive'
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : news.impact === 'Negative'
                        ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700';

                    return (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-semibold text-slate-200 leading-snug">
                            {news.headline}
                          </h4>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${impactColor} flex-shrink-0`}>
                            {news.impact}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {news.details}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bull Case vs Bear Case Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Bull Case */}
              <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  <CheckCircle className="w-4 h-4" />
                  <span>The Bull Case (Upside & Defensive Moats)</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {report.bullCase?.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bear Case */}
              <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-900/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-400 uppercase tracking-wider">
                  <XCircle className="w-4 h-4" />
                  <span>The Bear Case (Downside & Solvency Risks)</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {report.bearCase?.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-rose-500 font-bold">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>

            {/* Key Catalysts & Specific Risks to Watch */}
            {report.keyRisksToWatch && (
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 text-xs">
                <span className="font-semibold text-slate-300 block flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-amber-400" />
                  Key Forward-Looking Catalysts & Metrics to Monitor:
                </span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {report.keyRisksToWatch.map((risk, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-300 text-[11px]"
                    >
                      {risk}
                    </span>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}
      </div>

      {/* Bottom Section: Interactive Conversational Analyst Chat */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col h-[520px] shadow-xl overflow-hidden">
        
        {/* Chat Header */}
        <div className="p-3.5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">
                Interactive Investment Risk Chat
              </h3>
              <p className="text-[10px] text-slate-400">
                Ask specific questions about safety, debt covenants, margins, or peer competition
              </p>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 font-mono bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
            Model: Gemini 3.8 Flash
          </div>
        </div>

        {/* Chat Message List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 space-y-2 ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-xs'
                    : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-xs'
                }`}
              >
                <div className="whitespace-pre-line leading-relaxed font-sans">
                  {m.content}
                </div>

                {/* Sources & Citations if available */}
                {m.sources && m.sources.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-300 block mb-1">Grounding References:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {m.sources.slice(0, 3).map((src, i) => (
                        <span key={i} className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 truncate max-w-[200px]">
                          {src}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <span className="text-[10px] text-slate-500 mt-1 px-1 font-mono">
                {m.timestamp}
              </span>
            </div>
          ))}
          {isSendingMessage && (
            <div className="flex items-center gap-2 text-xs text-indigo-400 italic p-2 bg-slate-950/60 rounded-lg w-fit border border-slate-800">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing company fundamentals and searching recent stories...</span>
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        {/* Suggested Quick Prompt Pills */}
        <div className="p-2 border-t border-slate-800 bg-slate-950/80 overflow-x-auto flex gap-1.5 text-[11px] no-scrollbar">
          {[
            `Is it safe to invest in ${inputs.ticker} right now?`,
            `How vulnerable is their debt to high interest rates?`,
            `What do recent news stories say about their performance?`,
            `What happens if revenue drops by 15%?`,
            `Explain the Current Ratio and cash buffer.`
          ].map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(prompt)}
              disabled={isSendingMessage}
              className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 whitespace-nowrap transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-slate-800 bg-slate-950 flex items-center gap-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={`Ask about ${inputs.companyName} (${inputs.ticker}) investment safety, solvency, or news...`}
            className="flex-1 px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputMessage.trim() || isSendingMessage}
            className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl transition-all shadow-md shadow-indigo-950"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

      </div>

    </div>
  );
};
