import { GoogleGenAI } from '@google/genai';
import { MetricEvidence, PeriodValue } from './types';
import { StatementExcerpts } from './filingParser';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export interface GeminiExtractedItem {
  metric: string;
  current_year?: {
    value: number | null;
    period: string;
    unit: string;
  };
  prior_year?: {
    value: number | null;
    period: string;
    unit: string;
  };
  source: {
    statement: string;
    line_item_label: string;
    custom_tag?: string;
    excerpt: string;
  };
  status: 'extracted' | 'missing' | 'unsupported';
  explanation?: string;
}

/**
 * Intelligent Gemini Financial Extraction Agent
 * Strictly acts as an audited document reader, extracting missing metrics from
 * the actual SEC 10-K filing text with exact line-item evidence.
 */
export async function runGeminiExtractionFallback({
  companyName,
  accessionNumber,
  targetYear,
  missingMetrics,
  excerpts,
}: {
  companyName: string;
  accessionNumber: string;
  targetYear: number;
  missingMetrics: string[];
  excerpts: StatementExcerpts;
}): Promise<Record<string, MetricEvidence>> {
  if (missingMetrics.length === 0 || !process.env.GEMINI_API_KEY) {
    return {};
  }

  const priorYear = targetYear - 1;
  const evidenceMap: Record<string, MetricEvidence> = {};

  // Build document excerpt context specifically highlighting the financial statements
  const documentContext = [
    excerpts.balanceSheetExcerpt ? `=== AUDITED CONSOLIDATED BALANCE SHEETS ===\n${excerpts.balanceSheetExcerpt}` : '',
    excerpts.incomeStatementExcerpt ? `=== AUDITED CONSOLIDATED STATEMENTS OF OPERATIONS ===\n${excerpts.incomeStatementExcerpt}` : '',
    excerpts.cashFlowExcerpt ? `=== AUDITED CONSOLIDATED STATEMENTS OF CASH FLOWS ===\n${excerpts.cashFlowExcerpt}` : '',
    excerpts.generalTextSnippet ? `=== FILING TEXT EXCERPTS ===\n${excerpts.generalTextSnippet}` : '',
  ].filter(Boolean).join('\n\n---\n\n');

  const prompt = `
You are an institutional SEC Form 10-K extraction agent for FINRISK AI.
The primary XBRL parser could not resolve the following line items for ${companyName} (Accession: ${accessionNumber}, Fiscal Year: ${targetYear} vs ${priorYear}):
Missing metrics: ${missingMetrics.join(', ')}

STRICT RULES:
1. ONLY read the provided audited statement text below.
2. NEVER guess, estimate, or hallucinate a financial figure.
3. If a figure is in thousands or millions, convert to full dollar value (e.g., "$14,541 million" -> 14541000000, "$158,063 thousand" -> 158063000).
4. If a concept is genuinely absent, not tagged, or does not apply to this industry (e.g., banks have no Inventory or COGS), return status: "missing" or "unsupported".
5. For every extracted number, you MUST provide the exact line item label and a verbatim short excerpt as source evidence.

Return a JSON array of extracted items conforming to this schema:
[
  {
    "metric": "string (one of: ${missingMetrics.join(', ')})",
    "current_year": {
      "value": number | null,
      "period": "${targetYear}",
      "unit": "USD"
    },
    "prior_year": {
      "value": number | null,
      "period": "${priorYear}",
      "unit": "USD"
    },
    "source": {
      "statement": "string (e.g. Consolidated Balance Sheet)",
      "line_item_label": "string (exact line text)",
      "custom_tag": "string (if custom XBRL tag is visible, else empty)",
      "excerpt": "string (verbatim table row or sentence containing the number)"
    },
    "status": "extracted | missing | unsupported",
    "explanation": "string"
  }
]

SEC 10-K Filing Document Excerpts:
${documentContext.slice(0, 32000)}
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed: GeminiExtractedItem[] = JSON.parse(response.text?.trim() || '[]');

    for (const item of parsed) {
      if (item.status === 'extracted' && item.current_year?.value !== null && item.current_year?.value !== undefined) {
        evidenceMap[item.metric] = {
          metric: item.metric,
          currentYear: {
            value: item.current_year.value,
            periodEnd: String(item.current_year.period || targetYear),
            fiscalYear: targetYear,
            unit: item.current_year.unit || 'USD',
          },
          priorYear: item.prior_year?.value !== null && item.prior_year?.value !== undefined
            ? {
                value: item.prior_year.value,
                periodEnd: String(item.prior_year.period || priorYear),
                fiscalYear: priorYear,
                unit: item.prior_year.unit || 'USD',
              }
            : undefined,
          source: {
            method: 'gemini_fallback',
            accession: accessionNumber,
            filingForm: '10-K',
            statementName: item.source?.statement,
            tagUsed: item.source?.custom_tag || item.source?.line_item_label,
            sourceExcerpt: item.source?.excerpt,
            confidence: item.source?.excerpt ? 'high' : 'medium',
          },
          explanation: item.explanation || `Extracted by Gemini Agent from ${item.source?.statement || '10-K Statement'}: "${item.source?.line_item_label}".`,
        };
      }
    }
  } catch (err: any) {
    console.warn(`Gemini extraction agent error:`, err.message);
  }

  return evidenceMap;
}
