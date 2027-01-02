#!/usr/bin/env python3
"""
Платежі АТ «НСТУ» і його філій через Казначейство (Є-Data) для opensuspilne.promedia.report.

Бере вже зібрані файли проєкту «Видатки бюджетів на медіа» (ProMedia-Ukraine/media-budgets,
widget/data/orgs/<ЄДРПОУ>.json і recipients-state.json) і готує по одному стислому файлу на кожну юрособу.
Купівлю валюти, яку там помилково віднесено до зарплат, тут виносимо в окрему категорію.

  python3 payments.py --src /шлях/до/media-budgets/widget/data --out ../public/data
"""
import argparse, json, os, re

FX = re.compile(r"(купівл\w*|купiвл\w*|придб\w*\.?|продаж\w*)\s+(іноз\w*\.?\s+|iноз\w*\.?\s+)?валют", re.I)  # те саме правило, що в media-budgets
PAYROLL = ("Зарплата", "Податки й внески з зарплати")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    st = json.load(open(os.path.join(a.src, "recipients-state.json"), encoding="utf-8"))
    orgs = [o for o in st["orgs"] if "НСТУ" in o["name"] or "суспільна телерадіо" in o["name"].lower()]
    index = {"generatedAt": st.get("generatedAt"), "source": "Є-Data (spending.gov.ua) через ProMedia-Ukraine/media-budgets", "orgs": []}
    for o in sorted(orgs, key=lambda o: (o["edrpou"] != "23152907", o["name"])):
        code = str(o.get("detail") or o["edrpou"])
        f = os.path.join(a.src, "orgs", code + ".json")
        if not os.path.exists(f):
            continue
        j = json.load(open(f, encoding="utf-8"))
        cats, rows, total, fx = [], [], 0.0, 0.0
        for p in j["payments"]:
            cat = p[4] or "Інше"
            purpose = " ".join((p[5] or "").split())
            if cat in PAYROLL and FX.search(purpose):
                cat = "Купівля валюти для оплат за кордон"
                fx += p[2]
            elif cat in PAYROLL and re.search(r"коміс", purpose, re.I):
                cat = "Інші витрати"  # банківська комісія (зокрема за купівлю валюти) — не зарплата
            if cat not in cats:
                cats.append(cat)
            rows.append([p[0], " ".join((p[1] or "").split()), round(p[2], 2), cats.index(cat), purpose])
            total += p[2]
        rows.sort(key=lambda r: r[0], reverse=True)
        name = "Центральна дирекція" if code == "23152907" else re.sub(r"\s+", " ", re.sub(r"^.*?НСТУ", "", o["name"]).replace('"', " ")).strip().replace(" рд", " РД")
        json.dump({"edrpou": code, "name": name, "cats": cats, "rows": rows}, open(os.path.join(a.out, f"pay-{code}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        index["orgs"].append({"edrpou": code, "name": name, "n": len(rows), "total": round(total, 2), "from": rows[-1][0] if rows else None, "to": rows[0][0] if rows else None, "fx": round(fx, 2)})
    json.dump(index, open(os.path.join(a.out, "pay-index.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(index["orgs"]), "юросіб;", sum(x["n"] for x in index["orgs"]), "платежів;", round(sum(x["total"] for x in index["orgs"]) / 1e6, 1), "млн грн")


if __name__ == "__main__":
    main()
