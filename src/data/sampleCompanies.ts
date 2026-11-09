import { FinancialInputs } from '../types/finance';

export const SAMPLE_COMPANIES: Record<string, FinancialInputs> = {
  F: {
    companyName: 'Ford Motor Company',
    ticker: 'F',
    cik: '0000037996',
    naicsCode: '336111',
    naicsTitle: 'Automobile Manufacturing (Sector 33: Manufacturing)',
    filingUrl: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0000037996/000003799626000015/f-20251231.htm',
    year: 2025,
    prevYear: 2024,
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet (Ford Motor Company & Ford Credit - 2025 Form 10-K f-20251231.htm)
    currentAssets: 124474000000,
    currentLiabilities: 106859000000,
    inventory: 14951000000,
    cashAndEquivalents: 22935000000,
    totalAssets: 273310000000,
    totalLiabilities: 240338000000,
    shareholdersEquityCurr: 44835000000,
    ppeCurr: 41928000000,
    accountsReceivableCurr: 14723000000,

    // Balance Sheet (Previous Year 2024)
    totalAssetsPrev: 285196000000,
    shareholdersEquityPrev: 44835000000,
    ppePrev: 40821000000,
    accountsReceivablePrev: 14723000000,
    inventoryPrev: 15200000000,

    // Net Operating Assets (Operating Assets - Operating Liabilities)
    noaPrev: 161891000000,
    noaCurr: 143516000000,

    // Income Statement
    revenuePrev: 184992000000,
    revenueCurr: 176191000000,
    cogs: 150550000000,
    grossProfit: 25641000000,
    operatingExpenses: 20183000000,
    operatingIncome: 5458000000, // EBIT
    netIncome: 5879000000,
    interestExpense: 2100000000,

    // Cash Flow Statement (Official 2025 10-K: $21.282 Billion Operating Cash Flow)
    operatingCashInflows: 21282000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 21282000000
  },

  APLE: {
    companyName: 'Apple Hospitality REIT, Inc.',
    ticker: 'APLE',
    cik: '0001418121',
    naicsCode: '531110',
    naicsTitle: 'Lessors of Residential / Hospitality Real Estate (Sector 53: Real Estate)',
    filingUrl: 'https://www.sec.gov/Archives/edgar/data/1418121/000095017025025638/aple-20241231.htm',
    year: 2024,
    prevYear: 2023,
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet (Current Year 2024)
    currentAssets: 184500000,
    currentLiabilities: 142300000,
    inventory: 3800000,
    cashAndEquivalents: 46200000,
    totalAssets: 5412000000,
    totalLiabilities: 2153000000,
    shareholdersEquityCurr: 3259000000,
    ppeCurr: 4890000000,
    accountsReceivableCurr: 38400000,

    // Balance Sheet (Previous Year 2023)
    totalAssetsPrev: 5350000000,
    shareholdersEquityPrev: 3215000000,
    ppePrev: 4820000000,
    accountsReceivablePrev: 34200000,
    inventoryPrev: 3500000,

    // Net Operating Assets (Operating Assets - Operating Liabilities)
    noaPrev: 4680000000,
    noaCurr: 4745000000,

    // Income Statement
    revenuePrev: 1344200000,
    revenueCurr: 1413800000,
    cogs: 923500000,
    grossProfit: 490300000,
    operatingExpenses: 256500000,
    operatingIncome: 233800000, // EBIT
    netIncome: 198400000,
    interestExpense: 71200000,

    // Cash Flow Statement
    operatingCashInflows: 438500000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 438500000
  },

  AAPL: {
    companyName: 'Apple Inc.',
    ticker: 'AAPL',
    cik: '0000320193',
    naicsCode: '334220',
    naicsTitle: 'Radio, Television, and Wireless Communications Equipment Mfg (Sector 334: Technology)',
    filingUrl: 'https://www.sec.gov/edgar/data/320193/000032019324000106/aapl-20240928.htm',
    year: 2024,
    prevYear: 2023,
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet (FY2026 / Current Year)
    currentAssets: 173857000000,
    currentLiabilities: 169915000000,
    inventory: 14541000000,
    cashAndEquivalents: 36305000000,
    totalAssets: 404548000000,
    totalLiabilities: 292455000000,
    shareholdersEquityCurr: 112093000000,
    ppeCurr: 52084000000,
    accountsReceivableCurr: 43817000000,

    // Balance Sheet (FY2025 / Previous Year)
    totalAssetsPrev: 359241000000,
    shareholdersEquityPrev: 73733000000,
    ppePrev: 49834000000,
    accountsReceivablePrev: 39777000000,
    inventoryPrev: 5718000000,

    // Net Operating Assets (Operating Assets - Operating Liabilities)
    noaPrev: 48500000000,
    noaCurr: 55269000000,

    // Income Statement
    revenuePrev: 436589000000,
    revenueCurr: 502334000000,
    cogs: 245232000000,
    grossProfit: 245084000000,
    operatingExpenses: 79269000000,
    operatingIncome: 158063000000,
    netIncome: 138644000000,
    interestExpense: 3930000000,

    // Cash Flow Statement
    operatingCashInflows: 145100000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 145100000000
  },

  MSFT: {
    companyName: 'Microsoft Corporation',
    ticker: 'MSFT',
    cik: '0000789019',
    naicsCode: '511210',
    naicsTitle: 'Software Publishers (Sector 51: Technology & Software)',
    filingUrl: 'https://www.sec.gov/edgar/data/789019/000078901924000067/msft-20240630.htm',
    year: 2024,
    prevYear: 2023,
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet
    currentAssets: 154807000000,
    currentLiabilities: 125345000000,
    inventory: 1475000000,
    cashAndEquivalents: 75544000000,
    totalAssets: 512163000000,
    totalLiabilities: 243686000000,
    shareholdersEquityCurr: 268477000000,
    ppeCurr: 135891000000,
    accountsReceivableCurr: 50920000000,

    // Balance Sheet Prev
    totalAssetsPrev: 411976000000,
    shareholdersEquityPrev: 206223000000,
    ppePrev: 110214000000,
    accountsReceivablePrev: 48688000000,
    inventoryPrev: 2500000000,

    noaPrev: 175000000000,
    noaCurr: 220000000000,

    // Income Statement
    revenuePrev: 211915000000,
    revenueCurr: 245122000000,
    cogs: 74147000000,
    grossProfit: 170975000000,
    operatingExpenses: 61501000000,
    operatingIncome: 109474000000,
    netIncome: 88136000000,
    interestExpense: 2988000000,

    // Cash Flow
    operatingCashInflows: 118548000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 118548000000
  },

  TSLA: {
    companyName: 'Tesla, Inc.',
    ticker: 'TSLA',
    cik: '0001318605',
    naicsCode: '336111',
    naicsTitle: 'Automobile Manufacturing (Sector 33: Manufacturing)',
    filingUrl: 'https://www.sec.gov/edgar/data/1318605/000162828025003054/tsla-20241231.htm',
    year: 2024,
    prevYear: 2023,
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet
    currentAssets: 52185000000,
    currentLiabilities: 31089000000,
    inventory: 12050000000,
    cashAndEquivalents: 36568000000,
    totalAssets: 118235000000,
    totalLiabilities: 48270000000,
    shareholdersEquityCurr: 69965000000,
    ppeCurr: 35140000000,
    accountsReceivableCurr: 3820000000,

    totalAssetsPrev: 106618000000,
    shareholdersEquityPrev: 62634000000,
    ppePrev: 29725000000,
    accountsReceivablePrev: 3377000000,
    inventoryPrev: 12859000000,

    noaPrev: 42000000000,
    noaCurr: 46500000000,

    // Income Statement
    revenuePrev: 96773000000,
    revenueCurr: 97685000000,
    cogs: 79220000000,
    grossProfit: 18465000000,
    operatingExpenses: 11390000000,
    operatingIncome: 7075000000,
    netIncome: 7120000000,
    interestExpense: 360000000,

    // Cash Flow
    operatingCashInflows: 15280000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 15280000000
  },

  COST: {
    companyName: 'Costco Wholesale Corp',
    ticker: 'COST',
    cik: '0000909832',
    naicsCode: '452311',
    naicsTitle: 'Warehouse Clubs and Supercenters (Sector 45: Retail)',
    filingUrl: 'https://www.sec.gov/edgar/data/909832/000090983224000045/cost-20240901.htm',
    year: 2024,
    prevYear: 2023,
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet (FY2024 Form 10-K)
    currentAssets: 46582000000,
    currentLiabilities: 43952000000,
    inventory: 19324000000,
    cashAndEquivalents: 20207000000,
    totalAssets: 89045000000,
    totalLiabilities: 53242000000,
    shareholdersEquityCurr: 35803000000,
    ppeCurr: 35633000000,
    accountsReceivableCurr: 4125000000,

    totalAssetsPrev: 68988000000,
    shareholdersEquityPrev: 25419000000,
    ppePrev: 26563000000,
    accountsReceivablePrev: 3824000000,
    inventoryPrev: 16651000000,

    noaPrev: 28000000000,
    noaCurr: 31000000000,

    // Income Statement
    revenuePrev: 242290000000,
    revenueCurr: 254448000000,
    cogs: 222851000000,
    grossProfit: 31597000000,
    operatingExpenses: 22687000000,
    operatingIncome: 8910000000,
    netIncome: 7367000000,
    interestExpense: 172000000,

    // Cash Flow
    operatingCashInflows: 11195000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 11195000000
  },

  GM: {
    companyName: 'General Motors Company',
    ticker: 'GM',
    cik: '0001467858',
    naicsCode: '336111',
    naicsTitle: 'Automobile Manufacturing (Sector 33: Manufacturing)',
    filingUrl: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0001467858/000146785825000021/gm-20241231.htm',
    year: 2024,
    prevYear: 2023,
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet
    currentAssets: 98420000000,
    currentLiabilities: 83610000000,
    inventory: 15100000000,
    cashAndEquivalents: 18800000000,
    totalAssets: 273200000000,
    totalLiabilities: 198500000000,
    shareholdersEquityCurr: 74700000000,
    ppeCurr: 48900000000,
    accountsReceivableCurr: 13200000000,

    totalAssetsPrev: 268000000000,
    shareholdersEquityPrev: 69500000000,
    ppePrev: 46500000000,
    accountsReceivablePrev: 12800000000,
    inventoryPrev: 14800000000,

    noaPrev: 135000000000,
    noaCurr: 142000000000,

    // Income Statement
    revenuePrev: 171842000000,
    revenueCurr: 171842000000,
    cogs: 148842000000,
    grossProfit: 23000000000,
    operatingExpenses: 12900000000,
    operatingIncome: 10100000000,
    netIncome: 10127000000,
    interestExpense: 1450000000,

    // Cash Flow
    operatingCashInflows: 20890000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 20890000000
  },

  WMT: {
    companyName: 'Walmart Inc.',
    ticker: 'WMT',
    cik: '0000104169',
    naicsCode: '452311',
    naicsTitle: 'Warehouse Clubs and Supercenters (Sector 45: Retail)',
    filingUrl: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0000104169/000010416926000025/wmt-20260131.htm',
    year: 2026,
    prevYear: 2025,
    fiscalYearEnd: 'January 31, 2026',
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet (FY2026 Form 10-K — Period Ended January 31, 2026 vs January 31, 2025)
    currentAssets: 84874000000,
    currentLiabilities: 107469000000,
    inventory: 58851000000,
    cashAndEquivalents: 10727000000,
    totalAssets: 284668000000,
    // Total Liabilities calculated: Total Assets ($284,668M) - Redeemable NCI ($293M) - Total Equity ($105,887M) = $178,488M
    // Reconciles: $178.488B liabilities + $0.293B redeemable NCI + $105.887B equity = $284.668B total assets
    totalLiabilities: 178488000000,
    // Total Shareholders' Equity (Consolidated including Nonredeemable NCI of $6.270B)
    shareholdersEquityCurr: 105887000000,
    // Walmart Shareholders' Equity (Parent equity only)
    parentShareholdersEquityCurr: 99617000000,
    totalShareholdersEquityCurr: 105887000000,
    redeemableNciCurr: 293000000,
    nonredeemableNciCurr: 6270000000,
    ppeCurr: 136083000000,
    accountsReceivableCurr: 11172000000,

    // Balance Sheet (FY2025 Comparative Column)
    totalAssetsPrev: 260823000000,
    totalLiabilitiesPrev: 163131000000,
    currentAssetsPrev: 79458000000,
    currentLiabilitiesPrev: 96584000000,
    cashAndEquivalentsPrev: 9037000000,
    shareholdersEquityPrev: 97421000000,
    parentShareholdersEquityPrev: 91013000000,
    totalShareholdersEquityPrev: 97421000000,
    redeemableNciPrev: 271000000,
    nonredeemableNciPrev: 6408000000,
    ppePrev: 119993000000,
    accountsReceivablePrev: 9975000000,
    inventoryPrev: 56435000000,

    // Net Operating Assets (Operating Assets - Operating Liabilities)
    // FY26: ($284.668B Assets - $10.727B Cash) - ($178.488B Liab - $40.529B Debt/Finance Leases) = $135.982B
    // FY25: ($260.823B Assets - $9.037B Cash) - ($163.131B Liab - $39.324B Debt/Finance Leases) = $127.979B
    noaPrev: 127979000000,
    noaCurr: 135982000000,

    // Income Statement (Consolidated Statements of Income)
    revenuePrev: 680985000000,       // FY25 Total Revenues ($680.985B)
    revenueCurr: 713163000000,       // FY26 Total Revenues ($713.163B)
    netSales: 706413000000,          // Net Sales ($706.413B; FY25: $674.538B)
    totalRevenues: 713163000000,
    cogs: 535395000000,              // Cost of Sales ($535.395B; FY25: $511.753B)
    grossProfit: 171018000000,       // Gross Profit ($171.018B; FY25: $162.785B)
    operatingExpenses: 147943000000, // Operating, Selling, General & Administrative ($147.943B; FY25: $139.884B)
    operatingIncome: 29825000000,    // Operating Income (EBIT: $29.825B; FY25: $29.348B)
    // Interest Expense: Total gross interest = Debt $2.318B + Finance Lease $0.481B = $2.799B
    interestExpense: 2799000000,
    grossInterestExpense: 2799000000,
    interestExpenseDebt: 2318000000,
    interestExpenseLease: 481000000,
    // Net Income: Consolidated Net Income $22.270B; Walmart Attributable Net Income $21.893B
    netIncome: 22270000000,
    consolidatedNetIncome: 22270000000,
    netIncomeParent: 21893000000,

    // Cash Flow Statement (Official 10-K Net Cash Provided by Operating Activities)
    operatingCashInflows: 41565000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 41565000000
  },

  TGT: {
    companyName: 'Target Corporation',
    ticker: 'TGT',
    cik: '0000027419',
    naicsCode: '452210',
    naicsTitle: 'Department Stores / General Merchandise (Sector 45: Retail)',
    filingUrl: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0000027419/000002741924000014/tgt-20240203.htm',
    year: 2024,
    prevYear: 2023,
    currency: 'USD',
    unitMultiplier: 1,

    // Balance Sheet
    currentAssets: 17541000000,
    currentLiabilities: 19305000000,
    inventory: 11886000000,
    cashAndEquivalents: 3805000000,
    totalAssets: 55356000000,
    totalLiabilities: 41920000000,
    shareholdersEquityCurr: 13436000000,
    ppeCurr: 31200000000,
    accountsReceivableCurr: 1200000000,

    totalAssetsPrev: 53500000000,
    shareholdersEquityPrev: 11200000000,
    ppePrev: 30000000000,
    accountsReceivablePrev: 1100000000,
    inventoryPrev: 13500000000,

    noaPrev: 28000000000,
    noaCurr: 30000000000,

    // Income Statement
    revenuePrev: 109120000000,
    revenueCurr: 107412000000,
    cogs: 77321000000,
    grossProfit: 30091000000,
    operatingExpenses: 24380000000,
    operatingIncome: 5711000000,
    netIncome: 4138000000,
    interestExpense: 436000000,

    // Cash Flow
    operatingCashInflows: 8621000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 8621000000
  },

  GOOGL: {
    companyName: 'Alphabet Inc.',
    ticker: 'GOOGL',
    cik: '0001652044',
    naicsCode: '518210',
    naicsTitle: 'Data Processing, Hosting, and Cloud Services (Sector 51: Technology & Software)',
    filingUrl: 'https://www.sec.gov/ix?doc=/Archives/edgar/data/0001652044/000165204425000019/goog-20241231.htm',
    year: 2024,
    prevYear: 2023,
    currency: 'USD',
    unitMultiplier: 1,

    currentAssets: 185200000000,
    currentLiabilities: 92000000000,
    inventory: 3500000000,
    cashAndEquivalents: 95000000000,
    totalAssets: 450000000000,
    totalLiabilities: 135000000000,
    shareholdersEquityCurr: 315000000000,
    ppeCurr: 155000000000,
    accountsReceivableCurr: 46000000000,

    totalAssetsPrev: 402000000000,
    shareholdersEquityPrev: 283000000000,
    ppePrev: 130000000000,
    accountsReceivablePrev: 42000000000,
    inventoryPrev: 3200000000,

    noaPrev: 210000000000,
    noaCurr: 245000000000,

    revenuePrev: 307394000000,
    revenueCurr: 350018000000,
    cogs: 155000000000,
    grossProfit: 195018000000,
    operatingExpenses: 83018000000,
    operatingIncome: 112000000000,
    netIncome: 88278000000,
    interestExpense: 350000000,

    operatingCashInflows: 115000000000,
    operatingCashOutflows: 0,
    netOperatingCashFlow: 115000000000
  }
};
