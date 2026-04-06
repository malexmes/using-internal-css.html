#!/usr/bin/env python3
"""
Activist Investor Analysis Agent
=================================
Analyzes the Big 5 Agency Holding Groups like a Hindenburg Research
or Pershing Square-style activist investor.

Examines last 8 quarters of:
  - Corporate earnings (quarterly income, cash flow, balance sheet)
  - 10-K / 20-F annual filings (SEC EDGAR)
  - Capital allocation decisions
  - Accounting red flags
  - Valuation relative to peers

Companies: Omnicom (OMC), Interpublic (IPG), WPP, Publicis (PUB.PA), Dentsu (DNTUY)

Usage:
    python main.py                 # Full analysis with report
    python main.py --quick         # Quick summary only
    python main.py --company OMC   # Single company analysis
"""

import argparse
import sys

from config import COMPANIES
from data_fetcher import fetch_all_data, MarketDataFetcher, SECEdgarFetcher
from metrics_engine import ActivistMetricsEngine
from report_generator import ReportGenerator
from source_tracker import SourceTracker


def run_full_analysis(target_companies: dict = None):
    """Run the complete activist investor analysis pipeline."""
    companies = target_companies or COMPANIES

    print("\n" + "=" * 70)
    print("  ACTIVIST INVESTOR ANALYSIS AGENT")
    print("  Analyzing Big 5 Agency Holding Groups")
    print("=" * 70)

    # Phase 1: Data Collection
    print("\n[PHASE 1] Collecting financial data...")
    print("  Sources: SEC EDGAR (XBRL), Yahoo Finance")

    all_data = {}
    sec_fetcher = SECEdgarFetcher()
    market_fetcher = MarketDataFetcher()

    for ticker, info in companies.items():
        print(f"\n  Fetching {info['name']} ({ticker})...")

        company_data = {
            "info": info,
            "sec_quarterly": None,
            "market_data": {},
            "filings": [],
        }

        # SEC EDGAR (with source tracking)
        sec_tracker = SourceTracker(ticker)
        if info.get("cik"):
            print(f"    -> SEC EDGAR (CIK: {info['cik']})...")
            facts = sec_fetcher.get_company_facts(info["cik"])
            if facts:
                company_data["sec_quarterly"] = sec_fetcher.extract_quarterly_metrics(
                    facts, info["cik"], tracker=sec_tracker)

            from data_fetcher import FilingAnalyzer
            fa = FilingAnalyzer()
            company_data["filings"] = fa.get_filing_details(info["cik"])
        company_data["sec_tracker"] = sec_tracker

        # Yahoo Finance
        print(f"    -> Yahoo Finance...")
        company_data["market_data"] = market_fetcher.get_quarterly_financials(ticker)

        all_data[ticker] = company_data
        print(f"    Done.")

    # Phase 2: Metrics Computation
    print("\n[PHASE 2] Computing activist investor metrics...")
    all_metrics = {}
    for ticker in all_data:
        print(f"  Analyzing {companies[ticker]['name']}...")
        engine = ActivistMetricsEngine(all_data[ticker])
        all_metrics[ticker] = engine.compute_all()

    # Phase 3: Report Generation
    print("\n[PHASE 3] Generating activist investor report...")
    report_gen = ReportGenerator(all_metrics, all_data)
    txt_path, report_text = report_gen.save_report()

    # Print report to terminal
    print("\n")
    print(report_text)

    print(f"\n{'='*70}")
    print(f"  Analysis complete. Report saved to: {txt_path}")
    print(f"{'='*70}")

    return all_metrics, all_data, report_text


def run_quick_summary(target_companies: dict = None):
    """Run a quick summary analysis (less data fetching)."""
    companies = target_companies or COMPANIES
    market_fetcher = MarketDataFetcher()

    print("\n[QUICK ANALYSIS] Big 5 Agency Holding Groups")
    print("=" * 60)

    for ticker, info in companies.items():
        print(f"\n{'─'*60}")
        print(f"  {info['name']} ({ticker})")
        print(f"{'─'*60}")

        data = {"info": info, "market_data": market_fetcher.get_quarterly_financials(ticker),
                "sec_quarterly": None, "filings": []}
        engine = ActivistMetricsEngine(data)

        # Valuation
        val = engine.compute_valuation()
        print(f"  Market Cap:  ${val.get('marketCap', 0)/1e9:.1f}B" if val.get('marketCap') else "  Market Cap:  N/A")
        print(f"  P/E:         {val.get('trailingPE', 'N/A')}")
        print(f"  EV/EBITDA:   {val.get('enterpriseToEbitda', 'N/A')}")
        print(f"  FCF Yield:   {val.get('fcf_yield', 'N/A')}%") if val.get('fcf_yield') else None
        print(f"  Div Yield:   {val.get('dividendYield', 0)*100:.1f}%") if val.get('dividendYield') else None

        # Returns
        returns = engine.compute_returns()
        for k, v in returns.items():
            print(f"  {k.upper():12s} {v:.1f}%")

        # Red flags
        flags = engine.compute_red_flags()
        if flags:
            print(f"  RED FLAGS ({len(flags)}):")
            for f in flags:
                print(f"    {severity_icon(f['severity'])} {f['flag']}: {f['value']}")


def severity_icon(sev):
    if sev == "HIGH":
        return "[!!!]"
    elif sev == "MEDIUM":
        return "[!!]"
    return "[!]"


def main():
    parser = argparse.ArgumentParser(
        description="Activist Investor Analysis Agent - Big 5 Agency Holding Groups")
    parser.add_argument("--quick", action="store_true",
                        help="Quick summary mode (faster)")
    parser.add_argument("--company", type=str,
                        help="Analyze a single company (ticker symbol)")
    parser.add_argument("--output", type=str, default="output",
                        help="Output directory for reports")
    args = parser.parse_args()

    # Filter to single company if specified
    target = None
    if args.company:
        ticker = args.company.upper()
        if ticker in COMPANIES:
            target = {ticker: COMPANIES[ticker]}
        else:
            print(f"Unknown ticker: {ticker}")
            print(f"Available: {', '.join(COMPANIES.keys())}")
            sys.exit(1)

    if args.quick:
        run_quick_summary(target)
    else:
        run_full_analysis(target)


if __name__ == "__main__":
    main()
