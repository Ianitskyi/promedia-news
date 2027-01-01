#!/usr/bin/env python3
"""
Закупівлі АТ «НСТУ» (ЄДРПОУ 23152907) у Prozorro для opensuspilne.promedia.report.

Джерело: пошук prozorro.gov.ua/api/search/{tenders,contracts} з фільтром buyer[0].
Пошук віддає щонайбільше 1000 записів на запит, тому період ділимо на вікна за датою.
Закупівлі дають назву предмета, очікувану вартість і статус; договори — постачальника й суму договору.
З'єднуємо за номером закупівлі (номер договору = номер закупівлі + суфікс). Дата — з номера закупівлі.
Сума договору — це не фактична оплата.

  python3 prozorro.py --since 2017-01-01 --out ../public/data/prozorro.json
"""
import argparse, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import date

EDRPOU = "23152907"
SEARCH = "https://prozorro.gov.ua/api/search/{kind}?{q}"
DATE_KEY = {"tenders": "date[tender]", "contracts": "date[dateSigned]"}
_last = [0.0]


def call(kind, q, tries=8):
    url = SEARCH.format(kind=kind, q=urllib.parse.urlencode(q))
    for i in range(tries):
        wait = 1.2 - (time.time() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.time()
        try:
            req = urllib.request.Request(url, data=b"{}", headers={"User-Agent": "Mozilla/5.0 (ProMedia opensuspilne; info@promedia.report)", "Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(10 * (i + 1))
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            time.sleep(10 * (i + 1))
    raise RuntimeError(f"Prozorro не відповідає: {url}")


def window(kind, d1, d2, stats):
    q = {"buyer[0]": EDRPOU, DATE_KEY[kind] + "[start]": d1, DATE_KEY[kind] + "[end]": d2}
    first = call(kind, {**q, "page": 1})
    total = first.get("total", 0)
    if total >= 1000 and d1 != d2:
        a, b = date.fromisoformat(d1), date.fromisoformat(d2)
        mid = a + (b - a) / 2
        nxt = date.fromordinal(mid.toordinal() + 1)
        return window(kind, d1, mid.isoformat(), stats) + window(kind, nxt.isoformat(), d2, stats)
    if total >= 1000:
        stats["capped"].append([kind, d1])
    rows = list(first.get("data", []))
    per = first.get("per_page", 20) or 20
    for p in range(2, (total + per - 1) // per + 1):
        rows += call(kind, {**q, "page": p}).get("data", [])
    stats["windows"].append([kind, d1, d2, total, len(rows)])
    print(kind, d1, d2, total, len(rows), file=sys.stderr, flush=True)
    return rows


def by_value(lo, hi, stats):
    """Усі закупівлі замовника з очікуваною вартістю від lo до hi: так знаходимо й прямі договори без періоду подання."""
    q = {"buyer[0]": EDRPOU, "value[amount][start]": lo, "value[amount][end]": hi}
    first = call("tenders", {**q, "page": 1})
    total = first.get("total", 0)
    if total >= 1000 and hi - lo > 1:
        mid = (lo + hi) // 2
        return by_value(lo, mid, stats) + by_value(mid, hi, stats)
    if total >= 1000:
        stats["capped"].append(["tenders-value", lo, hi])
    rows = list(first.get("data", []))
    per = first.get("per_page", 20) or 20
    for p in range(2, (total + per - 1) // per + 1):
        rows += call("tenders", {**q, "page": p}).get("data", [])
    stats["windows"].append(["tenders-value", lo, hi, total, len(rows)])
    print("tenders-value", lo, hi, total, len(rows), file=sys.stderr, flush=True)
    return rows


def name(o):
    o = o or {}
    return (o.get("name") or (o.get("identifier") or {}).get("legalName") or "").strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--since", default="2017-01-01")
    ap.add_argument("--until", default=date.today().isoformat())
    ap.add_argument("--out", required=True)
    ap.add_argument("--cache", help="тека для проміжних файлів за роками (щоб продовжити після збою)")
    a = ap.parse_args()
    stats = {"windows": [], "capped": []}
    years = range(int(a.since[:4]), int(a.until[:4]) + 1)
    tenders, contracts = [], []
    for y in years:
        d1, d2 = max(a.since, f"{y}-01-01"), min(a.until, f"{y}-12-31")
        for kind, acc in (("tenders", tenders), ("contracts", contracts)):
            cf = os.path.join(a.cache, f"{kind}-{d1}-{d2}.json") if a.cache else None
            if cf and os.path.exists(cf) and d2 < date.today().isoformat():
                c = json.load(open(cf, encoding="utf-8"))
                stats["windows"] += c["windows"]
                stats["capped"] += c["capped"]
                acc += c["rows"]
                continue
            st = {"windows": [], "capped": []}
            got = window(kind, d1, d2, st)
            stats["windows"] += st["windows"]
            stats["capped"] += st["capped"]
            acc += got
            if cf:
                os.makedirs(a.cache, exist_ok=True)
                json.dump({"rows": got, **st}, open(cf, "w", encoding="utf-8"), ensure_ascii=False)
    for lo, hi in ((0, 1000), (1000, 5000), (5000, 20000), (20000, 50000), (50000, 200000), (200000, 1000000), (1000000, 10**13)):
        cf = os.path.join(a.cache, f"tenders-value-{lo}-{hi}-{a.until}.json") if a.cache else None
        if cf and os.path.exists(cf):
            tenders += json.load(open(cf, encoding="utf-8"))
            continue
        got = by_value(lo, hi, stats)
        tenders += got
        if cf:
            json.dump(got, open(cf, "w", encoding="utf-8"), ensure_ascii=False)
    # Перевірка, що фільтр за замовником спрацював: чужих замовників бути не повинно.
    foreign = sorted({name(t.get("procuringEntity")) for t in tenders if "суспільна телерадіо" not in name(t.get("procuringEntity")).lower()})
    by = {}
    for t in tenders:
        tid = t.get("tenderID")
        if not tid or "суспільна телерадіо" not in name(t.get("procuringEntity")).lower():
            continue
        v = t.get("value") or {}
        by[tid] = {"id": tid, "title": " ".join((t.get("title") or "").split()), "expected": v.get("amount"), "cur": v.get("currency"), "status": t.get("status"), "contracts": []}
    orphans = 0
    seen = set()
    for c in contracts:
        cid = c.get("contractID") or ""
        if not cid or cid in seen or "суспільна телерадіо" not in name(c.get("buyer")).lower():
            continue
        seen.add(cid)
        tid = cid.rsplit("-", 1)[0]
        v = c.get("value") or {}
        row = {"id": cid, "supplier": "; ".join(name(s) for s in c.get("suppliers") or []), "amount": v.get("amount"), "cur": v.get("currency"), "status": c.get("status")}
        if tid not in by:
            orphans += 1
            by[tid] = {"id": tid, "title": "", "expected": None, "cur": None, "status": None, "contracts": []}
        by[tid]["contracts"].append(row)
    rows = [[r["id"], r["title"], r["expected"], r["status"], [[c["supplier"], c["amount"], c["status"]] for c in r["contracts"]]]
            for r in sorted(by.values(), key=lambda r: (r["id"][3:13], r["id"]), reverse=True)]
    untitled = sum(1 for r in rows if not r[1])
    out = {"generatedAt": date.today().isoformat(), "edrpou": EDRPOU, "since": a.since, "until": a.until,
           "source": "prozorro.gov.ua/api/search", "fields": ["tenderID", "title", "expected", "status", "contracts[supplier, amount, status]"],
           "counts": {"tenders": len(by) - orphans, "contracts": len(seen), "rows": len(rows), "contractsWithoutTender": orphans, "untitled": untitled},
           "check": {"foreignBuyers": foreign[:20], "capped": stats["capped"]}, "rows": rows}
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(json.dumps(out["counts"], ensure_ascii=False), "foreign:", len(foreign), "capped:", len(stats["capped"]), file=sys.stderr)


if __name__ == "__main__":
    main()
