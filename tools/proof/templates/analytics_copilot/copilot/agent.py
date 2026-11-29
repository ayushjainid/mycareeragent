"""Answer the eval questions with Claude using the copilot's tools (the Messages API tool-use loop).

    pip install anthropic
    ANTHROPIC_API_KEY=… python copilot/agent.py --out evals/answers.jsonl [--model claude-sonnet-5-5] [--only q01,q02]
    python evals/run.py evals/answers.jsonl

Your API key is read from the environment and never written anywhere.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import tools  # noqa: E402

SYSTEM = ("You answer questions about a retail-media advertising database. Use the tools to inspect tables and run SQL. "
          "Metric definitions: " + "; ".join(tools.METRICS.values()) + ". "
          "End with one line 'ANSWER: <value>' holding only the final number (rounded as asked) or name.")
TOOL_SPECS = [
    {"name": "list_tables", "description": "List tables.", "input_schema": {"type": "object", "properties": {}}},
    {"name": "describe_table", "description": "Columns of a table.", "input_schema": {"type": "object", "properties": {"name": {"type": "string"}}, "required": ["name"]}},
    {"name": "run_sql", "description": "Run one read-only SELECT.", "input_schema": {"type": "object", "properties": {"sql": {"type": "string"}}, "required": ["sql"]}},
]


def answer(client, model: str, question: str, max_steps: int = 8) -> str:
    msgs = [{"role": "user", "content": question}]
    for _ in range(max_steps):
        r = client.messages.create(model=model, max_tokens=1024, system=SYSTEM, tools=TOOL_SPECS, messages=msgs)
        msgs.append({"role": "assistant", "content": r.content})
        calls = [b for b in r.content if b.type == "tool_use"]
        if not calls:
            text = "".join(b.text for b in r.content if b.type == "text")
            return text.rsplit("ANSWER:", 1)[-1].strip() if "ANSWER:" in text else text.strip()
        results = []
        for b in calls:
            try:
                out = json.dumps(getattr(tools, b.name)(**b.input), default=str)
            except Exception as e:  # noqa: BLE001
                out = f"ERROR: {type(e).__name__}: {e}"
            results.append({"type": "tool_result", "tool_use_id": b.id, "content": out[:20000]})
        msgs.append({"role": "user", "content": results})
    return "STOPPED"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", type=Path, default=HERE.parent / "evals" / "answers.jsonl")
    ap.add_argument("--model", default=os.environ.get("CLAUDE_MODEL", "claude-sonnet-5-5"))
    ap.add_argument("--only")
    a = ap.parse_args()
    import anthropic
    client = anthropic.Anthropic()
    qs = yaml.safe_load((HERE.parent / "evals" / "questions.yaml").read_text())["questions"]
    if a.only:
        qs = [q for q in qs if q["id"] in a.only.split(",")]
    with a.out.open("w") as f:
        for q in qs:
            ans = answer(client, a.model, q["question"])
            f.write(json.dumps({"id": q["id"], "answer": ans}) + "\n")
            print(f"{q['id']}: {ans}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
