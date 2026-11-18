import { extractDeterministicSecFacts } from './secExtractor';
import { fetchSecText, extractStatementSections } from './filingParser';
import { runGeminiExtractionFallback } from './geminiAgent';
import { validateExtractedFiling } from './validator';
import { ExtractedStatementData, MetricEvidence } from './types';
import { FinancialInputs } from '../types/finance';

export async function processSecFilingReport({
  cik,
  accessionNumber,
  filingUrl,
  companyNameHint,
  tickerHint,
}: {
  cik: string | number;
  accessionNumber?: string | null;
  filingUrl?: string;
  companyNameHint?: string;
  tickerHint?: string;
}): Promise<{ statementData: ExtractedStatementData; financialInputs: FinancialInputs }> {
  // 1. Primary Deterministic SEC XBRL Extraction
  const deterministic = await extractDeterministicSecFacts(cik, accessionNumber);

  let mergedValues: Record<string, number | null> = { ...deterministic.values };
  let mergedEvidence: Record<string, MetricEvidence> = { ...deterministic.evidence };
  let missing = [...deterministic.missingMetrics];

  // 2. Intelligent Gemini Fallback if Core Concepts are Missing
  const coreMetrics = ['revenue', 'totalLiabilities', 'operatingIncome', 'operatingCashInflows'];
  const hasMissingCore = coreMetrics.some((m) => missing.includes(m));

  if (hasMissingCore && filingUrl) {
    try {
      console.log(`Missing core metrics [${missing.join(', ')}]. Activating Gemini extraction agent for accession ${deterministic.targetAccn}...`);
      const html = await fetchSecText(filingUrl);
      const excerpts = extractStatementSections(html);

      const geminiEvidence = await runGeminiExtractionFallback({
        companyName: deterministic.entityName || companyNameHint || 'Company',
        accessionNumber: deterministic.targetAccn,
        targetYear: deterministic.targetYear,
        missingMetrics: missing,
        excerpts,
      });

      // Merge verified Gemini fallback items into values and evidence
      for (const [key, ev] of Object.entries(geminiEvidence)) {
        if (ev.currentYear && typeof ev.currentYear.value === 'number') {
          mergedValues[key] = ev.currentYear.value;
          if (ev.priorYear && typeof ev.priorYear.value === 'number') {
            mergedValues[`${key}Prev`] = ev.priorYear.value;
          }
          mergedEvidence[key] = ev;
          const idx = missing.indexOf(key);
          if (idx !== -1) missing.splice(idx, 1);
        }
      }
    } catch (fallbackErr: any) {
      console.warn('Filing document fetch / Gemini agent fallback failed:', fallbackErr.message);
    }
  }

  // Calculate Net Operating Assets (NOA) with single documented formula on verified figures:
  // Operating Assets (Total Assets - Cash & Short-Term Investments) - Operating Liabilities (Total Liabilities - Total Debt)
  const computeNoa = (
    totAssets: number | null,
    cash: number | null,
    totLiab: number | null,
    currLiab: number | null
  ): number | null => {
    if (!totAssets) return null;
    const opAssets = totAssets - (cash || 0);
    // When funded debt is not broken out from total liabilities, operating liabilities use total liabilities
    const opLiab = totLiab !== null ? totLiab : (currLiab || 0);
    return Math.max(0, opAssets - opLiab);
  };

  const noaCurr = computeNoa(
    mergedValues.totalAssets,
    mergedValues.cashAndEquivalents,
    mergedValues.totalLiabilities,
    mergedValues.currentLiabilities
  );

  const noaPrev = computeNoa(
    mergedValues.totalAssetsPrev,
    mergedValues.cashAndEquivalentsPrev,
    mergedValues.totalLiabilitiesPrev,
    mergedValues.currentLiabilitiesPrev
  );

  // 3. Validation Gates
  const validation = validateExtractedFiling({
    values: {
      totalAssets: mergedValues.totalAssets,
      totalLiabilities: mergedValues.totalLiabilities,
      shareholdersEquityCurr: mergedValues.shareholdersEquity,
      currentAssets: mergedValues.currentAssets,
      currentLiabilities: mergedValues.currentLiabilities,
      cashAndEquivalents: mergedValues.cashAndEquivalents,
      inventory: mergedValues.inventory,
      revenueCurr: mergedValues.revenue,
      grossProfit: mergedValues.grossProfit,
      operatingExpenses: mergedValues.operatingExpenses,
      operatingIncome: mergedValues.operatingIncome,
      targetYear: deterministic.targetYear,
      priorYear: deterministic.priorYear,
    },
    evidence: mergedEvidence,
    accessionMatched: deterministic.targetAccn,
    targetAccession: accessionNumber,
  });

  // Resolve clean ticker symbol: valid hint -> SEC filename prefix (e.g. hpq-20251031.htm) -> entityName token
  const cleanHint =
    tickerHint &&
    !tickerHint.includes('/') &&
    !tickerHint.toUpperCase().includes('HTTP') &&
    /^[A-Za-z0-9.-]{1,10}$/.test(tickerHint.trim())
      ? tickerHint.trim().toUpperCase()
      : '';
  const urlTickerMatch = filingUrl?.match(/\/([a-z]{1,6})-(?:20\d{6}|\d{8})\.html?/i);
  const urlTicker = urlTickerMatch ? urlTickerMatch[1].toUpperCase() : '';
  const entityToken = deterministic.entityName.split(/[\s,]+/)[0]?.toUpperCase() || 'CORP';
  let ticker = cleanHint || urlTicker || entityToken;
  if (ticker === 'WALMART') ticker = 'WMT';

  const statementData: ExtractedStatementData = {
    companyName: deterministic.entityName,
    ticker,
    cik: deterministic.cik,
    accessionNumber: deterministic.targetAccn,
    form: deterministic.form,
    year: deterministic.targetYear,
    prevYear: deterministic.priorYear,
    currency: 'USD',
    unitMultiplier: 1,

    currentAssets: mergedValues.currentAssets,
    currentAssetsPrev: mergedValues.currentAssetsPrev,
    currentLiabilities: mergedValues.currentLiabilities,
    currentLiabilitiesPrev: mergedValues.currentLiabilitiesPrev,
    inventory: mergedValues.inventory,
    inventoryPrev: mergedValues.inventoryPrev,
    cashAndEquivalents: mergedValues.cashAndEquivalents,
    cashAndEquivalentsPrev: mergedValues.cashAndEquivalentsPrev,
    shortTermInvestmentsCurr: mergedValues.shortTermInvestments,
    shortTermInvestmentsPrev: mergedValues.shortTermInvestmentsPrev,
    totalAssets: mergedValues.totalAssets,
    totalAssetsPrev: mergedValues.totalAssetsPrev,
    totalLiabilities: mergedValues.totalLiabilities,
    totalLiabilitiesPrev: mergedValues.totalLiabilitiesPrev,
    shareholdersEquityCurr: mergedValues.totalShareholdersEquity || mergedValues.shareholdersEquity,
    shareholdersEquityPrev: mergedValues.totalShareholdersEquityPrev || mergedValues.shareholdersEquityPrev,
    ppeCurr: mergedValues.ppe,
    ppePrev: mergedValues.ppePrev,
    accountsReceivableCurr: mergedValues.accountsReceivable,
    accountsReceivablePrev: mergedValues.accountsReceivablePrev,

    noaCurr,
    noaPrev,

    revenueCurr: mergedValues.totalRevenues || mergedValues.revenue,
    revenuePrev: mergedValues.totalRevenuesPrev || mergedValues.revenuePrev,
    cogs: mergedValues.cogs,
    grossProfit: mergedValues.grossProfit,
    operatingExpenses: mergedValues.operatingExpenses,
    operatingIncome: mergedValues.operatingIncome,
    netIncome: mergedValues.consolidatedNetIncome || mergedValues.netIncome,
    interestExpense: mergedValues.grossInterestExpense || mergedValues.interestExpense,

    operatingCashInflows: mergedValues.operatingCashInflows,
    operatingCashOutflows: 0,
    netOperatingCashFlow: mergedValues.operatingCashInflows,

    evidence: mergedEvidence,
    validation,
    missingMetrics: missing,
  };

  // 4. Adapt to Calculator-Ready FinancialInputs
  const financialInputs: FinancialInputs = {
    companyName: deterministic.entityName,
    ticker,
    cik: deterministic.cik,
    filingUrl: filingUrl || '',
    year: deterministic.targetYear,
    prevYear: deterministic.priorYear,
    currency: 'USD',
    unitMultiplier: 1,

    currentAssets: mergedValues.currentAssets || 0,
    currentLiabilities: mergedValues.currentLiabilities || 0,
    inventory: mergedValues.inventory || 0,
    cashAndEquivalents: mergedValues.cashAndEquivalents || 0,
    shortTermInvestmentsCurr: mergedValues.shortTermInvestments || undefined,
    totalAssets: mergedValues.totalAssets || 0,
    totalLiabilities: mergedValues.totalLiabilities || 0,
    shareholdersEquityCurr: mergedValues.totalShareholdersEquity || mergedValues.shareholdersEquity || 0,
    ppeCurr: mergedValues.ppe || 0,
    accountsReceivableCurr: mergedValues.accountsReceivable || 0,

    totalAssetsPrev: mergedValues.totalAssetsPrev || 0,
    totalLiabilitiesPrev: mergedValues.totalLiabilitiesPrev || undefined,
    currentAssetsPrev: mergedValues.currentAssetsPrev || undefined,
    currentLiabilitiesPrev: mergedValues.currentLiabilitiesPrev || undefined,
    cashAndEquivalentsPrev: mergedValues.cashAndEquivalentsPrev || undefined,
    shortTermInvestmentsPrev: mergedValues.shortTermInvestmentsPrev || undefined,
    shareholdersEquityPrev: mergedValues.totalShareholdersEquityPrev || mergedValues.shareholdersEquityPrev || 0,
    ppePrev: mergedValues.ppePrev || 0,
    accountsReceivablePrev: mergedValues.accountsReceivablePrev || 0,
    inventoryPrev: mergedValues.inventoryPrev !== null ? mergedValues.inventoryPrev : undefined,

    // Granular Balance Sheet Splits
    parentShareholdersEquityCurr: mergedValues.parentShareholdersEquity || undefined,
    parentShareholdersEquityPrev: mergedValues.parentShareholdersEquityPrev || undefined,
    totalShareholdersEquityCurr: mergedValues.totalShareholdersEquity || mergedValues.shareholdersEquity || undefined,
    totalShareholdersEquityPrev: mergedValues.totalShareholdersEquityPrev || mergedValues.shareholdersEquityPrev || undefined,
    redeemableNciCurr: mergedValues.redeemableNci || undefined,
    redeemableNciPrev: mergedValues.redeemableNciPrev || undefined,

    noaCurr: noaCurr || 0,
    noaPrev: noaPrev || 0,

    revenueCurr: mergedValues.totalRevenues || mergedValues.revenue || 0,
    revenuePrev: mergedValues.totalRevenuesPrev || mergedValues.revenuePrev || 0,
    netSales: mergedValues.netSales || undefined,
    totalRevenues: mergedValues.totalRevenues || undefined,
    cogs: mergedValues.cogs || 0,
    grossProfit: mergedValues.grossProfit || 0,
    operatingExpenses: mergedValues.operatingExpenses || 0,
    operatingIncome: mergedValues.operatingIncome || 0,
    netIncome: mergedValues.consolidatedNetIncome || mergedValues.netIncome || 0,
    netIncomeParent: mergedValues.netIncomeParent || undefined,
    consolidatedNetIncome: mergedValues.consolidatedNetIncome || undefined,
    interestExpense: mergedValues.grossInterestExpense || mergedValues.interestExpense || 0,
    grossInterestExpense: mergedValues.grossInterestExpense || undefined,
    interestExpenseDebt: mergedValues.interestExpenseDebt || undefined,
    interestExpenseLease: mergedValues.interestExpenseLease || undefined,

    operatingCashInflows: mergedValues.operatingCashInflows || 0,
    operatingCashOutflows: 0,
    netOperatingCashFlow: mergedValues.operatingCashInflows || 0,
  };

  return { statementData, financialInputs };
}
