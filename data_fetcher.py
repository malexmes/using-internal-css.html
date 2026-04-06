"""
Data fetching module for SEC EDGAR filings and financial data.
Pulls quarterly earnings, 10-K/20-F filings, and market data.
"""

import json
import time
from datetime import datetime, timedelta

import pandas as pd
import requests
import yfinance as yf

from config import COMPANIES, SEC_EDGAR_XBRL, SEC_EDGAR_FILINGS, SEC_USER_AGENT
from source_tracker import SourceTracker


class SECEdgarFetcher:
    """Fetch financial data from SEC EDGAR XBRL API."""

    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": SEC_USER_AGENT,
            "Accept": "application/json",
        })
        self._last_request_time = 0

    def _rate_limit(self):
        """SEC EDGAR requires max 10 requests/second."""
        elapsed = time.time() - self._last_request_time
        if elapsed < 0.15:
            time.sleep(0.15 - elapsed)
        self._last_request_time = time.time()

    def get_company_facts(self, cik: str) -> dict:
        """Get all XBRL facts for a company from SEC EDGAR."""
        self._rate_limit()
        url = f"{SEC_EDGAR_XBRL}/CIK{cik}.json"
        resp = self.session.get(url)
        if resp.status_code == 200:
            return resp.json()
        print(f"  [WARN] SEC EDGAR returned {resp.status_code} for CIK {cik}")
        return {}

    def get_recent_filings(self, cik: str) -> dict:
        """Get recent filing metadata for a company."""
        self._rate_limit()
        url = f"{SEC_EDGAR_FILINGS}/CIK{cik}.json"
        resp = self.session.get(url)
        if resp.status_code == 200:
            return resp.json()
        return {}

    def extract_quarterly_metrics(self, facts: dict, cik: str,
                                   tracker: SourceTracker = None) -> pd.DataFrame:
        """
        Extract key financial metrics from XBRL facts for last 8 quarters.
        Returns a DataFrame with quarterly data.
        If a SourceTracker is provided, every extracted value gets a citation.
        """
        if not facts or "facts" not in facts:
            return pd.DataFrame()

        # Map XBRL tags to human-readable metric names
        xbrl_tags = {
            # Revenue
            "us-gaap:Revenues": "revenue",
            "us-gaap:RevenueFromContractWithCustomerExcludingAssessedTax": "revenue",
            "us-gaap:SalesRevenueNet": "revenue",
            # Cost & Gross Profit
            "us-gaap:CostOfRevenue": "cost_of_revenue",
            "us-gaap:CostOfGoodsAndServicesSold": "cost_of_revenue",
            "us-gaap:GrossProfit": "gross_profit",
            # Operating
            "us-gaap:OperatingIncomeLoss": "operating_income",
            "us-gaap:OperatingExpenses": "operating_expenses",
            "us-gaap:SellingGeneralAndAdministrativeExpense": "sga_expense",
            # Net Income
            "us-gaap:NetIncomeLoss": "net_income",
            "us-gaap:NetIncomeLossAvailableToCommonStockholdersBasic": "net_income",
            # EPS
            "us-gaap:EarningsPerShareBasic": "eps_basic",
            "us-gaap:EarningsPerShareDiluted": "eps_diluted",
            # Cash Flow
            "us-gaap:NetCashProvidedByUsedInOperatingActivities": "operating_cash_flow",
            "us-gaap:PaymentsToAcquirePropertyPlantAndEquipment": "capex",
            "us-gaap:NetCashProvidedByUsedInFinancingActivities": "financing_cash_flow",
            "us-gaap:PaymentsOfDividends": "dividends_paid",
            "us-gaap:PaymentsForRepurchaseOfCommonStock": "share_buybacks",
            # Balance Sheet
            "us-gaap:Assets": "total_assets",
            "us-gaap:Liabilities": "total_liabilities",
            "us-gaap:StockholdersEquity": "stockholders_equity",
            "us-gaap:LongTermDebt": "long_term_debt",
            "us-gaap:ShortTermBorrowings": "short_term_debt",
            "us-gaap:CashAndCashEquivalentsAtCarryingValue": "cash",
            "us-gaap:Goodwill": "goodwill",
            "us-gaap:IntangibleAssetsNetExcludingGoodwill": "intangible_assets",
            "us-gaap:AccountsReceivableNetCurrent": "accounts_receivable",
            # EBITDA components
            "us-gaap:DepreciationAndAmortization": "depreciation_amortization",
            "us-gaap:DepreciationDepletionAndAmortization": "depreciation_amortization",
            # Shares
            "us-gaap:CommonStockSharesOutstanding": "shares_outstanding",
            "us-gaap:WeightedAverageNumberOfShareOutstandingBasicAndDiluted": "shares_diluted",
        }

        records = {}
        # Parallel dict storing citation metadata for each value
        citation_meta = {}
        us_gaap = facts.get("facts", {}).get("us-gaap", {})

        for xbrl_tag, metric_name in xbrl_tags.items():
            tag_key = xbrl_tag.split(":")[-1]
            if tag_key not in us_gaap:
                continue

            units = us_gaap[tag_key].get("units", {})
            # Try USD first, then shares, then USD/shares
            for unit_key in ["USD", "shares", "USD/shares", "pure"]:
                if unit_key not in units:
                    continue

                for entry in units[unit_key]:
                    # We want quarterly data (has both start and end date)
                    # or instant data (balance sheet items)
                    end_date = entry.get("end")
                    start_date = entry.get("start")
                    filed = entry.get("filed", "")
                    val = entry.get("val")
                    form = entry.get("form", "")
                    accn = entry.get("accn", "")

                    if not end_date or val is None:
                        continue

                    # Filter to 10-Q and 10-K forms
                    if form not in ("10-Q", "10-K", "10-K/A", "10-Q/A", "20-F", "20-F/A"):
                        continue

                    # For income/cash flow: only quarterly periods (~90 days)
                    # For balance sheet: instant values
                    if start_date:
                        start_dt = datetime.strptime(start_date, "%Y-%m-%d")
                        end_dt = datetime.strptime(end_date, "%Y-%m-%d")
                        period_days = (end_dt - start_dt).days
                        # Accept quarterly (~90 days) but also annual for 10-K
                        if period_days > 100 and form not in ("10-K", "20-F", "10-K/A", "20-F/A"):
                            continue
                        if period_days > 400:
                            continue

                    period_key = end_date
                    if period_key not in records:
                        records[period_key] = {"period_end": end_date}
                        citation_meta[period_key] = {}

                    # Only set if not already set (prefer first match)
                    if metric_name not in records[period_key]:
                        records[period_key][metric_name] = val
                        # Store provenance for this exact value
                        citation_meta[period_key][metric_name] = {
                            "xbrl_tag": xbrl_tag,
                            "form": form,
                            "filed": filed,
                            "accession": accn,
                            "period_end": end_date,
                            "unit": unit_key,
                            "value": val,
                        }
                        # Record in tracker if provided
                        if tracker:
                            tracker.add_sec(
                                metric=f"{metric_name} (period {end_date})",
                                value=float(val),
                                xbrl_tag=xbrl_tag,
                                form_type=form,
                                filing_date=filed,
                                period_end=end_date,
                                accession=accn,
                                unit=unit_key,
                            )

                break  # Use first matching unit

        if not records:
            return pd.DataFrame()

        df = pd.DataFrame.from_dict(records, orient="index")
        df["period_end"] = pd.to_datetime(df["period_end"])
        df = df.sort_values("period_end", ascending=False)

        # Store citation metadata on the DataFrame as an attribute
        df.attrs["citation_meta"] = citation_meta

        # Keep last 8 quarters
        df = df.head(8)
        return df


