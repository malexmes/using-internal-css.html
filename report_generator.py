"""
Report Generator - Produces Hindenburg/Pershing-style activist investor reports.
Generates both terminal output and markdown files.
"""

import os
from datetime import datetime

import pandas as pd
from tabulate import tabulate

from config import COMPANIES
from source_tracker import SourceTracker


def fmt_dollars(val, billions=True):
    """Format dollar amounts."""
    if val is None:
        return "N/A"
    if billions:
        return f"${val / 1e9:.2f}B"
    if abs(val) >= 1e6:
        return f"${val / 1e6:.1f}M"
    return f"${val:,.0f}"


def fmt_pct(val):
    if val is None:
        return "N/A"
    return f"{val:+.1f}%" if val >= 0 else f"{val:.1f}%"


def fmt_ratio(val):
    if val is None:
        return "N/A"
    return f"{val:.2f}x"


def severity_icon(sev):
    if sev == "HIGH":
        return "[!!!]"
    elif sev == "MEDIUM":
        return "[!!]"
    return "[!]"


class ReportGenerator:
    """Generate activist investor analysis reports."""

    def __init__(self, all_metrics: dict, all_data: dict):
        self.metrics = all_metrics
        self.data = all_data
        self.report_lines = []

    def _add(self, line=""):
        self.report_lines.append(line)

    def _add_section(self, title):
        self._add("")
        self._add(f"{'='*70}")
        self._add(f"  {title}")
        self._add(f"{'='*70}")

    def _add_subsection(self, title):
        self._add("")
        self._add(f"--- {title} ---")

    def generate_executive_summary(self):
        """High-level overview across all companies."""
        self._add_section("EXECUTIVE SUMMARY: BIG 5 AGENCY HOLDING GROUPS")
        self._add(f"Report Date: {datetime.now().strftime('%B %d, %Y')}")
        self._add(f"Analysis Period: Last 8 Quarters")
        self._add("")
        self._add("Companies Analyzed:")
        for ticker, info in COMPANIES.items():
            self._add(f"  - {info['name']} ({ticker}) | {info['exchange']} | {info['hq']}")

        self._add("")
        self._add("INDUSTRY THESIS:")
        self._add("-" * 50)
        self._add("The agency holding group model faces structural headwinds from")
        self._add("in-housing, consultancy competition, and AI disruption. This")
        self._add("analysis examines whether management teams are adapting their")
        self._add("capital allocation, margin structure, and strategic positioning")
        self._add("to defend their competitive moats - or whether activist")
        self._add("intervention could unlock trapped value.")

    def generate_comparative_valuation(self):
        """Side-by-side valuation comparison."""
        self._add_section("COMPARATIVE VALUATION")

        headers = ["Metric", *[COMPANIES[t]["name"].split()[0] for t in self.metrics]]
        rows = []

        # Collect metrics
        metric_keys = [
            ("Market Cap", "valuation", "marketCap", fmt_dollars),
            ("EV", "valuation", "enterpriseValue", fmt_dollars),
            ("P/E (Trailing)", "valuation", "trailingPE", fmt_ratio),
            ("P/E (Forward)", "valuation", "forwardPE", fmt_ratio),
            ("EV/EBITDA", "valuation", "enterpriseToEbitda", fmt_ratio),
            ("EV/Revenue", "valuation", "enterpriseToRevenue", fmt_ratio),
            ("P/Book", "valuation", "priceToBook", fmt_ratio),
            ("FCF Yield", "valuation", "fcf_yield", fmt_pct),
            ("Div Yield", "valuation", "dividendYield",
             lambda x: f"{x*100:.2f}%" if x and x < 1 else (f"{x:.2f}%" if x else "N/A")),
            ("Beta", "valuation", "beta", lambda x: f"{x:.2f}" if x else "N/A"),
        ]

        for label, section, key, formatter in metric_keys:
            row = [label]
            for ticker in self.metrics:
                val = self.metrics[ticker].get(section, {}).get(key)
                row.append(formatter(val) if val is not None else "N/A")
            rows.append(row)

        self._add(tabulate(rows, headers=headers, tablefmt="simple"))

        # Find cheapest/most expensive
        self._add("")
        self._add("KEY OBSERVATIONS:")
        pe_vals = {}
        for ticker in self.metrics:
            pe = self.metrics[ticker].get("valuation", {}).get("trailingPE")
            if pe:
                pe_vals[ticker] = pe
        if pe_vals:
            cheapest = min(pe_vals, key=pe_vals.get)
            priciest = max(pe_vals, key=pe_vals.get)
            self._add(f"  - Cheapest on P/E: {COMPANIES[cheapest]['name']} ({pe_vals[cheapest]:.1f}x)")
            self._add(f"  - Most Expensive: {COMPANIES[priciest]['name']} ({pe_vals[priciest]:.1f}x)")

    def generate_margin_analysis(self):
        """Quarterly margin trend analysis."""
        self._add_section("PROFITABILITY & MARGIN ANALYSIS")

        for ticker in self.metrics:
            company = COMPANIES[ticker]["name"]
            margins = self.metrics[ticker].get("margins", {})
            returns = self.metrics[ticker].get("returns", {})

            self._add_subsection(company)

            if margins.get("quarters"):
                headers = ["Quarter", "Gross %", "Operating %", "Net %", "EBITDA %"]
                rows = []
                for i, q in enumerate(margins["quarters"]):
                    rows.append([
                        q,
                        f"{margins['gross_margin'][i]:.1f}" if margins["gross_margin"][i] else "N/A",
                        f"{margins['operating_margin'][i]:.1f}" if margins["operating_margin"][i] else "N/A",
                        f"{margins['net_margin'][i]:.1f}" if margins["net_margin"][i] else "N/A",
                        f"{margins['ebitda_margin'][i]:.1f}" if margins["ebitda_margin"][i] else "N/A",
                    ])
                self._add(tabulate(rows, headers=headers, tablefmt="simple"))
            else:
                self._add("  [Quarterly margin data not available]")

            if returns:
                self._add("")
                for k, v in returns.items():
                    self._add(f"  {k.upper()}: {v:.1f}%")

    def generate_growth_analysis(self):
        """Revenue and earnings growth trends."""
        self._add_section("GROWTH ANALYSIS (YoY by Quarter)")

        for ticker in self.metrics:
            company = COMPANIES[ticker]["name"]
            growth = self.metrics[ticker].get("growth", {})

            self._add_subsection(company)

            if growth.get("quarters"):
                headers = ["Quarter", "Revenue YoY", "Net Income YoY", "EPS YoY"]
                rows = []
                for i, q in enumerate(growth["quarters"]):
                    rows.append([
                        q,
                        fmt_pct(growth["revenue_yoy"][i]) if i < len(growth["revenue_yoy"]) else "N/A",
                        fmt_pct(growth["net_income_yoy"][i]) if i < len(growth["net_income_yoy"]) else "N/A",
                        fmt_pct(growth["eps_yoy"][i]) if i < len(growth["eps_yoy"]) else "N/A",
                    ])
                self._add(tabulate(rows, headers=headers, tablefmt="simple"))
            else:
                self._add("  [Insufficient quarterly data for YoY comparison]")

    def generate_capital_allocation(self):
        """How management spends money - critical for activist thesis."""
        self._add_section("CAPITAL ALLOCATION ANALYSIS")
        self._add("(This is where activist investors find the most value creation opportunities)")

        headers = ["Metric", *[COMPANIES[t]["name"].split()[0] for t in self.metrics]]
        rows = []

        alloc_keys = [
            ("Free Cash Flow", "free_cash_flow", fmt_dollars),
            ("FCF Margin", "fcf_margin", fmt_pct),
            ("FCF Conversion", "fcf_conversion", lambda x: f"{x:.0f}%" if x else "N/A"),
            ("CapEx/Revenue", "capex_to_revenue", fmt_pct),
            ("Dividend Payout", "dividend_payout_ratio", lambda x: f"{x:.0f}%" if x else "N/A"),
            ("Buybacks", "share_buybacks", fmt_dollars),
            ("Acquisitions", "acquisition_spend", fmt_dollars),
            ("Total Payout Ratio", "total_payout_ratio", lambda x: f"{x:.0f}%" if x else "N/A"),
        ]

        for label, key, formatter in alloc_keys:
            row = [label]
            for ticker in self.metrics:
                val = self.metrics[ticker].get("capital_allocation", {}).get(key)
                row.append(formatter(val) if val is not None else "N/A")
            rows.append(row)

        self._add(tabulate(rows, headers=headers, tablefmt="simple"))

        self._add("")
        self._add("ACTIVIST LENS:")
        self._add("  Key questions for each company:")
        self._add("  1. Is FCF conversion >80%? (Below signals earnings quality issues)")
        self._add("  2. Are buybacks occurring at attractive valuations?")
        self._add("  3. Is acquisition spend generating adequate ROIC?")
        self._add("  4. Could a higher payout ratio be supported?")

    def generate_balance_sheet_analysis(self):
        """Leverage and balance sheet quality."""
        self._add_section("BALANCE SHEET & LEVERAGE ANALYSIS")

        headers = ["Metric", *[COMPANIES[t]["name"].split()[0] for t in self.metrics]]
        rows = []

        bs_keys = [
            ("Net Debt", "net_debt", fmt_dollars),
            ("Net Debt/EBITDA", "net_debt_to_ebitda", fmt_ratio),
            ("Debt/Equity", "debt_to_equity", fmt_ratio),
            ("Goodwill/Assets", "goodwill_to_assets", fmt_pct),
            ("Intangibles/Assets", "intangibles_to_assets", fmt_pct),
            ("Tangible Book Value", "tangible_book_value", fmt_dollars),
            ("Intangibles/Equity", "intangibles_to_equity", lambda x: f"{x:.0f}%" if x else "N/A"),
            ("DSO (days)", "days_sales_outstanding", lambda x: f"{x:.0f}" if x else "N/A"),
        ]

        for label, key, formatter in bs_keys:
            row = [label]
            for ticker in self.metrics:
                val = self.metrics[ticker].get("balance_sheet", {}).get(key)
                row.append(formatter(val) if val is not None else "N/A")
            rows.append(row)

        self._add(tabulate(rows, headers=headers, tablefmt="simple"))

    def generate_stock_performance(self):
        """Stock price performance comparison."""
        self._add_section("STOCK PERFORMANCE")

        headers = ["Metric", *[COMPANIES[t]["name"].split()[0] for t in self.metrics]]
        rows = []

        perf_keys = [
            ("Current Price", "current_price", lambda x: f"${x:.2f}" if x else "N/A"),
            ("1M Return", "return_1m", fmt_pct),
            ("3M Return", "return_3m", fmt_pct),
            ("6M Return", "return_6m", fmt_pct),
            ("1Y Return", "return_1y", fmt_pct),
            ("2Y Return", "return_2y", fmt_pct),
            ("52W High", "52w_high", lambda x: f"${x:.2f}" if x else "N/A"),
            ("52W Low", "52w_low", lambda x: f"${x:.2f}" if x else "N/A"),
            ("% From 52W High", "pct_from_52w_high", fmt_pct),
        ]

        for label, key, formatter in perf_keys:
            row = [label]
            for ticker in self.metrics:
                val = self.metrics[ticker].get("stock_performance", {}).get(key)
                row.append(formatter(val) if val is not None else "N/A")
            rows.append(row)

        self._add(tabulate(rows, headers=headers, tablefmt="simple"))

    def generate_red_flags(self):
        """The core activist section - what's wrong with these companies."""
        self._add_section("RED FLAGS & FORENSIC ANALYSIS")
        self._add("(Hindenburg-style deep dive into accounting and governance concerns)")

        for ticker in self.metrics:
            company = COMPANIES[ticker]["name"]
            flags = self.metrics[ticker].get("red_flags", [])

            self._add_subsection(f"{company} ({ticker})")

            if not flags:
                self._add("  No significant red flags detected.")
                continue

            # Sort by severity
            severity_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
            flags.sort(key=lambda x: severity_order.get(x["severity"], 3))

            for flag in flags:
                icon = severity_icon(flag["severity"])
                self._add(f"  {icon} {flag['flag']} ({flag['value']})")
                self._add(f"      {flag['detail']}")
                self._add("")

    def generate_activist_thesis(self):
        """Generate an activist investment thesis for each company."""
        self._add_section("ACTIVIST INVESTMENT THESIS")

        for ticker in self.metrics:
            company = COMPANIES[ticker]["name"]
            m = self.metrics[ticker]

            self._add_subsection(f"{company} ({ticker})")

            valuation = m.get("valuation", {})
            cap_alloc = m.get("capital_allocation", {})
            balance = m.get("balance_sheet", {})
            returns = m.get("returns", {})
            flags = m.get("red_flags", [])
            growth = m.get("growth", {})
            stock = m.get("stock_performance", {})

            # Strengths
            self._add("  STRENGTHS:")
            strengths = []
            roe = returns.get("roe")
            if roe and roe > 20:
                strengths.append(f"Strong ROE of {roe:.1f}%")
            fcf_margin = cap_alloc.get("fcf_margin")
            if fcf_margin and fcf_margin > 8:
                strengths.append(f"Healthy FCF margin of {fcf_margin:.1f}%")
            fcf_conv = cap_alloc.get("fcf_conversion")
            if fcf_conv and fcf_conv > 80:
                strengths.append(f"Strong cash conversion at {fcf_conv:.0f}%")
            ev_ebitda = valuation.get("enterpriseToEbitda")
            if ev_ebitda and ev_ebitda < 10:
                strengths.append(f"Reasonable valuation at {ev_ebitda:.1f}x EV/EBITDA")
            div_yield = valuation.get("dividendYield")
            if div_yield and div_yield > 0:
                dy_pct = div_yield * 100 if div_yield < 1 else div_yield
                if dy_pct > 3:
                    strengths.append(f"Attractive dividend yield of {dy_pct:.1f}%")

            if strengths:
                for s in strengths:
                    self._add(f"    + {s}")
            else:
                self._add("    [Insufficient data to assess strengths]")

            # Concerns
            self._add("  CONCERNS:")
            concerns = []
            high_flags = [f for f in flags if f["severity"] == "HIGH"]
            for f in high_flags:
                concerns.append(f"{f['flag']}: {f['value']}")
            gw = balance.get("goodwill_to_assets")
            if gw and gw > 30:
                concerns.append(f"Goodwill-heavy balance sheet ({gw:.0f}% of assets)")
            net_debt_ebitda = balance.get("net_debt_to_ebitda")
            if net_debt_ebitda and net_debt_ebitda > 3:
                concerns.append(f"Elevated leverage at {net_debt_ebitda:.1f}x Net Debt/EBITDA")

            if growth.get("revenue_yoy"):
                recent_rev = growth["revenue_yoy"][0] if growth["revenue_yoy"] else None
                if recent_rev is not None and recent_rev < 0:
                    concerns.append(f"Revenue declining ({recent_rev:+.1f}% YoY)")

            if concerns:
                for c in concerns:
                    self._add(f"    - {c}")
            else:
                self._add("    [No major concerns identified]")

            # Activist playbook
            self._add("  ACTIVIST PLAYBOOK:")
            playbook = []

            payout = cap_alloc.get("total_payout_ratio")
            if payout and payout < 60:
                playbook.append("Increase shareholder returns (higher buybacks/dividends)")
            if gw and gw > 40:
                playbook.append("Demand impairment testing review and acquisition discipline")
            acq = cap_alloc.get("acquisition_spend")
            if acq and acq > 500e6:
                playbook.append("Challenge acquisition strategy - push for organic growth focus")
            roe_val = returns.get("roe")
            if roe_val and roe_val < 15:
                playbook.append("Push for operational efficiency improvements")
            if net_debt_ebitda and net_debt_ebitda < 1.5:
                playbook.append("Consider leveraged recapitalization to return capital")

            # Industry-specific items
            playbook.append("Evaluate AI/automation investment vs legacy cost structure")
            playbook.append("Review subsidiary portfolio for potential spin-offs or divestitures")

            for p in playbook:
                self._add(f"    >> {p}")

    def generate_sec_filings_summary(self):
        """Summary of recent SEC filings."""
        self._add_section("SEC FILINGS OVERVIEW")

        for ticker in self.data:
            company = COMPANIES[ticker]["name"]
            filings = self.data[ticker].get("filings", [])

            self._add_subsection(f"{company} ({ticker})")

            if not filings:
                self._add("  [No SEC filings data - foreign-listed or no CIK]")
                continue

            headers = ["Form", "Filed Date", "Description"]
            rows = [[f["form"], f["date"], f["description"][:60]] for f in filings[:10]]
            self._add(tabulate(rows, headers=headers, tablefmt="simple"))

    def generate_industry_overview(self):
        """Big picture view of the agency holding group industry."""
        self._add_section("INDUSTRY OVERVIEW: ADVERTISING AGENCY HOLDING GROUPS")

        self._add("""
The Big 5 agency holding groups control the majority of global advertising
spend through networks of agencies spanning creative, media, PR, and digital.

KEY INDUSTRY DYNAMICS:
  1. STRUCTURAL HEADWINDS
     - In-housing: Major advertisers building internal capabilities
     - Consultancy threat: Accenture, Deloitte expanding into creative
     - AI disruption: Generative AI threatening traditional creative/media roles
     - Platform disintermediation: Google, Meta reducing agency relevance

  2. STRUCTURAL TAILWINDS
     - Digital transformation: Clients need help navigating complexity
     - Data & analytics: First-party data strategies require scale
     - Commerce media: Retail media networks creating new opportunities
     - Emerging markets: Growth in APAC, LatAm, Middle East

  3. M&A LANDSCAPE
     - Consolidation continues (e.g., Omnicom-IPG merger discussions)
     - Bolt-on acquisitions in data, technology, and commerce
     - Activist pressure on portfolio rationalization

  4. WHAT ACTIVISTS TARGET IN THIS SECTOR
     - Bloated holding company overhead vs subsidiary value
     - Acquisition integration failures (goodwill write-downs)
     - Slow organic growth despite premium multiples
     - Executive compensation disconnected from shareholder returns
     - Opportunity to unlock value through spin-offs/divestitures
""")

    def generate_source_citations(self):
        """Generate the full source citation appendix — the integrity layer."""
        self._add_section("SOURCE CITATIONS & DATA PROVENANCE")
        self._add("Every figure in this report can be traced back to its exact source.")
        self._add("Use these citations to independently verify any number.")
        self._add("")
        self._add("HOW TO VERIFY:")
        self._add("  - SEC EDGAR data: Search the accession number at")
        self._add("    https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany")
        self._add("  - XBRL tags: Look up at https://xbrl.us/xbrl-taxonomy/")
        self._add("  - Yahoo Finance: Check https://finance.yahoo.com/quote/{TICKER}/financials")

        for ticker in self.metrics:
            company = COMPANIES[ticker]["name"]
            tracker = self.metrics[ticker].get("_source_tracker")
            if not tracker:
                continue

            self._add_subsection(f"{company} ({ticker}) — {len(tracker.citations)} citations")

            # Group citations by type
            sec_cites = []
            yf_cites = []
            computed_cites = []

            for i, cite in enumerate(tracker.citations):
                ref_num = i + 1
                if cite.source == "SEC EDGAR":
                    sec_cites.append((ref_num, cite))
                elif cite.source == "Yahoo Finance":
                    yf_cites.append((ref_num, cite))
                elif cite.source == "Computed":
                    computed_cites.append((ref_num, cite))

            if sec_cites:
                self._add("")
                self._add("  SEC EDGAR XBRL (primary source — directly from company filings):")
                self._add("  " + "-" * 64)
                for ref, c in sec_cites:
                    self._add(f"    [{ref:3d}] {c.full()}")

            if yf_cites:
                self._add("")
                self._add("  Yahoo Finance (secondary source — aggregated market data):")
                self._add("  " + "-" * 64)
                for ref, c in yf_cites:
                    self._add(f"    [{ref:3d}] {c.full()}")

            if computed_cites:
                self._add("")
                self._add("  Computed Metrics (derived from above sources):")
                self._add("  " + "-" * 64)
                for ref, c in computed_cites:
                    self._add(f"    [{ref:3d}] {c.full()}")

    def generate_full_report(self) -> str:
        """Generate the complete activist investor report."""
        self.report_lines = []

        self._add("=" * 70)
        self._add("  ACTIVIST INVESTOR ANALYSIS: BIG 5 AGENCY HOLDING GROUPS")
        self._add("  Hindenburg / Pershing Square Style Deep Dive")
        self._add(f"  Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
        self._add("=" * 70)

        self.generate_executive_summary()
        self.generate_industry_overview()
        self.generate_comparative_valuation()
        self.generate_margin_analysis()
        self.generate_growth_analysis()
        self.generate_capital_allocation()
        self.generate_balance_sheet_analysis()
        self.generate_stock_performance()
        self.generate_red_flags()
        self.generate_sec_filings_summary()
        self.generate_activist_thesis()
        self.generate_source_citations()

        self._add("")
        self._add("=" * 70)
        self._add("  END OF REPORT")
        self._add("=" * 70)
        self._add("")
        self._add("DISCLAIMER: This report is for educational and research purposes only.")
        self._add("It does not constitute investment advice. All data is sourced from")
        self._add("public filings (SEC EDGAR) and market data providers (Yahoo Finance).")
        self._add("Verify all figures independently before making investment decisions.")

        return "\n".join(self.report_lines)

    def save_report(self, output_dir: str = "output"):
        """Save report to files."""
        os.makedirs(output_dir, exist_ok=True)

        report_text = self.generate_full_report()

        # Save as text
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        txt_path = os.path.join(output_dir, f"activist_report_{timestamp}.txt")
        with open(txt_path, "w") as f:
            f.write(report_text)
        print(f"\nReport saved to: {txt_path}")

        return txt_path, report_text
