import { MetricEvidence, PeriodValue } from './types';

export interface RawSecFactsResult {
  entityName: string;
  cik: string;
  targetYear: number;
  priorYear: number;
  targetAccn: string;
  form: string;
  values: Record<string, number | null>;
  evidence: Record<string, MetricEvidence>;
  missingMetrics: string[];
}

export async function extractDeterministicSecFacts(
  cik: string | number,
  targetAccn?: string | null
): Promise<RawSecFactsResult> {
  const paddedCik = String(cik).padStart(10, '0');
  const apiUrl = `https://data.sec.gov/api/xbrl/companyfacts/CIK${paddedCik}.json`;

  const headers = {
    'User-Agent': 'FinRiskAI-FinancialAnalyzer/1.0 (kabin.ntyen@gmail.com)',
    'Accept': 'application/json',
  };

  const response = await fetch(apiUrl, { headers });
  if (!response.ok) {
    throw new Error(`SEC EDGAR facts API returned status ${response.status}: ${response.statusText}`);
  }

  const json = await response.json();
  const usGaap = json.facts?.['us-gaap'] || {};
  const entityName = json.entityName || 'Entity';
  const evidence: Record<string, MetricEvidence> = {};
  const values: Record<string, number | null> = {};
  const missingMetrics: string[] = [];

  // 1. Identify Target Filing by Accession & Fiscal Year
  const assetUnits = usGaap['Assets']?.units?.USD || usGaap['AssetsCurrent']?.units?.USD || [];
  const tenKAssetUnits = assetUnits.filter((u: any) => u.form === '10-K' || u.form === '10-K/A');
  tenKAssetUnits.sort((a: any, b: any) => new Date(a.end).getTime() - new Date(b.end).getTime());

  let matchedUnit: any = null;
  if (targetAccn) {
    const accnUnits = tenKAssetUnits.filter((u: any) => u.accn === targetAccn);
    if (accnUnits.length > 0) {
      matchedUnit = accnUnits[accnUnits.length - 1];
    }
  }
  if (!matchedUnit && tenKAssetUnits.length > 0) {
    matchedUnit = tenKAssetUnits[tenKAssetUnits.length - 1];
  }

  const targetYear = matchedUnit?.fy ? parseInt(matchedUnit.fy, 10) : new Date(matchedUnit?.end || Date.now()).getFullYear();
  const priorYear = targetYear - 1;
  const effectiveAccn = matchedUnit?.accn || targetAccn || 'LATEST';
  const filingForm = matchedUnit?.form || '10-K';

  // 2. Deterministic Concept Extractor
  const extractConcept = (
    metricKey: string,
    tags: string[],
    isDuration = false
  ): { curr: PeriodValue | null; prev: PeriodValue | null; tagUsed?: string } => {
    for (const tag of tags) {
      const factObj = usGaap[tag];
      if (!factObj || !factObj.units) continue;

      const unitKeys = Object.keys(factObj.units);
      const primaryUnit = unitKeys.includes('USD') ? 'USD' : unitKeys[0];
      const items: any[] = factObj.units[primaryUnit] || [];

      // Filter for target form
      const tenKItems = items.filter((u: any) => u.form === '10-K' || u.form === '10-K/A');
      if (tenKItems.length === 0) continue;

      // Filter for annual flow (~365 days) if duration
      const annualItems = isDuration
        ? tenKItems.filter((u: any) => {
            if (u.fp && u.fp !== 'FY') return false;
            if (u.start && u.end) {
              const days = Math.round((new Date(u.end).getTime() - new Date(u.start).getTime()) / (1000 * 60 * 60 * 24));
              return days >= 330 && days <= 390;
            }
            return true;
          })
        : tenKItems;

      const candidatePool = annualItems.length > 0 ? annualItems : tenKItems;
      candidatePool.sort((a: any, b: any) => new Date(a.end).getTime() - new Date(b.end).getTime());

      // If accession specified, restrict candidate pool to exact accession
      let pool = candidatePool;
      if (effectiveAccn && effectiveAccn !== 'LATEST') {
        const accnMatches = candidatePool.filter((u: any) => u.accn === effectiveAccn);
        if (accnMatches.length > 0) {
          pool = accnMatches;
        }
      }

      // Match Current Year: match exact fy or period end year
      const currCandidates = pool.filter((u: any) => {
        const itemFy = parseInt(u.fy, 10);
        const endYear = new Date(u.end).getFullYear();
        return itemFy === targetYear || endYear === targetYear;
      });

      // Match Prior Year: match exact fy - 1 or prior end year
      const prevCandidates = pool.filter((u: any) => {
        const itemFy = parseInt(u.fy, 10);
        const endYear = new Date(u.end).getFullYear();
        return itemFy === priorYear || endYear === priorYear;
      });

      const currUnit = currCandidates.length > 0 ? currCandidates[currCandidates.length - 1] : null;
      const prevUnit = prevCandidates.length > 0 ? prevCandidates[prevCandidates.length - 1] : null;

      if (currUnit && typeof currUnit.val === 'number') {
        const curr: PeriodValue = {
          value: currUnit.val,
          periodEnd: currUnit.end,
          fiscalYear: targetYear,
          unit: primaryUnit,
        };
        const prev: PeriodValue | null = (prevUnit && typeof prevUnit.val === 'number')
          ? {
              value: prevUnit.val,
              periodEnd: prevUnit.end,
              fiscalYear: priorYear,
              unit: primaryUnit,
            }
          : null;

        return { curr, prev, tagUsed: tag };
      }
    }

    return { curr: null, prev: null };
  };

  const recordMetric = (
    key: string,
    tags: string[],
    isDuration = false,
    label = key
  ) => {
    const { curr, prev, tagUsed } = extractConcept(key, tags, isDuration);

    values[key] = curr ? curr.value : null;
    values[`${key}Prev`] = prev ? prev.value : null;

    if (curr) {
      evidence[key] = {
        metric: label,
        currentYear: curr,
        priorYear: prev || undefined,
        source: {
          method: 'sec_xbrl',
          accession: effectiveAccn,
          filingForm,
          tagUsed: `us-gaap:${tagUsed}`,
          confidence: 'high',
        },
      };
    } else {
      missingMetrics.push(key);
      evidence[key] = {
        metric: label,
        source: {
          method: 'unsupported',
          accession: effectiveAccn,
          filingForm,
          confidence: 'low',
        },
        explanation: `No standard XBRL tag found among: ${tags.join(', ')} in accession ${effectiveAccn}.`,
      };
    }
  };

  // Balance Sheet Line Items
  recordMetric('currentAssets', ['AssetsCurrent', 'CurrentAssets']);
  recordMetric('currentLiabilities', ['LiabilitiesCurrent', 'CurrentLiabilities']);
  recordMetric('inventory', ['InventoryNet', 'InventoryGross', 'Inventories', 'InventoryFinishedGoodsNet']);
  recordMetric('cashAndEquivalents', [
    'CashAndCashEquivalentsAtCarryingValue',
    'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents',
    'CashAndCashEquivalentsAtCarryingValueAndRestrictedCash',
    'Cash'
  ]);
  recordMetric('shortTermInvestments', [
    'MarketableSecuritiesCurrent',
    'ShortTermInvestments',
    'AvailableForSaleSecuritiesCurrent'
  ]);
  recordMetric('totalAssets', ['Assets', 'AssetsGross']);
  recordMetric('totalLiabilities', [
    'Liabilities',
    'LiabilitiesCurrentAndNoncurrent'
  ]);
  recordMetric('shareholdersEquity', [
    'StockholdersEquity',
    'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest',
    'CommonStockholdersEquity',
    'PartnersCapital'
  ]);
  recordMetric('ppe', [
    'PropertyPlantAndEquipmentNet',
    'PropertyPlantAndEquipmentAndFinanceLeaseRightOfUseAssetAfterAccumulatedDepreciationAndAmortization',
    'PropertyPlantAndEquipmentGross'
  ]);
  recordMetric('accountsReceivable', [
    'AccountsReceivableNetCurrent',
    'AccountsAndOtherReceivablesNetCurrent',
    'ReceivablesNetCurrent'
  ]);

  // Derived Total Liabilities if tag is missing (e.g. Walmart, where 'Liabilities' tag is omitted)
  if (values.totalLiabilities === null && values.totalAssets !== null && values.shareholdersEquity !== null) {
    const derivedLiab = Math.max(0, values.totalAssets - values.shareholdersEquity);
    values.totalLiabilities = derivedLiab;

    const derivedLiabPrev = (values.totalAssetsPrev !== null && values.shareholdersEquityPrev !== null)
      ? Math.max(0, values.totalAssetsPrev - values.shareholdersEquityPrev)
      : null;
    values.totalLiabilitiesPrev = derivedLiabPrev;

    evidence['totalLiabilities'] = {
      metric: 'totalLiabilities',
      currentYear: {
        value: derivedLiab,
        fiscalYear: targetYear,
        periodEnd: evidence['totalAssets']?.currentYear?.periodEnd || '',
        unit: 'USD'
      },
      priorYear: derivedLiabPrev ? {
        value: derivedLiabPrev,
        fiscalYear: priorYear,
        periodEnd: evidence['totalAssets']?.priorYear?.periodEnd || '',
        unit: 'USD'
      } : undefined,
      source: {
        method: 'derived',
        accession: effectiveAccn,
        filingForm,
        statementName: 'Consolidated Balance Sheet Identity',
        tagUsed: 'Derived: Assets - ShareholdersEquity',
        confidence: 'high'
      },
      explanation: 'Derived mathematically using Balance Sheet equation (Assets - StockholdersEquity).'
    };
    const idx = missingMetrics.indexOf('totalLiabilities');
    if (idx !== -1) missingMetrics.splice(idx, 1);
  }

  // Income Statement Line Items
  recordMetric('revenue', [
    'RevenueFromContractWithCustomerExcludingAssessedTax',
    'SalesRevenueNet',
    'Revenues',
    'TotalRevenuesAndOtherIncome',
    'RevenueFromContractWithCustomerIncludingAssessedTax',
    'SalesRevenueGoodsNet'
  ], true);

  recordMetric('cogs', [
    'CostOfGoodsAndServicesSold',
    'CostOfRevenue',
    'CostOfGoodsSold',
    'CostOfServices'
  ], true);

  recordMetric('grossProfit', ['GrossProfit'], true);
  // Derive gross profit if missing
  if (values.grossProfit === null && values.revenue !== null && values.cogs !== null) {
    const derivedGp = Math.max(0, values.revenue - values.cogs);
    values.grossProfit = derivedGp;
    evidence['grossProfit'] = {
      metric: 'grossProfit',
      currentYear: {
        value: derivedGp,
        fiscalYear: targetYear,
        periodEnd: evidence['revenue']?.currentYear?.periodEnd || '',
        unit: 'USD'
      },
      source: {
        method: 'derived',
        accession: effectiveAccn,
        filingForm,
        tagUsed: 'Derived: Revenue - COGS',
        confidence: 'high'
      }
    };
    const idx = missingMetrics.indexOf('grossProfit');
    if (idx !== -1) missingMetrics.splice(idx, 1);
  }

  recordMetric('operatingIncome', [
    'OperatingIncomeLoss',
    'OperatingIncome',
    'IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments'
  ], true);

  recordMetric('operatingExpenses', [
    'OperatingExpenses',
    'CostsAndExpenses'
  ], true);

  recordMetric('netIncome', [
    'NetIncomeLossAvailableToCommonStockholdersBasic',
    'NetIncomeLoss',
    'ProfitLoss'
  ], true);

  recordMetric('interestExpense', [
    'InterestExpense',
    'InterestExpenseDebt',
    'InterestExpenseNonoperating',
    'InterestAndDebtExpense'
  ], true);

  // Cash Flow Statement
  recordMetric('operatingCashInflows', [
    'NetCashProvidedByUsedInOperatingActivities',
    'NetCashProvidedByUsedInOperatingActivitiesContinuingOperations'
  ], true);

  return {
    entityName,
    cik: paddedCik,
    targetYear,
    priorYear,
    targetAccn: effectiveAccn,
    form: filingForm,
    values,
    evidence,
    missingMetrics,
  };
}
