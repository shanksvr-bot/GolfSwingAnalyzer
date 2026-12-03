"""Generates the home-screen icons: a skeleton golfer at address, drawn in the app's overlay colors.
Run: python3 make_icons.py   (needs Pillow). Writes apple-touch-icon.png, icon-192.png, icon-512.png."""
from PIL import Image, ImageDraw
import math

S = 1024                      # design space; output is downscaled from 2x this for clean edges
GREEN, RED, ORANGE, WHITE = (61, 255, 138), (255, 69, 58), (255, 159, 10), (245, 247, 242)
BG_TOP, BG_BOTTOM = (31, 92, 66), (12, 24, 18)

# --- golfer at address, side-on, facing right toward the ball (raw coordinates, auto-fitted below) ---
head = (590, 262)
shoulder = (520, 382)
hip = (372, 596)
elbow_lead, elbow_trail = (548, 506), (584, 492)
hands = (592, 628)
club_head = (748, 912)
ball = (812, 922)
legs = [  # hip -> knee -> ankle -> toe
    [hip, (470, 766), (432, 936), (524, 948)],
    [hip, (424, 780), (366, 936), (452, 948)],
]
arc_c, arc_rx, arc_ry = (470, 560), 400, 440   # swing arc, drawn behind the golfer
arc_from, arc_to = 62, -205                    # degrees (screen coords, clockwise from +x)

bones = [(shoulder, hip), (shoulder, elbow_lead), (elbow_lead, hands), (shoulder, elbow_trail), (elbow_trail, hands)]
for leg in legs:
    bones += list(zip(leg, leg[1:]))
joints = [shoulder, hip, elbow_lead, elbow_trail, hands] + [p for leg in legs for p in leg[1:3]]
HEAD_R = 60

def arc_pt(deg):
    a = math.radians(deg)
    return (arc_c[0] + arc_rx * math.cos(a), arc_c[1] + arc_ry * math.sin(a))

# --- fit everything into the canvas with even margins ---
pts = [head, (head[0] - HEAD_R, head[1] - HEAD_R), (head[0] + HEAD_R, head[1] + HEAD_R), club_head, ball]
pts += [p for b in bones for p in b]
pts += [arc_pt(arc_from + (arc_to - arc_from) * i / 40) for i in range(41)]
x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts)
y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
SCALE = 0.80 * S / max(x1 - x0, y1 - y0)
CX, CY = (x0 + x1) / 2, (y0 + y1) / 2
T = lambda p: ((p[0] - CX) * SCALE + S / 2, (p[1] - CY) * SCALE + S / 2)

def render(size, path=None):
    k = 2          # supersample factor
    W = S * k
    img = Image.new('RGB', (W, W))
    d = ImageDraw.Draw(img)
    for y in range(W):
        t = y / (W - 1)
        d.line([(0, y), (W, y)], fill=tuple(int(BG_TOP[i] + (BG_BOTTOM[i] - BG_TOP[i]) * t) for i in range(3)))

    def line(a, b, w, col):
        a, b = (a[0] * k, a[1] * k), (b[0] * k, b[1] * k)
        d.line([a, b], fill=col, width=int(w * k))
        r = w * k / 2
        for c in (a, b):
            d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=col)

    def dot(c, r, col):
        c = (c[0] * k, c[1] * k); r *= k
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=col)

    # ground line
    gy = T((0, 960))[1]
    line((S * 0.14, gy), (S * 0.86, gy), 9, (200, 214, 205))
    # swing arc (dashed)
    n = 26
    for i in range(n):
        a = arc_pt(arc_from + (arc_to - arc_from) * i / n)
        b = arc_pt(arc_from + (arc_to - arc_from) * (i + 0.55) / n)
        line(T(a), T(b), 12, ORANGE)
    # club + ball
    line(T(hands), T(club_head), 14, WHITE)
    dot(T(club_head), 20, WHITE)
    dot(T(ball), 28, WHITE)
    # skeleton
    for a, b in bones:
        line(T(a), T(b), 25, GREEN)
    hc = T(head); r = HEAD_R * SCALE
    d.ellipse([(hc[0] - r) * k, (hc[1] - r) * k, (hc[0] + r) * k, (hc[1] + r) * k], outline=GREEN, width=int(22 * k))
    # neck: from the head ring down to the shoulder
    ang = math.atan2(shoulder[1] - head[1], shoulder[0] - head[0])
    neck_start = (hc[0] + math.cos(ang) * r, hc[1] + math.sin(ang) * r)
    line(neck_start, T(shoulder), 22, GREEN)
    for j in joints:
        dot(T(j), 24, RED)

    out = img.resize((size, size), Image.LANCZOS)
    if path:
        out.save(path, optimize=True)
    return out

if __name__ == '__main__':
    render(180, 'apple-touch-icon.png')   # iOS home screen (iOS rounds the corners itself)
    render(192, 'icon-192.png')           # web app manifest
    render(512, 'icon-512.png')
    render(1024, 'icon-preview-1024.png')
    print('icons written')
