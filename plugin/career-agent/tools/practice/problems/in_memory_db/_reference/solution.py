"""Reference solution, used by CI to prove the tests are right. Don't open it while practising."""
from __future__ import annotations

import copy
import math


class InMemoryDB:
    def __init__(self) -> None:
        self.data: dict[str, dict[str, tuple[str, float]]] = {}  # key -> field -> (value, expires_at)
        self.now = 0
        self.backups: list[tuple[int, dict]] = []

    def _alive(self, key: str, t: int) -> dict[str, str]:
        rec = self.data.get(key, {})
        return {f: v for f, (v, exp) in rec.items() if t < exp}

    def _tick(self, t: int) -> None:
        self.now = max(self.now, t)

    # level 1
    def set(self, key, field, value):
        self.set_at(key, field, value, self.now)

    def get(self, key, field):
        return self.get_at(key, field, self.now)

    def delete(self, key, field):
        return self.delete_at(key, field, self.now)

    # level 2
    def scan(self, key):
        return self.scan_at(key, self.now)

    def scan_by_prefix(self, key, prefix):
        return self.scan_by_prefix_at(key, prefix, self.now)

    # level 3
    def set_at(self, key, field, value, timestamp):
        self.set_at_with_ttl(key, field, value, timestamp, math.inf)

    def set_at_with_ttl(self, key, field, value, timestamp, ttl):
        self._tick(timestamp)
        self.data.setdefault(key, {})[field] = (value, timestamp + ttl)

    def get_at(self, key, field, timestamp):
        self._tick(timestamp)
        return self._alive(key, timestamp).get(field)

    def delete_at(self, key, field, timestamp):
        self._tick(timestamp)
        if field not in self._alive(key, timestamp):
            return False
        del self.data[key][field]
        if not self.data[key]:
            del self.data[key]
        return True

    def scan_at(self, key, timestamp):
        return self.scan_by_prefix_at(key, "", timestamp)

    def scan_by_prefix_at(self, key, prefix, timestamp):
        self._tick(timestamp)
        alive = self._alive(key, timestamp)
        return [f"{f}({alive[f]})" for f in sorted(alive) if f.startswith(prefix)]

    # level 4
    def backup(self, timestamp):
        self._tick(timestamp)
        snap = {}
        for key in self.data:
            alive = {f: (v, exp - timestamp) for f, (v, exp) in self.data[key].items() if timestamp < exp}
            if alive:
                snap[key] = alive
        self.backups.append((timestamp, copy.deepcopy(snap)))
        return len(snap)

    def restore(self, timestamp, timestamp_to_restore):
        self._tick(timestamp)
        cands = [b for b in self.backups if b[0] <= timestamp_to_restore]
        if not cands:
            return None
        _, snap = cands[-1]
        self.data = {k: {f: (v, timestamp + left) for f, (v, left) in rec.items()} for k, rec in snap.items()}
        return None
