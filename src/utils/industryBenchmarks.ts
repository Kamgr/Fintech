import { MetricItem, HealthRating } from '../types/finance';

export type IndustryProfileKey =
  | 'technology'
  | 'manufacturing'
  | 'retail'
  | 'banking'
  | 'insurance'
  | 'real_estate'
  | 'healthcare'
  | 'energy'
  | 'utilities'
  | 'transportation'
  | 'generic';

export interface NAICSInfo {
  code: string;
  sector2Digit: string;
  sectorName: string;
  subsector3Digit: string;
  industryGroup4Digit: string;
  nationalIndustry6Digit: string;
  title: string;
}

export interface IndustryWeights {
  liquidity: number;     // e.g. 0.25 (25%)
  profitability: number; // e.g. 0.35 (35%)
  solvency: number;      // e.g. 0.25 (25%)
  efficiency: number;    // e.g. 0.15 (15%)
}

export interface IndustryThresholds {
  currentRatio: { weak: number; adequate: number; strong: number; note: string; ignored?: boolean };
  quickRatio: { weak: number; adequate: number; strong: number; note: string; ignored?: boolean };
  operatingMargin: { weak: number; adequate: number; strong: number; note: string; ignored?: boolean };
  grossMargin: { weak: number; adequate: number; strong: number; note: string; ignored?: boolean };
  netMargin: { weak: number; adequate: number; strong: number; note: string; ignored?: boolean };
  roe: { weak: number; adequate: number; strong: number; note: string };
  roa: { weak: number; adequate: number; strong: number; note: string };
  debtToEquity: { strong: number; adequate: number; weak: number; note: string }; // Lower is better
  tie: { weak: number; adequate: number; strong: number; note: string };
}

export interface IndustryBenchmarkProfile {
  key: IndustryProfileKey;
  name: string;
  description: string;
  naicsPrefixes: string[]; // 2-digit sectors or 3/4-digit groups
  weights: IndustryWeights;
  thresholds: IndustryThresholds;
  industryContext: {
    leverageNorm: string;
    marginNorm: string;
    liquidityNorm: string;
    capitalIntensity: 'Very High' | 'High' | 'Moderate' | 'Low' | 'Asset-Light';
  };
}

