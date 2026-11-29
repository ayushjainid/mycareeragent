#!/usr/bin/env python3
"""Synthetic retail-media data: campaigns, products and daily ad performance, deterministic per seed.

    python data/generate.py [--seed 7] [--days 90] [--out data/retail_media.db]

Tables
  campaigns(campaign_id, brand, retailer, objective, start_date, end_date, daily_budget)
  products(sku, brand, category, price)
  daily(date, campaign_id, sku, impressions, clicks, spend, orders, attributed_sales)
Uses SQLite (standard library). Nothing here is real data.
"""
from __future__ import annotations

import argparse
import random
import sqlite3
from datetime import date, timedelta
from pathlib import Path

BRANDS = ["Crunchwell", "Brightleaf", "Northpeak", "Sunvale", "Oakmere", "Bluetide"]
RETAILERS = ["MegaMart", "ShopRight", "ValueHub"]
CATEGORIES = ["Snacks", "Beverages", "Household", "Personal Care", "Frozen"]
OBJECTIVES = ["awareness", "consideration", "conversion"]


def build(path: Path, seed: int = 7, days: int = 90, start: date = date(2026, 7, 1)) -> Path:
    rnd = random.Random(seed)
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        path.unlink()
    db = sqlite3.connect(path)
    db.executescript("""
      CREATE TABLE campaigns(campaign_id TEXT PRIMARY KEY, brand TEXT, retailer TEXT, objective TEXT, start_date TEXT, end_date TEXT, daily_budget REAL);
      CREATE TABLE products(sku TEXT PRIMARY KEY, brand TEXT, category TEXT, price REAL);
      CREATE TABLE daily(date TEXT, campaign_id TEXT, sku TEXT, impressions INTEGER, clicks INTEGER, spend REAL, orders INTEGER, attributed_sales REAL);
    """)
    products = []
    for b in BRANDS:
        for i in range(4):
            cat = CATEGORIES[(BRANDS.index(b) + i) % len(CATEGORIES)]
            products.append((f"{b[:3].upper()}-{i + 1:02d}", b, cat, round(rnd.uniform(2.5, 18.0), 2)))
    db.executemany("INSERT INTO products VALUES (?,?,?,?)", products)
    campaigns = []
    n = 0
    for b in BRANDS:
        for r in RETAILERS:
            if rnd.random() < 0.75:
                n += 1
                s = start + timedelta(days=rnd.randint(0, 30))
                e = s + timedelta(days=rnd.randint(30, days - 1))
                campaigns.append((f"C{n:03d}", b, r, rnd.choice(OBJECTIVES), s.isoformat(), min(e, start + timedelta(days=days - 1)).isoformat(), round(rnd.uniform(200, 2000), -1)))
    db.executemany("INSERT INTO campaigns VALUES (?,?,?,?,?,?,?)", campaigns)
    rows = []
    for cid, brand, retailer, obj, s, e, budget in campaigns:
        skus = [p for p in products if p[1] == brand]
        quality = rnd.uniform(0.6, 1.6)
        d = date.fromisoformat(s)
        while d <= date.fromisoformat(e):
            for sku, _, cat, price in rnd.sample(skus, 2):
                spend = round(budget / 2 * rnd.uniform(0.7, 1.05), 2)
                impressions = int(spend / rnd.uniform(0.004, 0.012))
                ctr = {"awareness": 0.004, "consideration": 0.007, "conversion": 0.011}[obj] * quality
                clicks = max(0, int(impressions * ctr * rnd.uniform(0.8, 1.2)))
                cvr = 0.06 * quality * (1.3 if retailer == "MegaMart" else 1.0)
                orders = max(0, int(clicks * cvr * rnd.uniform(0.7, 1.3)))
                rows.append((d.isoformat(), cid, sku, impressions, clicks, spend, orders, round(orders * price * rnd.uniform(1.0, 1.6), 2)))
            d += timedelta(days=1)
    db.executemany("INSERT INTO daily VALUES (?,?,?,?,?,?,?,?)", rows)
    db.commit()
    db.close()
    return path


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--days", type=int, default=90)
    ap.add_argument("--out", type=Path, default=Path(__file__).with_name("retail_media.db"))
    a = ap.parse_args()
    print(build(a.out, a.seed, a.days))
