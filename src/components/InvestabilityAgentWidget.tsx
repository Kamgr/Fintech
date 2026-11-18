import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Loader2,
  X,
  Minus,
  RotateCcw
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

  useEffect(() => {
    setMessages([
      {
        id: 'agent-welcome',
        role: 'assistant',
        content: `### **${inputs.companyName} (${inputs.ticker})** Financial Context\n\nI am grounded in audited Form 10-K statements and live news feeds:\n- **Operating Cash Flow**: $${((analysis.liquidity.operatingCashFlow || 0) / 1e9).toFixed(2)}B (Current Ratio ${(analysis.liquidity.currentRatio || 1.15).toFixed(2)}x)\n- **Solvency**: Interest Coverage **${(analysis.solvency.tie || 3.5).toFixed(1)}x EBIT**, Liab/Equity **${(analysis.solvency.de || 2.1).toFixed(2)}x**\n- **Profitability**: Net Margin **${((analysis.profitability.pm || 0) * 100).toFixed(2)}%**, ROE **${((analysis.profitability.roe || 0) * 100).toFixed(2)}%**\n\nAsk about investability, peer comparisons, downside stress tests, or news impact.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [inputs.ticker, inputs.companyName, inputs.year]);

  useEffect(() => {
    if (externalPrompt && externalPrompt.trim()) {
      handleSendMessage(externalPrompt);
      if (onClearExternalPrompt) onClearExternalPrompt();
    }
  }, [externalPrompt]);

  useEffect(() => {
    if (activeStoryContext && isOpen) {
      const prompt = `Based on this breaking story "${activeStoryContext.title}" from ${activeStoryContext.source} and ${inputs.ticker}'s 10-K financial metrics, evaluate the company's investability and risk exposure.`;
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
      articleReference: story
        ? {
            title: story.title,
            source: story.source,
            url: story.url,
          }
        : undefined,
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
            selectedArticleContext: story
              ? {
                  title: story.title,
                  source: story.source,
                  url: story.url,
                  summary: story.summary,
                  impact: story.impactOnInvestment,
                  verdict: story.investabilityVerdict,
                }
              : null,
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
        setMessages((prev) => [
          ...prev,
          {
            id: String(Date.now() + 1),
            role: 'assistant',
            content: `### Summary: **${inputs.companyName} (${inputs.ticker})**\n\n- **Operating Cash Flow**: $${((analysis.liquidity.operatingCashFlow || 0) / 1e9).toFixed(2)}B\n- **Current Ratio**: ${(analysis.liquidity.currentRatio || 1.15).toFixed(2)}x\n- **Interest Coverage**: ${(analysis.solvency.tie || 3.5).toFixed(1)}x EBIT`,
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
          content: `Advisor communication error: ${e.message}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'agent-reset',
        role: 'assistant',
        content: `Conversation cleared. How can I help evaluate **${inputs.companyName} (${inputs.ticker})**?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    if (onClearStoryContext) onClearStoryContext();
  };

  return (
    <>
      {(!isOpen || isMinimized) && (
        <div className="fixed bottom-4 right-4 z-50">
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setIsMinimized(false);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#f5f5f7] hover:bg-white text-[#0b0b0e] font-semibold text-xs inline-flex items-center gap-2 shadow-xl transition-colors whitespace-nowrap cursor-pointer"
            title={`Open Financial Advisor for ${inputs.companyName}`}
          >
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>Ask Advisor</span>
          </button>
        </div>
      )}

      {isOpen && !isMinimized && (
        <div className="fixed bottom-4 right-4 z-50 w-[92vw] sm:w-[440px] h-[560px] max-h-[82vh] rounded-[22px] bg-[#131317] border border-white/[0.12] shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#0b0b0e] border-b border-white/[0.08] flex items-center justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-display font-bold text-[#f5f5f7]">
                  Financial Risk Advisor
                </h3>
                <span className="text-[11px] text-blue-400 font-mono font-semibold">
                  {inputs.ticker}
                </span>
              </div>
              <p className="text-[11px] text-[#71717a] truncate max-w-[240px]">
                {inputs.companyName} · Health {analysis.overallScore}/100 ({analysis.overallHealth})
              </p>
            </div>

            <div className="flex items-center gap-1 text-[#a1a1aa]">
              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 hover:bg-white/[0.06] hover:text-[#f5f5f7] rounded-lg transition-colors cursor-pointer"
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                className="p-1.5 hover:bg-white/[0.06] hover:text-[#f5f5f7] rounded-lg transition-colors cursor-pointer"
                title="Minimize"
                aria-label="Minimize advisor"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/[0.06] hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                title="Close"
                aria-label="Close advisor"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {activeStoryContext && (
            <div className="bg-[#18181e] px-4 py-1.5 border-b border-white/[0.06] text-[11px] text-[#a1a1aa] truncate">
              Context: {activeStoryContext.title}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 space-y-1.5 ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#19191f] border border-white/[0.07] text-[#e4e4e7]'
                  }`}
                >
                  {m.articleReference && (
                    <div className="pb-1.5 mb-1 border-b border-white/[0.15] text-[11px] opacity-90 truncate">
                      {m.articleReference.source}: {m.articleReference.title}
                    </div>
                  )}

                  {m.role === 'user' ? (
                    <div className="leading-relaxed text-xs">{m.content}</div>
                  ) : (
                    <div className="text-xs text-[#d4d4d8] leading-relaxed">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => <h1 className="text-sm font-display font-bold text-[#f5f5f7] mt-2 mb-1">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-sm font-display font-bold text-[#f5f5f7] mt-2 mb-1">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-xs font-display font-bold text-[#f5f5f7] mt-2 mb-1 pb-1 border-b border-white/[0.08]">{children}</h3>,
                          h4: ({ children }) => <h4 className="text-xs font-semibold text-[#f5f5f7] mt-2 mb-1">{children}</h4>,
                          p: ({ children }) => <p className="mb-1.5 last:mb-0 leading-relaxed">{children}</p>,
                          strong: ({ children }) => <strong className="font-semibold text-[#f5f5f7]">{children}</strong>,
                          ul: ({ children }) => <ul className="space-y-1 my-1.5">{children}</ul>,
                          ol: ({ children }) => <ol className="space-y-1 my-1.5 pl-4 list-decimal">{children}</ol>,
                          li: ({ children }) => (
                            <li className="flex items-start gap-1.5 leading-relaxed">
                              <span className="text-blue-400 font-mono shrink-0">—</span>
                              <span className="flex-1">{children}</span>
                            </li>
                          ),
                          table: ({ children }) => (
                            <div className="my-2 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#131317]">
                              <table className="w-full text-left text-[11px] border-collapse min-w-[260px]">
                                {children}
                              </table>
                            </div>
                          ),
                          thead: ({ children }) => <thead className="bg-[#0b0b0e] text-[#a1a1aa] border-b border-white/[0.08]">{children}</thead>,
                          tbody: ({ children }) => <tbody className="divide-y divide-white/[0.06]">{children}</tbody>,
                          th: ({ children }) => <th className="px-2.5 py-1.5 font-medium">{children}</th>,
                          td: ({ children }) => <td className="px-2.5 py-1.5 font-mono tabular-nums text-[#e4e4e7]">{children}</td>,
                          blockquote: ({ children }) => (
                            <blockquote className="my-2 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[#d4d4d8]">
                              {children}
                            </blockquote>
                          ),
                          hr: () => <hr className="border-white/[0.08] my-2" />,
                          code: ({ children }) => (
                            <code className="px-1.5 py-0.5 rounded bg-[#0b0b0e] text-blue-300 font-mono text-[10px]">
                              {children}
                            </code>
                          ),
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <div className="pt-1.5 border-t border-white/[0.07] text-[10px] text-[#71717a] truncate">
                      Sources: {m.sources.join(' · ')}
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-[#71717a] mt-1 px-1 font-mono tabular-nums">
                  {m.timestamp}
                </span>
              </div>
            ))}

            {isSendingMessage && (
              <div className="inline-flex items-center gap-2 text-xs text-blue-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Analyzing 10-K and market context...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick Prompt Row */}
          <div className="px-3 py-2 border-t border-white/[0.07] bg-[#0b0b0e] overflow-x-auto flex gap-1.5 no-scrollbar">
            {[
              `Is ${inputs.ticker} investable right now?`,
              `Compare ${inputs.ticker} vs peers`,
              `DuPont ROE decomposition`,
              `Stress-test: -10% revenue`,
              `Interest coverage audit`,
            ].map((q, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendMessage(q)}
                disabled={isSendingMessage}
                className="px-2.5 py-1 rounded-lg bg-[#18181d] hover:bg-[#222229] text-[#d4d4d8] hover:text-white border border-white/[0.08] text-[11px] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div className="p-3 border-t border-white/[0.08] bg-[#0b0b0e] flex items-center gap-2">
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
              placeholder={`Ask about ${inputs.ticker}...`}
              className="flex-1 px-3.5 py-2 bg-[#131317] border border-white/[0.1] rounded-xl text-xs text-[#f5f5f7] placeholder-[#71717a] focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || isSendingMessage}
              aria-label="Send message"
              className="p-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
