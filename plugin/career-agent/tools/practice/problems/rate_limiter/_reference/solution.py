"""Reference solution, used by CI to prove the tests are right. Don't open it while practising."""
from __future__ import annotations

from collections import deque


class RateLimiter:
    def __init__(self, limit: int, window: int, mode: str = "fixed") -> None:
        self.default = (limit, window, mode)
        self.cfg: dict[str, tuple[int, int, str]] = {}
        self.fixed: dict[str, tuple[int, int]] = {}         # client -> (window start, count)
        self.log: dict[str, deque[int]] = {}
        self.bucket: dict[str, list[float]] = {}            # client -> [capacity, rate, tokens, last_t]

    def _conf(self, c):
        return self.cfg.get(c, self.default)

    def set_limit(self, client, limit, window):
        self.cfg[client] = (limit, window, self._conf(client)[2])
        self.fixed.pop(client, None)
        self.log.pop(client, None)

    def configure_bucket(self, client, capacity, refill_per_second):
        self.bucket[client] = [float(capacity), float(refill_per_second), float(capacity), None]

    def _refill(self, client, t):
        b = self.bucket[client]
        if b[3] is not None:
            b[2] = min(b[0], b[2] + (t - b[3]) * b[1])
        b[3] = t
        return b

    def remaining(self, client, t):
        if client in self.bucket:
            return int(self._refill(client, t)[2])
        limit, window, mode = self._conf(client)
        if mode == "sliding":
            q = self.log.get(client, deque())
            while q and q[0] <= t - window:
                q.popleft()
            return limit - len(q)
        start, n = self.fixed.get(client, (None, 0))
        return limit - n if start == t - t % window else limit

    def allow(self, client, t, cost=1):
        if client in self.bucket:
            b = self._refill(client, t)
            if b[2] + 1e-9 >= cost:
                b[2] -= cost
                return True
            return False
        limit, window, mode = self._conf(client)
        if self.remaining(client, t) < cost:
            return False
        if mode == "sliding":
            q = self.log.setdefault(client, deque())
            q.extend([t] * cost)
        else:
            start = t - t % window
            s, n = self.fixed.get(client, (start, 0))
            self.fixed[client] = (start, (n if s == start else 0) + cost)
        return True
