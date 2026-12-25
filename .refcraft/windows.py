"""Готовит блок «Зажгите своё окно» из рендера facade-rear.jpg: сумеречный кадр и отдельный слой света в окнах.
Дом не дорисован: меняется только яркость кадра и свет за стёклами. Разметка окон снята по рендеру.
Запуск из корня проекта: python .refcraft/windows.py"""
import json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = 'site/src/content/renders/'
X0, Y0, X1, Y1 = CROP = (300, 100, 2350, 2000)
src = Image.open(R + 'facade-rear.jpg').convert('RGB').crop(CROP)
a = np.asarray(src).astype(np.float32) / 255
W, H = src.size
lum = a @ np.array([.299, .587, .114], np.float32)
step = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - e0) / (e1 - e0), 0, 1))

# 1. Сумерки: кадр темнее, контур и подсветка стен остаются яркими
house = np.zeros((H, W), np.float32); house[318 - Y0:1800 - Y0, 575 - X0:2055 - X0] = 1
led = step(.80, .93, lum) * house
warm = step(.22, .42, a[..., 0] - a[..., 2]) * step(.55, .8, lum) * house; warm[:1300 - Y0] *= .35
dark = np.power(a, 1.28) * np.array([.60, .545, .55], np.float32)
sky = (1 - house)[..., None]; dark = dark * (1 - sky) + dark * sky * np.array([.9, .97, 1.1], np.float32)
k = warm[..., None] * .62
out = dark * (1 - k) + a * np.array([.95, .8, .66], np.float32) * k
out = out * (1 - led[..., None]) + np.array([1, .95, .86], np.float32) * led[..., None]
glow = np.asarray(Image.fromarray((led * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(16))).astype(np.float32) / 255
out += glow[..., None] * np.array([.62, .42, .24], np.float32)
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(R + 'facade-dusk.webp', quality=84, method=6)

# 2. Окна: стёкла каждого и то, что стоит перед ними
TOP = {10: 430, 9: 568, 8: 707, 7: 845, 6: 981, 5: 1117, 4: 1253, 3: 1390, 2: 1528, 1: 1673}
SMALL = [(815, 865, [(816, 865)], (804, 866)), (1594, 1656, [(1594, 1622), (1627, 1656)], (1602, 1661)),
         (1751, 1813, [(1751, 1779), (1784, 1813)], (1761, 1822)), (1901, 1962, [(1901, 1928), (1933, 1962)], (1911, 1974))]
TALL = [((1006, 1063), [(931.5, 961), (967, 997.5), (1003, 1034), (1039, 1070)]),
        ((1076, 1129), [(1089, 1118), (1124, 1153), (1158, 1188), (1193, 1222.5)]),
        ((1392, 1446), [(1392.6, 1423), (1427.5, 1458.5), (1463, 1494), (1498.5, 1529)])]
cells = []
for f in range(1, 11):
    n = 10 - f; row = []
    for x0, x1, panes, basket in SMALL:
        t = TOP[f]; by = t + (62 if f == 1 else 44 + 3.1 * n)
        row.append((x0, t, x1, t + 66, [(p0, t, p1, t + 66) for p0, p1 in panes], (basket[0], by, basket[1], t + 120), 0))
    t = 1679 if f == 1 else 505 + 129.4 * n
    row.append((1284, t, 1343, t + 61, [(1284, t, 1311, t + 61), (1315, t, 1343, t + 61)], (1290, t + (59 if f == 1 else 41.6 + 2.9 * n), 1341, t + 120), 0))
    if f > 1:
        t = 428 + 135.86 * n
        for (b0, b1), panes in TALL:
            q = []
            for p0, p1 in panes: q += [(p0, max(t, 442), p1, t + 54), (p0, t + 58.5, p1, t + 112)]
            by = t + 75 + 3.56 * n
            row.append((panes[0][0], max(t, 442), panes[3][1], t + 112, q, (b0, by, b1, by + 28.5), 1))
    cells += [(f, *c) for c in sorted(row)]

S = 4; rng = np.random.default_rng(7)
rgb = np.zeros((H, W, 3), np.float32); al = np.zeros((H, W), np.float32); table = []
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
for f, x0, y0, x1, y1, panes, basket, tall in cells:
    bx = (int(x0) - X0 - 4, int(y0) - Y0 - 4, int(x1) - X0 + 5, int(y1) - Y0 + 5); w, h = bx[2] - bx[0], bx[3] - bx[1]
    m = Image.new('L', (w * S, h * S)); d = ImageDraw.Draw(m)
    q = lambda r: [(r[0] - X0 - bx[0]) * S, (r[1] - Y0 - bx[1]) * S, (r[2] - X0 - bx[0]) * S, (r[3] - Y0 - bx[1]) * S]
    for p in panes: d.rectangle(q(p), fill=255)
    d.rectangle(q(basket), fill=0)
    m = np.asarray(m.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    sl = (slice(bx[1], bx[3]), slice(bx[0], bx[2]))
    if f > 1 and not (f == 10 and x0 == 1284): m = m * (.12 + .88 * step(.10, .24, lum[sl]))  # низ корзины этажом выше остаётся тёмным
    u = (xx[sl] - (x0 - X0)) / (x1 - x0); v = (yy[sl] - (y0 - Y0)) / (y1 - y0)
    lx, ly = rng.uniform(.25, .75), rng.uniform(.0, .22)
    lamp = np.exp(-(((u - lx) / .5) ** 2 + ((v - ly) / .55) ** 2))
    tone = rng.uniform(0, 1)
    hi = np.array([1, .87, .62]) * (1 - tone) + np.array([1, .93, .78]) * tone
    lo = np.array([.80, .47, .22]) * (1 - tone) + np.array([.86, .60, .36]) * tone
    c = lo + (hi - lo) * np.clip(lamp * .95 + .16, 0, 1)[..., None]
    if rng.random() < .6:  # шторы по краям
        edge = step(.24, .38, np.abs(u - .5)); c *= (1 - edge * (.18 + .12 * np.sin(u * (x1 - x0) * 1.1)))[..., None]
    c = c * .93 + a[sl] * .07
    rgb[sl] = np.where(m[..., None] > al[sl][..., None], c, rgb[sl]); al[sl] = np.maximum(al[sl], m)
    table.append([f, *[round(v, 4) for v in ((x0 - X0) / W, (y0 - Y0) / H, (x1 - x0) / W, (y1 - y0) / H)], tall])
lit = np.dstack([rgb, al]); Image.fromarray((np.clip(lit, 0, 1) * 255).astype(np.uint8), 'RGBA').save(R + 'facade-lit.webp', quality=86, method=6)
head = '// Собрано скриптом .refcraft/windows.py: этаж, x, y, ширина, высота в долях кадра, лоджия ли это\n'
open('site/src/content/windows.ts', 'w', encoding='utf8', newline='\n').write(head + 'export const windows: [number, number, number, number, number, number][] = ' + json.dumps(table) + ';\n')
print(W, H, len(table))
