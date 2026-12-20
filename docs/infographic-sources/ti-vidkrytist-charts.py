# Інфографіка до новини про відкритість 50 міських рад (TI Ukraine, 10.12.2026). Claude, 18.12.2026.
import sys
from PIL import Image, ImageDraw, ImageFont

FONT = "/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
OUT = sys.argv[1]
INK, MUTED, GRID = (20, 20, 20), (125, 125, 125), (225, 229, 234)
BLUE, GRAY, ORANGE = (43, 125, 233), (200, 211, 222), (240, 120, 54)
W, M = 1080, 76


def f(size, weight="Regular"):
    ft = ImageFont.truetype(FONT, size)
    ft.set_variation_by_name(weight)
    return ft


def wrap(d, text, ft, width):
    lines, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if d.textlength(t, font=ft) <= width:
            cur = t
        else:
            lines.append(cur); cur = w
    lines.append(cur)
    return lines


def header(d, title, sub, y=80):
    ft = f(58, "Bold")
    for ln in wrap(d, title, ft, W - 2 * M):
        d.text((M, y), ln, font=ft, fill=INK); y += 74
    y += 18
    d.text((M, y), sub, font=f(32), fill=MUTED)
    return y + 80


def footer(d, H, lines):
    y = H - 60 - 46 * len(lines)
    for ln in lines:
        d.text((M, y), ln, font=f(26), fill=MUTED); y += 46


T = {
 "uk": {
  "c1t": "Подивитися засідання можна, прийти — складно",
  "c1s": "Скільки з 50 міських рад це роблять, 2026",
  "c1": [("Транслюють сесії або вчасно викладають записи", 41),
         ("Заздалегідь повідомляють про засідання", 18),
         ("Публікують анонс, трансляцію і протокол голосування", 11),
         ("Пояснюють, як потрапити на засідання", 7),
         ("Пояснюють, як на ньому виступити", 2)],
  "c1n": "Львів і Полтава",
  "of": "з 50",
  "c2t": "Розділ на сайті є, а головного в ньому немає",
  "c2s": "Кількість міських рад із 50, 2026",
  "c2": [("Регуляторна діяльність", 46, "перелік чинних актів", 23),
         ("Гуманітарна допомога", 21, "порядок отримання й розподілу", 4),
         ("Компенсації за майно (єВідновлення)", 32, "рішення комісій", 18)],
  "has": "є розділ",
  "c3t": "Відкритість 50 міських рад",
  "c3s": "Бали зі 100, 2026",
  "avg": "середнє 50,1",
  "front": "прифронтові міста",
  "src1": "Джерело: «Прозорі міста» Transparency International",
  "src2": "Ukraine, Європейський індекс міст 2026. Інфографіка: ProMedia",
 },
 "en": {
  "c1t": "Easy to watch council meetings, hard to attend",
  "c1s": "How many of 50 Ukrainian city councils do this, 2026",
  "c1": [("Stream sessions or post recordings on time", 41),
         ("Announce meetings in advance", 18),
         ("Publish announcement, stream and voting record", 11),
         ("Explain how to attend a meeting", 7),
         ("Explain how to speak at one", 2)],
  "c1n": "Lviv and Poltava",
  "of": "of 50",
  "c2t": "The website section exists, the key content does not",
  "c2s": "Number of Ukrainian city councils out of 50, 2026",
  "c2": [("Regulatory activity", 46, "list of acts in force", 23),
         ("Humanitarian aid", 21, "rules for receiving and distributing it", 4),
         ("Property damage compensation (eVidnovlennia)", 32, "commission decisions", 18)],
  "has": "section exists",
  "c3t": "Openness of 50 Ukrainian city councils",
  "c3s": "Score out of 100, 2026",
  "avg": "average 50.1",
  "front": "frontline cities",
  "src1": "Source: Transparent Cities programme, Transparency International",
  "src2": "Ukraine, European City Index 2026. Infographic: ProMedia",
 },
}

CITIES = [("Вінниця","Vinnytsia",85,0),("Мукачево","Mukachevo",82,0),("Житомир","Zhytomyr",81,0),("Київ","Kyiv",74,0),
("Одеса","Odesa",72,1),("Луцьк","Lutsk",69,0),("Хмельницький","Khmelnytskyi",69,0),("Полтава","Poltava",67,0),
("Кропивницький","Kropyvnytskyi",65,0),("Запоріжжя","Zaporizhzhia",64,1),("Дніпро","Dnipro",62,0),("Миколаїв","Mykolaiv",58,1),
("Бровари","Brovary",57,0),("Чернігів","Chernihiv",57,0),("Львів","Lviv",56,0),("Чернівці","Chernivtsi",56,0),
("Охтирка","Okhtyrka",54,1),("Калуш","Kalush",53,0),("Стрий","Stryi",52,0),("Бориспіль","Boryspil",51,0),
("Шептицький","Sheptytskyi",51,0),("Бердичів","Berdychiv",50,0),("Кам'янське","Kamianske",50,0),("Коростень","Korosten",50,0),
("Харків","Kharkiv",50,1),("Кам'янець-Подільський","Kamianets-Podilskyi",47,0),("Коломия","Kolomyia",47,0),("Ужгород","Uzhhorod",47,0),
("Чорноморськ","Chornomorsk",47,1),("Кривий Ріг","Kryvyi Rih",45,0),("Павлоград","Pavlohrad",43,0),("Самар","Samar",43,0),
("Біла Церква","Bila Tserkva",42,0),("Олександрія","Oleksandriia",42,0),("Сміла","Smila",42,0),("Ніжин","Nizhyn",41,0),
("Суми","Sumy",40,1),("Умань","Uman",40,0),("Черкаси","Cherkasy",40,0),("Горішні Плавні","Horishni Plavni",39,0),
("Дрогобич","Drohobych",39,0),("Ізмаїл","Izmail",38,1),("Івано-Франківськ","Ivano-Frankivsk",36,0),("Ковель","Kovel",35,0),
("Рівне","Rivne",35,0),("Кременчук","Kremenchuk",34,0),("Первомайськ","Pervomaisk",31,0),("Ірпінь","Irpin",28,0),
("Шостка","Shostka",28,1),("Конотоп","Konotop",23,0)]
assert len(CITIES) == 50 and sum(1 for c in CITIES if c[3]) == 9


