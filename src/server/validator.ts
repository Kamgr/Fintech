import { ValidationReport, MetricEvidence } from './types';

export interface ValidationInputValues {
  totalAssets: number | null;
  totalLiabilities: number | null;
  shareholdersEquityCurr: number | null;
  currentAssets: number | null;
  currentLiabilities: number | null;
  cashAndEquivalents: number | null;
  inventory: number | null;
  revenueCurr: number | null;
  grossProfit: number | null;
  operatingExpenses: number | null;
  operatingIncome: number | null;
  targetYear: number;
  priorYear: number;
}

export function validateExtractedFiling({
  values,
  evidence,
  accessionMatched,
  targetAccession,
}: {
  values: ValidationInputValues;
  evidence: Record<string, MetricEvidence>;
  accessionMatched: string;
  targetAccession?: string | null;
}): ValidationReport {
  const qualityWarnings: string[] = [];
  const notes: string[] = [];

  // 1. Accession verification
  const accessionVerified = Boolean(
    !targetAccession ||
    targetAccession === 'LATEST' ||
    accessionMatched.replace(/-/g, '') === targetAccession.replace(/-/g, '')
  );

  if (!accessionVerified) {
    qualityWarnings.push(
      `Accession mismatch: Requested ${targetAccession}, but extracted from ${accessionMatched}. Refusing cross-filing substitution.`
    );
  } else {
    notes.push(`Filing accession verified: ${accessionMatched}.`);
  }

  // 2. Balance Sheet Identity: Total Assets = Total Liabilities + Total Equity
  let balanceSheetTiesOut = true;
  let balanceSheetVariancePct = 0;

  if (values.totalAssets && values.totalLiabilities && values.shareholdersEquityCurr) {
    const calculatedAssets = values.totalLiabilities + values.shareholdersEquityCurr;
    const diff = Math.abs(values.totalAssets - calculatedAssets);
    balanceSheetVariancePct = Number(((diff / values.totalAssets) * 100).toFixed(2));

    if (balanceSheetVariancePct > 4.0) {
      balanceSheetTiesOut = false;
      qualityWarnings.push(
        `Balance sheet variance: Assets ($${(values.totalAssets / 1e9).toFixed(2)}B) vs Liabilities+Equity ($${(calculatedAssets / 1e9).toFixed(2)}B) differs by ${balanceSheetVariancePct}%. Verify noncontrolling interest or redeemable preferred equity.`
      );
    } else {
      notes.push(
        `Balance sheet equation ties out: Assets equal Liabilities + Equity within ${balanceSheetVariancePct}% tolerance.`
      );
    }
  }

  // 3. Gross Profit Sanity: Gross Profit <= Topline Revenue
  let grossProfitTiesOut = true;
  if (values.grossProfit !== null && values.revenueCurr !== null && values.revenueCurr > 0) {
    if (values.grossProfit > values.revenueCurr) {
      grossProfitTiesOut = false;
      qualityWarnings.push('Income statement anomaly: Gross Profit exceeds Topline Revenue.');
    }
  }

  // 4. Working Capital Consistency: Cash + Inventory <= Current Assets
  let workingCapitalConsistent = true;
  if (values.currentAssets !== null && values.currentAssets > 0) {
    const liquidTotal = (values.cashAndEquivalents || 0) + (values.inventory || 0);
    if (liquidTotal > values.currentAssets * 1.05) {
      workingCapitalConsistent = false;
      qualityWarnings.push(
        'Working capital flag: Cash + Inventory exceeds Current Assets. Verify whether marketable securities or non-operating cash was included.'
      );
    }
  }

  // 5. Audit Gemini Fallback Confidence
  let geminiCount = 0;
  for (const [key, ev] of Object.entries(evidence)) {
    if (ev.source.method === 'gemini_fallback') {
      geminiCount++;
      if (!ev.source.sourceExcerpt || ev.source.sourceExcerpt.length < 5) {
        ev.source.confidence = 'low';
        qualityWarnings.push(`Metric "${key}" was extracted by Gemini fallback but lacks a verifiable source excerpt.`);
      }
    }
  }

  if (geminiCount > 0) {
    notes.push(`${geminiCount} metric(s) supplemented by Gemini AI extraction agent with document line evidence.`);
  }

  const isValid = accessionVerified && qualityWarnings.length <= 2;

  return {
    isValid,
    accessionVerified,
    targetFiscalYear: values.targetYear,
    priorFiscalYear: values.priorYear,
    balanceSheetTiesOut,
    balanceSheetVariancePct,
    grossProfitTiesOut,
    workingCapitalConsistent,
    qualityWarnings,
    notes,
  };
}
