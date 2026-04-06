"""
Source Citation Tracker.
Every financial figure gets traced back to its exact origin:
  - SEC EDGAR: XBRL tag, form type, filing date, accession number
  - Yahoo Finance: statement type, row label, column date
  - Computed: formula + input citations

This is the integrity layer. If a number looks wrong, you can trace it
back to the exact filing or API response that produced it.
"""

from dataclasses import dataclass, field
from datetime import datetime


@dataclass
class Citation:
    """A single source citation for a financial data point."""
    metric: str                # Human name: "revenue", "net_income", etc.
    value: float               # The actual value
    source: str                # "SEC EDGAR" or "Yahoo Finance"
    detail: str                # Specific source detail
    ticker: str = ""           # Company ticker
    accessed: str = ""         # When the data was fetched

    def short(self) -> str:
        """Short inline citation like [SEC:10-K:2025-02-20]."""
        return f"[{self.source}: {self.detail}]"

    def full(self) -> str:
        """Full citation for the appendix."""
        return (f"{self.metric} = {self.value:,.2f} | "
                f"Source: {self.source} | {self.detail} | "
                f"Ticker: {self.ticker} | Accessed: {self.accessed}")


@dataclass
class SECCitation(Citation):
    """Citation for SEC EDGAR XBRL data."""
    xbrl_tag: str = ""         # e.g., "us-gaap:Revenues"
    form_type: str = ""        # e.g., "10-K", "10-Q"
    filing_date: str = ""      # When filed with SEC
    period_end: str = ""       # Period end date
    accession: str = ""        # SEC accession number
    unit: str = ""             # USD, shares, etc.

    def short(self) -> str:
        return f"[SEC EDGAR | {self.xbrl_tag} | {self.form_type} filed {self.filing_date}]"

    def full(self) -> str:
        acc_url = ""
        if self.accession:
            acc_clean = self.accession.replace("-", "")
            acc_url = (f" | Filing URL: https://www.sec.gov/Archives/edgar/data/"
                       f"{self.ticker}/{acc_clean}/{self.accession}-index.htm")
        return (f"{self.metric} = {self.value:,.2f} {self.unit} | "
                f"XBRL Tag: {self.xbrl_tag} | "
                f"Form: {self.form_type} | Filed: {self.filing_date} | "
                f"Period End: {self.period_end} | "
                f"Accession: {self.accession}"
                f"{acc_url} | "
                f"Accessed: {self.accessed}")


@dataclass
class YFinanceCitation(Citation):
    """Citation for Yahoo Finance data."""
    statement: str = ""        # "quarterly_income_stmt", "annual_balance_sheet", etc.
    row_label: str = ""        # DataFrame row label used
    column_date: str = ""      # DataFrame column (period date)

    def short(self) -> str:
        return f"[Yahoo Finance | {self.statement} | {self.row_label} | {self.column_date}]"

    def full(self) -> str:
        return (f"{self.metric} = {self.value:,.2f} | "
                f"Source: Yahoo Finance ({self.ticker}) | "
                f"Statement: {self.statement} | "
                f"Row: {self.row_label} | "
                f"Period: {self.column_date} | "
                f"Accessed: {self.accessed}")


@dataclass
class ComputedCitation(Citation):
    """Citation for a derived/computed metric."""
    formula: str = ""          # e.g., "net_income / equity * 100"
    inputs: list = field(default_factory=list)  # List of input Citations

    def short(self) -> str:
        return f"[Computed: {self.formula}]"

    def full(self) -> str:
        input_refs = "; ".join(
            f"{c.metric}={c.value:,.2f} from {c.source}" for c in self.inputs
        )
        return (f"{self.metric} = {self.value:,.2f} | "
                f"Formula: {self.formula} | "
                f"Inputs: [{input_refs}] | "
                f"Accessed: {self.accessed}")


class SourceTracker:
    """
    Accumulates all citations for a company analysis.
    Provides numbered references for the report.
    """

    def __init__(self, ticker: str):
        self.ticker = ticker
        self.citations: list[Citation] = []
        self._ref_counter = 0

    def add(self, citation: Citation) -> int:
        """Add a citation and return its reference number."""
        self._ref_counter += 1
        citation.ticker = citation.ticker or self.ticker
        citation.accessed = citation.accessed or datetime.now().strftime("%Y-%m-%d %H:%M")
        self.citations.append(citation)
        return self._ref_counter

    def add_sec(self, metric: str, value: float, xbrl_tag: str,
                form_type: str, filing_date: str, period_end: str,
                accession: str = "", unit: str = "USD") -> int:
        """Convenience method to add an SEC EDGAR citation."""
        return self.add(SECCitation(
            metric=metric, value=value, source="SEC EDGAR",
            detail=f"{xbrl_tag} | {form_type} | {filing_date}",
            xbrl_tag=xbrl_tag, form_type=form_type,
            filing_date=filing_date, period_end=period_end,
            accession=accession, unit=unit,
        ))

    def add_yfinance(self, metric: str, value: float, statement: str,
                     row_label: str, column_date: str) -> int:
        """Convenience method to add a Yahoo Finance citation."""
        return self.add(YFinanceCitation(
            metric=metric, value=value, source="Yahoo Finance",
            detail=f"{statement} | {row_label} | {column_date}",
            statement=statement, row_label=row_label,
            column_date=column_date,
        ))

    def add_computed(self, metric: str, value: float, formula: str,
                     inputs: list[Citation] = None) -> int:
        """Convenience method to add a computed metric citation."""
        return self.add(ComputedCitation(
            metric=metric, value=value, source="Computed",
            detail=formula, formula=formula,
            inputs=inputs or [],
        ))

    def get_all(self) -> list[tuple[int, Citation]]:
        """Return all citations with their reference numbers."""
        return [(i + 1, c) for i, c in enumerate(self.citations)]

    def format_appendix(self) -> str:
        """Generate the full citation appendix text."""
        lines = []
        lines.append("SOURCE CITATIONS")
        lines.append("=" * 70)
        lines.append(f"Company: {self.ticker}")
        lines.append(f"Total citations: {len(self.citations)}")
        lines.append("")

        # Group by source type
        sec_cites = [(i+1, c) for i, c in enumerate(self.citations)
                     if isinstance(c, SECCitation)]
        yf_cites = [(i+1, c) for i, c in enumerate(self.citations)
                    if isinstance(c, YFinanceCitation)]
        comp_cites = [(i+1, c) for i, c in enumerate(self.citations)
                      if isinstance(c, ComputedCitation)]

        if sec_cites:
            lines.append("  SEC EDGAR XBRL Data:")
            lines.append("  " + "-" * 60)
            for ref, c in sec_cites:
                lines.append(f"  [{ref}] {c.full()}")
            lines.append("")

        if yf_cites:
            lines.append("  Yahoo Finance Data:")
            lines.append("  " + "-" * 60)
            for ref, c in yf_cites:
                lines.append(f"  [{ref}] {c.full()}")
            lines.append("")

        if comp_cites:
            lines.append("  Computed Metrics:")
            lines.append("  " + "-" * 60)
            for ref, c in comp_cites:
                lines.append(f"  [{ref}] {c.full()}")
            lines.append("")

        return "\n".join(lines)
