"""Expose the copilot tools over MCP (stdio), so Claude Desktop, Claude Code or any MCP client can use them.

    pip install mcp
    python copilot/mcp_server.py

Then add it to your client's MCP config as a stdio server running that command.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tools  # noqa: E402

try:
    from mcp.server.fastmcp import FastMCP
except ImportError:  # pragma: no cover
    sys.exit("The MCP SDK isn't installed: pip install mcp")

mcp = FastMCP("analytics-copilot")


@mcp.tool()
def list_tables() -> list[str]:
    """List the tables in the retail-media database."""
    return tools.list_tables()


@mcp.tool()
def describe_table(name: str) -> list[dict]:
    """Columns and types of one table."""
    return tools.describe_table(name)


@mcp.tool()
def run_sql(sql: str) -> str:
    """Run one read-only SELECT and return columns and rows (max 200)."""
    return json.dumps(tools.run_sql(sql))


@mcp.tool()
def metric_definitions() -> dict:
    """How ROAS, CTR, CPC, CVR and CPA are calculated."""
    return tools.metric_definitions()


if __name__ == "__main__":
    mcp.run()