def bar(d, x, y, w, h, col):
    d.rounded_rectangle([x, y, x + max(w, 8), y + h], radius=4, fill=col)


def chart1(L):
    t = T[L]; H = 1350
    im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
    y = header(d, t["c1t"], t["c1s"]) + 10
    lab, val = f(31), f(40, "Bold")
    maxw = W - 2 * M - 210
    for i, (name, v) in enumerate(t["c1"]):
        for ln in wrap(d, name, lab, W - 2 * M):
            d.text((M, y), ln, font=lab, fill=INK); y += 42
        y += 8
        col = ORANGE if i == len(t["c1"]) - 1 else BLUE
        bw = maxw * v / 50
        bar(d, M, y, bw, 46, col)
        d.text((M + max(bw, 8) + 16, y - 2), f"{v} {t['of']}", font=val, fill=col)
        if i == len(t["c1"]) - 1:
            d.text((M + max(bw, 8) + 16 + d.textlength(f"{v} {t['of']}", font=val) + 14, y + 8), "— " + t["c1n"], font=f(28), fill=MUTED)
        y += 46 + 58
    footer(d, H, [t["src1"], t["src2"]])
    im.save(f"{OUT}/ti-vidkrytist-zasidannia-{L}.png")


def chart2(L):
    t = T[L]; H = 1350
    im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
    y = header(d, t["c2t"], t["c2s"])
    lab, val, sm = f(34, "SemiBold"), f(36, "Bold"), f(28)
    maxw = W - 2 * M - 120
    for name, a, sub, b in t["c2"]:
        for ln in wrap(d, name, lab, W - 2 * M):
            d.text((M, y), ln, font=lab, fill=INK); y += 46
        y += 10
        bar(d, M, y, maxw * a / 50, 40, GRAY)
        d.text((M + maxw * a / 50 + 14, y), str(a), font=val, fill=INK)
        d.text((M, y + 46), t["has"], font=sm, fill=MUTED)
        y += 92
        bar(d, M, y, maxw * b / 50, 40, BLUE)
        d.text((M + max(maxw * b / 50, 8) + 14, y), str(b), font=val, fill=BLUE)
        d.text((M, y + 46), sub, font=sm, fill=MUTED)
        y += 130
    footer(d, H, [t["src1"], t["src2"]])
    im.save(f"{OUT}/ti-vidkrytist-rozdily-{L}.png")


def chart3(L):
    t = T[L]; row = 46; top = 80
    H = 360 + row * 50 + 260
    im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
    y = header(d, t["c3t"], t["c3s"])
    # легенда прифронтових
    d.polygon([(M, y + 26), (M + 12, y + 4), (M + 24, y + 26)], fill=INK)
    d.text((M + 36, y - 4), t["front"], font=f(28), fill=MUTED)
    y += 70
    nf, vf = f(27), f(27, "Bold")
    x0 = M + 380; maxw = W - M - x0 - 70
    y0 = y
    ax = x0 + maxw * 50.1 / 100
    for yy in range(y0 - 10, y0 + row * 50, 14):
        d.line([(ax, yy), (ax, yy + 7)], fill=MUTED, width=2)
    for i, (uk, en, v, fr) in enumerate(CITIES):
        name = uk if L == "uk" else en
        col = BLUE if i < 3 else ORANGE if i >= 47 else GRAY
        d.text((M, y + 6), name, font=nf, fill=INK)
        if fr:
            tx = M + d.textlength(name, font=nf) + 12
            d.polygon([(tx, y + 32), (tx + 10, y + 14), (tx + 20, y + 32)], fill=INK)
        bar(d, x0, y + 8, maxw * v / 100, row - 16, col)
        tx = x0 + maxw * v / 100 + 8
        d.rectangle([tx, y + 6, tx + d.textlength(str(v), font=vf) + 6, y + 38], fill="white")
        d.text((tx + 3, y + 6), str(v), font=vf, fill=INK if col == GRAY else col)
        y += row
    d.text((ax + 8, y + 4), t["avg"], font=f(26, "SemiBold"), fill=INK)
    footer(d, H, [t["src1"], t["src2"]])
    im.save(f"{OUT}/ti-vidkrytist-50-mist-{L}.png")


for L in ("uk", "en"):
    chart1(L); chart2(L); chart3(L)
print("ok")
