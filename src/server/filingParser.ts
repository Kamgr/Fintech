import { FilingIdentification } from './types';

export function normalizeSecUrl(inputUrl: string): string {
  let url = inputUrl.trim();
  const match = url.match(/[?&]doc=([^&]+)/);
  if (match && match[1]) {
    const docPath = decodeURIComponent(match[1]);
    if (docPath.startsWith('http')) return docPath;
    return `https://www.sec.gov${docPath.startsWith('/') ? '' : '/'}${docPath}`;
  }
  return url;
}

export function parseSecUrlDetails(url: string): { normalized: string; cik: string | null; accessionNumber: string | null; filename: string | null } {
  const normalized = normalizeSecUrl(url);

  // Match CIK in path: /data/0000037996/ or /data/37996/ or CIK0000037996
  const cikMatch = normalized.match(/\/data\/(?:CIK)?([0-9]{1,10})\//i) || normalized.match(/CIK=([0-9]{1,10})/i);
  const cik = cikMatch ? String(parseInt(cikMatch[1], 10)) : null;

  // Match accession number: 000003799626000015 or 0000037996-26-000015
  const accnHyphen = normalized.match(/([0-9]{10}-[0-9]{2}-[0-9]{6})/);
  let accessionNumber: string | null = null;
  if (accnHyphen) {
    accessionNumber = accnHyphen[1];
  } else {
    const accnSolid = normalized.match(/\/([0-9]{18})\//);
    if (accnSolid) {
      const raw = accnSolid[1];
      accessionNumber = `${raw.slice(0, 10)}-${raw.slice(10, 12)}-${raw.slice(12)}`;
    }
  }

  // Document filename
  const filenameMatch = normalized.match(/\/([^/?#]+\.htm(?:l)?)/i);
  const filename = filenameMatch ? filenameMatch[1] : null;

  return { normalized, cik, accessionNumber, filename };
}

export async function fetchSecText(url: string): Promise<string> {
  const normalized = normalizeSecUrl(url);
  const headers = {
    'User-Agent': 'FinRiskAI-FinancialAnalyzer/1.0 (kabin.ntyen@gmail.com)',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'gzip, deflate',
  };

  const response = await fetch(normalized, {
    headers,
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) {
    throw new Error(`SEC EDGAR server responded with ${response.status}: ${response.statusText} for URL ${normalized}`);
  }
  return await response.text();
}

export interface StatementExcerpts {
  balanceSheetExcerpt?: string;
  incomeStatementExcerpt?: string;
  cashFlowExcerpt?: string;
  generalTextSnippet: string;
}

/**
 * Extracts and cleans financial statement sections from SEC 10-K HTML
 */
export function extractStatementSections(html: string): StatementExcerpts {
  // Strip script, style, and comments
  let cleaned = html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  // Helper to extract text around keywords
  const findSectionAround = (keywords: RegExp[], maxChars = 20000): string | undefined => {
    for (const kw of keywords) {
      const match = cleaned.search(kw);
      if (match !== -1) {
        const start = Math.max(0, match - 200);
        const snippetHtml = cleaned.slice(start, start + maxChars);
        // Strip HTML tags and normalize whitespace
        const text = snippetHtml
          .replace(/<tr[^>]*>/gi, '\n')
          .replace(/<td[^>]*>/gi, '\t')
          .replace(/<th[^>]*>/gi, '\t')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/gi, ' ')
          .replace(/&#160;/gi, ' ')
          .replace(/[ \t]+/g, ' ')
          .replace(/\n\s*\n/g, '\n')
          .trim();
        if (text.length > 500) return text;
      }
    }
    return undefined;
  };

  const balanceSheetExcerpt = findSectionAround([
    /CONSOLIDATED\s+BALANCE\s+SHEETS/i,
    /CONSOLIDATED\s+STATEMENTS\s+OF\s+FINANCIAL\s+POSITION/i,
    /BALANCE\s+SHEETS/i,
  ]);

  const incomeStatementExcerpt = findSectionAround([
    /CONSOLIDATED\s+STATEMENTS\s+OF\s+OPERATIONS/i,
    /CONSOLIDATED\s+STATEMENTS\s+OF\s+INCOME/i,
    /CONSOLIDATED\s+STATEMENTS\s+OF\s+EARNINGS/i,
    /STATEMENTS\s+OF\s+INCOME/i,
  ]);

  const cashFlowExcerpt = findSectionAround([
    /CONSOLIDATED\s+STATEMENTS\s+OF\s+CASH\s+FLOWS/i,
    /STATEMENTS\s+OF\s+CASH\s+FLOWS/i,
  ]);

  // General text summary as fallback
  const generalText = cleaned
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 35000);

  return {
    balanceSheetExcerpt,
    incomeStatementExcerpt,
    cashFlowExcerpt,
    generalTextSnippet: generalText,
  };
}