// ------------------- 10 INDUSTRY BENCHMARK PROFILES ------------------- //
export const INDUSTRY_BENCHMARK_PROFILES: Record<IndustryProfileKey, IndustryBenchmarkProfile> = {
  // 1. TECHNOLOGY (Asset-Light, High Gross Margins, High Cash Buffer)
  technology: {
    key: 'technology',
    name: 'Technology & Software',
    description: 'Asset-light models, high recurring software gross margins (>50%), rapid innovation, and conservative zero/low-net-debt capital structures.',
    naicsPrefixes: ['51', '54', '334', '511', '513', '518', '5415'],
    weights: {
      profitability: 0.40,
      liquidity: 0.30,
      solvency: 0.20,
      efficiency: 0.10,
    },
    thresholds: {
      currentRatio: { weak: 1.1, adequate: 1.5, strong: 2.2, note: 'Tech peers typically maintain strong cash cushions >1.5x.' },
      quickRatio: { weak: 0.9, adequate: 1.2, strong: 1.8, note: 'Minimal inventory; quick ratio should mirror current ratio.' },
      operatingMargin: { weak: 8.0, adequate: 15.0, strong: 25.0, note: 'High operating leverage: operating margins >20% indicate competitive moat.' },
      grossMargin: { weak: 25.0, adequate: 45.0, strong: 60.0, note: 'Software & IP gross margins frequently exceed 60%.' },
      netMargin: { weak: 6.0, adequate: 12.0, strong: 20.0, note: 'Healthy net margins should surpass 15% after R&D.' },
      roe: { weak: 10.0, adequate: 18.0, strong: 28.0, note: 'High ROE driven by pricing power rather than debt leverage.' },
      roa: { weak: 5.0, adequate: 10.0, strong: 16.0, note: 'Asset-light balance sheets yield double-digit ROA.' },
      debtToEquity: { strong: 0.8, adequate: 1.5, weak: 2.5, note: 'Tech firms face low leverage tolerance; D/E > 2.0x is scrutinized.' },
      tie: { weak: 3.0, adequate: 8.0, strong: 20.0, note: 'Substantial EBIT generates high interest coverage.' },
    },
    industryContext: {
      leverageNorm: 'Conservative leverage; low debt to maintain R&D agility.',
      marginNorm: 'Elite gross and operating margins due to zero marginal cost of software.',
      liquidityNorm: 'High cash & short-term securities cushions.',
      capitalIntensity: 'Asset-Light',
    },
  },

  // 2. MANUFACTURING (Capital-Intensive, Equipment & Captive Auto Financing)
  manufacturing: {
    key: 'manufacturing',
    name: 'Manufacturing & Industrial',
    description: 'Capital-intensive production, heavy plant equipment, supply chain inventories, and automotive captive finance debt (e.g. Ford Credit, GM Financial).',
    naicsPrefixes: ['31', '32', '33', '336', '333', '332', '3361'],
    weights: {
      profitability: 0.35,
      liquidity: 0.25,
      solvency: 0.25,
      efficiency: 0.15,
    },
    thresholds: {
      currentRatio: { weak: 0.95, adequate: 1.15, strong: 1.6, note: 'Current assets include heavy work-in-progress and dealer receivables.' },
      quickRatio: { weak: 0.65, adequate: 0.85, strong: 1.2, note: 'Inventory represents 15-25% of current assets; quick ratio of 0.85x is adequate.' },
      operatingMargin: { weak: 3.0, adequate: 6.0, strong: 11.0, note: 'Margins are constrained by raw material costs; >6% is solid.' },
      grossMargin: { weak: 10.0, adequate: 15.0, strong: 24.0, note: 'Heavy industrial gross margins typically range from 14% to 22%.' },
      netMargin: { weak: 1.8, adequate: 4.0, strong: 7.5, note: 'Net margins of 4-6% represent healthy mass manufacturing.' },
      roe: { weak: 6.0, adequate: 12.0, strong: 18.0, note: 'Moderate ROE constrained by large tangible asset base.' },
      roa: { weak: 2.0, adequate: 4.0, strong: 7.0, note: 'Capital-intensive asset base naturally produces 3-6% ROA.' },
      debtToEquity: { strong: 1.8, adequate: 3.5, weak: 5.5, note: 'Manufacturing & automotive captive finance arms routinely carry D/E between 2.0x and 4.0x.' },
      tie: { weak: 1.8, adequate: 3.0, strong: 6.0, note: 'Operating income covers capital equipment interest by 3-5x.' },
    },
    industryContext: {
      leverageNorm: 'Elevated D/E is standard due to factory tooling and customer/dealer financing arms.',
      marginNorm: 'Thin gross margins (15-25%) compensated by global volume scale.',
      liquidityNorm: 'High working capital tied up in supply chain components and inventories.',
      capitalIntensity: 'Very High',
    },
  },

  // 3. RETAIL & WHOLESALE (Inventory Velocity, Negative Working Capital Moats)
  retail: {
    key: 'retail',
    name: 'Retail & Wholesale Clubs',
    description: 'High inventory turnover, thin net margins (2-4%), high volume sales, negative working capital cycle, and customer cash upfront.',
    naicsPrefixes: ['44', '45', '42', '452', '445', '4523'],
    weights: {
      efficiency: 0.30,
      profitability: 0.30,
      liquidity: 0.25,
      solvency: 0.15,
    },
    thresholds: {
      currentRatio: { weak: 0.85, adequate: 1.05, strong: 1.4, note: 'Retail giants (Costco, Walmart) operate with lean Current Ratios ~1.0-1.1x because inventory turns into cash before supplier payables are due.' },
      quickRatio: { weak: 0.40, adequate: 0.65, strong: 1.0, note: 'Merchandise inventory is the core business; low quick ratio is standard.' },
      operatingMargin: { weak: 2.0, adequate: 3.8, strong: 6.5, note: 'Retail margins are razor-thin; 3.5-4.5% is top tier.' },
      grossMargin: { weak: 10.0, adequate: 16.0, strong: 26.0, note: 'Wholesale clubs operate at 12-14% gross margins; supermarkets at 22-26%.' },
      netMargin: { weak: 1.2, adequate: 2.5, strong: 4.5, note: 'A 2.5–3.5% net profit margin on hundreds of billions in sales is an elite retail standard.' },
      roe: { weak: 8.0, adequate: 16.0, strong: 25.0, note: 'High inventory turnover velocity generates outstanding ROE.' },
      roa: { weak: 3.0, adequate: 6.0, strong: 10.0, note: 'Asset efficiency creates 6-9% ROA despite modest margins.' },
      debtToEquity: { strong: 1.2, adequate: 2.2, weak: 3.5, note: 'Operating leases and distribution centers constitute leverage.' },
      tie: { weak: 2.5, adequate: 5.0, strong: 12.0, note: 'EBIT covers store lease and debt obligations comfortably.' },
    },
    industryContext: {
      leverageNorm: 'Moderate; lease liabilities from retail store footprint.',
      marginNorm: 'Thin 2-4% net margins are optimal and signify aggressive consumer pricing moats.',
      liquidityNorm: 'Current ratio ~1.0x is a competitive strength, not a weakness (negative cash conversion cycle).',
      capitalIntensity: 'Moderate',
    },
  },

  // 4. BANKING & CREDIT INSTITUTIONS (Capital Adequacy, No Current Ratio, High ROE)
  banking: {
    key: 'banking',
    name: 'Commercial & Investment Banking',
    description: 'Balance sheet driven by customer deposits, loan portfolios, regulatory Tier 1 capital adequacy, and net interest margins. Current ratio is irrelevant.',
    naicsPrefixes: ['52', '522', '521', '5221', '5222'],
    weights: {
      solvency: 0.40,
      liquidity: 0.35,
      profitability: 0.15,
      efficiency: 0.10,
    },
    thresholds: {
      currentRatio: { weak: 0.0, adequate: 0.0, strong: 0.0, note: 'Current Ratio is not applicable to banks; liquidity is evaluated via liquidity coverage ratio (LCR) and reserves.', ignored: true },
      quickRatio: { weak: 0.0, adequate: 0.0, strong: 0.0, note: 'Quick ratio is not applicable to banking institutions.', ignored: true },
      operatingMargin: { weak: 15.0, adequate: 28.0, strong: 42.0, note: 'Pre-provision net revenue margins are structurally high.' },
      grossMargin: { weak: 0.0, adequate: 0.0, strong: 0.0, note: 'Gross margin is not applicable (Net Interest Margin is used).', ignored: true },
      netMargin: { weak: 12.0, adequate: 22.0, strong: 32.0, note: 'Banking net income percentage of total non-interest + net interest income.' },
      roe: { weak: 8.0, adequate: 12.0, strong: 17.0, note: 'Target regulatory ROE benchmark is 11% to 15%.' },
      roa: { weak: 0.7, adequate: 1.1, strong: 1.6, note: 'For banks, ROA > 1.0% represents top-decile asset performance.' },
      debtToEquity: { strong: 6.0, adequate: 9.5, weak: 14.0, note: 'Banks operate at 8x-12x leverage (assets to equity) by design due to customer deposits.' },
      tie: { weak: 1.2, adequate: 2.2, strong: 4.5, note: 'Net interest coverage against institutional borrowing.' },
    },
    industryContext: {
      leverageNorm: 'Extremely high leverage (8x-12x D/E) is statutory and reflects depositor funding.',
      marginNorm: 'Net Interest Margin (NIM) of 2.5-3.5% drives pre-tax profitability.',
      liquidityNorm: 'Evaluated by central bank reserves, high-quality liquid assets (HQLA), and deposit stability.',
      capitalIntensity: 'High',
    },
  },

  // 5. INSURANCE (Float, Investment Income, Underwriting Risk)
  insurance: {
    key: 'insurance',
    name: 'Insurance Carriers & Brokers',
    description: 'Underwriting float, premium collections upfront, investment portfolio yields, and statutory reserve capital requirements.',
    naicsPrefixes: ['524', '5241', '5242'],
    weights: {
      solvency: 0.40,
      profitability: 0.30,
      liquidity: 0.20,
      efficiency: 0.10,
    },
    thresholds: {
      currentRatio: { weak: 1.0, adequate: 1.3, strong: 1.8, note: 'Unearned premium reserves and claims payout float.' },
      quickRatio: { weak: 0.9, adequate: 1.2, strong: 1.6, note: 'Fixed income and sovereign bond portfolios cover claims.' },
      operatingMargin: { weak: 6.0, adequate: 11.0, strong: 18.0, note: 'Combined ratio under 95% produces strong underwriting margins.' },
      grossMargin: { weak: 15.0, adequate: 25.0, strong: 40.0, note: 'Net premiums earned after claims losses.' },
      netMargin: { weak: 4.0, adequate: 8.0, strong: 14.0, note: 'Investment returns amplify underwriting bottom line.' },
      roe: { weak: 7.0, adequate: 12.0, strong: 18.0, note: 'Double-digit ROE is healthy across casualty and life carriers.' },
      roa: { weak: 1.2, adequate: 2.5, strong: 4.5, note: 'Insurer asset bases are large bond portfolios.' },
      debtToEquity: { strong: 0.6, adequate: 1.2, weak: 2.2, note: 'Direct corporate debt is kept modest to preserve credit ratings.' },
      tie: { weak: 2.5, adequate: 5.5, strong: 11.0, note: 'Investment yields service policyholder obligations.' },
    },
    industryContext: {
      leverageNorm: 'Low financial debt, but substantial policyholder claim reserves.',
      marginNorm: 'Dictated by catastrophic loss loss-ratios and investment yields.',
      liquidityNorm: 'High-grade liquid fixed-income bonds to pay claims on demand.',
      capitalIntensity: 'Moderate',
    },
  },

  // 6. REAL ESTATE & REITS (Property Leases, Asset Backing, FFO Focus)
  real_estate: {
    key: 'real_estate',
    name: 'Real Estate & REITs',
    description: 'Tangible real estate holdings, contractual rental income, non-cash depreciation distortion, and long-term mortgage/credit facility debt.',
    naicsPrefixes: ['53', '531', '5311', '5312', '5313'],
    weights: {
      solvency: 0.35,
      liquidity: 0.25,
      profitability: 0.25,
      efficiency: 0.15,
    },
    thresholds: {
      currentRatio: { weak: 0.60, adequate: 0.90, strong: 1.4, note: 'REITs routinely operate with Current Ratios < 1.0x because long-term buildings are funded via revolving credit lines rather than large cash piles.' },
      quickRatio: { weak: 0.50, adequate: 0.80, strong: 1.2, note: 'Liquid buffer covers upcoming tenant turnover and renovation capex.' },
      operatingMargin: { weak: 15.0, adequate: 28.0, strong: 42.0, note: 'Real estate gross rental yields produce high operating margins >25%.' },
      grossMargin: { weak: 40.0, adequate: 55.0, strong: 70.0, note: 'Property revenue minus direct operating costs.' },
      netMargin: { weak: 6.0, adequate: 14.0, strong: 24.0, note: 'GAAP net income is reduced by depreciation, masking true Funds From Operations (FFO).' },
      roe: { weak: 5.0, adequate: 9.0, strong: 14.0, note: 'Stable single-to-low-double-digit yields distribute regular dividends.' },
      roa: { weak: 2.0, adequate: 4.0, strong: 7.0, note: 'Real estate assets represent large book values.' },
      debtToEquity: { strong: 1.4, adequate: 2.4, weak: 4.0, note: 'Mortgages and property secured debt justify D/E between 1.5x and 2.8x.' },
      tie: { weak: 1.6, adequate: 2.6, strong: 4.5, note: 'Rental revenues easily cover interest on fixed-rate property debt.' },
    },
    industryContext: {
      leverageNorm: 'High debt is secured by prime tangible real estate collateral.',
      marginNorm: 'High operating margins; GAAP net income is obscured by heavy non-cash depreciation.',
      liquidityNorm: 'Current ratio under 1.0x is standard operating procedure for REITs.',
      capitalIntensity: 'Very High',
    },
  },

  // 7. HEALTHCARE & PHARMA (Clinical Trials, Patents, High Gross Margin)
  healthcare: {
    key: 'healthcare',
    name: 'Healthcare & Pharmaceuticals',
    description: 'Long R&D cycles, regulatory FDA approvals, patent exclusivity moats, and inelastic healthcare demand.',
    naicsPrefixes: ['62', '3254', '621', '622', '623'],
    weights: {
      profitability: 0.35,
      liquidity: 0.30,
      solvency: 0.20,
      efficiency: 0.15,
    },
    thresholds: {
      currentRatio: { weak: 1.1, adequate: 1.5, strong: 2.2, note: 'High cash buffer needed for clinical trials and regulatory filings.' },
      quickRatio: { weak: 0.9, adequate: 1.2, strong: 1.8, note: 'Pharma and biotech hold minimal raw inventory relative to cash.' },
      operatingMargin: { weak: 8.0, adequate: 16.0, strong: 26.0, note: 'Patented therapies generate strong 20-30% operating margins.' },
      grossMargin: { weak: 40.0, adequate: 60.0, strong: 75.0, note: 'Patented drug production has low marginal unit cost.' },
      netMargin: { weak: 6.0, adequate: 13.0, strong: 21.0, note: 'Solid bottom line retention once treatments commercialize.' },
      roe: { weak: 9.0, adequate: 16.0, strong: 26.0, note: 'Strong capital returns on commercial-stage assets.' },
      roa: { weak: 4.5, adequate: 8.0, strong: 14.0, note: 'Patent portfolios generate high returns on total assets.' },
      debtToEquity: { strong: 0.7, adequate: 1.4, weak: 2.4, note: 'Moderate debt to buffer clinical milestone risk.' },
      tie: { weak: 3.5, adequate: 7.0, strong: 15.0, note: 'Cash flows cover development facility interest.' },
    },
    industryContext: {
      leverageNorm: 'Moderate; debt is backed by commercialized drug royalties.',
      marginNorm: 'Elite gross margins (60-80%) support ongoing R&D pipelines.',
      liquidityNorm: 'Substantial multi-year cash runways for R&D trials.',
      capitalIntensity: 'Moderate',
    },
  },

  // 8. ENERGY & OIL/GAS (Commodity Cycles, Reserve Depletion, Upstream Capex)
  energy: {
    key: 'energy',
    name: 'Energy & Oil/Gas',
    description: 'Global commodity price cycles (WTI/Brent), reserve depletion, heavy offshore/shale drilling capex, and cash return via buybacks/dividends.',
    naicsPrefixes: ['21', '211', '213', '486'],
    weights: {
      solvency: 0.35,
      profitability: 0.30,
      liquidity: 0.20,
      efficiency: 0.15,
    },
    thresholds: {
      currentRatio: { weak: 0.95, adequate: 1.25, strong: 1.7, note: 'Cash flows fluctuate with oil/gas spot prices.' },
      quickRatio: { weak: 0.75, adequate: 1.0, strong: 1.4, note: 'Crude and refined petroleum inventories.' },
      operatingMargin: { weak: 6.0, adequate: 14.0, strong: 24.0, note: 'Highly volatile; margins spike during energy supply crunches.' },
      grossMargin: { weak: 20.0, adequate: 35.0, strong: 50.0, note: 'Production cost per barrel vs market benchmarks.' },
      netMargin: { weak: 4.0, adequate: 10.0, strong: 18.0, note: 'Healthy net margins during mid-cycle commodity pricing.' },
      roe: { weak: 7.0, adequate: 14.0, strong: 22.0, note: 'Capital returns during favorable oil/gas demand.' },
      roa: { weak: 3.5, adequate: 7.0, strong: 12.0, note: 'Asset base consists of proven reserves and refineries.' },
      debtToEquity: { strong: 0.6, adequate: 1.2, weak: 2.2, note: 'Low leverage is imperative to withstand oil price busts.' },
      tie: { weak: 2.5, adequate: 5.5, strong: 12.0, note: 'Operating cash flow covers drilling debt.' },
    },
    industryContext: {
      leverageNorm: 'Post-2020 capital discipline enforces conservative low-debt balance sheets.',
      marginNorm: 'Volatile cyclical swings tracking global crude and natural gas spot prices.',
      liquidityNorm: 'Cash buffers built during bull cycles to survive commodity drawdowns.',
      capitalIntensity: 'Very High',
    },
  },

  // 9. UTILITIES (Rate-Regulated, High Debt Tolerance, Steady Monopolies)
  utilities: {
    key: 'utilities',
    name: 'Regulated Utilities & Power',
    description: 'Government rate-regulated monopolies, predictable cash flow, massive power grid/renewable capex, and high debt tolerance.',
    naicsPrefixes: ['22', '221', '2211', '2212'],
    weights: {
      solvency: 0.35,
      liquidity: 0.25,
      profitability: 0.25,
      efficiency: 0.15,
    },
    thresholds: {
      currentRatio: { weak: 0.70, adequate: 0.95, strong: 1.3, note: 'Regulated cash flow allows utilities to run low Current Ratios (0.8-1.0x).' },
      quickRatio: { weak: 0.55, adequate: 0.75, strong: 1.1, note: 'Fuel inventory (coal, uranium, gas) is held for grid reliability.' },
      operatingMargin: { weak: 10.0, adequate: 18.0, strong: 26.0, note: 'State public utility commissions regulate pre-tax return on rate base.' },
      grossMargin: { weak: 25.0, adequate: 38.0, strong: 50.0, note: 'Power generation revenue minus wholesale energy feedstock.' },
      netMargin: { weak: 5.0, adequate: 10.0, strong: 16.0, note: 'Stable regulated net profit margins.' },
      roe: { weak: 6.5, adequate: 9.5, strong: 13.0, note: 'Allowed regulatory ROE is capped around 9.5%–10.5%.' },
      roa: { weak: 2.2, adequate: 3.5, strong: 5.5, note: 'Transmission lines and power plants represent giant asset bases.' },
      debtToEquity: { strong: 1.5, adequate: 2.8, weak: 4.5, note: 'Utilities safely carry high debt (D/E 2.0x-3.0x) due to guaranteed monopoly rate bases.' },
      tie: { weak: 1.7, adequate: 2.5, strong: 4.2, note: 'Monopoly earnings reliably service long-term utility bonds.' },
    },
    industryContext: {
      leverageNorm: 'High leverage (D/E up to 3.0x) is completely normal and encouraged by rate regulators.',
      marginNorm: 'Predictable regulated return on equity; immune to free-market price wars.',
      liquidityNorm: 'Current ratio < 1.0x is standard due to guaranteed consumer billing receivables.',
      capitalIntensity: 'Very High',
    },
  },

  // 10. TRANSPORTATION & LOGISTICS (Fleet Assets, Fuel Hedging, Network Moats)
  transportation: {
    key: 'transportation',
    name: 'Transportation & Logistics',
    description: 'Railroads, airlines, trucking, and marine cargo. Asset-heavy fleets, fuel sensitivity, and network density economies of scale.',
    naicsPrefixes: ['48', '49', '481', '482', '484', '492'],
    weights: {
      efficiency: 0.30,
      solvency: 0.30,
      profitability: 0.25,
      liquidity: 0.15,
    },
    thresholds: {
      currentRatio: { weak: 0.80, adequate: 1.1, strong: 1.5, note: 'Railroads and parcel networks collect cash quickly.' },
      quickRatio: { weak: 0.65, adequate: 0.9, strong: 1.3, note: 'Fuel stocks and maintenance spare parts inventory.' },
      operatingMargin: { weak: 4.0, adequate: 9.0, strong: 16.0, note: 'Class 1 railroads lead operating margins (25-35%); airlines average 6-10%.' },
      grossMargin: { weak: 18.0, adequate: 28.0, strong: 40.0, note: 'Freight shipping revenue minus direct fuel and crew costs.' },
      netMargin: { weak: 2.5, adequate: 6.0, strong: 11.0, note: 'Operating efficiency drives margin after equipment depreciation.' },
      roe: { weak: 7.0, adequate: 14.0, strong: 22.0, note: 'High asset utilization creates double-digit shareholder returns.' },
      roa: { weak: 2.8, adequate: 5.5, strong: 9.0, note: 'Locomotives, aircraft, and distribution centers dominate asset base.' },
      debtToEquity: { strong: 1.2, adequate: 2.2, weak: 3.5, note: 'Equipment trust certificates (ETCs) finance rolling fleet assets.' },
      tie: { weak: 2.2, adequate: 4.0, strong: 8.0, note: 'Freight revenue covers equipment leasing and debt service.' },
    },
    industryContext: {
      leverageNorm: 'Moderate to high; debt is tied directly to planes, ships, and locomotives.',
      marginNorm: 'Operating ratio (operating expenses / revenue) is the primary efficiency KPI.',
      liquidityNorm: 'Moderate; seasonal volume fluctuations require liquidity reserves.',
      capitalIntensity: 'High',
    },
  },

  // GENERIC BASELINE (Used if NAICS is unavailable or not matched)
  generic: {
    key: 'generic',
    name: 'Generic Multi-Industry Baseline',
    description: 'Standard across-the-board financial benchmarks. Used as fallback when industry-specific NAICS classification is unavailable.',
    naicsPrefixes: [],
    weights: {
      liquidity: 0.25,
      profitability: 0.35,
      solvency: 0.25,
      efficiency: 0.15,
    },
    thresholds: {
      currentRatio: { weak: 1.0, adequate: 1.5, strong: 2.0, note: 'Traditional benchmark: >2.0 strong, 1.0-2.0 adequate, <1.0 pressure.' },
      quickRatio: { weak: 0.7, adequate: 1.0, strong: 1.4, note: 'Traditional benchmark: >1.0 strong liquid buffer.' },
      operatingMargin: { weak: 5.0, adequate: 10.0, strong: 18.0, note: 'Traditional benchmark: >15% strong operating efficiency.' },
      grossMargin: { weak: 20.0, adequate: 30.0, strong: 45.0, note: 'Traditional benchmark: >30% strong pricing power.' },
      netMargin: { weak: 3.0, adequate: 8.0, strong: 15.0, note: 'Traditional benchmark: >10% healthy bottom-line conversion.' },
      roe: { weak: 8.0, adequate: 15.0, strong: 22.0, note: 'Traditional benchmark: >15% high return on equity.' },
      roa: { weak: 3.0, adequate: 6.0, strong: 10.0, note: 'Traditional benchmark: >5% healthy asset utilization.' },
      debtToEquity: { strong: 1.0, adequate: 2.0, weak: 3.5, note: 'Traditional benchmark: <1.0 low leverage, >2.0 high leverage.' },
      tie: { weak: 2.0, adequate: 4.0, strong: 8.0, note: 'Traditional benchmark: >5.0x strong interest coverage.' },
    },
    industryContext: {
      leverageNorm: 'Moderate generic benchmark (D/E < 2.0x).',
      marginNorm: 'Standard cross-industry margin averages.',
      liquidityNorm: 'Traditional 1.5x - 2.0x current ratio expectation.',
      capitalIntensity: 'Moderate',
    },
  },
};

