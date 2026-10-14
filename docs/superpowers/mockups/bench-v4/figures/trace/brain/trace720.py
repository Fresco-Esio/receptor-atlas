"""Trace the outer silhouette of Gray 720 (plate px, 600 x 526) as a smooth closed outline.

Steps: white background flood-filled from the border; foreground opened (text and leader lines removed);
largest blob kept; holes filled; pixel boundary traced (Moore neighbour); arc-length resampled; Gaussian
smoothed on the closed curve; Douglas-Peucker thinned; written as JSON points for brain-grays.js.
"""
import json, math, sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1]
OUT = sys.argv[2]
WHITE = 236
SIGMA = float(sys.argv[3]) if len(sys.argv) > 3 else 3.0   # arc-length px of the Gaussian
TOL = float(sys.argv[4]) if len(sys.argv) > 4 else 0.9      # Douglas-Peucker tolerance, px

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(float)
lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
H, W = lum.shape
white = lum >= WHITE

def flood(seed_mask, passable):
    seen = np.zeros((H, W), bool)
    dq = deque()
    for y, x in zip(*np.nonzero(seed_mask)):
        if not seen[y, x]:
            seen[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and not seen[ny, nx] and passable[ny, nx]:
                seen[ny, nx] = True; dq.append((ny, nx))
    return seen

border = np.zeros((H, W), bool)
border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
bg = flood(border & white, white)
fg = ~bg
# opening: remove strokes thinner than 5 px (labels, leaders)
m = Image.fromarray((fg * 255).astype(np.uint8))
m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
fg = np.asarray(m) > 127
# largest connected component (4-connected)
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
big = int(np.argmax(sizes)) + 1
blob = lab == big
# fill holes: anything not reachable from the border through non-blob pixels
outside = flood(border & ~blob, ~blob)
filled = ~outside
print('blob px', int(blob.sum()), 'filled px', int(filled.sum()), 'components', k, file=sys.stderr)

# boundary tracing (Moore neighbour, clockwise) on the filled mask
NB = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]  # clockwise from north

def boundary(mask):
    # topmost row, leftmost pixel of that row: a boundary pixel with background to its west
    y0 = int(np.nonzero(mask.any(1))[0][0])
    x0 = int(np.nonzero(mask[y0])[0][0])
    start = (y0, x0)
    cur = start
    bpos = (y0, x0 - 1)
    contour = [cur]
    for _ in range(400000):
        dv = (bpos[0] - cur[0], bpos[1] - cur[1])
        j = NB.index(dv)
        found = None
        prev = bpos
        for i in range(1, 9):
            d = (j + i) % 8
            p = (cur[0] + NB[d][0], cur[1] + NB[d][1])
            if 0 <= p[0] < H and 0 <= p[1] < W and mask[p]:
                found = p
                break
            prev = p
        if found is None:
            break
        bpos = prev
        cur = found
        if cur == start:
            break
        contour.append(cur)
    return contour

pix = boundary(filled)
P = np.array([[x + 0.5, y + 0.5] for y, x in pix], float)
# resample at 1 px arc length
seg = np.hypot(*(np.roll(P, -1, 0) - P).T)
cum = np.concatenate([[0], np.cumsum(seg)])
Ltot = cum[-1]
n = int(Ltot)
s = np.linspace(0, Ltot, n, endpoint=False)
Pc = np.concatenate([P, P[:1]])
X = np.interp(s, cum, Pc[:, 0]); Y = np.interp(s, cum, Pc[:, 1])
# Gaussian along the closed curve
r = int(3 * SIGMA)
g = np.exp(-0.5 * (np.arange(-r, r + 1) / SIGMA) ** 2); g /= g.sum()
def smooth(v):
    ext = np.concatenate([v[-r:], v, v[:r]])
    return np.convolve(ext, g, mode='valid')
Xs, Ys = smooth(X), smooth(Y)
Q = np.stack([Xs, Ys], 1)
# Douglas-Peucker on the closed loop: split at the two farthest points
def dp(pts, tol):
    if len(pts) < 3:
        return pts
    a_, b_ = pts[0], pts[-1]
    d = b_ - a_; L = math.hypot(*d)
    if L == 0:
        dist = np.hypot(*(pts - a_).T)
    else:
        dist = np.abs(d[0] * (pts[:, 1] - a_[1]) - d[1] * (pts[:, 0] - a_[0])) / L
    i = int(np.argmax(dist))
    if dist[i] > tol:
        left = dp(pts[:i + 1], tol); right = dp(pts[i:], tol)
        return np.concatenate([left[:-1], right])
    return np.stack([a_, b_])
i0 = 0
i1 = int(np.argmax(np.hypot(*(Q - Q[0]).T)))

part1 = dp(Q[i0:i1 + 1], TOL)
part2 = dp(np.concatenate([Q[i1:], Q[:1]]), TOL)
simp = np.concatenate([part1[:-1], part2[:-1]])
out = {
    'source': SRC, 'sigma': SIGMA, 'tol': TOL, 'n_raw': int(len(P)), 'n_simplified': int(len(simp)),
    'bbox': [float(Xs.min()), float(Ys.min()), float(Xs.max()), float(Ys.max())],
    'points': [[round(float(x), 1), round(float(y), 1)] for x, y in simp],
    'smoothed_dense': [[round(float(x), 2), round(float(y), 2)] for x, y in Q[::4]],
}
json.dump(out, open(OUT, 'w'))
print(json.dumps({k: out[k] for k in ['n_raw', 'n_simplified', 'bbox']}), file=sys.stderr)
