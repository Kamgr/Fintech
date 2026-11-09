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
  recordMetric('totalShareholdersEquity', [
    'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest',
    'StockholdersEquity',
    'CommonStockholdersEquity',
    'PartnersCapital'
  ]);
  recordMetric('parentShareholdersEquity', [
    'StockholdersEquity',
    'CommonStockholdersEquity'
  ]);
  recordMetric('redeemableNci', [
    'TemporaryEquityCarryingAmountIncludingPortionAttributableToNoncontrollingInterests',
    'RedeemableNoncontrollingInterestEquityCarryingAmount',
    'TemporaryEquityCarryingAmount',
    'RedeemableNoncontrollingInterest'
  ]);
  // Generic shareholdersEquity alias
  values.shareholdersEquity = values.totalShareholdersEquity ?? values.parentShareholdersEquity;
  values.shareholdersEquityPrev = values.totalShareholdersEquityPrev ?? values.parentShareholdersEquityPrev;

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
  // Reconciles: Total Assets = Total Liabilities + Redeemable NCI + Total Shareholders' Equity
  // Therefore: Total Liabilities = Total Assets - Redeemable NCI - Total Shareholders' Equity
  if (values.totalLiabilities === null && values.totalAssets !== null) {
    const equityToDeduct = values.totalShareholdersEquity ?? values.shareholdersEquity ?? 0;
    const nciToDeduct = values.redeemableNci ?? 0;
    const derivedLiab = Math.max(0, values.totalAssets - nciToDeduct - equityToDeduct);
    values.totalLiabilities = derivedLiab;

    const equityPrevToDeduct = values.totalShareholdersEquityPrev ?? values.shareholdersEquityPrev ?? 0;
    const nciPrevToDeduct = values.redeemableNciPrev ?? 0;
    const derivedLiabPrev = values.totalAssetsPrev !== null
      ? Math.max(0, values.totalAssetsPrev - nciPrevToDeduct - equityPrevToDeduct)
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
        tagUsed: 'Derived: Assets - Redeemable NCI - Total Shareholders Equity',
        confidence: 'high'
      },
      explanation: 'Derived mathematically using SEC balance sheet identity: Total Assets - Redeemable NCI - Total Shareholders Equity.'
    };
    const idx = missingMetrics.indexOf('totalLiabilities');
    if (idx !== -1) missingMetrics.splice(idx, 1);
  }

  // Income Statement Line Items
  recordMetric('netSales', [
    'RevenueFromContractWithCustomerExcludingAssessedTax',
    'SalesRevenueNet',
    'SalesRevenueGoodsNet'
  ], true);

  recordMetric('totalRevenues', [
    'Revenues',
    'TotalRevenuesAndOtherIncome',
    'RevenueFromContractWithCustomerExcludingAssessedTax',
    'SalesRevenueNet'
  ], true);

  // General revenue is total revenues if present, otherwise net sales
  values.revenue = values.totalRevenues ?? values.netSales;
  values.revenuePrev = values.totalRevenuesPrev ?? values.netSalesPrev;
  evidence['revenue'] = evidence['totalRevenues']?.currentYear ? evidence['totalRevenues'] : evidence['netSales'];

  recordMetric('cogs', [
    'CostOfGoodsAndServicesSold',
    'CostOfRevenue',
    'CostOfGoodsSold',
    'CostOfServices'
  ], true);

  recordMetric('grossProfit', ['GrossProfit'], true);
  // Derive gross profit if missing
  if (values.grossProfit === null && values.revenue !== null && values.cogs !== null) {
    const derivedGp = Math.max(0, (values.netSales ?? values.revenue) - values.cogs);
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
        tagUsed: 'Derived: Sales - COGS',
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

  // Operating Expenses (SG&A)
  recordMetric('operatingExpenses', [
    'SellingGeneralAndAdministrativeExpense',
    'OperatingExpenses',
    'CostsAndExpenses',
    'GeneralAndAdministrativeExpense',
    'OtherOperatingIncomeExpenseNet'
  ], true);

  // Derive Operating Expenses if missing: Gross Profit - Operating Income (never leave at 0)
  if ((values.operatingExpenses === null || values.operatingExpenses === 0) && values.grossProfit !== null && values.operatingIncome !== null) {
    const derivedOpex = Math.max(0, values.grossProfit - values.operatingIncome);
    values.operatingExpenses = derivedOpex;
    evidence['operatingExpenses'] = {
      metric: 'operatingExpenses',
      currentYear: {
        value: derivedOpex,
        fiscalYear: targetYear,
        periodEnd: evidence['grossProfit']?.currentYear?.periodEnd || '',
        unit: 'USD'
      },
      source: {
        method: 'derived',
        accession: effectiveAccn,
        filingForm,
        tagUsed: 'Derived: GrossProfit - OperatingIncome',
        confidence: 'high'
      },
      explanation: 'Derived from Gross Profit minus Operating Income.'
    };
    const idx = missingMetrics.indexOf('operatingExpenses');
    if (idx !== -1) missingMetrics.splice(idx, 1);
  }

  // Net Income (Parent vs Consolidated)
  recordMetric('netIncomeParent', [
    'NetIncomeLoss',
    'NetIncomeLossAvailableToCommonStockholdersBasic'
  ], true);

  recordMetric('consolidatedNetIncome', [
    'ProfitLoss',
    'NetIncomeLoss'
  ], true);

  values.netIncome = values.consolidatedNetIncome ?? values.netIncomeParent;
  values.netIncomePrev = values.consolidatedNetIncomePrev ?? values.netIncomeParentPrev;
  evidence['netIncome'] = evidence['consolidatedNetIncome']?.currentYear ? evidence['consolidatedNetIncome'] : evidence['netIncomeParent'];

  // Interest Expense (Debt vs Lease vs Gross Total)
  recordMetric('interestExpenseDebt', [
    'InterestExpenseDebt',
    'InterestExpense',
    'InterestAndDebtExpense'
  ], true);

  recordMetric('interestExpenseLease', [
    'InterestExpenseFinanceLease',
    'InterestExpenseCapitalLeases'
  ], true);

  recordMetric('grossInterestExpense', [
    'InterestExpense',
    'InterestAndDebtExpense'
  ], true);

  const debtInt = values.interestExpenseDebt ?? 0;
  const leaseInt = values.interestExpenseLease ?? 0;
  if (debtInt > 0 || leaseInt > 0) {
    values.grossInterestExpense = debtInt + leaseInt;
    values.interestExpense = values.grossInterestExpense;
  } else {
    values.interestExpense = values.grossInterestExpense ?? values.interestExpenseDebt;
  }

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
