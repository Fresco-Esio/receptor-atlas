"""Sulci and interior lines from Gray 720: the darkest engraving lines inside the silhouette, thinned to centre-lines
(Zhang-Suen), each skeleton component reduced to its longest path, long paths kept, simplified (Douglas-Peucker).

usage: sulci720.py SRC OUT.json DARK MIN_LEN ERODE [box x0,y0,x1,y1]
Writes {"paths": [[[x,y],...], ...]} in plate px (600 x 526).
"""
import json, sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
DARK = float(sys.argv[3]) if len(sys.argv) > 3 else 55
MIN_LEN = float(sys.argv[4]) if len(sys.argv) > 4 else 18
ERODE = int(sys.argv[5]) if len(sys.argv) > 5 else 6
BOX = [float(v) for v in sys.argv[6].split(',')] if len(sys.argv) > 6 else None
TOL = 0.8

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(float)
lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
H, W = lum.shape

# silhouette (same as trace720.py): white background flood from the border, opened, largest blob, holes filled
white = lum >= 236
border = np.zeros((H, W), bool); border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
def flood(seed, passable):
    seen = np.zeros((H, W), bool); dq = deque()
    for y, x in zip(*np.nonzero(seed)):
        if not seen[y, x]: seen[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and not seen[ny, nx] and passable[ny, nx]:
                seen[ny, nx] = True; dq.append((ny, nx))
    return seen
bg = flood(border & white, white)
fg = Image.fromarray(((~bg) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
fg = np.asarray(fg) > 127
lab = np.zeros((H, W), int); k = 0; sizes = []
for y in range(H):
    for x in range(W):
        if fg[y, x] and lab[y, x] == 0:
            k += 1; cnt = 0; dq = deque([(y, x)]); lab[y, x] = k
            while dq:
                cy, cx = dq.popleft(); cnt += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < H and 0 <= nx < W and fg[ny, nx] and lab[ny, nx] == 0:
                        lab[ny, nx] = k; dq.append((ny, nx))
            sizes.append(cnt)
blob = lab == (int(np.argmax(sizes)) + 1)
inside = ~flood(border & ~blob, ~blob)
# keep the interior (eroded away from the outline)
core = inside.copy()
for _ in range(ERODE):
    core = core & np.roll(core, 1, 0) & np.roll(core, -1, 0) & np.roll(core, 1, 1) & np.roll(core, -1, 1)
import os
MODE = os.environ.get("MODE", "dark")
mask = ((lum < DARK) if MODE == "dark" else (lum > DARK)) & core
if BOX:
    x0, y0, x1, y1 = [int(v) for v in BOX]
    keep = np.zeros_like(mask); keep[y0:y1, x0:x1] = True; mask = mask & keep
# close small pinholes so the dark lines are continuous before thinning
mi = Image.fromarray((mask * 255).astype(np.uint8))
if os.environ.get("CLOSE", "1") == "1": mi = mi.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
mask = np.asarray(mi) > 127

def neighbours(img):
    p = np.pad(img, 1)
    P2 = p[:-2, 1:-1]; P3 = p[:-2, 2:]; P4 = p[1:-1, 2:]; P5 = p[2:, 2:]
    P6 = p[2:, 1:-1]; P7 = p[2:, :-2]; P8 = p[1:-1, :-2]; P9 = p[:-2, :-2]
    return P2, P3, P4, P5, P6, P7, P8, P9

def thin(img):
    img = img.copy().astype(np.uint8)
    while True:
        changed = False
        for step in (0, 1):
            P2, P3, P4, P5, P6, P7, P8, P9 = [n.astype(np.uint8) for n in neighbours(img)]
            seq = [P2, P3, P4, P5, P6, P7, P8, P9, P2]
            A = sum(((seq[i] == 0) & (seq[i + 1] == 1)).astype(np.uint8) for i in range(8))
            B = P2 + P3 + P4 + P5 + P6 + P7 + P8 + P9
            if step == 0:
                c1 = (P2 * P4 * P6) == 0; c2 = (P4 * P6 * P8) == 0
            else:
                c1 = (P2 * P4 * P8) == 0; c2 = (P2 * P6 * P8) == 0
            rem = (img == 1) & (B >= 2) & (B <= 6) & (A == 1) & c1 & c2
            if rem.any():
                img[rem] = 0; changed = True
        if not changed:
            break
    return img

sk = thin(mask.astype(np.uint8)).astype(bool)

# components of the skeleton, each reduced to its longest path (tree diameter)
N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
seen = np.zeros_like(sk)
paths = []
def bfs(start, nodes):
    dist = {start: 0}; prev = {start: None}; dq = deque([start]); far = start
    while dq:
        c = dq.popleft()
        if dist[c] > dist[far]: far = c
        for dy, dx in N8:
            n = (c[0] + dy, c[1] + dx)
            if n in nodes and n not in dist:
                dist[n] = dist[c] + 1; prev[n] = c; dq.append(n)
    return far, dist, prev
if os.environ.get("BRANCH") == "1":
    # split the skeleton at junctions; each branch is a component of the skeleton without its junction pixels
    deg = np.zeros(sk.shape, int)
    for dy, dx in N8:
        deg += np.roll(np.roll(sk.astype(int), -dy, 0), -dx, 1) * sk
    junc = sk & (deg >= 3)
    seg = sk & ~junc
    lab2 = np.zeros(sk.shape, int); kk = 0
    for y0, x0 in zip(*np.nonzero(seg)):
        if lab2[y0, x0]: continue
        kk += 1; comp = []; dq = deque([(y0, x0)]); lab2[y0, x0] = kk
        while dq:
            c = dq.popleft(); comp.append(c)
            for dy, dx in N8:
                n = (c[0] + dy, c[1] + dx)
                if 0 <= n[0] < H and 0 <= n[1] < W and seg[n] and not lab2[n]:
                    lab2[n] = kk; dq.append(n)
        cs = set(comp)
        if len(comp) < 3: continue
        ends = [c for c in comp if sum(((c[0] + dy, c[1] + dx) in cs) for dy, dx in N8) <= 1]
        start = ends[0] if ends else comp[0]
        A_, _, _ = bfs(start, cs)
        B_, dist, prev = bfs(A_, cs)
        path = []; c = B_
        while c is not None: path.append(c); c = prev[c]
        L = 0.0
        for p, q in zip(path, path[1:]):
            L += 1.414 if (p[0] != q[0] and p[1] != q[1]) else 1.0
        if L < MIN_LEN: continue
        paths.append((L, [(float(x) + 0.5, float(y) + 0.5) for y, x in path]))
else:
    ys, xs = np.nonzero(sk)
    for y0, x0 in zip(ys, xs):
        if seen[y0, x0]: continue
        comp = set(); dq = deque([(y0, x0)]); seen[y0, x0] = True
        while dq:
            c = dq.popleft(); comp.add(c)
            for dy, dx in N8:
                n = (c[0] + dy, c[1] + dx)
                if 0 <= n[0] < H and 0 <= n[1] < W and sk[n] and not seen[n]:
                    seen[n] = True; dq.append(n)
        if len(comp) < MIN_LEN: continue
        A_, _, _ = bfs(next(iter(comp)), comp)
        B_, dist, prev = bfs(A_, comp)
        path = []; c = B_
        while c is not None: path.append(c); c = prev[c]
        # path length in px (8-neighbour steps, diagonal 1.414)
        L = 0.0
        for p, q in zip(path, path[1:]):
            L += 1.414 if (p[0] != q[0] and p[1] != q[1]) else 1.0
        if L < MIN_LEN: continue
        paths.append((L, [(float(x) + 0.5, float(y) + 0.5) for y, x in path]))


def dp(pts, tol):
    if len(pts) < 3: return pts
    a_, b_ = pts[0], pts[-1]; d = b_ - a_; Ln = np.hypot(*d)
    dist = np.hypot(*(pts - a_).T) if Ln == 0 else np.abs(d[0] * (pts[:, 1] - a_[1]) - d[1] * (pts[:, 0] - a_[0])) / Ln
    i = int(np.argmax(dist))
    if dist[i] > tol:
        return np.concatenate([dp(pts[:i + 1], tol)[:-1], dp(pts[i:], tol)])
    return np.stack([a_, b_])

out = []
for L, pts in sorted(paths, key=lambda t: -t[0]):
    arr = dp(np.array(pts, float), TOL)
    out.append({'len': round(L, 1), 'pts': [[round(float(x), 1), round(float(y), 1)] for x, y in arr]})
json.dump({'dark': DARK, 'minLen': MIN_LEN, 'erode': ERODE, 'count': len(out), 'paths': out}, open(OUT, 'w'))
print('skeleton px', int(sk.sum()), 'paths kept', len(out), 'lengths', [round(p['len']) for p in out][:40], file=__import__('sys').stderr)
