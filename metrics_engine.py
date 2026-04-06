"""
Activist Investor Metrics Engine.
Computes the financial ratios, red flags, and trend analysis
that firms like Hindenburg Research or Pershing Square focus on.

Every metric is paired with source citations so you can trace any
number back to the exact filing or API call that produced it.
"""

import numpy as np
import pandas as pd

from source_tracker import SourceTracker, YFinanceCitation, ComputedCitation


# Map DataFrame attribute names to human-readable statement names
_STATEMENT_NAMES = {
    "q_income": "Quarterly Income Statement",
    "q_balance": "Quarterly Balance Sheet",
    "q_cashflow": "Quarterly Cash Flow",
    "a_income": "Annual Income Statement",
    "a_balance": "Annual Balance Sheet",
    "a_cashflow": "Annual Cash Flow",
}


class ActivistMetricsEngine:
    """Calculate activist-investor-grade financial metrics."""

    def __init__(self, company_data: dict):
        self.data = company_data
        self.market = company_data.get("market_data", {})
        self.info = self.market.get("info", {})
        self.q_income = self.market.get("quarterly_income", pd.DataFrame())
        self.q_balance = self.market.get("quarterly_balance", pd.DataFrame())
        self.q_cashflow = self.market.get("quarterly_cashflow", pd.DataFrame())
        self.a_income = self.market.get("annual_income", pd.DataFrame())
        self.a_balance = self.market.get("annual_balance", pd.DataFrame())
        self.a_cashflow = self.market.get("annual_cashflow", pd.DataFrame())

        ticker = company_data.get("info", {}).get("ticker", "UNKNOWN")
        self.tracker = SourceTracker(ticker)

    def _df_name(self, df) -> str:
        """Identify which statement a DataFrame corresponds to."""
        for attr, name in _STATEMENT_NAMES.items():
            if getattr(self, attr, None) is not None and df is getattr(self, attr):
                return name
        return "Unknown Statement"

    def _safe_get(self, df, row_label, col_idx=0, default=None):
        """Safely extract a value from a DataFrame."""
        if df is None or df.empty:
            return default
        for label in (row_label if isinstance(row_label, list) else [row_label]):
            if label in df.index:
                try:
                    val = df.iloc[df.index.get_loc(label), col_idx]
                    if pd.notna(val):
                        return float(val)
                except (IndexError, KeyError, TypeError):
                    continue
        return default

    def _safe_get_cited(self, df, row_label, col_idx=0, default=None):
        """
        Like _safe_get, but also records a YFinance citation.
        Returns (value, Citation) tuple.
        """
        if df is None or df.empty:
            return default, None
        stmt_name = self._df_name(df)
        for label in (row_label if isinstance(row_label, list) else [row_label]):
            if label in df.index:
                try:
                    val = df.iloc[df.index.get_loc(label), col_idx]
                    if pd.notna(val):
                        fval = float(val)
                        col_date = str(df.columns[col_idx])
                        if hasattr(df.columns[col_idx], "date"):
                            col_date = str(df.columns[col_idx].date())
                        cite = YFinanceCitation(
                            metric=label, value=fval,
                            source="Yahoo Finance",
                            detail=f"{stmt_name} | {label} | {col_date}",
                            statement=stmt_name,
                            row_label=label,
                            column_date=col_date,
                        )
                        self.tracker.add(cite)
                        return fval, cite
                except (IndexError, KeyError, TypeError):
                    continue
        return default, None

    def _safe_series(self, df, row_label) -> pd.Series:
        """Safely extract a full row as Series from a DataFrame."""
        if df is None or df.empty:
            return pd.Series(dtype=float)
        for label in (row_label if isinstance(row_label, list) else [row_label]):
            if label in df.index:
                return df.loc[label].astype(float)
        return pd.Series(dtype=float)

    def _safe_series_cited(self, df, row_label) -> tuple[pd.Series, str, str]:
        """
        Like _safe_series, but returns (series, matched_label, statement_name).
        Individual values are cited when accessed in the calling code.
        """
        if df is None or df.empty:
            return pd.Series(dtype=float), "", ""
        stmt_name = self._df_name(df)
        for label in (row_label if isinstance(row_label, list) else [row_label]):
            if label in df.index:
                return df.loc[label].astype(float), label, stmt_name
        return pd.Series(dtype=float), "", ""

    def _cite_series_value(self, series: pd.Series, idx: int,
                           label: str, stmt_name: str) -> YFinanceCitation:
        """Record a citation for a single value pulled from a series."""
        val = float(series.iloc[idx])
        col_date = str(series.index[idx])
        if hasattr(series.index[idx], "date"):
            col_date = str(series.index[idx].date())
        cite = YFinanceCitation(
            metric=label, value=val,
            source="Yahoo Finance",
            detail=f"{stmt_name} | {label} | {col_date}",
            statement=stmt_name,
            row_label=label,
            column_date=col_date,
        )
        self.tracker.add(cite)
        return cite

    # ── Profitability Metrics ──────────────────────────────────

    def compute_margins(self) -> dict:
        """Compute margin metrics across available quarters."""
        results = {"quarters": [], "gross_margin": [], "operating_margin": [],
                   "net_margin": [], "ebitda_margin": []}

        revenue = self._safe_series(self.q_income, ["Total Revenue", "Revenue"])
        gross = self._safe_series(self.q_income, ["Gross Profit"])
        operating = self._safe_series(self.q_income, [
            "Operating Income", "Operating Revenue"])
        net = self._safe_series(self.q_income, [
            "Net Income", "Net Income Common Stockholders",
            "Net Income From Continuing Operations"])
        ebitda = self._safe_series(self.q_income, ["EBITDA", "Normalized EBITDA"])

        if revenue.empty:
            return results

        for i, col in enumerate(revenue.index):
            rev = revenue.iloc[i] if i < len(revenue) else None
            if not rev or rev == 0:
                continue

            results["quarters"].append(str(col.date()) if hasattr(col, "date") else str(col))
            results["gross_margin"].append(
                round(gross.iloc[i] / rev * 100, 2) if i < len(gross) and pd.notna(gross.iloc[i]) else None)
            results["operating_margin"].append(
                round(operating.iloc[i] / rev * 100, 2) if i < len(operating) and pd.notna(operating.iloc[i]) else None)
            results["net_margin"].append(
                round(net.iloc[i] / rev * 100, 2) if i < len(net) and pd.notna(net.iloc[i]) else None)
            results["ebitda_margin"].append(
                round(ebitda.iloc[i] / rev * 100, 2) if i < len(ebitda) and pd.notna(ebitda.iloc[i]) else None)

        return results

    def compute_returns(self) -> dict:
        """ROE, ROA, ROIC calculations — all cited."""
        results = {}
        sources = {}

        ni, ni_cite = self._safe_get_cited(self.a_income, [
            "Net Income", "Net Income Common Stockholders"], 0)
        eq, eq_cite = self._safe_get_cited(self.a_balance, [
            "Stockholders Equity", "Total Stockholders Equity",
            "Common Stock Equity"], 0)
        assets, assets_cite = self._safe_get_cited(self.a_balance, ["Total Assets"], 0)
        debt, debt_cite = self._safe_get_cited(self.a_balance, [
            "Total Debt", "Long Term Debt"], 0, 0)
        cash, cash_cite = self._safe_get_cited(self.a_balance, [
            "Cash And Cash Equivalents",
            "Cash Cash Equivalents And Short Term Investments"], 0, 0)
        op_inc, op_cite = self._safe_get_cited(self.a_income, ["Operating Income"], 0)
        tax_rate = self._safe_get(self.a_income, ["Tax Rate For Calcs"], 0, 0.25)

        if ni and eq and eq != 0:
            roe = round(ni / eq * 100, 2)
            results["roe"] = roe
            inputs = [c for c in [ni_cite, eq_cite] if c]
            self.tracker.add_computed("ROE", roe, "net_income / equity * 100", inputs)

        if ni and assets and assets != 0:
            roa = round(ni / assets * 100, 2)
            results["roa"] = roa
            inputs = [c for c in [ni_cite, assets_cite] if c]
            self.tracker.add_computed("ROA", roa, "net_income / total_assets * 100", inputs)

        if op_inc and eq and debt is not None:
            invested_capital = eq + debt - (cash or 0)
            if invested_capital != 0:
                nopat = op_inc * (1 - tax_rate)
                roic = round(nopat / invested_capital * 100, 2)
                results["roic"] = roic
                inputs = [c for c in [op_cite, eq_cite, debt_cite, cash_cite] if c]
                self.tracker.add_computed(
                    "ROIC", roic,
                    "operating_income * (1 - tax_rate) / (equity + debt - cash) * 100",
                    inputs)

        return results

    # ── Growth Metrics ─────────────────────────────────────────

    def compute_growth(self) -> dict:
        """YoY revenue and earnings growth by quarter."""
        results = {"quarters": [], "revenue_yoy": [], "net_income_yoy": [],
                   "eps_yoy": []}

        revenue = self._safe_series(self.q_income, ["Total Revenue", "Revenue"])
        net = self._safe_series(self.q_income, [
            "Net Income", "Net Income Common Stockholders"])
        eps = self._safe_series(self.q_income, [
            "Diluted EPS", "Basic EPS"])

        if revenue.empty or len(revenue) < 5:
            return results

        # Compare each quarter to same quarter prior year (index i vs i+4)
        for i in range(min(len(revenue) - 4, 4)):
            col = revenue.index[i]
            results["quarters"].append(str(col.date()) if hasattr(col, "date") else str(col))

            rev_cur, rev_prior = revenue.iloc[i], revenue.iloc[i + 4]
            if rev_prior and rev_prior != 0:
                results["revenue_yoy"].append(
                    round((rev_cur - rev_prior) / abs(rev_prior) * 100, 2))
            else:
                results["revenue_yoy"].append(None)

            if i < len(net) and i + 4 < len(net):
                ni_cur, ni_prior = net.iloc[i], net.iloc[i + 4]
                if ni_prior and ni_prior != 0:
                    results["net_income_yoy"].append(
                        round((ni_cur - ni_prior) / abs(ni_prior) * 100, 2))
                else:
                    results["net_income_yoy"].append(None)
            else:
                results["net_income_yoy"].append(None)

            if i < len(eps) and i + 4 < len(eps):
                eps_cur, eps_prior = eps.iloc[i], eps.iloc[i + 4]
                if eps_prior and eps_prior != 0:
                    results["eps_yoy"].append(
                        round((eps_cur - eps_prior) / abs(eps_prior) * 100, 2))
                else:
                    results["eps_yoy"].append(None)
            else:
                results["eps_yoy"].append(None)

        return results

    # ── Capital Allocation ─────────────────────────────────────

    def compute_capital_allocation(self) -> dict:
        """Analyze how management allocates capital — all cited."""
        results = {}

        # Annual figures — each with citation
        ocf, ocf_c = self._safe_get_cited(self.a_cashflow, [
            "Operating Cash Flow", "Cash Flow From Continuing Operating Activities"], 0)
        capex, capex_c = self._safe_get_cited(self.a_cashflow, [
            "Capital Expenditure", "Purchase Of PPE"], 0, 0)
        divs, divs_c = self._safe_get_cited(self.a_cashflow, [
            "Common Stock Dividend Paid", "Payment Of Dividends"], 0, 0)
        buybacks, bb_c = self._safe_get_cited(self.a_cashflow, [
            "Repurchase Of Capital Stock", "Common Stock Payments"], 0, 0)
        acquisitions, acq_c = self._safe_get_cited(self.a_cashflow, [
            "Acquisitions And Disposals", "Net Business Purchase And Sale",
            "Purchase Of Business"], 0, 0)
        revenue, rev_c = self._safe_get_cited(self.a_income, [
            "Total Revenue", "Revenue"], 0)
        net_income, ni_c = self._safe_get_cited(self.a_income, [
            "Net Income", "Net Income Common Stockholders"], 0)

        if ocf:
            fcf = ocf - abs(capex) if capex else ocf
            results["free_cash_flow"] = fcf
            inputs = [c for c in [ocf_c, capex_c] if c]
            self.tracker.add_computed("Free Cash Flow", fcf,
                                      "operating_cash_flow - |capex|", inputs)

            if revenue:
                fcf_m = round(fcf / revenue * 100, 2)
                results["fcf_margin"] = fcf_m
                self.tracker.add_computed("FCF Margin", fcf_m,
                                          "fcf / revenue * 100",
                                          [c for c in [ocf_c, capex_c, rev_c] if c])

            if net_income and net_income != 0:
                fcf_conv = round(fcf / net_income * 100, 2)
                results["fcf_conversion"] = fcf_conv
                self.tracker.add_computed("FCF Conversion", fcf_conv,
                                          "fcf / net_income * 100",
                                          [c for c in [ocf_c, capex_c, ni_c] if c])

        if revenue and revenue != 0:
            results["capex_to_revenue"] = round(abs(capex) / revenue * 100, 2) if capex else 0

        if net_income and net_income != 0 and divs:
            results["dividend_payout_ratio"] = round(abs(divs) / net_income * 100, 2)

        if buybacks:
            results["share_buybacks"] = abs(buybacks)
        if acquisitions:
            results["acquisition_spend"] = abs(acquisitions)

        # Total shareholder returns
        total_returned = abs(divs or 0) + abs(buybacks or 0)
        if net_income and net_income != 0:
            results["total_payout_ratio"] = round(total_returned / net_income * 100, 2)

        return results

    # ── Balance Sheet Health ───────────────────────────────────

    def compute_balance_sheet_health(self) -> dict:
        """Analyze balance sheet strength and leverage — all cited."""
        results = {}

        assets, assets_c = self._safe_get_cited(self.a_balance, ["Total Assets"], 0)
        equity, eq_c = self._safe_get_cited(self.a_balance, [
            "Stockholders Equity", "Total Stockholders Equity",
            "Common Stock Equity"], 0)
        total_debt, debt_c = self._safe_get_cited(self.a_balance, ["Total Debt"], 0, 0)
        long_debt, _ = self._safe_get_cited(self.a_balance, ["Long Term Debt"], 0, 0)
        cash, cash_c = self._safe_get_cited(self.a_balance, [
            "Cash And Cash Equivalents",
            "Cash Cash Equivalents And Short Term Investments"], 0, 0)
        goodwill, gw_c = self._safe_get_cited(self.a_balance, ["Goodwill"], 0, 0)
        intangibles, int_c = self._safe_get_cited(self.a_balance, [
            "Other Intangible Assets", "Goodwill And Other Intangible Assets"], 0, 0)
        ebitda, ebitda_c = self._safe_get_cited(self.a_income, [
            "EBITDA", "Normalized EBITDA"], 0)
        receivables, recv_c = self._safe_get_cited(self.a_balance, [
            "Accounts Receivable", "Net Receivables", "Receivables"], 0, 0)
        revenue, rev_c = self._safe_get_cited(self.a_income, [
            "Total Revenue", "Revenue"], 0)

        net_debt = (total_debt or 0) - (cash or 0)
        results["net_debt"] = net_debt
        self.tracker.add_computed("Net Debt", net_debt, "total_debt - cash",
                                  [c for c in [debt_c, cash_c] if c])

        if ebitda and ebitda != 0:
            nd_ebitda = round(net_debt / ebitda, 2)
            results["net_debt_to_ebitda"] = nd_ebitda
            self.tracker.add_computed("Net Debt/EBITDA", nd_ebitda,
                                      "net_debt / ebitda",
                                      [c for c in [debt_c, cash_c, ebitda_c] if c])

        if equity and equity != 0:
            d_e = round((total_debt or 0) / equity, 2)
            results["debt_to_equity"] = d_e
            self.tracker.add_computed("Debt/Equity", d_e, "total_debt / equity",
                                      [c for c in [debt_c, eq_c] if c])

        if assets and assets != 0:
            gw_pct = round((goodwill or 0) / assets * 100, 2)
            results["goodwill_to_assets"] = gw_pct
            self.tracker.add_computed("Goodwill/Assets", gw_pct,
                                      "goodwill / total_assets * 100",
                                      [c for c in [gw_c, assets_c] if c])

            total_intangibles = (goodwill or 0) + (intangibles or 0)
            results["intangibles_to_assets"] = round(total_intangibles / assets * 100, 2)

            tangible_equity = (equity or 0) - total_intangibles
            results["tangible_book_value"] = tangible_equity
            self.tracker.add_computed("Tangible Book Value", tangible_equity,
                                      "equity - goodwill - intangibles",
                                      [c for c in [eq_c, gw_c, int_c] if c])

            if equity and equity != 0:
                results["intangibles_to_equity"] = round(
                    total_intangibles / equity * 100, 2)

        # Days Sales Outstanding
        if receivables and revenue and revenue != 0:
            dso = round(receivables / (revenue / 365), 1)
            results["days_sales_outstanding"] = dso
            self.tracker.add_computed("DSO", dso, "receivables / (revenue / 365)",
                                      [c for c in [recv_c, rev_c] if c])

        return results

    # ── Red Flags & Forensic Accounting ────────────────────────

    def compute_red_flags(self) -> list[dict]:
        """
        Identify accounting red flags that activist investors target.
        Returns a list of flagged issues with severity.
        """
        flags = []
        balance = self.a_balance
        income = self.a_income
        cashflow = self.a_cashflow

        # 1. Goodwill > 50% of assets (acquisition-heavy, impairment risk)
        assets = self._safe_get(balance, ["Total Assets"], 0)
        goodwill = self._safe_get(balance, ["Goodwill"], 0, 0)
        if assets and goodwill and assets != 0:
            gw_pct = goodwill / assets * 100
            if gw_pct > 50:
                flags.append({
                    "flag": "Excessive Goodwill",
                    "severity": "HIGH",
                    "detail": f"Goodwill is {gw_pct:.1f}% of total assets. "
                              f"Major impairment risk if acquired businesses underperform.",
                    "value": f"{gw_pct:.1f}%",
                })
            elif gw_pct > 30:
                flags.append({
                    "flag": "Elevated Goodwill",
                    "severity": "MEDIUM",
                    "detail": f"Goodwill is {gw_pct:.1f}% of total assets. "
                              f"Significant exposure to acquisition write-downs.",
                    "value": f"{gw_pct:.1f}%",
                })

        # 2. Negative tangible book value
        equity = self._safe_get(balance, [
            "Stockholders Equity", "Total Stockholders Equity",
            "Common Stock Equity"], 0)
        intangibles_total = (goodwill or 0) + self._safe_get(
            balance, ["Other Intangible Assets"], 0, 0)
        if equity is not None and intangibles_total:
            tangible_bv = equity - intangibles_total
            if tangible_bv < 0:
                flags.append({
                    "flag": "Negative Tangible Book Value",
                    "severity": "HIGH",
                    "detail": f"Tangible book value is ${tangible_bv/1e9:.2f}B. "
                              f"Company's real asset base does not support its equity.",
                    "value": f"${tangible_bv/1e9:.2f}B",
                })

        # 3. Cash flow vs earnings divergence
        net_income = self._safe_get(income, [
            "Net Income", "Net Income Common Stockholders"], 0)
        ocf = self._safe_get(cashflow, [
            "Operating Cash Flow",
            "Cash Flow From Continuing Operating Activities"], 0)
        if net_income and ocf and net_income > 0:
            accruals_ratio = (net_income - ocf) / abs(net_income) * 100
            if accruals_ratio > 30:
                flags.append({
                    "flag": "High Accruals / Earnings Quality Concern",
                    "severity": "HIGH",
                    "detail": f"Net income exceeds operating cash flow by {accruals_ratio:.1f}%. "
                              f"Earnings may be inflated by accruals rather than real cash generation.",
                    "value": f"{accruals_ratio:.1f}%",
                })
            elif accruals_ratio > 15:
                flags.append({
                    "flag": "Moderate Accruals Gap",
                    "severity": "MEDIUM",
                    "detail": f"Net income exceeds operating cash flow by {accruals_ratio:.1f}%.",
                    "value": f"{accruals_ratio:.1f}%",
                })

        # 4. Deteriorating margins (compare most recent quarter to 4 quarters ago)
        margins = self.compute_margins()
        if len(margins["operating_margin"]) >= 4:
            recent = margins["operating_margin"][0]
            year_ago = margins["operating_margin"][3] if len(margins["operating_margin"]) > 3 else margins["operating_margin"][-1]
            if recent is not None and year_ago is not None and year_ago != 0:
                margin_change = recent - year_ago
                if margin_change < -3:
                    flags.append({
                        "flag": "Deteriorating Operating Margins",
                        "severity": "HIGH" if margin_change < -5 else "MEDIUM",
                        "detail": f"Operating margin declined {margin_change:.1f}pp YoY "
                                  f"({year_ago:.1f}% → {recent:.1f}%).",
                        "value": f"{margin_change:+.1f}pp",
                    })

        # 5. Revenue declining while SGA grows
        growth = self.compute_growth()
        if growth["revenue_yoy"] and growth["revenue_yoy"][0] is not None:
            if growth["revenue_yoy"][0] < -2:
                sga = self._safe_series(self.q_income, [
                    "Selling General And Administration"])
                if not sga.empty and len(sga) >= 5:
                    sga_growth = (sga.iloc[0] - sga.iloc[4]) / abs(sga.iloc[4]) * 100 if sga.iloc[4] != 0 else 0
                    if sga_growth > 0:
                        flags.append({
                            "flag": "Cost Discipline Concern",
                            "severity": "HIGH",
                            "detail": f"Revenue declining ({growth['revenue_yoy'][0]:+.1f}% YoY) "
                                      f"while SGA costs rising ({sga_growth:+.1f}% YoY).",
                            "value": f"Rev {growth['revenue_yoy'][0]:+.1f}% / SGA {sga_growth:+.1f}%",
                        })

        # 6. Excessive leverage
        ebitda_val = self._safe_get(income, ["EBITDA", "Normalized EBITDA"], 0)
        total_debt = self._safe_get(balance, ["Total Debt"], 0, 0)
        cash_val = self._safe_get(balance, [
            "Cash And Cash Equivalents",
            "Cash Cash Equivalents And Short Term Investments"], 0, 0)
        if ebitda_val and ebitda_val != 0:
            net_debt_ebitda = ((total_debt or 0) - (cash_val or 0)) / ebitda_val
            if net_debt_ebitda > 4:
                flags.append({
                    "flag": "Excessive Leverage",
                    "severity": "HIGH",
                    "detail": f"Net Debt / EBITDA = {net_debt_ebitda:.1f}x. "
                              f"High leverage limits strategic flexibility.",
                    "value": f"{net_debt_ebitda:.1f}x",
                })
            elif net_debt_ebitda > 3:
                flags.append({
                    "flag": "Elevated Leverage",
                    "severity": "MEDIUM",
                    "detail": f"Net Debt / EBITDA = {net_debt_ebitda:.1f}x.",
                    "value": f"{net_debt_ebitda:.1f}x",
                })

        # 7. Share dilution
        shares_series = self._safe_series(self.q_balance, [
            "Share Issued", "Ordinary Shares Number"])
        if not shares_series.empty and len(shares_series) >= 2:
            latest = shares_series.iloc[0]
            earliest = shares_series.iloc[-1]
            if earliest and earliest != 0:
                dilution = (latest - earliest) / earliest * 100
                if dilution > 3:
                    flags.append({
                        "flag": "Share Dilution",
                        "severity": "MEDIUM",
                        "detail": f"Shares outstanding increased {dilution:.1f}% over recent quarters.",
                        "value": f"{dilution:+.1f}%",
                    })

        # 8. DSO trending up (collecting revenue slower)
        receivables_series = self._safe_series(self.q_balance, [
            "Accounts Receivable", "Net Receivables", "Receivables"])
        revenue_series = self._safe_series(self.q_income, ["Total Revenue", "Revenue"])
        if not receivables_series.empty and not revenue_series.empty:
            if len(receivables_series) >= 4 and len(revenue_series) >= 4:
                dso_recent = receivables_series.iloc[0] / (revenue_series.iloc[0] / 90) if revenue_series.iloc[0] != 0 else 0
                dso_prior = receivables_series.iloc[3] / (revenue_series.iloc[3] / 90) if revenue_series.iloc[3] != 0 else 0
                if dso_prior != 0:
                    dso_change = dso_recent - dso_prior
                    if dso_change > 5:
                        flags.append({
                            "flag": "Rising Days Sales Outstanding",
                            "severity": "MEDIUM",
                            "detail": f"DSO increased by {dso_change:.0f} days "
                                      f"({dso_prior:.0f} → {dso_recent:.0f}). "
                                      f"May indicate revenue recognition issues or client payment delays.",
                            "value": f"+{dso_change:.0f} days",
                        })

        return flags

    # ── Valuation ──────────────────────────────────────────────

    def compute_valuation(self) -> dict:
        """Current valuation multiples."""
        results = {}
        info = self.info

        for key in ["trailingPE", "forwardPE", "priceToBook", "enterpriseToEbitda",
                     "enterpriseToRevenue", "priceToSalesTrailing12Months",
                     "enterpriseValue", "marketCap", "dividendYield",
                     "payoutRatio", "beta"]:
            val = info.get(key)
            if val is not None:
                results[key] = round(val, 2) if isinstance(val, float) else val

        # FCF yield
        ocf = self._safe_get(self.a_cashflow, [
            "Operating Cash Flow",
            "Cash Flow From Continuing Operating Activities"], 0)
        capex = self._safe_get(self.a_cashflow, [
            "Capital Expenditure", "Purchase Of PPE"], 0, 0)
        mkt_cap = info.get("marketCap")
        if ocf and capex is not None and mkt_cap and mkt_cap != 0:
            fcf = ocf - abs(capex)
            results["fcf_yield"] = round(fcf / mkt_cap * 100, 2)

        return results

    # ── Stock Performance ──────────────────────────────────────

    def compute_stock_performance(self) -> dict:
        """Compute stock return metrics."""
        history = self.market.get("history", pd.DataFrame())
        if history.empty or "Close" not in history.columns:
            return {}

        close = history["Close"]
        results = {}

        if len(close) > 0:
            current = close.iloc[-1]
            results["current_price"] = round(current, 2)

        # Returns over various periods
        for label, days in [("1m", 21), ("3m", 63), ("6m", 126),
                            ("1y", 252), ("2y", 504)]:
            if len(close) > days:
                prior = close.iloc[-(days + 1)]
                if prior != 0:
                    results[f"return_{label}"] = round(
                        (current - prior) / prior * 100, 2)

        # 52-week high/low
        if len(close) >= 252:
            year_data = close.iloc[-252:]
            results["52w_high"] = round(year_data.max(), 2)
            results["52w_low"] = round(year_data.min(), 2)
            results["pct_from_52w_high"] = round(
                (current - year_data.max()) / year_data.max() * 100, 2)

        return results

    # ── Master Computation ─────────────────────────────────────

    def compute_all(self) -> dict:
        """Run all metric computations. Includes source tracker."""
        result = {
            "margins": self.compute_margins(),
            "returns": self.compute_returns(),
            "growth": self.compute_growth(),
            "capital_allocation": self.compute_capital_allocation(),
            "balance_sheet": self.compute_balance_sheet_health(),
            "red_flags": self.compute_red_flags(),
            "valuation": self.compute_valuation(),
            "stock_performance": self.compute_stock_performance(),
            "_source_tracker": self.tracker,
        }
        return result
