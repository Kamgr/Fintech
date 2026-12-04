# FINRISK AI 

**Building Trustworthy AI for SEC Financial Risk Analysis** — engineered around **zero-hallucination** guarantees and strict **separation of duties**.

FINRISK combines deterministic TypeScript financial engineering with Gemini-assisted document parsing, evidence verification, and risk commentary to turn SEC filings into auditable financial risk intelligence.

---

## Core Architectural Principle: Separation of Duties

* **Deterministic TypeScript Services Own All Math & Scoring:** All financial formulas, GAAP identity checks, NAICS-calibrated weights, health scores (0–100), sensitivity scenarios, and CSV exports run deterministically in TypeScript.
* **Gemini AI Owns Reading, Validation & Explanation:** Gemini extracts/recovers data from XBRL and raw 10-K HTML statements, retrieves verbatim filing excerpts as audit evidence, checks consistency, surfaces market/news context, and explains scenarios—without computing final financial figures directly.
* **Zero Fabricated Numbers:** Missing metrics return `"missing"` rather than guessed values, and accession-number checks isolate filings (such as preventing `10-K/A` cross-contamination).

---

## Key Highlights & Performance

* **Speed:** `< 5s` from SEC URL to 18+ financial ratios
* **Accuracy:** `100%` deterministic math with GAAP balance-sheet & cash-flow validation
* **Industry Calibration:** `10` NAICS-based sector profiles (6-to-2 digit prefix matching with a generic fallback)
* **Cost:** Built on free SEC APIs

---

## Tech Stack

| Layer | Technologies | Responsibilities |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind v4, Vite | Dashboard UI, interactive What-If sensitivity drawer, `useMemo` state engine |
| **Backend** | Node 22, Express 4.21, `tsx` | Port `3000` API proxy, RSS sentiment feed, AI orchestration |
| **Ingestion** | `filingParser`, `secExtractor`, `validator` | URL normalization, CIK resolution, accession isolation, dual-year (FY / FY-1) extraction & GAAP checks |
| **AI SDK** | `@google/genai` (`^2.4.0`) | Gemini models (`gemini-3.1-flash-lite` & fact-checking) for extraction recovery, citations & risk commentary |
| **Math & Export** | `calculator`, `benchmarks`, `csv` | Deterministic ratio engine, NAICS sector scoring, CSV export with formula provenance |

---

## End-to-End Pipeline

1. **Filing Discovery:** Normalizes SEC links (stripping wrappers such as `/ix?doc=...`), resolves CIK, and isolates the target accession number (e.g., `0000104169-24-000012`).
2. **XBRL Extraction:** Pulls Balance Sheet, Income Statement, and Cash Flow facts across `FY` and `FY-1` periods.
3. **Fact Resolution:** Handles custom company-specific tags, HTML statement fallbacks, and missing-component derivation within the same accession.
4. **Accounting Validation:** Enforces GAAP accounting identities (such as `Assets = Liabilities + NCI + Shareholders' Equity`) before rendering results.
5. **AI Audit & Evidence:** Retrieves supporting filing table excerpts and flags anomalies/discrepancies for traceability.
6. **Deterministic Analysis:** Computes 23 financial metrics across liquidity, operating efficiency, profitability, and solvency alongside a NAICS-weighted **0–100 Health Score** (`80–100` Strong, `65–79` Adequate, `50–64` Moderate, `0–49` Critical).

---

## Financial Metrics Covered

* **Liquidity & Cash Flow (6):** Current Ratio, Quick Ratio, Cash Ratio, Working Capital, Operating Cash Flow (OCF), OCF Ratio
* **Operating Efficiency (5):** Revenue Growth YoY, Gross Margin, Operating Margin, Expense-to-Sales (ETS), Inventory Turnover
* **Profitability & Return (8):** Net Profit Margin, Return on Equity (ROE), Return on Assets (ROA), Return on Net Operating Assets (RNOA), Accounts Receivable Turnover, Days Sales Outstanding (DSO), plus additional return/margin metrics
* **Solvency & Leverage (4):** Liabilities-to-Equity, Debt Ratio, Equity Ratio, Times Interest Earned (TIE)

---

## NAICS Industry Calibration

FINRISK weights Liquidity (`Liq`), Profitability (`Prof`), Solvency (`Solv`), and Efficiency (`Eff`) using U.S. Economic Census / NAICS profiles so metrics match sector economics (for example, treating negative working capital or 2–4% net margins in retail differently from asset-light software or regulated utilities/banking):

| Sector Profile | NAICS Codes | Liq | Prof | Solv | Eff |
| :--- | :--- | :---: | :---: | :---: | :---: |
| Technology & Software | `51`, `54` | 30% | 40% | 20% | 10% |
| Manufacturing & Auto | `31–33` | 25% | 35% | 25% | 15% |
| Retail & Wholesale | `42`, `44`, `45` | 25% | 30% | 15% | 30% |
| Commercial Banking | `522` | 35% | 15% | 40% | 10% |
| Insurance Carriers | `524` | 20% | 30% | 40% | 10% |
| Real Estate & REITs | `53`, `531` | 25% | 25% | 35% | 15% |
| Healthcare & Pharma | `62`, `3254` | 30% | 35% | 20% | 15% |
| Energy & Oil/Gas | `21`, `486` | 20% | 30% | 35% | 15% |
| Regulated Utilities | `22` | 25% | 25% | 35% | 15% |
| Generic Baseline | Unmapped (fallback) | 25% | 35% | 25% | 15% |


---

## Disclaimer

FINRISK AI is an analytical and research tool—not a registered investment advisor or provider of fiduciary advice. Always verify filings, assumptions, and calculations independently before making financial or credit decisions.
