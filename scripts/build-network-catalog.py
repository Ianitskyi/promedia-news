#!/usr/bin/env python3
"""Картки медіа з Атласу й сторінки університетів із Рейтингу журфаків для спільного пошуку
→ src/lib/networkCatalog.js.

Беремо лише назву й адресу сторінки, які вже опубліковані на тих сайтах: карту сайту Атласу
(sitemap-media.xml — чинні онлайн-, теле- й радіомедіа), його brand-index.json і дані рейтингу.
Контактів, власників та інших полів сюди не кладемо. Файл лежить у коді: бази пошуку не чіпає.
Оновлювати після оновлення реєстру в Атласі або нового року в рейтингу:

  python3 scripts/build-network-catalog.py
"""
import json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def get(url):
    return subprocess.run(["curl", "-sS", "-m", "60", "--fail", url], check=True, capture_output=True).stdout.decode("utf-8")


def clean(s):
    return " ".join(str(s or "").replace('"', "").split())


atlas_ids = re.findall(r"/media/(atlas-[0-9a-f]+)</loc>", get("https://atlas.promedia.report/sitemap-media.xml"))
brands = {}
for v in json.loads(get("https://atlas.promedia.report/data/brand-index.json")).values():
    brands.setdefault(v["id"], v)
media = []
for i in dict.fromkeys(atlas_ids):
    b = brands.get(i)
    if b and clean(b.get("name")):
        uk, en = clean(b["name"]), clean(b.get("nameEn"))
        media.append([uk, i[len("atlas-"):]] + ([en] if en and en != uk else []))
media.sort(key=lambda m: m[0].lower())

uni_ids = list(dict.fromkeys(re.findall(r"ratings\.promedia\.report/university/([a-z0-9-]+)/</loc>", get("https://ratings.promedia.report/sitemap.xml"))))
names = {}
for year in ["2026-current"] + [f"{y}-08-05" for y in range(2025, 2017, -1)]:
    try:
        d = json.loads(get(f"https://ratings.promedia.report/data/{year}.json"))
    except Exception:
        continue
    for level in ("bachelor", "master"):
        for u in d.get(level) or []:
            if u.get("id") and u.get("name"):
                names.setdefault(u["id"], [clean(u["name"]), clean(u.get("short"))])
unis = sorted(([names[i][0], i, names[i][1]] for i in uni_ids if i in names), key=lambda u: u[0].lower())

assert len(media) > 2000 and len(unis) > 50, (len(media), len(unis))
out = ("// ЗГЕНЕРОВАНО: python3 scripts/build-network-catalog.py — руками не правити.\n"
       "// Лише назви й адреси вже опублікованих сторінок (див. findCatalog у searchQuery.js).\n"
       "// ATLAS_MEDIA: [назва, ідентифікатор картки без «atlas-», англійська назва (якщо інша)].\n"
       "export const ATLAS_MEDIA = " + json.dumps(media, ensure_ascii=False, separators=(",", ":")) + ";\n"
       "// UNIVERSITIES: [назва, ідентифікатор сторінки, скорочення].\n"
       "export const UNIVERSITIES = " + json.dumps(unis, ensure_ascii=False, separators=(",", ":")) + ";\n")
open(os.path.join(ROOT, "src/lib/networkCatalog.js"), "w", encoding="utf-8").write(out)
print(len(media), "медіа;", len(unis), "університетів;", len(out.encode()) // 1024, "КБ")
