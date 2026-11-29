"""Reference solution, used by CI to prove the tests are right. Don't open it while practising."""
from __future__ import annotations

DAY = 86_400_000


class Bank:
    def __init__(self) -> None:
        self.bal: dict[str, int] = {}
        self.out: dict[str, int] = {}
        self.hist: dict[str, list[tuple[int, int | None]]] = {}   # id -> [(t, balance or None=closed)]
        self.created: dict[str, int] = {}
        self.payments: dict[str, dict] = {}                        # pid -> {owner, due, cashback, done}
        self.n = 0

    def _rec(self, t: int, a: str) -> None:
        self.hist.setdefault(a, []).append((t, self.bal.get(a)))

    def _process(self, t: int) -> None:
        for p in sorted(self.payments.values(), key=lambda p: p["due"]):
            if not p["done"] and p["due"] <= t and p["owner"] in self.bal:
                self.bal[p["owner"]] += p["cashback"]
                p["done"] = True
                self._rec(p["due"], p["owner"])

    def create_account(self, timestamp, account_id):
        self._process(timestamp)
        if account_id in self.bal:
            return False
        self.bal[account_id] = 0
        self.out[account_id] = 0
        self.created[account_id] = timestamp
        self._rec(timestamp, account_id)
        return True

    def deposit(self, timestamp, account_id, amount):
        self._process(timestamp)
        if account_id not in self.bal:
            return None
        self.bal[account_id] += amount
        self._rec(timestamp, account_id)
        return self.bal[account_id]

    def transfer(self, timestamp, source, target, amount):
        self._process(timestamp)
        if source == target or source not in self.bal or target not in self.bal or self.bal[source] < amount:
            return None
        self.bal[source] -= amount
        self.bal[target] += amount
        self.out[source] += amount
        self._rec(timestamp, source)
        self._rec(timestamp, target)
        return self.bal[source]

    def top_spenders(self, timestamp, n):
        self._process(timestamp)
        ranked = sorted(self.out.items(), key=lambda kv: (-kv[1], kv[0]))
        return [f"{a}({v})" for a, v in ranked[:n]]

    def pay(self, timestamp, account_id, amount):
        self._process(timestamp)
        if account_id not in self.bal or self.bal[account_id] < amount:
            return None
        self.bal[account_id] -= amount
        self.out[account_id] += amount
        self._rec(timestamp, account_id)
        self.n += 1
        pid = f"payment{self.n}"
        self.payments[pid] = {"owner": account_id, "due": timestamp + DAY, "cashback": amount * 2 // 100, "done": False}
        return pid

    def get_payment_status(self, timestamp, account_id, payment):
        self._process(timestamp)
        p = self.payments.get(payment)
        if account_id not in self.bal or not p or p["owner"] != account_id:
            return None
        return "CASHBACK_RECEIVED" if p["done"] else "IN_PROGRESS"

    def merge_accounts(self, timestamp, account_id_1, account_id_2):
        self._process(timestamp)
        if account_id_1 == account_id_2 or account_id_1 not in self.bal or account_id_2 not in self.bal:
            return False
        self.bal[account_id_1] += self.bal.pop(account_id_2)
        self.out[account_id_1] += self.out.pop(account_id_2)
        for p in self.payments.values():
            if p["owner"] == account_id_2:
                p["owner"] = account_id_1
        self._rec(timestamp, account_id_1)
        self._rec(timestamp, account_id_2)   # closed
        return True

    def get_balance(self, timestamp, account_id, time_at):
        self._process(timestamp)
        h = [x for x in self.hist.get(account_id, []) if x[0] <= time_at]
        if not h:
            return None
        return h[-1][1]
