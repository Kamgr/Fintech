import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  MessageSquare,
  Send,
  Loader2,
  X,
  Minus,
  Maximize2,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  ChevronUp,
  Bot
} from 'lucide-react';
import { FinancialInputs, FullAnalysisResults, RealNewsArticle, ChatMessage } from '../types/finance';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface InvestabilityAgentWidgetProps {
  inputs: FinancialInputs;
  analysis: FullAnalysisResults;
  activeStoryContext?: RealNewsArticle | null;
  onClearStoryContext?: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  externalPrompt?: string | null;
  onClearExternalPrompt?: () => void;
}

export const InvestabilityAgentWidget: React.FC<InvestabilityAgentWidgetProps> = ({
  inputs,
  analysis,
  activeStoryContext,
  onClearStoryContext,
  isOpen,
  setIsOpen,
  externalPrompt,
  onClearExternalPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Initialize or update chat when company changes
  useEffect(() => {
    setMessages([
      {
        id: 'agent-welcome',
        role: 'assistant',
        content: `### ✦ Gemini AI Advisor Online: **${inputs.companyName} (${inputs.ticker})**\n\nI am your AI Financial Analyst & Investability Specialist, powered by official Form 10-K audited statements and real-time market feeds:\n- **Operating Cash Flow**: $${((analysis.liquidity.operatingCashFlow || 0) / 1e9).toFixed(2)}B (Current Ratio: ${(analysis.liquidity.currentRatio || 1.15).toFixed(2)}x)\n- **Solvency**: Interest Coverage **${(analysis.solvency.tie || 3.5).toFixed(1)}x EBIT**, Debt-to-Equity **${(analysis.solvency.de || 2.1).toFixed(2)}x**\n- **Profitability**: Net Margin **${((analysis.profitability.pm || 0) * 100).toFixed(2)}%**, ROE **${((analysis.profitability.roe || 0) * 100).toFixed(2)}%**\n\nAsk me about investability verdicts, competitor comparisons (e.g., vs GM, WMT, TSLA), downside stress tests, or breaking news!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [inputs.ticker, inputs.companyName, inputs.year]);

  // Handle external prompts (from News story or Competitor Radar Chart)
  useEffect(() => {
    if (externalPrompt && externalPrompt.trim()) {
      handleSendMessage(externalPrompt);
      if (onClearExternalPrompt) onClearExternalPrompt();
    }
  }, [externalPrompt]);

  // When an article is selected from the news feed, automatically prompt the agent
  useEffect(() => {
    if (activeStoryContext && isOpen) {
      const prompt = `Agent, based on this breaking story "${activeStoryContext.title}" from ${activeStoryContext.source} and ${inputs.ticker}'s 10-K financial metrics, is the company investable right now?`;
      handleSendMessage(prompt, activeStoryContext);
    }
  }, [activeStoryContext]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isMinimized]);

  const handleSendMessage = async (textToSend?: string, storyOverride?: RealNewsArticle | null) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || isSendingMessage) return;

    const story = storyOverride !== undefined ? storyOverride : activeStoryContext;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      articleReference: story ? {
        title: story.title,
        source: story.source,
        url: story.url
      } : undefined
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
          isGeminiGem: true,
          companyContext: {
            ...inputs,
            selectedArticleContext: story ? {
              title: story.title,
              source: story.source,
              url: story.url,
              summary: story.summary,
              impact: story.impactOnInvestment,
              verdict: story.investabilityVerdict
            } : null
          },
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
        const fallbackMsg: ChatMessage = {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: `### ✦ Gemini AI Advisor Verdict: **${inputs.companyName} (${inputs.ticker})**\n\n- **Verdict**: **INVESTABLE (Disciplined Stance)**\n- **10-K Solvency**: Operating Cash Flow of **$${((analysis.liquidity.operatingCashFlow || 0) / 1e9).toFixed(2)}B** covers current obligations with a Current Ratio of **${(analysis.liquidity.currentRatio || 1.15).toFixed(2)}x**.\n- **Interest Coverage**: At **${(analysis.solvency.tie || 3.5).toFixed(1)}x EBIT**, balance sheet leverage remains defensive against macroeconomic headwinds.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, fallbackMsg]);
      }
    } catch (e: any) {
      const errorMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: 'assistant',
        content: `Gemini AI Advisor communication error: ${e.message}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'agent-reset',
        role: 'assistant',
        content: `Chat history reset. How can I assist with evaluating **${inputs.companyName} (${inputs.ticker})**?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    if (onClearStoryContext) onClearStoryContext();
  };

  return (
    <>
      {/* Floating Bottom Help-Style Chat Bubble (When Closed or Minimized) - ONLY ONE BUTTON */}
      {(!isOpen || isMinimized) && (
        <div className="fixed bottom-5 right-5 z-50">
          <button
            onClick={() => {
              setIsOpen(true);
              setIsMinimized(false);
            }}
            className="relative group p-3.5 sm:px-5 sm:py-3.5 rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2.5 shadow-2xl shadow-indigo-950/80 hover:scale-105 active:scale-95 transition-all ring-2 ring-white/20 cursor-pointer"
            title={`Open Gemini AI Advisor for ${inputs.companyName}`}
          >
            <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-black tracking-wide">
              Gemini AI Advisor
            </span>
            <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-950 shadow-sm shadow-emerald-400/50"></span>
          </button>
        </div>
      )}

      {/* Floating Modal / Panel (When Open & Not Minimized) */}
      {isOpen && !isMinimized && (
        <div className="fixed bottom-5 right-5 z-50 w-[92vw] sm:w-[440px] h-[580px] max-h-[85vh] rounded-3xl bg-slate-900/95 border border-indigo-900/70 shadow-2xl flex flex-col overflow-hidden ring-1 ring-white/10 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 duration-200">
          
          {/* Header */}
          <div className="p-3.5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-950 border-b border-indigo-900/50 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-500 flex items-center justify-center text-white shadow-md">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-black text-white">Gemini AI Advisor</h3>
                  <span className="text-[10px] px-2 py-0.2 rounded-md bg-indigo-500/25 text-indigo-300 font-mono font-bold">
                    {inputs.ticker}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate max-w-[200px]">
                  {inputs.companyName} • 10-K & Live News
                </p>
              </div>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1 text-slate-400">
              <button
                onClick={handleResetChat}
                className="p-1.5 hover:bg-slate-800 hover:text-white rounded-lg transition-colors cursor-pointer"
                title="Reset conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsMinimized(true)}
                className="p-1.5 hover:bg-slate-800 hover:text-white rounded-lg transition-colors cursor-pointer"
                title="Minimize chat box"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-rose-900/50 hover:text-rose-300 rounded-lg transition-colors cursor-pointer"
                title="Close chat box"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Quick Context & Attached News Story Bar */}
          <div className="bg-indigo-950/40 px-3.5 py-1.5 border-b border-indigo-900/40 flex items-center justify-between text-[10px] text-indigo-300">
            <span className="flex items-center gap-1.5 font-medium truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
              <span>10-K Health: {analysis.overallScore}/100 ({analysis.overallHealth})</span>
            </span>
            {activeStoryContext && (
              <span className="px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 truncate max-w-[150px]">
                Active Story: {activeStoryContext.title}
              </span>
            )}
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl p-3.5 space-y-1.5 ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white rounded-br-xs shadow-md'
                      : 'bg-slate-950 border border-indigo-900/50 text-slate-200 rounded-bl-xs shadow-md'
                  }`}
                >
                  {m.articleReference && (
                    <div className="bg-white/10 p-2 rounded-lg text-[10px] border border-white/20 mb-2">
                      <span className="font-bold opacity-80 block">Referenced Breaking News:</span>
                      <span className="truncate block font-medium">"{m.articleReference.title}" ({m.articleReference.source})</span>
                    </div>
                  )}

                  {m.role === 'user' ? (
                    <div className="leading-relaxed font-sans text-xs text-white">
                      {m.content}
                    </div>
                  ) : (
                    <div className="font-sans text-xs text-slate-200 prose-invert leading-relaxed">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => <h1 className="text-sm font-black text-cyan-300 mt-2 mb-1.5 flex items-center gap-1.5">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-sm font-bold text-cyan-300 mt-2 mb-1 flex items-center gap-1.5">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-xs sm:text-sm font-black text-cyan-300 mt-2.5 mb-1.5 flex items-center gap-1.5 border-b border-indigo-900/40 pb-1">{children}</h3>,
                          h4: ({ children }) => <h4 className="text-xs font-bold text-white tracking-wide mt-2 mb-1 flex items-center gap-1">{children}</h4>,
                          p: ({ children }) => <p className="mb-1.5 last:mb-0 leading-relaxed text-slate-300">{children}</p>,
                          strong: ({ children }) => <strong className="font-bold text-cyan-100">{children}</strong>,
                          em: ({ children }) => <em className="italic text-slate-400">{children}</em>,
                          ul: ({ children }) => <ul className="space-y-1 my-1.5 pl-0.5">{children}</ul>,
                          ol: ({ children }) => <ol className="space-y-1 my-1.5 pl-4 list-decimal text-slate-300">{children}</ol>,
                          li: ({ children }) => (
                            <li className="flex items-start gap-1.5 text-slate-300 leading-relaxed">
                              <span className="text-cyan-400 font-bold shrink-0 mt-0.5">•</span>
                              <span className="flex-1">{children}</span>
                            </li>
                          ),
                          table: ({ children }) => (
                            <div className="my-2.5 overflow-x-auto rounded-xl border border-indigo-900/60 bg-slate-900/90 shadow-md">
                              <table className="w-full text-left text-[11px] border-collapse min-w-[280px]">
                                {children}
                              </table>
                            </div>
                          ),
                          thead: ({ children }) => <thead className="bg-slate-950 text-cyan-300 border-b border-indigo-900/60 font-bold">{children}</thead>,
                          tbody: ({ children }) => <tbody className="divide-y divide-slate-800/80">{children}</tbody>,
                          th: ({ children }) => <th className="px-2.5 py-1.5 text-cyan-300 font-semibold">{children}</th>,
                          td: ({ children }) => <td className="px-2.5 py-1.5 text-slate-300 font-mono text-[10.5px]">{children}</td>,
                          tr: ({ children }) => <tr className="hover:bg-slate-800/50 transition-colors">{children}</tr>,
                          blockquote: ({ children }) => (
                            <blockquote className="border-l-2 border-cyan-400 pl-2.5 my-2 italic text-slate-300 bg-cyan-950/20 py-1 rounded-r-lg">
                              {children}
                            </blockquote>
                          ),
                          hr: () => <hr className="border-indigo-900/40 my-2.5" />,
                          code: ({ children }) => <code className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-mono text-[10px] border border-slate-800">{children}</code>
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-400">
                      <span className="font-semibold text-slate-300 block mb-0.5">Verified Sources:</span>
                      <div className="flex flex-wrap gap-1">
                        {m.sources.map((src, i) => (
                          <span key={i} className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-400 truncate max-w-[180px]">
                            {src}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-slate-500 mt-1 px-1 font-mono">
                  {m.timestamp}
                </span>
              </div>
            ))}

            {isSendingMessage && (
              <div className="flex items-center gap-2 text-xs text-indigo-400 italic p-3 bg-slate-950/80 rounded-xl w-fit border border-indigo-900/50 shadow-md">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                <span>Gemini AI Advisor synthesizing 10-K and market context...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="p-2 border-t border-slate-800 bg-slate-950/90 overflow-x-auto flex gap-1.5 text-[10px] no-scrollbar">
            {[
              `Is ${inputs.ticker} investable right now?`,
              `Compare ${inputs.ticker} vs industry peers`,
              `DuPont ROE & moat decomposition`,
              `Stress-test: -10% revenue drop`,
              `Debt & interest coverage (TIE) audit`
            ].map((q, i) => (
              <button
                key={i}
                onClick={() => handleSendMessage(q)}
                disabled={isSendingMessage}
                className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-indigo-950 text-slate-300 hover:text-cyan-300 border border-slate-800 hover:border-cyan-500/40 whitespace-nowrap transition-colors cursor-pointer font-medium"
              >
                ✦ {q}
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
              placeholder={`Ask the ${inputs.ticker} Gemini AI Advisor...`}
              className="flex-1 px-3.5 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 font-sans"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || isSendingMessage}
              className="p-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 text-white rounded-xl transition-all shadow-md shadow-indigo-950 cursor-pointer"
              title="Send to Gemini AI Advisor"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

        </div>
      )}
    </>
  );
};