class MarketDataFetcher:
    """Fetch market data using yfinance."""

    def get_quarterly_financials(self, ticker: str) -> dict:
        """Get comprehensive financial data from Yahoo Finance."""
        try:
            stock = yf.Ticker(ticker)
            data = {
                "info": {},
                "quarterly_income": pd.DataFrame(),
                "quarterly_balance": pd.DataFrame(),
                "quarterly_cashflow": pd.DataFrame(),
                "annual_income": pd.DataFrame(),
                "annual_balance": pd.DataFrame(),
                "annual_cashflow": pd.DataFrame(),
                "history": pd.DataFrame(),
            }

            try:
                data["info"] = stock.info or {}
            except Exception:
                data["info"] = {}

            try:
                data["quarterly_income"] = stock.quarterly_income_stmt
            except Exception:
                pass

            try:
                data["quarterly_balance"] = stock.quarterly_balance_sheet
            except Exception:
                pass

            try:
                data["quarterly_cashflow"] = stock.quarterly_cashflow
            except Exception:
                pass

            try:
                data["annual_income"] = stock.income_stmt
            except Exception:
                pass

            try:
                data["annual_balance"] = stock.balance_sheet
            except Exception:
                pass

            try:
                data["annual_cashflow"] = stock.cashflow
            except Exception:
                pass

            try:
                data["history"] = stock.history(period="2y")
            except Exception:
                pass

            return data

        except Exception as e:
            print(f"  [WARN] yfinance error for {ticker}: {e}")
            return {}

    def get_stock_performance(self, ticker: str, period: str = "2y") -> pd.DataFrame:
        """Get historical stock price data."""
        try:
            stock = yf.Ticker(ticker)
            return stock.history(period=period)
        except Exception:
            return pd.DataFrame()


