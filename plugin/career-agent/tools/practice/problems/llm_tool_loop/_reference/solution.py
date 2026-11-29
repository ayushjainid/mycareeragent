"""Reference solution, used by CI to prove the tests are right. Don't open it while practising."""
from __future__ import annotations


class Agent:
    def __init__(self, model, tools, max_steps=10, max_tool_calls=20):
        self.model, self.tools, self.max_steps, self.max_tool_calls = model, tools, max_steps, max_tool_calls
        self._trace: list[tuple[str, str]] = []
        self._calls: list[str] = []

    def trace(self):
        return list(self._trace)

    def run(self, user_message):
        msgs = [{"role": "user", "content": user_message}]
        self._trace, self._calls = [], []
        used = 0
        for _ in range(self.max_steps):
            reply = self.model(msgs)
            if reply["type"] == "final":
                self._trace.append(("model", "final"))
                return reply["text"]
            self._trace.append(("model", "tool"))
            name, args = reply["name"], reply.get("args") or {}
            msgs.append({"role": "assistant", "tool": name, "args": args})
            if name not in self.tools:
                msgs.append({"role": "tool", "name": name, "content": f"ERROR: unknown tool {name}"})
                continue
            self._calls.append(name)
            content = None
            for attempt in range(3):
                if used >= self.max_tool_calls:
                    return "STOPPED: tool budget"
                used += 1
                self._trace.append(("tool", name))
                try:
                    content = str(self.tools[name](**args))
                    break
                except Exception as e:  # noqa: BLE001
                    content = f"ERROR: {type(e).__name__}: {e}"
                    if not getattr(e, "retryable", False) or attempt == 2:
                        break
            msgs.append({"role": "tool", "name": name, "content": content})
        return "STOPPED: step limit"

    def evaluate(self, cases):
        passed, failed, tool_ok = 0, [], 0
        for c in cases:
            out = self.run(c["input"])
            if c["expect_contains"].lower() in out.lower():
                passed += 1
            else:
                failed.append(c["input"])
            tool_ok += set(self._calls) == set(c.get("expect_tools") or [])
        return {"passed": passed, "failed": failed, "tool_accuracy": round(tool_ok / len(cases), 2) if cases else 0.0}
