export interface FinancialInputs {
  // Company & Filing Meta
  companyName: string;
  ticker: string;
  cik?: string;
  filingUrl?: string;
  year: number;
  prevYear: number;
  currency: string;
  unitMultiplier: number; // e.g. 1 for exact $, 1_000_000 for in millions

  // Balance Sheet (Current Year)
  currentAssets: number;
  currentLiabilities: number;
  inventory: number;
  cashAndEquivalents: number;
  shortTermInvestmentsCurr?: number; // Marketable securities / liquid treasury investments
  totalAssets: number;
  totalLiabilities: number;
  shareholdersEquityCurr: number;
  ppeCurr: number;
  accountsReceivableCurr: number;

  // Balance Sheet (Previous Year)
  totalAssetsPrev: number;
  totalLiabilitiesPrev?: number;
  currentAssetsPrev?: number;
  currentLiabilitiesPrev?: number;
  cashAndEquivalentsPrev?: number;
  shortTermInvestmentsPrev?: number;
  shareholdersEquityPrev: number;
  ppePrev: number;
  accountsReceivablePrev: number;
  inventoryPrev?: number;

  // Net Operating Assets (Operating Assets - Operating Liabilities)
  noaPrev: number;
  noaCurr: number;
  oneTimeItemsNote?: string;

  // Income Statement
  revenuePrev: number;
  revenueCurr: number;
  cogs: number;
  grossProfit: number;
  operatingExpenses: number;
  operatingIncome: number; // EBIT
  netIncome: number;
  interestExpense: number;

  // Cash Flow Statement
  operatingCashInflows: number; // Cash from operations / net cash
  operatingCashOutflows: number; // Cash paid for operations (0 if net OCF already provided)
  netOperatingCashFlow?: number;

  // NAICS & Industry Classification
  naicsCode?: string;
  naicsTitle?: string;
  industryOverride?: string;
}

export type HealthRating = 'strong' | 'adequate' | 'moderate' | 'weak' | 'critical' | 'distorted' | 'neutral';

export interface MetricItem {
  id: string;
  name: string;
  shortName: string;
  value: number | null;
  formattedValue: string;
  unit: string;
  formula: string;
  rating: HealthRating;
  interpretation: string;
  benchmark: string;
  category: 'liquidity' | 'efficiency' | 'profitability' | 'solvency';
}

export interface LiquidityResults {
  workingCapital: number;
  operatingCashFlow: number;
  currentRatio: number | null;
  quickRatio: number | null;
  cashRatio: number | null;
  ocfRatio: number | null;
  metrics: MetricItem[];
  score: number; // 0-100
  summary: string;
}

export interface EfficiencyResults {
  art: number | null; // Accounts Receivable Turnover
  dso: number | null; // Days Sales Outstanding
  invt: number | null; // Inventory Turnover
  dio: number | null; // Days Inventory Outstanding
  ppet: number | null; // PPE Turnover
  metrics: MetricItem[];
  score: number; // 0-100
  summary: string;
}

export interface ProfitabilityResults {
  avgEquity: number;
  avgAssets: number;
  avgNoa: number;
  changeInRevenue: number | null;
  roe: number | null;
  roa: number | null;
  pm: number | null;
  gpm: number | null;
  operatingMargin: number | null;
  ets: number | null;
  rnoa: number | null;
  metrics: MetricItem[];
  score: number; // 0-100
  summary: string;
}

export interface SolvencyResults {
  avgEquity: number;
  de: number | null; // Debt to Equity
  debtRatio: number | null;
  equityRatio: number | null;
  tie: number | null; // Times Interest Earned
  metrics: MetricItem[];
  score: number; // 0-100
  summary: string;
}

export interface IndustryProfileSummary {
  key: string;
  name: string;
  description: string;
  naicsCode?: string;
  naicsSectorName?: string;
  weights: {
    liquidity: number;
    profitability: number;
    solvency: number;
    efficiency: number;
  };
  isFallback: boolean;
  warning?: string;
  industryInsights: string[];
}

export interface FullAnalysisResults {
  timestamp: string;
  companyInfo: {
    name: string;
    ticker: string;
    cik?: string;
    year: number;
    prevYear: number;
    filingUrl?: string;
  };
  industryProfile: IndustryProfileSummary;
  liquidity: LiquidityResults;
  efficiency: EfficiencyResults;
  profitability: ProfitabilityResults;
  solvency: SolvencyResults;
  overallScore: number;
  overallHealth: HealthRating;
  executiveSummary: string;
  redFlags: string[];
  strengths: string[];
}

export interface InvestmentSafetyReport {
  ticker: string;
  companyName: string;
  safetyScore: number; // 1-100
  safetyVerdict: 'High Risk' | 'Moderate Risk' | 'Adequate / Stable' | 'Strong / Low Risk';
  recommendation: 'Strong Buy' | 'Cautious Buy' | 'Hold / Neutral' | 'Watch / Underweight' | 'Avoid / High Risk';
  summary: string;
  recentNewsAnalysis: {
    headline: string;
    impact: 'Positive' | 'Neutral' | 'Negative';
    details: string;
  }[];
  financialSafetyAssessment: {
    liquidityView: string;
    solvencyView: string;
    profitabilityView: string;
    efficiencyView: string;
  };
  bullCase: string[];
  bearCase: string[];
  keyRisksToWatch: string[];
  suggestedHorizon: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: string[];
  articleReference?: {
    title: string;
    source: string;
    url: string;
  };
}

export interface RealNewsArticle {
  id: string;
  title: string;
  source: string;
  section: string;
  date: string;
  url: string;
  summary: string;
  keyPoints?: string[];
  impactOnInvestment: 'Bullish' | 'Neutral' | 'Bearish';
  investabilityVerdict: string;
  relevanceTo10K: string;
  isWsj?: boolean;
}

export type WSJArticle = RealNewsArticle;

export interface CompetitorProfile {
  id: string;
  name: string;
  ticker: string;
  filingUrl?: string;
  year: number;
  inputs: FinancialInputs;
  analysis: FullAnalysisResults;
  color: string;
  visible: boolean;
}
