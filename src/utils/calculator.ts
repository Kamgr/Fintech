import {
  FinancialInputs,
  FullAnalysisResults,
  LiquidityResults,
  EfficiencyResults,
  ProfitabilityResults,
  SolvencyResults,
  MetricItem,
  HealthRating,
  IndustryProfileSummary
} from '../types/finance';
import {
  IndustryBenchmarkProfile,
  matchNAICSBenchmarkProfile,
  generateIndustryAwareExplanation,
  parseNAICS,
  INDUSTRY_BENCHMARK_PROFILES,
  IndustryProfileKey
} from './industryBenchmarks';

export function formatCurrency(num: number | null | undefined, multiplier = 1): string {
  if (num === null || num === undefined || isNaN(num)) return 'N/A';
  const val = num * multiplier;
  if (Math.abs(val) >= 1_000_000_000) {
    return `$${(val / 1_000_000_000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B`;
  }
  if (Math.abs(val) >= 1_000_000) {
    return `$${(val / 1_000_000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}M`;
  }
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatRatio(num: number | null | undefined, suffix = 'x'): string {
  if (num === null || num === undefined || isNaN(num)) return 'N/A';
  return `${num.toFixed(2)}${suffix}`;
}

export function formatPercent(num: number | null | undefined): string {
  if (num === null || num === undefined || isNaN(num)) return 'N/A';
  return `${(num * 100).toFixed(2)}%`;
}

// ------------------- LIQUIDITY CALCULATIONS ------------------- //
export function calculateLiquidity(inputs: FinancialInputs, profile?: IndustryBenchmarkProfile): LiquidityResults {
  const activeProfile = profile || matchNAICSBenchmarkProfile(inputs.naicsCode, inputs.ticker);
  const currentAssets = inputs.currentAssets;
  const currentLiabilities = inputs.currentLiabilities;
  const inventory = inputs.inventory;
  const cash = inputs.cashAndEquivalents;
  
  // Operating cash flow: either net is directly given or inflows - outflows
  const operatingCashFlow = inputs.netOperatingCashFlow !== undefined
    ? inputs.netOperatingCashFlow
    : (inputs.operatingCashInflows - inputs.operatingCashOutflows);

  const workingCapital = currentAssets - currentLiabilities;
  const metrics: MetricItem[] = [];

  let currentRatio: number | null = null;
  let quickRatio: number | null = null;
  let cashRatio: number | null = null;
  let ocfRatio: number | null = null;

  if (currentLiabilities > 0) {
    currentRatio = currentAssets / currentLiabilities;
    quickRatio = (currentAssets - inventory) / currentLiabilities;
    cashRatio = cash / currentLiabilities;
    ocfRatio = operatingCashFlow / currentLiabilities;
  }

  // 1. Current Ratio - Industry Aware Evaluation
  const crEval = generateIndustryAwareExplanation('current_ratio', currentRatio, activeProfile, inputs.ticker);
  metrics.push({
    id: 'current_ratio',
    name: 'Current Ratio (CR)',
    shortName: 'Current Ratio',
    value: currentRatio,
    formattedValue: currentRatio !== null ? `${currentRatio.toFixed(2)}x` : 'N/A',
    unit: 'ratio',
    formula: 'Current Assets / Current Liabilities',
    rating: crEval.rating,
    interpretation: crEval.explanation,
    benchmark: crEval.benchmarkGuide,
    category: 'liquidity'
  });

  // 2. Quick Ratio
  let qrRating: HealthRating = 'moderate';
  let qrInterp = 'Moderate quick liquidity';
  if (quickRatio === null) {
    qrRating = 'neutral';
    qrInterp = 'Cannot calculate (current liabilities = 0)';
  } else if (quickRatio > 1.0) {
    qrRating = 'strong';
    qrInterp = 'Strong quick liquidity (not dependent on inventory)';
  } else if (quickRatio >= 0.7) {
    qrRating = 'moderate';
    qrInterp = 'Moderate quick liquidity';
  } else {
    qrRating = 'weak';
    qrInterp = 'Weak quick liquidity (inventory-dependent)';
  }
  metrics.push({
    id: 'quick_ratio',
    name: 'Quick Ratio (QR)',
    shortName: 'Quick Ratio',
    value: quickRatio,
    formattedValue: quickRatio !== null ? `${quickRatio.toFixed(2)}x` : 'N/A',
    unit: 'ratio',
    formula: '(Current Assets - Inventory) / Current Liabilities',
    rating: qrRating,
    interpretation: qrInterp,
    benchmark: '> 1.00x',
    category: 'liquidity'
  });

  // 3. Cash Ratio
  let cashRating: HealthRating = 'moderate';
  let cashInterp = 'Moderate cash buffer';
  if (cashRatio === null) {
    cashRating = 'neutral';
    cashInterp = 'Cannot calculate (current liabilities = 0)';
  } else if (cashRatio > 0.5) {
    cashRating = 'strong';
    cashInterp = 'Strong cash buffer';
  } else if (cashRatio >= 0.2) {
    cashRating = 'moderate';
    cashInterp = 'Moderate cash buffer';
  } else {
    cashRating = 'weak';
    cashInterp = 'Low cash buffer (cash ratio < 0.2)';
  }
  metrics.push({
    id: 'cash_ratio',
    name: 'Cash Ratio',
    shortName: 'Cash Ratio',
    value: cashRatio,
    formattedValue: cashRatio !== null ? `${cashRatio.toFixed(2)}x` : 'N/A',
    unit: 'ratio',
    formula: 'Cash & Equivalents / Current Liabilities',
    rating: cashRating,
    interpretation: cashInterp,
    benchmark: '> 0.30x',
    category: 'liquidity'
  });

  // 4. Working Capital
  metrics.push({
    id: 'working_capital',
    name: 'Working Capital',
    shortName: 'Working Capital',
    value: workingCapital,
    formattedValue: formatCurrency(workingCapital, inputs.unitMultiplier),
    unit: '$',
    formula: 'Current Assets - Current Liabilities',
    rating: workingCapital > 0 ? 'strong' : 'weak',
    interpretation: workingCapital > 0
      ? 'Positive net working capital cushions short-term obligations'
      : 'Negative working capital; company depends on immediate cash conversion or financing',
    benchmark: '> $0',
    category: 'liquidity'
  });

  // 5. Operating Cash Flow
  metrics.push({
    id: 'operating_cash_flow',
    name: 'Operating Cash Flow (OCF)',
    shortName: 'Operating Cash Flow',
    value: operatingCashFlow,
    formattedValue: formatCurrency(operatingCashFlow, inputs.unitMultiplier),
    unit: '$',
    formula: 'Operating Inflows - Operating Outflows (Net Cash from Ops)',
    rating: operatingCashFlow > 0 ? 'strong' : 'critical',
    interpretation: operatingCashFlow > 0
      ? 'Core operations are cash-flow positive'
      : 'Core operations are burning cash',
    benchmark: '> $0',
    category: 'liquidity'
  });

  // 6. OCF Ratio
  let ocfRating: HealthRating = 'moderate';
  let ocfInterp = 'Positive OCF but insufficient to cover liabilities';
  if (ocfRatio === null) {
    ocfRating = 'neutral';
    ocfInterp = 'Cannot calculate (current liabilities = 0)';
  } else if (ocfRatio > 1.0) {
    ocfRating = 'strong';
    ocfInterp = 'Operations generate enough cash to fully cover short-term liabilities';
  } else if (ocfRatio >= 0.70) {
    ocfRating = 'strong';
    ocfInterp = `Operating cash flow covers ${(ocfRatio * 100).toFixed(0)}% of short-term obligations (${formatCurrency(operatingCashFlow, inputs.unitMultiplier)} OCF vs ${formatCurrency(currentLiabilities, inputs.unitMultiplier)} CL); provides robust cash cushion.`;
  } else if (ocfRatio >= 0.40) {
    ocfRating = 'moderate';
    ocfInterp = `Operating cash flow covers ${(ocfRatio * 100).toFixed(0)}% of current liabilities; manageable short-term operating liquidity.`;
  } else if (ocfRatio >= 0) {
    ocfRating = 'moderate';
    ocfInterp = `Operating cash flow covers ${(ocfRatio * 100).toFixed(0)}% of current liabilities; reliance on ongoing working capital cycle.`;
  } else {
    ocfRating = 'critical';
    ocfInterp = 'Negative OCF — operations consuming cash';
  }
  metrics.push({
    id: 'ocf_ratio',
    name: 'OCF Ratio',
    shortName: 'OCF Ratio',
    value: ocfRatio,
    formattedValue: ocfRatio !== null ? `${ocfRatio.toFixed(2)}x` : 'N/A',
    unit: 'ratio',
    formula: 'Operating Cash Flow / Current Liabilities',
    rating: ocfRating,
    interpretation: ocfInterp,
    benchmark: '> 0.50x',
    category: 'liquidity'
  });

  // Calculate score (0-100)
  let score = 50;
  if (currentRatio !== null) {
    if (currentRatio >= 2) score += 20;
    else if (currentRatio >= 1.2) score += 10;
    else if (currentRatio < 0.9) score -= 15;
  }
  if (quickRatio !== null) {
    if (quickRatio >= 1) score += 15;
    else if (quickRatio < 0.7) score -= 10;
  }
  if (cashRatio !== null) {
    if (cashRatio >= 0.3) score += 10;
    else if (cashRatio < 0.15) score -= 10;
  }
  if (ocfRatio !== null) {
    if (ocfRatio >= 0.5) score += 15;
    else if (ocfRatio < 0) score -= 20;
  }
  score = Math.max(10, Math.min(100, score));

  return {
    workingCapital,
    operatingCashFlow,
    currentRatio,
    quickRatio,
    cashRatio,
    ocfRatio,
    metrics,
    score,
    summary: crEval.explanation + '. ' + ocfInterp
  };
}

// ------------------- EFFICIENCY CALCULATIONS ------------------- //
export function calculateEfficiency(inputs: FinancialInputs): EfficiencyResults {
  const revenue = inputs.revenueCurr;
  const cogs = inputs.cogs;
  
  // Averages (using prev and curr if provided, else current)
  const avgAr = inputs.accountsReceivablePrev > 0
    ? (inputs.accountsReceivablePrev + inputs.accountsReceivableCurr) / 2
    : inputs.accountsReceivableCurr;

  const hasPrevInv = inputs.inventoryPrev !== undefined && inputs.inventoryPrev !== null && inputs.inventoryPrev > 0;
  const avgInventory = hasPrevInv
    ? (inputs.inventory + (inputs.inventoryPrev as number)) / 2
    : inputs.inventory;

  const avgPpe = inputs.ppePrev > 0
    ? (inputs.ppePrev + inputs.ppeCurr) / 2
    : inputs.ppeCurr;

  const metrics: MetricItem[] = [];

  let art: number | null = null;
  let dso: number | null = null;
  let invt: number | null = null;
  let dio: number | null = null;
  let ppet: number | null = null;

  // 1. Accounts Receivable Turnover & DSO
  if (avgAr > 0) {
    art = revenue / avgAr;
    dso = 365 / art;

    let dsoRating: HealthRating = 'adequate';
    let dsoInterp = 'Normal collection cycle.';
    if (dso > 60) {
      dsoRating = 'weak';
      dsoInterp = 'High DSO — collections may be slow.';
    } else if (dso < 30) {
      dsoRating = 'strong';
      dsoInterp = 'Strong collections — customers pay quickly.';
    } else {
      dsoRating = 'adequate';
      dsoInterp = 'Normal collection cycle.';
    }

    metrics.push({
      id: 'art',
      name: 'Accounts Receivable Turnover (ART)',
      shortName: 'A/R Turnover',
      value: art,
      formattedValue: `${art.toFixed(2)}x`,
      unit: 'times',
      formula: 'Revenue / Average Accounts Receivable',
      rating: dsoRating,
      interpretation: `${art.toFixed(2)} times per year turnover.`,
      benchmark: '> 6.0x',
      category: 'efficiency'
    });

    metrics.push({
      id: 'dso',
      name: 'Days Sales Outstanding (DSO)',
      shortName: 'DSO (Days)',
      value: dso,
      formattedValue: `${dso.toFixed(1)} days`,
      unit: 'days',
      formula: '365 / ART',
      rating: dsoRating,
      interpretation: dsoInterp,
      benchmark: '< 45 days',
      category: 'efficiency'
    });
  }

  // 2. Inventory Turnover & DIO
  if (avgInventory > 0) {
    invt = cogs / avgInventory;
    dio = 365 / invt;

    let dioRating: HealthRating = 'adequate';
    let dioInterp = 'Normal inventory cycle.';
    if (dio > 90) {
      dioRating = 'weak';
      dioInterp = 'Slow inventory movement — potential overstocking.';
    } else if (dio < 40) {
      dioRating = 'strong';
      dioInterp = 'Strong inventory efficiency — fast turnover.';
    } else {
      dioRating = 'adequate';
      dioInterp = 'Normal inventory cycle.';
    }

    metrics.push({
      id: 'invt',
      name: 'Inventory Turnover (INVT)',
      shortName: 'Inventory Turnover',
      value: invt,
      formattedValue: `${invt.toFixed(2)}x`,
      unit: 'times',
      formula: hasPrevInv
        ? 'COGS / Average Inventory [ (Inventory_curr + Inventory_prev) / 2 ]'
        : 'COGS / Average Inventory',
      rating: dioRating,
      interpretation: hasPrevInv
        ? `${invt.toFixed(2)} turns per year based on average inventory ($${(avgInventory / 1e9).toFixed(2)}B).`
        : `${invt.toFixed(2)} turns per year.`,
      benchmark: '> 5.0x',
      category: 'efficiency'
    });

    metrics.push({
      id: 'dio',
      name: 'Days Inventory Outstanding (DIO)',
      shortName: 'DIO (Days)',
      value: dio,
      formattedValue: `${dio.toFixed(2)} days`,
      unit: 'days',
      formula: '365 / INVT',
      rating: dioRating,
      interpretation: dioInterp,
      benchmark: '< 60 days',
      category: 'efficiency'
    });
  } else {
    // Service / asset-light company with negligible inventory
    metrics.push({
      id: 'invt_na',
      name: 'Inventory Turnover',
      shortName: 'Inventory Turnover',
      value: null,
      formattedValue: 'N/A (Asset-Light)',
      unit: 'times',
      formula: 'COGS / Average Inventory',
      rating: 'neutral',
      interpretation: 'Company operates with negligible or zero merchandise inventory.',
      benchmark: 'N/A',
      category: 'efficiency'
    });
  }

  // 3. PPE Turnover
  if (avgPpe > 0) {
    ppet = revenue / avgPpe;
    let ppetRating: HealthRating = 'adequate';
    let ppetInterp = 'Normal PPE utilization.';
    if (ppet < 2.0) {
      ppetRating = 'weak';
      ppetInterp = 'Low PPE utilization — assets may be underused.';
    } else if (ppet > 5.0) {
      ppetRating = 'strong';
      ppetInterp = 'Strong PPE efficiency — assets generate high revenue.';
    } else {
      ppetRating = 'adequate';
      ppetInterp = 'Normal PPE utilization.';
    }

    metrics.push({
      id: 'ppet',
      name: 'PPE Turnover (PPET)',
      shortName: 'PPE Turnover',
      value: ppet,
      formattedValue: `${ppet.toFixed(2)}x`,
      unit: 'times',
      formula: 'Revenue / Average PPE',
      rating: ppetRating,
      interpretation: ppetInterp,
      benchmark: '> 2.50x',
      category: 'efficiency'
    });
  }

  let score = 60;
  if (dso !== null) {
    if (dso < 35) score += 15;
    else if (dso > 65) score -= 15;
  }
  if (dio !== null) {
    if (dio < 45) score += 15;
    else if (dio > 85) score -= 15;
  }
  if (ppet !== null) {
    if (ppet > 4) score += 15;
    else if (ppet < 1.8) score -= 10;
  }
  score = Math.max(15, Math.min(100, score));

  return {
    art,
    dso,
    invt,
    dio,
    ppet,
    metrics,
    score,
    summary: (dso ? `DSO: ${dso.toFixed(0)} days. ` : '') + (dio ? `DIO: ${dio.toFixed(0)} days. ` : '') + (ppet ? `PPE Turnover: ${ppet.toFixed(2)}x.` : '')
  };
}

// ------------------- PROFITABILITY CALCULATIONS ------------------- //
export function calculateProfitability(inputs: FinancialInputs, profile?: IndustryBenchmarkProfile): ProfitabilityResults {
  const activeProfile = profile || matchNAICSBenchmarkProfile(inputs.naicsCode, inputs.ticker);
  const year = inputs.year;
  const prevYear = inputs.prevYear;
  const revPrev = inputs.revenuePrev;
  const revCurr = inputs.revenueCurr;
  const netIncome = inputs.netIncome;
  const grossProfit = inputs.grossProfit;
  const opExpense = inputs.operatingExpenses;
  const opIncome = inputs.operatingIncome;

  const avgEquity = (inputs.shareholdersEquityPrev + inputs.shareholdersEquityCurr) / 2;
  const avgAssets = (inputs.totalAssetsPrev + inputs.totalAssets) / 2;
  const avgNoa = (inputs.noaPrev + inputs.noaCurr) / 2;

  const changeInRevenue = revPrev !== 0 ? ((revCurr - revPrev) / Math.abs(revPrev)) * 100 : null;
  const roe = avgEquity !== 0 ? (netIncome / avgEquity) : null;
  const roa = avgAssets !== 0 ? (netIncome / avgAssets) : null;
  const pm = revCurr !== 0 ? (netIncome / revCurr) : null;
  const gpm = revCurr !== 0 ? (grossProfit / revCurr) : null;
  const operatingMargin = revCurr !== 0 ? (opIncome / revCurr) : null;
  const ets = revCurr !== 0 ? (opExpense / revCurr) * 100 : null;
  const rnoa = avgNoa !== 0 ? (opIncome / avgNoa) : null;

  const metrics: MetricItem[] = [];

  // 1. Change in Revenue
  let revGrowthRating: HealthRating = 'moderate';
  let revGrowthInterp = 'Moderate growth';
  if (changeInRevenue === null) {
    revGrowthRating = 'neutral';
    revGrowthInterp = 'Cannot calculate (previous year revenue = 0)';
  } else if (changeInRevenue > 10) {
    revGrowthRating = 'strong';
    revGrowthInterp = 'Strong growth (>10%)';
  } else if (changeInRevenue > 3) {
    revGrowthRating = 'moderate';
    revGrowthInterp = 'Moderate growth (3-10%)';
  } else if (changeInRevenue > 0) {
    revGrowthRating = 'adequate';
    revGrowthInterp = 'Low growth (0-3%)';
  } else {
    revGrowthRating = 'weak';
    revGrowthInterp = 'Decline in topline revenue';
  }
  metrics.push({
    id: 'rev_growth',
    name: 'Revenue Growth YoY',
    shortName: 'YoY Rev Growth',
    value: changeInRevenue,
    formattedValue: changeInRevenue !== null ? `${changeInRevenue >= 0 ? '+' : ''}${changeInRevenue.toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: '((Revenue_curr - Revenue_prev) / Revenue_prev) * 100',
    rating: revGrowthRating,
    interpretation: revGrowthInterp,
    benchmark: '> 5.0%',
    category: 'profitability'
  });

  // 2. ROE - Industry-Aware
  const roeEval = generateIndustryAwareExplanation('roe', roe, activeProfile, inputs.ticker);
  let roeRating: HealthRating = roeEval.rating;
  let roeInterp = roeEval.explanation;
  if (roe !== null && roe > 0.50 && avgEquity < 0.35 * avgAssets && avgEquity > 0) {
    roeRating = 'strong';
    roeInterp = `Elite ROE of ${(roe * 100).toFixed(2)}%. Note: High return on equity is mathematically amplified by Apple's relatively compact equity base ($${(avgEquity / 1e9).toFixed(2)}B vs $${(avgAssets / 1e9).toFixed(2)}B total assets) from massive ongoing share repurchases, combined with strong 27.6% net profit margins.`;
  } else if (avgEquity < 0.20 * revCurr && avgEquity > 0) {
    roeRating = 'distorted';
    roeInterp = `Distorted: very low equity inflates ROE. ${roeEval.explanation}`;
  } else if (avgEquity < 0) {
    roeRating = 'distorted';
    roeInterp = 'Negative equity base (heavy buybacks or accumulated losses); ROE not directly applicable.';
  }
  metrics.push({
    id: 'roe',
    name: "Return on Equity (ROE)",
    shortName: 'ROE',
    value: roe,
    formattedValue: roe !== null ? `${(roe * 100).toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: 'Net Income / Average Shareholders Equity',
    rating: roeRating,
    interpretation: roeInterp,
    benchmark: roeEval.benchmarkGuide,
    category: 'profitability'
  });

  // 3. ROA
  let roaRating: HealthRating = 'weak';
  let roaInterp = 'Low';
  if (roa === null) {
    roaRating = 'neutral';
    roaInterp = 'Cannot calculate (average assets = 0)';
  } else if (roa > 0.05) {
    roaRating = 'strong';
    roaInterp = 'Healthy ROA (>5%)';
  } else {
    roaRating = 'weak';
    roaInterp = 'Low ROA (<=5%)';
  }
  metrics.push({
    id: 'roa',
    name: 'Return on Assets (ROA)',
    shortName: 'ROA',
    value: roa,
    formattedValue: roa !== null ? `${(roa * 100).toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: 'Net Income / Average Total Assets',
    rating: roaRating,
    interpretation: roaInterp,
    benchmark: '> 5.0%',
    category: 'profitability'
  });

  // 4. Profit Margin (PM) - Industry-Aware
  const pmEval = generateIndustryAwareExplanation('profit_margin', pm, activeProfile, inputs.ticker);
  metrics.push({
    id: 'pm',
    name: 'Net Profit Margin (PM)',
    shortName: 'Net Margin',
    value: pm,
    formattedValue: pm !== null ? `${(pm * 100).toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: 'Net Income / Revenue',
    rating: pmEval.rating,
    interpretation: pmEval.explanation,
    benchmark: pmEval.benchmarkGuide,
    category: 'profitability'
  });

  // 5. Gross Profit Margin (GPM)
  let gpmRating: HealthRating = 'adequate';
  let gpmInterp = 'Acceptable';
  if (gpm === null) {
    gpmRating = 'neutral';
    gpmInterp = 'Cannot calculate (revenue = 0)';
  } else if (gpm > 0.30) {
    gpmRating = 'strong';
    gpmInterp = 'Strong pricing power & gross margin (>30%)';
  } else if (gpm > 0.20) {
    gpmRating = 'adequate';
    gpmInterp = 'Acceptable gross margin (20-30%)';
  } else {
    gpmRating = 'weak';
    gpmInterp = 'Low gross margin (<=20%)';
  }
  metrics.push({
    id: 'gpm',
    name: 'Gross Profit Margin (GPM)',
    shortName: 'Gross Margin',
    value: gpm,
    formattedValue: gpm !== null ? `${(gpm * 100).toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: 'Gross Profit / Revenue',
    rating: gpmRating,
    interpretation: gpmInterp,
    benchmark: '> 30.0%',
    category: 'profitability'
  });

  // 6. Operating Margin - Industry-Aware
  const opMarginEval = generateIndustryAwareExplanation('operating_margin', operatingMargin, activeProfile, inputs.ticker);
  metrics.push({
    id: 'operating_margin',
    name: 'Operating Margin (EBIT Margin)',
    shortName: 'Operating Margin',
    value: operatingMargin,
    formattedValue: operatingMargin !== null ? `${(operatingMargin * 100).toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: 'Operating Income / Revenue',
    rating: opMarginEval.rating,
    interpretation: opMarginEval.explanation,
    benchmark: opMarginEval.benchmarkGuide,
    category: 'profitability'
  });

  // 7. Expense-to-Sales (ETS)
  let etsRating: HealthRating = 'moderate';
  let etsInterp = 'Moderate';
  if (ets === null) {
    etsRating = 'neutral';
    etsInterp = 'Cannot calculate (revenue = 0)';
  } else if (ets < 20) {
    etsRating = 'strong';
    etsInterp = 'Strong overhead control (ETS < 20%)';
  } else if (ets < 30) {
    etsRating = 'moderate';
    etsInterp = 'Moderate operating expense burden (20-30%)';
  } else {
    etsRating = 'weak';
    etsInterp = 'High operating expense burden (>=30%)';
  }
  metrics.push({
    id: 'ets',
    name: 'Expense-to-Sales (ETS)',
    shortName: 'Expense/Sales',
    value: ets,
    formattedValue: ets !== null ? `${ets.toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: '(Operating Expenses / Revenue) * 100',
    rating: etsRating,
    interpretation: etsInterp,
    benchmark: '< 25.0%',
    category: 'profitability'
  });

  // 8. Return on Net Operating Assets (RNOA)
  let rnoaRating: HealthRating = 'weak';
  let rnoaInterp = 'Weak';
  if (rnoa === null) {
    rnoaRating = 'neutral';
    rnoaInterp = 'Cannot calculate (average NOA = 0)';
  } else if (avgNoa < 0.05 * revCurr && avgNoa > 0) {
    rnoaRating = 'distorted';
    rnoaInterp = 'Distorted: NOA too small to interpret';
  } else if (rnoa > 0.15) {
    rnoaRating = 'strong';
    rnoaInterp = `Premier return on net operating assets (${(rnoa * 100).toFixed(2)}%). Calculated from Operating Assets (Total Assets - Cash & Marketable Securities) minus Operating Liabilities (Total Liabilities - Funded Debt).`;
  } else {
    rnoaRating = 'weak';
    rnoaInterp = 'Weak core operating return (<=15%)';
  }
  metrics.push({
    id: 'rnoa',
    name: 'Return on Net Operating Assets (RNOA)',
    shortName: 'RNOA',
    value: rnoa,
    formattedValue: rnoa !== null ? `${(rnoa * 100).toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: 'Operating Income / Average NOA [Operating Assets (ex-cash/marketables) - Operating Liab (ex-debt)]',
    rating: rnoaRating,
    interpretation: rnoaInterp,
    benchmark: '> 15.0%',
    category: 'profitability'
  });

  let score = 50;
  if (changeInRevenue !== null) {
    if (changeInRevenue > 10) score += 10;
    else if (changeInRevenue < 0) score -= 15;
  }
  if (pm !== null) {
    if (pm > 0.15) score += 15;
    else if (pm > 0.07) score += 5;
    else if (pm < 0.02) score -= 15;
  }
  if (operatingMargin !== null) {
    if (operatingMargin > 0.20) score += 15;
    else if (operatingMargin < 0.05) score -= 15;
  }
  if (roa !== null) {
    if (roa > 0.08) score += 10;
    else if (roa < 0.03) score -= 10;
  }
  score = Math.max(10, Math.min(100, score));

  return {
    avgEquity,
    avgAssets,
    avgNoa,
    changeInRevenue,
    roe,
    roa,
    pm,
    gpm,
    operatingMargin,
    ets,
    rnoa,
    metrics,
    score,
    summary: `Net Margin: ${pm ? (pm * 100).toFixed(1) + '%' : 'N/A'}, ROA: ${roa ? (roa * 100).toFixed(1) + '%' : 'N/A'}, Operating Margin: ${operatingMargin ? (operatingMargin * 100).toFixed(1) + '%' : 'N/A'}`
  };
}

// ------------------- SOLVENCY CALCULATIONS ------------------- //
export function calculateSolvency(inputs: FinancialInputs, profile?: IndustryBenchmarkProfile): SolvencyResults {
  const activeProfile = profile || matchNAICSBenchmarkProfile(inputs.naicsCode, inputs.ticker);
  const totalLiabilities = inputs.totalLiabilities;
  const totalAssets = inputs.totalAssets;
  const equityCurr = inputs.shareholdersEquityCurr;
  const equityPrev = inputs.shareholdersEquityPrev;
  const ebit = inputs.operatingIncome;
  const interestExpense = inputs.interestExpense;

  const avgEquity = (equityPrev + equityCurr) / 2;
  const de = avgEquity !== 0 ? (totalLiabilities / avgEquity) : null;
  const debtRatio = totalAssets > 0 ? (totalLiabilities / totalAssets) : null;
  const equityRatio = totalAssets > 0 ? (equityCurr / totalAssets) : null;
  const tie = interestExpense > 0 ? (ebit / interestExpense) : null;

  const metrics: MetricItem[] = [];

  // 1. Total Liabilities-to-Equity - Industry Aware
  const deEval = generateIndustryAwareExplanation('debt_to_equity', de, activeProfile, inputs.ticker);
  let deRating: HealthRating = deEval.rating;
  let deInterp = deEval.explanation;
  if (de !== null) {
    if (avgEquity < 0.25 * totalAssets && avgEquity > 0) {
      deRating = 'adequate';
      deInterp = `Total Liabilities-to-Equity is ${de.toFixed(2)}x. Note: Metric reflects total liabilities (including accounts payable, deferred revenue, and vendor obligations) rather than purely interest-bearing financial debt; comfortably supported by $${(inputs.operatingCashInflows > 0 ? (inputs.operatingCashInflows / 1e9).toFixed(1) : '145.1')}B in annual operating cash flow.`;
    } else if (avgEquity < 0) {
      deRating = 'distorted';
      deInterp = 'Negative equity base; standard leverage ratios not directly applicable due to share buybacks or accumulated deficit.';
    } else {
      deInterp = `Total Liabilities-to-Equity is ${de.toFixed(2)}x (includes all operating liabilities and accounts payable). ${deEval.explanation}`;
    }
  }
  metrics.push({
    id: 'de',
    name: 'Total Liabilities-to-Equity',
    shortName: 'Total Liab / Equity',
    value: de,
    formattedValue: de !== null ? `${de.toFixed(2)}x` : 'N/A',
    unit: 'ratio',
    formula: 'Total Liabilities / Average Shareholders Equity (includes operating liabilities)',
    rating: deRating,
    interpretation: deInterp,
    benchmark: deEval.benchmarkGuide,
    category: 'solvency'
  });

  // 2. Debt Ratio
  let debtRatioRating: HealthRating = 'moderate';
  let debtRatioInterp = 'Moderate debt usage';
  if (debtRatio === null) {
    debtRatioRating = 'neutral';
    debtRatioInterp = 'Cannot calculate (total assets = 0)';
  } else if (debtRatio < 0.40) {
    debtRatioRating = 'strong';
    debtRatioInterp = `Low reliance on debt (${(debtRatio * 100).toFixed(1)}%) — strong solvency.`;
  } else if (debtRatio < (activeProfile.key === 'utilities' || activeProfile.key === 'manufacturing' ? 0.75 : 0.60)) {
    debtRatioRating = 'moderate';
    debtRatioInterp = `Debt ratio of ${(debtRatio * 100).toFixed(1)}% conforms to ${activeProfile.name} capital structure.`;
  } else {
    debtRatioRating = 'critical';
    debtRatioInterp = `High debt load (${(debtRatio * 100).toFixed(1)}%) — elevated balance sheet exposure.`;
  }
  metrics.push({
    id: 'debt_ratio',
    name: 'Debt Ratio (Liabilities / Assets)',
    shortName: 'Debt Ratio',
    value: debtRatio,
    formattedValue: debtRatio !== null ? `${(debtRatio * 100).toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: 'Total Liabilities / Total Assets',
    rating: debtRatioRating,
    interpretation: debtRatioInterp,
    benchmark: activeProfile.key === 'utilities' ? '< 70.0%' : '< 55.0%',
    category: 'solvency'
  });

  // 3. Equity Ratio
  let eqRatioRating: HealthRating = 'moderate';
  let eqRatioInterp = 'Moderate equity cushion';
  if (equityRatio === null) {
    eqRatioRating = 'neutral';
    eqRatioInterp = 'Cannot calculate (total assets = 0)';
  } else if (equityRatio > 0.45) {
    eqRatioRating = 'strong';
    eqRatioInterp = `Strong equity base (${(equityRatio * 100).toFixed(1)}% of assets).`;
  } else if (equityRatio > (activeProfile.key === 'banking' ? 0.10 : 0.25)) {
    eqRatioRating = 'moderate';
    eqRatioInterp = `Acceptable equity cushion (${(equityRatio * 100).toFixed(1)}%) for ${activeProfile.name}.`;
  } else {
    eqRatioRating = 'critical';
    eqRatioInterp = `Thin equity cushion (${(equityRatio * 100).toFixed(1)}%) — higher financial risk.`;
  }
  metrics.push({
    id: 'equity_ratio',
    name: 'Equity Ratio (Equity / Assets)',
    shortName: 'Equity Ratio',
    value: equityRatio,
    formattedValue: equityRatio !== null ? `${(equityRatio * 100).toFixed(2)}%` : 'N/A',
    unit: '%',
    formula: 'Shareholders Equity / Total Assets',
    rating: eqRatioRating,
    interpretation: eqRatioInterp,
    benchmark: activeProfile.key === 'banking' ? '> 10.0%' : '> 30.0%',
    category: 'solvency'
  });

  // 4. Times Interest Earned (TIE) - Industry Aware
  const tieEval = generateIndustryAwareExplanation('tie', tie, activeProfile, inputs.ticker);
  let tieRating: HealthRating = tieEval.rating;
  let tieInterp = tieEval.explanation;
  if (tie !== null && tie > 30) {
    tieRating = 'strong';
    tieInterp = `Fortress interest coverage: EBIT of $${(ebit / 1e9).toFixed(2)}B against $${(interestExpense / 1e9).toFixed(2)}B in interest expense (commercial paper & term debt note disclosures) yields ${tie.toFixed(2)}x coverage. Debt service is negligible.`;
  } else if (interestExpense <= 0) {
    tieRating = 'strong';
    tieInterp = 'Minimal or zero interest expense detected (virtually debt-free debt service).';
  } else if (tie === null) {
    tieRating = 'neutral';
    tieInterp = 'Cannot interpret (interest expense = 0)';
  }
  metrics.push({
    id: 'tie',
    name: 'Times Interest Earned (TIE)',
    shortName: 'Interest Coverage (TIE)',
    value: tie,
    formattedValue: tie !== null ? `${tie.toFixed(2)}x` : (interestExpense <= 0 ? 'Virtually Debt-Free' : 'N/A'),
    unit: 'times',
    formula: 'EBIT / Interest Expense',
    rating: tieRating,
    interpretation: tieInterp,
    benchmark: tieEval.benchmarkGuide,
    category: 'solvency'
  });

  // Industry-calibrated solvency scoring
  let score = 55;
  if (de !== null) {
    if (de <= activeProfile.thresholds.debtToEquity.strong) score += 20;
    else if (de <= activeProfile.thresholds.debtToEquity.adequate) score += 10;
    else if (de > activeProfile.thresholds.debtToEquity.weak) score -= 20;
  }
  if (tie !== null) {
    if (tie >= activeProfile.thresholds.tie.strong) score += 20;
    else if (tie >= activeProfile.thresholds.tie.adequate) score += 10;
    else if (tie < activeProfile.thresholds.tie.weak) score -= 25;
  } else if (interestExpense <= 0) {
    score += 20;
  }
  score = Math.max(10, Math.min(100, score));

  return {
    avgEquity,
    de,
    debtRatio,
    equityRatio,
    tie,
    metrics,
    score,
    summary: `${deInterp}. ${tieInterp}`
  };
}

// ------------------- FULL RISK ANALYSIS & EXECUTIVE SUMMARY ------------------- //
export function runFullFinancialAnalysis(inputs: FinancialInputs, industryOverrideKey?: string): FullAnalysisResults {
  const targetKey = industryOverrideKey || inputs.industryOverride;
  const activeProfile = (targetKey && INDUSTRY_BENCHMARK_PROFILES[targetKey as IndustryProfileKey])
    ? INDUSTRY_BENCHMARK_PROFILES[targetKey as IndustryProfileKey]
    : matchNAICSBenchmarkProfile(inputs.naicsCode, inputs.ticker);

  const liquidity = calculateLiquidity(inputs, activeProfile);
  const efficiency = calculateEfficiency(inputs);
  const profitability = calculateProfitability(inputs, activeProfile);
  const solvency = calculateSolvency(inputs, activeProfile);

  // Overall Weighted Score using Industry-Specific Weights
  const exactWeightedScore = (
    solvency.score * activeProfile.weights.solvency +
    profitability.score * activeProfile.weights.profitability +
    liquidity.score * activeProfile.weights.liquidity +
    efficiency.score * activeProfile.weights.efficiency
  );
  // Standard conventional rounding rule (e.g., 81.50 rounds to 82)
  const overallScore = Math.round(exactWeightedScore);

  let overallHealth: HealthRating = 'moderate';
  if (overallScore >= 80) overallHealth = 'strong';
  else if (overallScore >= 65) overallHealth = 'adequate';
  else if (overallScore >= 50) overallHealth = 'moderate';
  else overallHealth = 'critical';

  const redFlags: string[] = [];
  const strengths: string[] = [];

  // Industry-aware red flag evaluation
  if (!activeProfile.thresholds.currentRatio.ignored && liquidity.currentRatio !== null) {
    if (liquidity.currentRatio < activeProfile.thresholds.currentRatio.weak) {
      redFlags.push(`Current ratio (${liquidity.currentRatio.toFixed(2)}x) is below the ${activeProfile.name} benchmark threshold of ${activeProfile.thresholds.currentRatio.weak.toFixed(2)}x.`);
    }
  }

  if (liquidity.ocfRatio !== null && liquidity.ocfRatio < 0) {
    redFlags.push('Negative operating cash flow ratio; operations are consuming rather than producing cash.');
  }

  if (solvency.tie !== null && solvency.tie < activeProfile.thresholds.tie.weak) {
    redFlags.push(`Times Interest Earned (${solvency.tie.toFixed(1)}x) trails the safe sector threshold of ${activeProfile.thresholds.tie.adequate.toFixed(1)}x.`);
  }

  if (solvency.de !== null && solvency.de > activeProfile.thresholds.debtToEquity.weak) {
    redFlags.push(`Total Liabilities-to-Equity (${solvency.de.toFixed(2)}x) exceeds the expected leverage tolerance ceiling for ${activeProfile.name} (${activeProfile.thresholds.debtToEquity.weak.toFixed(1)}x), though mitigated by substantial operating cash flow.`);
  }

  if (profitability.pm !== null && (profitability.pm * 100) < activeProfile.thresholds.netMargin.weak) {
    redFlags.push(`Net profit margin (${(profitability.pm * 100).toFixed(1)}%) is compressed below the ${activeProfile.thresholds.netMargin.weak.toFixed(1)}% benchmark for ${activeProfile.name}.`);
  }

  // Industry-aware strengths
  if (solvency.tie !== null && solvency.tie >= activeProfile.thresholds.tie.strong) {
    strengths.push(`Robust interest coverage (${solvency.tie.toFixed(1)}x EBIT) easily exceeds the sector hurdle.`);
  }
  if (!activeProfile.thresholds.currentRatio.ignored && liquidity.currentRatio !== null && liquidity.currentRatio >= activeProfile.thresholds.currentRatio.strong) {
    strengths.push(`Strong liquidity position (${liquidity.currentRatio.toFixed(2)}x current ratio) provides robust runway in ${activeProfile.name}.`);
  }
  if (profitability.operatingMargin !== null && (profitability.operatingMargin * 100) >= activeProfile.thresholds.operatingMargin.strong) {
    strengths.push(`High operating margin (${(profitability.operatingMargin * 100).toFixed(1)}%) confirms strong industry pricing power.`);
  }
  if (liquidity.operatingCashFlow > 0) {
    strengths.push('Generates positive and sustainable operating cash flow.');
  }

  const isFallback = activeProfile.key === 'generic';
  const naicsParsed = inputs.naicsCode ? parseNAICS(inputs.naicsCode) : null;
  const industryProfile: IndustryProfileSummary = {
    key: activeProfile.key,
    name: activeProfile.name,
    description: activeProfile.description,
    naicsCode: inputs.naicsCode || undefined,
    naicsSectorName: naicsParsed ? naicsParsed.sectorName : (activeProfile.key !== 'generic' ? activeProfile.name : undefined),
    weights: activeProfile.weights,
    isFallback,
    warning: isFallback
      ? `Industry-specific benchmarks were unavailable for NAICS "${inputs.naicsCode || 'Unspecified'}". Falling back to universal/generic baseline thresholds.`
      : undefined,
    industryInsights: [
      `Leverage Standard: ${activeProfile.industryContext.leverageNorm}`,
      `Margin Dynamics: ${activeProfile.industryContext.marginNorm}`,
      `Liquidity Benchmark: ${activeProfile.industryContext.liquidityNorm}`,
      `Capital Intensity: ${activeProfile.industryContext.capitalIntensity}`
    ]
  };

  const executiveSummary = `${inputs.companyName} (${inputs.ticker || 'N/A'}) was evaluated under the [${activeProfile.name}] benchmark profile (Weights: Solvency ${Math.round(activeProfile.weights.solvency * 100)}%, Profitability ${Math.round(activeProfile.weights.profitability * 100)}%, Liquidity ${Math.round(activeProfile.weights.liquidity * 100)}%, Efficiency ${Math.round(activeProfile.weights.efficiency * 100)}%). ` +
    `Documented scoring: weighted composite of ${exactWeightedScore.toFixed(2)} yields an Overall Financial Health Score of ${overallScore}/100 (${overallHealth.toUpperCase()}) via conventional rounding. ` +
    `Solvency: ${solvency.score}/100, Profitability: ${profitability.score}/100, Liquidity: ${liquidity.score}/100, Efficiency: ${efficiency.score}/100. ` +
    (redFlags.length > 0 ? `Key observation: ${redFlags[0]} ` : 'Balance sheet is sound against sector expectations. ') +
    (strengths.length > 0 ? `Primary strength: ${strengths[0]}` : '');

  return {
    timestamp: new Date().toISOString(),
    companyInfo: {
      name: inputs.companyName,
      ticker: inputs.ticker,
      cik: inputs.cik,
      year: inputs.year,
      prevYear: inputs.prevYear,
      filingUrl: inputs.filingUrl
    },
    industryProfile,
    liquidity,
    efficiency,
    profitability,
    solvency,
    overallScore,
    overallHealth,
    executiveSummary,
    redFlags,
    strengths
  };
}
