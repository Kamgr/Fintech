import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Send,
  Loader2,
  Newspaper,
  Compass,
  CheckCircle,
  XCircle,
  HelpCircle,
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

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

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
    setMessages([
      {
        id: 'intro',
        role: 'assistant',
        content: `I have reviewed the Form 10-K filings and deterministic ratios for ${inputs.companyName} (${inputs.ticker}). Ask me about investment safety, debt coverage, margin sensitivity, or market catalysts.`,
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
        setMessages((prev) => [
          ...prev,
          {
            id: String(Date.now() + 1),
            role: 'assistant',
            content: `Unable to process request: ${resData.error || 'Unknown error'}. Please try again.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: `Error connecting to AI service: ${e.message}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const getVerdictStyle = (verdict?: string) => {
    switch (verdict) {
      case 'Strong / Low Risk':
        return { text: 'text-emerald-400', icon: ShieldCheck };
      case 'Adequate / Stable':
        return { text: 'text-blue-400', icon: ShieldCheck };
      case 'Moderate Risk':
        return { text: 'text-amber-400', icon: AlertTriangle };
      case 'High Risk':
        return { text: 'text-rose-400', icon: ShieldAlert };
      default:
        return { text: 'text-violet-400', icon: HelpCircle };
    }
  };

  const verdictStyle = getVerdictStyle(report?.safetyVerdict);
  const VerdictIcon = verdictStyle.icon;

  return (
    <div className="space-y-8">
      {/* Safety Verdict Canvas */}
      <section className="rounded-[24px] bg-[#131317] border border-white/[0.08] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#a1a1aa] mb-1">
              <span className="font-mono font-semibold text-[#f5f5f7]">{inputs.ticker}</span>
              <span aria-hidden="true">·</span>
              <span>Gemini AI + Google Search Grounding</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#f5f5f7] tracking-tight">
              {inputs.companyName} Investment Safety Verdict
            </h2>
          </div>

          <button
            type="button"
            onClick={fetchSafetyReport}
            disabled={isLoadingReport}
            className="px-4 py-2 bg-[#1c1c22] hover:bg-[#24242c] text-[#f5f5f7] rounded-xl text-xs font-semibold inline-flex items-center gap-2 border border-white/[0.1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingReport ? 'animate-spin' : ''}`} />
            <span>{isLoadingReport ? 'Analyzing...' : 'Refresh Assessment'}</span>
          </button>
        </div>

        {isLoadingReport && (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 className="w-7 h-7 text-blue-400 animate-spin" />
            <p className="text-sm font-medium text-[#f5f5f7]">
              Evaluating 10-K solvency and recent news catalysts...
            </p>
            <p className="text-xs text-[#a1a1aa]">
              Reviewing liquidity cushion, debt maturity, interest coverage, and market outlook.
            </p>
          </div>
        )}

        {reportError && (
          <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300 text-xs">
            {reportError}
          </div>
        )}

        {!isLoadingReport && report && (
          <div className="space-y-6">
            {/* Key Verdict Metrics Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-5 border-b border-white/[0.07]">
              <div>
                <span className="text-xs text-[#a1a1aa] block mb-1">Composite Safety Score</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-display font-bold tabular-nums text-[#f5f5f7]">
                    {report.safetyScore}
                  </span>
                  <span className="text-xs font-mono text-[#71717a]">/ 100</span>
                </div>
                <div className={`mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold ${verdictStyle.text}`}>
                  <VerdictIcon className="w-3.5 h-3.5" />
                  <span>{report.safetyVerdict}</span>
                </div>
              </div>

              <div className="md:border-l md:border-white/[0.07] md:pl-6">
                <span className="text-xs text-[#a1a1aa] block mb-1">Analyst Stance</span>
                <span className="text-xl font-display font-bold text-[#f5f5f7]">
                  {report.recommendation}
                </span>
              </div>

              <div className="md:border-l md:border-white/[0.07] md:pl-6">
                <span className="text-xs text-[#a1a1aa] block mb-1">Suggested Horizon</span>
                <span className="text-sm font-medium text-[#d4d4d8]">
                  {report.suggestedHorizon || 'Medium to Long-Term'}
                </span>
              </div>
            </div>

            {/* Thesis Summary */}
            <div className="space-y-2 text-sm text-[#d4d4d8] leading-relaxed whitespace-pre-line">
              <h3 className="text-sm font-display font-semibold text-[#f5f5f7]">
                Executive Investment Thesis
              </h3>
              <p>{report.summary}</p>
            </div>

            {/* Recent News Impact */}
            {report.recentNewsAnalysis && report.recentNewsAnalysis.length > 0 && (
              <div className="pt-5 border-t border-white/[0.07] space-y-4">
                <div className="flex items-center gap-2 text-sm font-display font-semibold text-[#f5f5f7]">
                  <Newspaper className="w-4 h-4 text-blue-400" />
                  <span>Recent News & Market Stories</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  {report.recentNewsAnalysis.map((news, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="text-xs font-semibold text-[#f5f5f7] leading-snug">
                          {news.headline}
                        </h4>
                        <span
                          className={`text-xs font-medium shrink-0 ${
                            news.impact === 'Positive'
                              ? 'text-emerald-400'
                              : news.impact === 'Negative'
                              ? 'text-rose-400'
                              : 'text-[#a1a1aa]'
                          }`}
                        >
                          {news.impact}
                        </span>
                      </div>
                      <p className="text-xs text-[#a1a1aa] leading-relaxed">{news.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bull vs Bear Case Hairline Split */}
            <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x md:divide-white/[0.07] divide-y md:divide-y-0 divide-white/[0.07] pt-5 border-t border-white/[0.07]">
              <div className="pb-5 md:pb-0 md:pr-6 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <CheckCircle className="w-4 h-4" />
                  <span>Bull Case & Defensive Moats</span>
                </div>
                <ul className="space-y-2 text-xs text-[#d4d4d8]">
                  {report.bullCase?.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-emerald-400 font-mono">—</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-5 md:pt-0 md:pl-6 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-400">
                  <XCircle className="w-4 h-4" />
                  <span>Bear Case & Solvency Risks</span>
                </div>
                <ul className="space-y-2 text-xs text-[#d4d4d8]">
                  {report.bearCase?.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-rose-400 font-mono">—</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Key Risks to Monitor */}
            {report.keyRisksToWatch && (
              <div className="pt-5 border-t border-white/[0.07] space-y-2 text-xs">
                <span className="font-semibold text-[#f5f5f7] inline-flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-amber-400" />
                  <span>Key Forward Catalysts & Risk Monitors</span>
                </span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#a1a1aa]">
                  {report.keyRisksToWatch.map((risk, i) => (
                    <span key={i}>
                      {i > 0 && <span className="mr-3 text-[#71717a]" aria-hidden="true">·</span>}
                      {risk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Interactive Risk Chat */}
      <section className="rounded-[24px] bg-[#131317] border border-white/[0.08] flex flex-col h-[500px] overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.07] bg-[#0b0b0e] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <div>
              <h3 className="text-sm font-display font-semibold text-[#f5f5f7]">
                Investment Risk Conversation
              </h3>
              <p className="text-xs text-[#a1a1aa]">
                Ask about debt covenants, liquidity shocks, margins, or peer positioning
              </p>
            </div>
          </div>
          <span className="text-xs text-[#71717a] font-mono">Gemini AI</span>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 space-y-2 ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#19191f] border border-white/[0.07] text-[#e4e4e7]'
                }`}
              >
                <div className="whitespace-pre-line leading-relaxed">{m.content}</div>
                {m.sources && m.sources.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.08] text-[11px] text-[#a1a1aa]">
                    Sources: {m.sources.slice(0, 3).join(' · ')}
                  </div>
                )}
              </div>
              <span className="text-[11px] text-[#71717a] mt-1 px-1 font-mono tabular-nums">
                {m.timestamp}
              </span>
            </div>
          ))}
          {isSendingMessage && (
            <div className="inline-flex items-center gap-2 text-xs text-blue-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing fundamentals and recent market stories...</span>
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        <div className="px-4 py-2.5 border-t border-white/[0.07] bg-[#0b0b0e] overflow-x-auto flex gap-2 no-scrollbar">
          {[
            `Is it safe to invest in ${inputs.ticker} right now?`,
            `How vulnerable is debt to higher rates?`,
            `What happens if revenue drops 15%?`,
            `Explain Current Ratio and cash buffer.`,
          ].map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleSendMessage(prompt)}
              disabled={isSendingMessage}
              className="px-3 py-1.5 rounded-lg bg-[#18181d] hover:bg-[#222229] text-[#d4d4d8] hover:text-white border border-white/[0.08] text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-white/[0.07] bg-[#0b0b0e] flex items-center gap-2.5">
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
            placeholder={`Ask about ${inputs.companyName} (${inputs.ticker})...`}
            className="flex-1 px-4 py-2.5 bg-[#131317] border border-white/[0.1] rounded-xl text-xs text-[#f5f5f7] placeholder-[#71717a] focus:outline-none focus:border-blue-500"
          />
          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={!inputMessage.trim() || isSendingMessage}
            aria-label="Send message"
            className="p-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl transition-colors shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
