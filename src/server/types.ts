export interface PeriodValue {
  value: number;
  periodEnd: string;
  fiscalYear: number;
  unit: string;
}

export interface MetricEvidence {
  metric: string;
  currentYear?: PeriodValue;
  priorYear?: PeriodValue;
  source: {
    method: 'sec_xbrl' | 'gemini_fallback' | 'derived' | 'unsupported';
    accession: string;
    filingForm: string;
    statementName?: string;
    tagUsed?: string;
    sourceExcerpt?: string;
    confidence: 'high' | 'medium' | 'low' | 'rejected';
  };
  explanation?: string;
}

export interface FilingIdentification {
  cik: string;
  paddedCik: string;
  accessionNumber: string;
  form: string; // '10-K' | '10-K/A'
  filingDate?: string;
  fiscalYearEnd?: string;
  companyName: string;
  ticker?: string;
  isAmendment: boolean;
  rawUrl: string;
  documentUrl: string;
}

export interface ExtractedStatementData {
  companyName: string;
  ticker: string;
  cik: string;
  accessionNumber: string;
  form: string;
  year: number;
  prevYear: number;
  currency: string;
  unitMultiplier: number;

  // Balance sheet
  currentAssets: number | null;
  currentAssetsPrev: number | null;
  currentLiabilities: number | null;
  currentLiabilitiesPrev: number | null;
  inventory: number | null;
  inventoryPrev: number | null;
  cashAndEquivalents: number | null;
  cashAndEquivalentsPrev: number | null;
  shortTermInvestmentsCurr: number | null;
  shortTermInvestmentsPrev: number | null;
  totalAssets: number | null;
  totalAssetsPrev: number | null;
  totalLiabilities: number | null;
  totalLiabilitiesPrev: number | null;
  shareholdersEquityCurr: number | null;
  shareholdersEquityPrev: number | null;
  ppeCurr: number | null;
  ppePrev: number | null;
  accountsReceivableCurr: number | null;
  accountsReceivablePrev: number | null;

  // Net Operating Assets
  noaCurr: number | null;
  noaPrev: number | null;

  // Income statement
  revenueCurr: number | null;
  revenuePrev: number | null;
  cogs: number | null;
  grossProfit: number | null;
  operatingExpenses: number | null;
  operatingIncome: number | null;
  netIncome: number | null;
  interestExpense: number | null;

  // Cash flow statement
  operatingCashInflows: number | null;
  operatingCashOutflows: number | null;
  netOperatingCashFlow: number | null;

  // Metadata & Audit Trail
  evidence: Record<string, MetricEvidence>;
  validation: ValidationReport;
  missingMetrics: string[];
}

export interface ValidationReport {
  isValid: boolean;
  accessionVerified: boolean;
  targetFiscalYear: number;
  priorFiscalYear: number;
  balanceSheetTiesOut: boolean;
  balanceSheetVariancePct: number;
  grossProfitTiesOut: boolean;
  workingCapitalConsistent: boolean;
  qualityWarnings: string[];
  notes: string[];
}