// ------------------- NAICS CODE PARSER & HIERARCHY MATCHER ------------------- //
export function parseNAICS(codeStr?: string): NAICSInfo | null {
  if (!codeStr) return null;
  const clean = codeStr.replace(/\D/g, '');
  if (!clean || clean.length < 2) return null;

  const sector2Digit = clean.slice(0, 2);
  const subsector3Digit = clean.length >= 3 ? clean.slice(0, 3) : sector2Digit;
  const industryGroup4Digit = clean.length >= 4 ? clean.slice(0, 4) : subsector3Digit;
  const nationalIndustry6Digit = clean.length >= 6 ? clean.slice(0, 6) : clean.padEnd(6, '0');

  const sectorNames: Record<string, string> = {
    '11': 'Agriculture, Forestry, Fishing and Hunting',
    '21': 'Mining, Quarrying, and Oil and Gas Extraction',
    '22': 'Utilities',
    '23': 'Construction',
    '31': 'Manufacturing (Food, Textile, Apparel)',
    '32': 'Manufacturing (Wood, Paper, Chemical, Plastics)',
    '33': 'Manufacturing (Metals, Machinery, Electronics, Transportation)',
    '42': 'Wholesale Trade',
    '44': 'Retail Trade (Motor Vehicles, Furniture, Electronics, Food)',
    '45': 'Retail Trade (General Merchandise, Warehouse Clubs, Online)',
    '48': 'Transportation and Warehousing (Air, Rail, Water, Truck)',
    '49': 'Transportation and Warehousing (Postal, Couriers, Warehousing)',
    '51': 'Information (Publishing, Motion Picture, Broadcasting, Telecom, Cloud)',
    '52': 'Finance and Insurance',
    '53': 'Real Estate and Rental and Leasing',
    '54': 'Professional, Scientific, and Technical Services',
    '55': 'Management of Companies and Enterprises',
    '56': 'Administrative and Support and Waste Management',
    '61': 'Educational Services',
    '62': 'Health Care and Social Assistance',
    '71': 'Arts, Entertainment, and Recreation',
    '72': 'Accommodation and Food Services',
    '81': 'Other Services',
    '92': 'Public Administration',
  };

  const sectorName = sectorNames[sector2Digit] || `Sector ${sector2Digit}`;

  return {
    code: clean,
    sector2Digit,
    sectorName,
    subsector3Digit,
    industryGroup4Digit,
    nationalIndustry6Digit,
    title: `${sectorName} (NAICS ${clean})`,
  };
}

