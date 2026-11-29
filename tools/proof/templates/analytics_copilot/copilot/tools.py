"""The copilot's tools: read-only access to the analytics database, plus metric definitions.

Every tool returns plain JSON-able data. run_sql refuses anything but a single SELECT (or WITH … SELECT)
and caps rows, so an LLM can't change or dump the database.
"""
from __future__ import annotations

import re
import sqlite3
from pathlib import Path

DB = Path(__file__).resolve().parents[1] / "data" / "retail_media.db"
MAX_ROWS = 200
METRICS = {
    "roas": "return on ad spend = SUM(attributed_sales) / SUM(spend)",
    "ctr": "click-through rate = SUM(clicks) / SUM(impressions)",
    "cpc": "cost per click = SUM(spend) / SUM(clicks)",
    "cvr": "conversion rate = SUM(orders) / SUM(clicks)",
    "cpa": "cost per order = SUM(spend) / SUM(orders)",
}
FORBIDDEN = re.compile(r"\b(insert|update|delete|drop|alter|create|replace|attach|detach|pragma|vacuum|reindex)\b", re.I)


def _conn(db: Path = DB) -> sqlite3.Connection:
    c = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
    c.row_factory = sqlite3.Row
    return c


def list_tables(db: Path = DB) -> list[str]:
    with _conn(db) as c:
        return [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]


def describe_table(name: str, db: Path = DB) -> list[dict]:
    if name not in list_tables(db):
        raise ValueError(f"no table {name!r}")
    with _conn(db) as c:
        return [{"column": r[1], "type": r[2]} for r in c.execute(f"PRAGMA table_info({name})")]


def run_sql(sql: str, db: Path = DB) -> dict:
    s = sql.strip().rstrip(";")
    if ";" in s or not re.match(r"^\s*(select|with)\b", s, re.I) or FORBIDDEN.search(s):
        raise ValueError("only a single read-only SELECT is allowed")
    with _conn(db) as c:
        cur = c.execute(s)
        cols = [d[0] for d in cur.description]
        rows = [list(r) for r in cur.fetchmany(MAX_ROWS + 1)]
    return {"columns": cols, "rows": rows[:MAX_ROWS], "truncated": len(rows) > MAX_ROWS}


def metric_definitions() -> dict:
    return METRICS
