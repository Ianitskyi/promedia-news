#!/usr/bin/env python3
"""Список сторінок проєктів ProMedia для спільного пошуку → src/lib/networkPages.js.

Пошук на news.promedia.report знає з бази лише новини й проєкти. Решта сайтів мережі
(Дані, Інструменти, Ігри, Атлас, «Прозоре Суспільне» тощо) потрапляє у видачу з цього списку:
він лежить у коді, бази не чіпає й нічого не коштує. Картки беремо з hubs-site/build.py,
сторінки «Прозорого Суспільного» — з suspilne-site/build.py, решту — зі списку EXTRA нижче.

  python3 scripts/build-network-pages.py     # після зміни карток або сторінок
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# «Видатки бюджетів на медіа» ще не презентовано (рішення Андрія Яніцького, 02.01.2027) — у пошук не даємо.
SKIP = {"budgets"}


def load(path, start, end):
    s = open(os.path.join(ROOT, path), encoding="utf-8").read()
    i = s.index(start)
    j = s.index(end, i) + len(end)
    ns = {"__file__": os.path.join(ROOT, path)}
    exec(compile(s[:j], path, "exec"), ns)
    return ns


def short(text, n=110):
    text = " ".join((text or "").split())
    if len(text) <= n:
        return text
    cut = text[:n].rsplit(" ", 1)[0].rstrip(",;:—– ")
    return cut + "…"


pages, seen = [], set()
# Слова, за якими проєкт шукають, але яких немає в назві картки.
WORDS = {"tarot": "таро карти", "ratings": "журналістика університети факультети виші", "breaking": "пазл шпальти гра",
         "communities": "спільноти мапа", "people": "досьє журналісти", "brands": "досьє компанії", "proof": "фактчекінг розслідування",
         "santa": "подарунки", "atlas": "реєстр нацрада карта", "novyny-pravda": "гра села", "crimea-raid": "гра крим", "crimean-war-quiz": "гра крим"}


def add(name, note, url, words=""):
    key = url["uk"] if isinstance(url, dict) else url
    if key in seen:
        return
    seen.add(key)
    pages.append({"name": name if isinstance(name, dict) else {"uk": name},
                  "note": {k: short(v) for k, v in (note if isinstance(note, dict) else {"uk": note}).items()},
                  "url": url if isinstance(url, dict) else {"uk": url}, "words": words})


hubs = load("hubs-site/build.py", "HUBS = {", "\n}\n")["HUBS"]
for hub in hubs.values():
    base = "https://" + hub["host"]
    add(hub["title"], hub["description"], {"uk": base + "/", "en": base + "/en/", "crh": base + "/crh/"})
    for block in hub["blocks"]:
        for c in block["items"]:
            if c.get("key") in SKIP or not c.get("url", {}).get("uk"):
                continue
            add(c["name"], c.get("text", {}), c["url"], WORDS.get(c.get("key"), ""))

sus = load("suspilne-site/build.py", "PAGES = [", "\n]\n")["PAGES"]
for slug, nav, title, desc, *_ in sus:
    if slug:
        add("Прозоре Суспільне: " + nav, desc, "https://opensuspilne.promedia.report/" + slug, "суспільне нсту мовник")
for p in pages:
    if p["url"]["uk"] == "https://opensuspilne.promedia.report/":
        p["words"] = "суспільне нсту мовник витрати олівець"

A = "https://atlas.promedia.report/analytics"
EXTRA = [
    ("Атлас медіа: аналітика", "Досліджуйте реєстр медіа: по одному аналітичному аспекту.", A, "реєстр нацрада"),
    ("Атлас медіа: історія реєстру", "Тенденції з початку спостережень: поява, відсутність і зміни записів.", A + "/history", "реєстр"),
    ("Атлас медіа: штрафи", "Перевірені повідомлення Нацради з посиланнями на джерела.", A + "/regulatory-actions", "нацрада санкції штраф"),
    ("Атлас медіа: географія", "Розподіл реєстрацій за областями та окремо іноземні медіа.", A + "/geography", "області регіони"),
    ("Атлас медіа: види діяльності", "Структура реєстру за видами медійної діяльності.", A + "/categories", "телебачення радіо онлайн друковані"),
    ("Атлас медіа: юридичні форми", "Скільки медіа оформлено на ТОВ, ФОП, ГО та інші типи суб’єктів.", A + "/legal-forms", "тов фоп го"),
    ("Атлас медіа: портфелі осіб і компаній", "Суб’єкти з найбільшою кількістю медіаідентифікаторів.", A + "/registrants", "власники"),
    ("Атлас медіа: збіги контактів", "Повторювані email, телефони й адреси як сигнали для перевірки.", A + "/shared-contacts", "контакти"),
    ("Дослідження", "Дослідження медіаринку України від команди ПроМедіа та її партнерів.", "https://research.promedia.report/", "звіти опитування"),
    ("BRIEF", "Головні новини дня — за 5 хвилин, голосом. Лише перевірені українські медіа.", "https://brief.promedia.report/", "бриф аудіо подкаст новини"),
    ("Вакансії", "Вакансії в медіа, журналістиці, маркетингу, PR і комунікаціях. Лише з вказаною зарплатою.", "https://jobs.promedia.report/", "робота вакансія jobs"),
    ("Події", "Реєстрація на події ПроМедіа, відбір учасників і квитки.", "https://events.promedia.report/", "заходи events"),
    ("Редакційний фікус", "Безкоштовний таймер помодоро й облік робочого часу від ПроМедіа.", "https://ficus.promedia.report/", "таймер помодоро час"),
    ("Проєкти", "Проєкти ПроМедіа.", "https://projects.promedia.report/", "projects"),
    ("Про нас", "ГО «ПроМедіа»: хто ми, результати, проєкти, команда.", "https://about.promedia.report/", "промедіа команда контакти організація"),
]
for name, note, url, words in EXTRA:
    add(name, note, url, words)

out = ("// ЗГЕНЕРОВАНО: python3 scripts/build-network-pages.py — руками не правити.\n"
       "// Сторінки проєктів ProMedia для спільного пошуку (див. findPages у searchQuery.js).\n"
       "export const NETWORK_PAGES = " + json.dumps(pages, ensure_ascii=False, indent=1) + ";\n")
open(os.path.join(ROOT, "src/lib/networkPages.js"), "w", encoding="utf-8").write(out)
print(len(pages), "сторінок")