// Map NAICS to one of our 10 Core Industry Benchmark Profiles
export function matchNAICSBenchmarkProfile(naics?: string, fallbackTicker?: string): IndustryBenchmarkProfile {
  if (naics) {
    const clean = naics.replace(/\D/g, '');
    const s2 = clean.slice(0, 2);
    const s3 = clean.slice(0, 3);
    const s4 = clean.slice(0, 4);

    // Direct prefix matching
    for (const [key, profile] of Object.entries(INDUSTRY_BENCHMARK_PROFILES)) {
      if (key === 'generic') continue;
      for (const prefix of profile.naicsPrefixes) {
        if (clean.startsWith(prefix) || s4 === prefix || s3 === prefix || s2 === prefix) {
          return profile;
        }
      }
    }
  }

  // Ticker fallback matching if NAICS code wasn't provided directly in inputs
  if (fallbackTicker) {
    const t = fallbackTicker.toUpperCase();
    if (['F', 'GM', 'TSLA', 'HMC', 'TM', 'STLA', 'RIVN', 'BA', 'CAT', 'DE'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.manufacturing;
    }
    if (['COST', 'WMT', 'TGT', 'AMZN', 'BBY', 'HD', 'LOW', 'KR'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.retail;
    }
    if (['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'META', 'ORCL', 'CRM', 'ADBE'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.technology;
    }
    if (['JPM', 'BAC', 'WFC', 'C', 'GS', 'MS'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.banking;
    }
    if (['BRK.A', 'BRK.B', 'PGR', 'ALL', 'TRV', 'MET', 'PRU'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.insurance;
    }
    if (['APLE', 'PLD', 'AMT', 'SPG', 'O', 'EQIX', 'HST', 'PK'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.real_estate;
    }
    if (['UNH', 'JNJ', 'PFE', 'ABBV', 'MRK', 'CVS', 'CI'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.healthcare;
    }
    if (['XOM', 'CVX', 'COP', 'EOG', 'SLB', 'OXY'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.energy;
    }
    if (['NEE', 'DUK', 'SO', 'AEP', 'D', 'EXC'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.utilities;
    }
    if (['UNP', 'UPS', 'FDX', 'DAL', 'UAL', 'LUV', 'CSX', 'NSC'].includes(t)) {
      return INDUSTRY_BENCHMARK_PROFILES.transportation;
    }
  }

  return INDUSTRY_BENCHMARK_PROFILES.generic;
}

// ------------------- INDUSTRY CONTEXTUAL EXPLANATION GENERATOR ------------------- //
export function generateIndustryAwareExplanation(
  metricId: string,
  rawVal: number | null,
  profile: IndustryBenchmarkProfile,
  companyTicker: string
): { rating: HealthRating; explanation: string; benchmarkGuide: string } {
  if (rawVal === null) {
    return {
      rating: 'neutral',
      explanation: 'Metric data not available in Form 10-K filing.',
      benchmarkGuide: 'N/A',
    };
  }

  const th = profile.thresholds;
  const isGeneric = profile.key === 'generic';
  const pName = profile.name;

  switch (metricId) {
    // Current Ratio
    case 'current_ratio': {
      if (th.currentRatio.ignored) {
        return {
          rating: 'adequate',
          explanation: `Current Ratio is not used for ${pName} as banking liquidity is driven by regulatory capital adequacy (CET1) and central bank reserves rather than short-term inventory.`,
          benchmarkGuide: 'Not Applicable for Banking',
        };
      }
      const { weak, adequate, strong, note } = th.currentRatio;
      if (rawVal >= strong) {
        return {
          rating: 'strong',
          explanation: `Current Ratio of ${rawVal.toFixed(2)}x is very strong against ${pName} expectations (benchmark >${strong.toFixed(2)}x). ${note}`,
          benchmarkGuide: `Industry Benchmark: Strong >${strong.toFixed(2)}x, Adequate >${adequate.toFixed(2)}x`,
        };
      } else if (rawVal >= adequate) {
        return {
          rating: 'adequate',
          explanation: `Current Ratio of ${rawVal.toFixed(2)}x provides an adequate liquidity buffer for ${pName}. ${note}`,
          benchmarkGuide: `Industry Benchmark: Strong >${strong.toFixed(2)}x, Adequate >${adequate.toFixed(2)}x`,
        };
      } else if (rawVal >= weak) {
        return {
          rating: 'moderate',
          explanation: isGeneric
            ? `Current Ratio of ${rawVal.toFixed(2)}x indicates potential short-term liquidity friction under generic standards.`
            : `Current Ratio of ${rawVal.toFixed(2)}x is on the leaner end for ${pName}. However, ${note}`,
          benchmarkGuide: `Industry Benchmark: Adequate >${adequate.toFixed(2)}x, Watchlist <${weak.toFixed(2)}x`,
        };
      } else {
        return {
          rating: 'weak',
          explanation: `Current Ratio of ${rawVal.toFixed(2)}x is below the ${weak.toFixed(2)}x threshold for ${pName}. Liquid resources may require credit facility backup.`,
          benchmarkGuide: `Industry Benchmark: Watchlist <${weak.toFixed(2)}x`,
        };
      }
    }

    // Debt to Equity
    case 'debt_to_equity': {
      const { strong, adequate, weak, note } = th.debtToEquity;
      if (rawVal <= strong) {
        return {
          rating: 'strong',
          explanation: `Debt-to-Equity of ${rawVal.toFixed(2)}x is conservative and well below the ${pName} sector threshold (<${strong.toFixed(2)}x).`,
          benchmarkGuide: `Industry Benchmark: Low Leverage <${strong.toFixed(2)}x, Normal <${adequate.toFixed(2)}x`,
        };
      } else if (rawVal <= adequate) {
        return {
          rating: 'adequate',
          explanation: isGeneric
            ? `Debt-to-Equity of ${rawVal.toFixed(2)}x is in the moderate leverage range.`
            : `Debt-to-Equity of ${rawVal.toFixed(2)}x is standard within ${pName}. ${note}`,
          benchmarkGuide: `Industry Benchmark: Acceptable Industry Range <${adequate.toFixed(2)}x`,
        };
      } else if (rawVal <= weak) {
        return {
          rating: 'moderate',
          explanation: `Debt-to-Equity = ${rawVal.toFixed(2)}x. This ratio appears high under generic benchmarks (>2.0x). However, companies within ${pName} often maintain higher leverage due to capital-intensive operations and financing assets. ${note}`,
          benchmarkGuide: `Industry Benchmark: Sector Tolerance up to ${weak.toFixed(2)}x`,
        };
      } else {
        return {
          rating: 'critical',
          explanation: `Debt-to-Equity of ${rawVal.toFixed(2)}x exceeds even the elevated leverage tolerance for ${pName} (benchmark ceiling ~${weak.toFixed(2)}x). Monitor debt servicing closely.`,
          benchmarkGuide: `Industry Benchmark: High Leverage >${weak.toFixed(2)}x`,
        };
      }
    }

    // Net Profit Margin
    case 'profit_margin': {
      const marginPct = rawVal * 100;
      const { weak, adequate, strong, note } = th.netMargin;
      if (marginPct >= strong) {
        return {
          rating: 'strong',
          explanation: `Net profit margin of ${marginPct.toFixed(2)}% represents elite bottom-line efficiency in ${pName} (sector strong threshold >${strong.toFixed(1)}%). ${note}`,
          benchmarkGuide: `Industry Benchmark: Strong >${strong.toFixed(1)}%, Adequate >${adequate.toFixed(1)}%`,
        };
      } else if (marginPct >= adequate) {
        return {
          rating: 'adequate',
          explanation: `Net margin of ${marginPct.toFixed(2)}% meets healthy ${pName} standards. ${note}`,
          benchmarkGuide: `Industry Benchmark: Adequate >${adequate.toFixed(1)}%`,
        };
      } else if (marginPct >= weak) {
        return {
          rating: 'moderate',
          explanation: isGeneric
            ? `Net margin of ${marginPct.toFixed(2)}% is modest under generic screens.`
            : `Net margin = ${marginPct.toFixed(2)}%. While under 5% might flag as low in generic screens, within ${pName}, a ${adequate.toFixed(1)}–${strong.toFixed(1)}% margin on high turnover volume is standard and healthy. ${note}`,
          benchmarkGuide: `Industry Benchmark: Normal Sector Range ${weak.toFixed(1)}% - ${adequate.toFixed(1)}%`,
        };
      } else {
        return {
          rating: 'weak',
          explanation: `Net margin of ${marginPct.toFixed(2)}% is compressed below the ${weak.toFixed(1)}% benchmark for ${pName}.`,
          benchmarkGuide: `Industry Benchmark: Compressed <${weak.toFixed(1)}%`,
        };
      }
    }

    // Operating Margin
    case 'operating_margin': {
      const opPct = rawVal * 100;
      const { weak, adequate, strong, note } = th.operatingMargin;
      if (opPct >= strong) {
        return {
          rating: 'strong',
          explanation: `Operating margin of ${opPct.toFixed(1)}% demonstrates strong pricing power in ${pName}. ${note}`,
          benchmarkGuide: `Industry Benchmark: Strong >${strong.toFixed(1)}%`,
        };
      } else if (opPct >= adequate) {
        return {
          rating: 'adequate',
          explanation: `Operating margin of ${opPct.toFixed(1)}% is healthy for ${pName} operations. ${note}`,
          benchmarkGuide: `Industry Benchmark: Adequate >${adequate.toFixed(1)}%`,
        };
      } else {
        return {
          rating: 'weak',
          explanation: `Operating margin of ${opPct.toFixed(1)}% is trailing sector peers in ${pName}.`,
          benchmarkGuide: `Industry Benchmark: Below Sector Baseline <${adequate.toFixed(1)}%`,
        };
      }
    }

    // Times Interest Earned (TIE)
    case 'tie': {
      const { weak, adequate, strong, note } = th.tie;
      if (rawVal >= strong) {
        return {
          rating: 'strong',
          explanation: `TIE of ${rawVal.toFixed(1)}x EBIT confirms interest charges are covered with a high margin of safety in ${pName}. ${note}`,
          benchmarkGuide: `Industry Benchmark: Strong Coverage >${strong.toFixed(1)}x`,
        };
      } else if (rawVal >= adequate) {
        return {
          rating: 'adequate',
          explanation: `TIE of ${rawVal.toFixed(1)}x satisfies debt service requirements for ${pName}. ${note}`,
          benchmarkGuide: `Industry Benchmark: Adequate >${adequate.toFixed(1)}x`,
        };
      } else {
        return {
          rating: 'weak',
          explanation: `TIE of ${rawVal.toFixed(1)}x is below the safe threshold of ${adequate.toFixed(1)}x for ${pName}. Debt interest leaves minimal operating cushion.`,
          benchmarkGuide: `Industry Benchmark: Tight Coverage <${weak.toFixed(1)}x`,
        };
      }
    }

    // Return on Equity (ROE)
    case 'roe': {
      const roePct = rawVal * 100;
      const { weak, adequate, strong, note } = th.roe;
      if (roePct >= strong) {
        return {
          rating: 'strong',
          explanation: `ROE of ${roePct.toFixed(1)}% is exceptional within ${pName} (benchmark >${strong.toFixed(1)}%). ${note}`,
          benchmarkGuide: `Industry Benchmark: Strong >${strong.toFixed(1)}%`,
        };
      } else if (roePct >= adequate) {
        return {
          rating: 'adequate',
          explanation: `ROE of ${roePct.toFixed(1)}% meets competitive capital return benchmarks for ${pName}. ${note}`,
          benchmarkGuide: `Industry Benchmark: Adequate >${adequate.toFixed(1)}%`,
        };
      } else {
        return {
          rating: 'weak',
          explanation: `ROE of ${roePct.toFixed(1)}% is trailing the ${adequate.toFixed(1)}% benchmark for ${pName}.`,
          benchmarkGuide: `Industry Benchmark: Below Sector Peers <${weak.toFixed(1)}%`,
        };
      }
    }

    default:
      return {
        rating: 'adequate',
        explanation: `Evaluated in accordance with ${pName} financial expectations.`,
        benchmarkGuide: 'Industry standard range',
      };
  }
}
