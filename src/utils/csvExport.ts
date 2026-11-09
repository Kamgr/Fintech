import { FullAnalysisResults, FinancialInputs } from '../types/finance';

function escapeCSV(field: string | number | null | undefined): string {
  if (field === null || field === undefined) return '""';
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

export function generateFinancialCSV(analysis: FullAnalysisResults, rawInputs: FinancialInputs): string {
  const lines: string[] = [];

  // 1. Header & Metadata
  const cleanDate = new Date().toISOString().split('T')[0];
  lines.push('=== FINRISK AI — 10-K FINANCIAL STATEMENT & HEALTH REPORT ===');
  lines.push(`Company Name,${escapeCSV(analysis.companyInfo.name)}`);
  lines.push(`Ticker,${escapeCSV(analysis.companyInfo.ticker)}`);
  lines.push(`CIK,${escapeCSV(analysis.companyInfo.cik || 'N/A')}`);
  lines.push(`Fiscal Year,${escapeCSV(analysis.companyInfo.year)}`);
  lines.push(`Comparison Year,${escapeCSV(analysis.companyInfo.prevYear)}`);
  lines.push(`Analysis Date,${cleanDate}`);
  lines.push(`Overall Financial Health Score,${analysis.overallScore} / 100 (${analysis.overallHealth.toUpperCase()})`);
  const prof = analysis.industryProfile;
  const weightsSummary = prof
    ? `Sector-Calibrated (${prof.name}): Solvency (${Math.round(prof.weights.solvency * 100)}%), Profitability (${Math.round(prof.weights.profitability * 100)}%), Liquidity (${Math.round(prof.weights.liquidity * 100)}%), Efficiency (${Math.round(prof.weights.efficiency * 100)}%)`
    : 'Solvency (25%), Profitability (35%), Liquidity (25%), Efficiency (15%)';
  lines.push(`Scoring Methodology,${escapeCSV(weightsSummary + ' with standard conventional rounding')}`);
  lines.push(`Executive Summary,${escapeCSV(analysis.executiveSummary)}`);
  lines.push('');

  // 2. Calculated Ratios & Interpretations Table
  lines.push('=== CALCULATED FINANCIAL RATIOS & INTERPRETATIONS ===');
  lines.push([
    'Category',
    'Metric Name',
    'Short Code',
    'Calculated Value',
    'Unit',
    'Standard Formula',
    'Health Rating',
    'Benchmark Target',
    'Python Model Interpretation'
  ].map(escapeCSV).join(','));

  const allMetrics = [
    ...analysis.liquidity.metrics,
    ...analysis.efficiency.metrics,
    ...analysis.profitability.metrics,
    ...analysis.solvency.metrics
  ];

  for (const m of allMetrics) {
    lines.push([
      m.category.toUpperCase(),
      m.name,
      m.shortName,
      m.formattedValue,
      m.unit,
      m.formula,
      m.rating.toUpperCase(),
      m.benchmark,
      m.interpretation
    ].map(escapeCSV).join(','));
  }

  lines.push('');

  // 3. Category Score Breakdown
  lines.push('=== CATEGORY RISK SCORES ===');
  lines.push('Category,Score (0-100),Summary');
  lines.push(`Liquidity,${analysis.liquidity.score},${escapeCSV(analysis.liquidity.summary)}`);
  lines.push(`Efficiency,${analysis.efficiency.score},${escapeCSV(analysis.efficiency.summary)}`);
  lines.push(`Profitability,${analysis.profitability.score},${escapeCSV(analysis.profitability.summary)}`);
  lines.push(`Solvency,${analysis.solvency.score},${escapeCSV(analysis.solvency.summary)}`);
  lines.push('');

  // 4. Raw Financial Statement Inputs
  lines.push('=== RAW INPUT FINANCIAL STATEMENTS (USD) ===');
  lines.push('Statement Section,Line Item Name,Current Year Value,Previous Year Value');

  // Balance Sheet
  lines.push(`Balance Sheet,Current Assets,${rawInputs.currentAssets},N/A`);
  lines.push(`Balance Sheet,Current Liabilities,${rawInputs.currentLiabilities},N/A`);
  lines.push(`Balance Sheet,Inventory,${rawInputs.inventory},${rawInputs.inventoryPrev ?? 'N/A'}`);
  lines.push(`Balance Sheet,Cash & Cash Equivalents,${rawInputs.cashAndEquivalents},N/A`);
  lines.push(`Balance Sheet,Total Assets,${rawInputs.totalAssets},${rawInputs.totalAssetsPrev}`);
  lines.push(`Balance Sheet,Total Liabilities,${rawInputs.totalLiabilities},N/A`);
  lines.push(`Balance Sheet,Shareholders Equity,${rawInputs.shareholdersEquityCurr},${rawInputs.shareholdersEquityPrev}`);
  lines.push(`Balance Sheet,Property Plant & Equipment (PPE),${rawInputs.ppeCurr},${rawInputs.ppePrev}`);
  lines.push(`Balance Sheet,Accounts Receivable,${rawInputs.accountsReceivableCurr},${rawInputs.accountsReceivablePrev}`);
  lines.push(`Balance Sheet,Net Operating Assets (NOA),${rawInputs.noaCurr},${rawInputs.noaPrev}`);

  // Income Statement
  lines.push(`Income Statement,Revenue / Sales,${rawInputs.revenueCurr},${rawInputs.revenuePrev}`);
  lines.push(`Income Statement,Cost of Goods Sold (COGS),${rawInputs.cogs},N/A`);
  lines.push(`Income Statement,Gross Profit,${rawInputs.grossProfit},N/A`);
  lines.push(`Income Statement,Total Operating Expenses,${rawInputs.operatingExpenses},N/A`);
  lines.push(`Income Statement,Operating Income (EBIT),${rawInputs.operatingIncome},N/A`);
  lines.push(`Income Statement,Net Income,${rawInputs.netIncome},N/A`);
  lines.push(`Income Statement,Interest Expense,${rawInputs.interestExpense},N/A`);

  // Cash Flow Statement
  lines.push(`Cash Flow,Operating Cash Inflows,${rawInputs.operatingCashInflows},N/A`);
  lines.push(`Cash Flow,Operating Cash Outflows,${rawInputs.operatingCashOutflows},N/A`);
  const netOcf = rawInputs.netOperatingCashFlow ?? (rawInputs.operatingCashInflows - rawInputs.operatingCashOutflows);
  lines.push(`Cash Flow,Net Operating Cash Flow (OCF),${netOcf},N/A`);

  return lines.join('\n');
}

export function downloadCSV(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
