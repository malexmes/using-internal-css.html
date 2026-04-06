"""
Configuration for the Activist Investor Analysis Agent.
Big 5 Agency Holding Groups - Last 8 Quarters Analysis.
"""

# Big 5 Agency Holding Companies
COMPANIES = {
    "OMC": {
        "name": "Omnicom Group",
        "ticker": "OMC",
        "cik": "0000029989",
        "exchange": "NYSE",
        "hq": "New York, USA",
        "filing_type": "10-K",  # US domestic filer
    },
    "IPG": {
        "name": "Interpublic Group",
        "ticker": "IPG",
        "cik": "0000051644",
        "exchange": "NYSE (merged into OMC 2025)",
        "hq": "New York, USA",
        "filing_type": "10-K",  # US domestic filer
        "note": "Merged into Omnicom Dec 2024. Historical filings still on EDGAR.",
    },
    "WPP": {
        "name": "WPP plc",
        "ticker": "WPP",
        "cik": None,  # UK-listed, files with FCA not SEC
        "exchange": "LSE / NYSE (ADR)",
        "hq": "London, UK",
        "filing_type": "20-F",
    },
    "PUB.PA": {
        "name": "Publicis Groupe",
        "ticker": "PUB.PA",
        "cik": None,  # Paris-listed, limited SEC filings
        "exchange": "Euronext Paris",
        "hq": "Paris, France",
        "filing_type": "20-F",
    },
    "DNTUY": {
        "name": "Dentsu Group",
        "ticker": "DNTUY",
        "cik": None,  # Tokyo-listed, OTC ADR
        "exchange": "OTC (ADR) / TSE",
        "hq": "Tokyo, Japan",
        "filing_type": "20-F",
    },
}

# Number of quarters to analyze
QUARTERS_TO_ANALYZE = 8

# SEC EDGAR settings
SEC_EDGAR_BASE = "https://efts.sec.gov/LATEST"
SEC_EDGAR_FILINGS = "https://data.sec.gov/submissions"
SEC_EDGAR_XBRL = "https://data.sec.gov/api/xbrl/companyfacts"
SEC_USER_AGENT = "ActivistInvestorAgent research@example.com"

# Key financial metrics for activist analysis
ACTIVIST_METRICS = {
    "profitability": [
        "gross_margin",
        "operating_margin",
        "net_margin",
        "ebitda_margin",
        "roic",
        "roe",
        "roa",
    ],
    "growth": [
        "revenue_growth_yoy",
        "organic_growth",
        "earnings_growth_yoy",
        "ebitda_growth_yoy",
    ],
    "capital_allocation": [
        "capex_to_revenue",
        "fcf_yield",
        "dividend_payout_ratio",
        "buyback_yield",
        "net_debt_to_ebitda",
        "acquisition_spend",
    ],
    "efficiency": [
        "sga_to_revenue",
        "revenue_per_employee",
        "operating_leverage",
    ],
    "valuation": [
        "pe_ratio",
        "ev_ebitda",
        "price_to_fcf",
        "price_to_book",
    ],
    "red_flags": [
        "accruals_ratio",
        "days_sales_outstanding",
        "goodwill_to_assets",
        "intangibles_to_assets",
        "related_party_transactions",
        "executive_comp_vs_performance",
    ],
}