class FilingAnalyzer:
    """Analyze 10-K and 10-Q filing metadata from SEC EDGAR."""

    def __init__(self):
        self.sec = SECEdgarFetcher()

    def get_filing_details(self, cik: str) -> list[dict]:
        """Get recent filing details including dates, types, and URLs."""
        if not cik:
            return []

        data = self.sec.get_recent_filings(cik)
        if not data:
            return []

        recent = data.get("filings", {}).get("recent", {})
        if not recent:
            return []

        filings = []
        forms = recent.get("form", [])
        dates = recent.get("filingDate", [])
        accessions = recent.get("accessionNumber", [])
        descriptions = recent.get("primaryDocDescription", [])

        for i in range(min(len(forms), 50)):
            form_type = forms[i] if i < len(forms) else ""
            if form_type in ("10-K", "10-Q", "20-F", "10-K/A", "10-Q/A", "8-K"):
                filings.append({
                    "form": form_type,
                    "date": dates[i] if i < len(dates) else "",
                    "accession": accessions[i] if i < len(accessions) else "",
                    "description": descriptions[i] if i < len(descriptions) else "",
                })

        return filings


def fetch_all_data() -> dict:
    """Master function to fetch all data for the Big 5."""
    sec_fetcher = SECEdgarFetcher()
    market_fetcher = MarketDataFetcher()
    filing_analyzer = FilingAnalyzer()

    all_data = {}

    for ticker, info in COMPANIES.items():
        print(f"\n{'='*60}")
        print(f"Fetching data for {info['name']} ({ticker})...")
        print(f"{'='*60}")

        company_data = {
            "info": info,
            "sec_quarterly": pd.DataFrame(),
            "market_data": {},
            "filings": [],
        }

        # Fetch SEC EDGAR data (for US-listed companies with CIK)
        if info.get("cik"):
            print(f"  Fetching SEC EDGAR XBRL data (CIK: {info['cik']})...")
            facts = sec_fetcher.get_company_facts(info["cik"])
            company_data["sec_quarterly"] = sec_fetcher.extract_quarterly_metrics(
                facts, info["cik"]
            )
            print(f"  Fetching filing metadata...")
            company_data["filings"] = filing_analyzer.get_filing_details(info["cik"])

        # Fetch Yahoo Finance data
        yf_ticker = ticker
        # Map tickers for yfinance compatibility
        ticker_map = {"PUB.PA": "PUB.PA", "DNTUY": "DNTUY"}
        yf_ticker = ticker_map.get(ticker, ticker)

        print(f"  Fetching market data from Yahoo Finance ({yf_ticker})...")
        company_data["market_data"] = market_fetcher.get_quarterly_financials(yf_ticker)

        all_data[ticker] = company_data
        print(f"  Done with {info['name']}.")

    return all_data
