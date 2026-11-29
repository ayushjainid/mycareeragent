"""Reference solution, used by CI to prove the tests are right. Don't open it while practising."""
from __future__ import annotations

LEVELS = {"DEBUG", "INFO", "WARN", "ERROR"}


class Ingest:
    def __init__(self):
        self.events: list[tuple[int, int, str, str, str]] = []   # (ts, seq, service, level, message)
        self.seq = 0

    def add(self, line):
        parts = line.split("|")
        if len(parts) != 4:
            return False
        ts, svc, lvl, msg = parts
        try:
            t = int(ts)
        except ValueError:
            return False
        if not svc or lvl not in LEVELS:
            return False
        if any(e[2] == svc and e[4] == msg and abs(e[0] - t) <= 60 for e in self.events):
            return False
        self.seq += 1
        self.events.append((t, self.seq, svc, lvl, msg))
        return True

    def count(self, service=None):
        return sum(1 for e in self.events if service is None or e[2] == service)

    def query(self, service, start, end, level=None):
        rows = sorted(e for e in self.events if e[2] == service and start <= e[0] < end and (level is None or e[3] == level))
        return [e[4] for e in rows]

    def top_services(self, n):
        counts: dict[str, int] = {}
        for e in self.events:
            counts[e[2]] = counts.get(e[2], 0) + 1
        return [f"{s}({c})" for s, c in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:n]]

    def _window(self, service, window, now):
        return [e for e in self.events if e[2] == service and now - window < e[0] <= now]

    def error_rate(self, service, window, now):
        w = self._window(service, window, now)
        return round(sum(e[3] == "ERROR" for e in w) / len(w), 2) if w else 0.0

    def alerts(self, threshold, window, now):
        out = []
        for s in {e[2] for e in self.events}:
            w = self._window(s, window, now)
            if len(w) >= 5:
                r = self.error_rate(s, window, now)
                if r >= threshold:
                    out.append((r, s))
        return [f"{s}({r})" for r, s in sorted(out, key=lambda x: (-x[0], x[1]))]
