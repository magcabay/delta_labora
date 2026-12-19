# Builds a rigged, animated GLB from the Gemini drawings (front, side, back):
#   blender -b -P build.py -- <id> <out.glb>
# The front drawing gives width, the side drawing gives depth, all three give the colours.
# Blender axes: X = right in the front drawing, -Y = the way the face looks, Z = up. Metres.
import math
import os
import sys
import bpy
import numpy as np
import openvdb
from mathutils import Vector

ID, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
HERE = os.path.dirname(os.path.abspath(__file__))
H, VOXEL, FACES, TEXTURE = 1.65, .004, 22000, 2048
# The drawings share one set of proportions.
CHIN, CROTCH, ARMPIT, NECK, SHOULDER_TOP = 1.234, .62, 1.0, 1.215, 1.165
SHOULDER, ELBOW, WRIST, HAND = (.15, 1.105), (.285, .985), (.405, .825), (.53, .675)
HIP, KNEE, ANKLE = .66, .365, .13
COAT = ID.endswith('-lab')
if COAT: CROTCH = .485  # One piece down to the hem of the coat.
bpy.ops.wm.read_factory_settings(use_empty=True)
smooth = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(v, float) - a) / (b - a), 0, 1))


def spread(mask):
    out = mask.copy()
    out[1:] |= mask[:-1]; out[:-1] |= mask[1:]; out[:, 1:] |= mask[:, :-1]; out[:, :-1] |= mask[:, 1:]
    return out


def blur(a, radius, axes=(0, 1)):
    k = np.exp(-.5 * (np.arange(-3 * radius, 3 * radius + 1) / radius) ** 2); k /= k.sum()
    for axis in axes:
        pad = [(0, 0)] * a.ndim; pad[axis] = (3 * radius, 3 * radius)
        p = np.pad(a, pad, 'edge'); total = 0
        for i, w in enumerate(k):
            cut = [slice(None)] * a.ndim; cut[axis] = slice(i, i + a.shape[axis])
            total = total + w * p[tuple(cut)]
        a = total
    return a


class Drawing:
    """A drawing with its silhouette; row 0 is the bottom. Colours grow past the silhouette."""
    def __init__(self, name):
        image = bpy.data.images.load(os.path.join(HERE, 'drawings', name + '.jpg'))
        w, h = image.size
        rgb = np.array(image.pixels[:], np.float32).reshape(h, w, 4)[..., :3]
        bpy.data.images.remove(image)
        calm = blur(rgb, 1)
        # The background is smooth: walk inwards from the rim until the colour jumps.
        flat = np.zeros((h, w), bool)
        flat[:, 1:-1] = np.abs(calm[:, 2:] - calm[:, :-2]).max(-1) < .02
        flat[1:-1] &= np.abs(calm[2:] - calm[:-2]).max(-1) < .02
        gray = (calm.max(-1) - calm.min(-1) < .075) & (calm.mean(-1) > .55)
        free = flat & gray
        if COAT:  # The coat is as light as the background, but not as blue.
            tint = blur(rgb, 2); free &= tint[..., 2] - tint[..., 0] > .014
        back = np.zeros_like(free); back[:, :3] = back[:, -3:] = back[-3:] = back[:3] = True
        while True:
            grown = spread(back) & (free | back)
            if (grown == back).all(): break
            back = grown
        mask = ~spread(spread(back))
        # Keep the one big shape.
        body = np.zeros_like(mask); body[h // 2 - 40:h // 2 + 40, w // 2 - 20:w // 2 + 20] = True
        body &= mask
        while True:
            grown = spread(body) & mask
            if (grown == body).all(): break
            body = grown
        rows = np.flatnonzero(body.sum(1) > 2)
        self.mask, self.low, self.step = body, rows[0], H / (rows[-1] - rows[0] + 1)
        self.w, self.h = w, h
        # Colours grow outwards from a little inside the edge.
        rim = ~body
        for _ in range(6): rim = spread(rim)
        # Background seen through the locks of hair is not hair.
        wall = np.median(calm[back], 0); high = (np.arange(h) - self.low) * self.step
        away = np.abs(np.arange(w) - np.flatnonzero(body.any(0)).mean()) * self.step
        holes = (np.abs(calm - wall).max(-1) < .09) & ((high[:, None] > 1.46) | ((high[:, None] > 1.17) & (away[None] > .115) & (not name.endswith('-side'))))
        rim |= spread(spread(spread(holes)))
        solid = ~rim; rgb = np.where(solid[..., None], rgb, 0); known = solid
        for _ in range(70):
            total, count = np.zeros_like(rgb), np.zeros((h, w), np.float32)
            for axis, way in ((0, 1), (0, -1), (1, 1), (1, -1)):
                total += np.roll(rgb * known[..., None], way, axis); count += np.roll(known, way, axis)
            new = ~known & (count > 0)
            rgb[new] = total[new] / count[new][:, None]; known = known | new
        self.rgb, self.known = rgb, known
        print(name, 'rows', rows[0], rows[-1], 'of', h)

    def row(self, z): return np.clip((np.asarray(z) / self.step + self.low).astype(int), 0, self.h - 1)

    def save(self, name, soft=0):
        rgb = blur(self.rgb, soft) if soft else self.rgb
        image = bpy.data.images.new(name, self.w, self.h)
        image.pixels = np.dstack([rgb, np.ones(rgb.shape[:2], np.float32)]).astype(np.float32).ravel()
        image.pack()
        return image


def have(name): return os.path.exists(os.path.join(HERE, 'drawings', name + '.jpg'))


front, back = Drawing(ID), Drawing(ID + '-back')
side_of = ID if have(ID + '-side') else 'kasif'
if side_of != ID: print('NOTE: no side drawing for', ID, '- depth comes from', side_of)
side = Drawing(side_of + '-side')
# Bodies without a hood or long hair tell how deep and wide the others are underneath.
plain = side if ID in ('kasif', 'kasif-lab', 'mucit') else Drawing('mucit-side')
slim = front if ID in ('kasif', 'kasif-lab', 'gozlemci') else Drawing('gozlemci')

# Middle of each drawing: halfway between the trouser legs.
def middle(d, lo=.35, hi=.6):
    edge = [np.flatnonzero(d.mask[r]) for r in range(d.row(lo), d.row(hi))]
    return float(np.median([(e[0] + e[-1]) / 2 for e in edge if len(e)]))


front.mid, back.mid, slim.mid = middle(front), middle(back), middle(slim)
side.mid = middle(side, .55, .68); plain.mid = middle(plain, .55, .68)
if side_of != ID:
    # Stand-in until the side drawing exists: the other head and shoes in this one's colours.
    level = (np.arange(side.h) - side.low) * side.step
    def tones(d, lo_, hi_, cut):
        part = d.rgb[d.row(lo_):d.row(hi_)][d.mask[d.row(lo_):d.row(hi_)]]; light = part.mean(1)
        return np.median(part[light < np.quantile(light, cut)], 0), np.median(part[light > np.quantile(light, 1 - cut)], 0)
    (hair_a, _), (hair_b, _) = tones(side, 1.5, 1.6, .9), tones(back, 1.5, 1.6, .9)
    cheek = lambda d: np.median(d.rgb[d.row(1.27):d.row(1.30), int(d.mid - .03 / d.step):int(d.mid + .03 / d.step)].reshape(-1, 3), 0)
    other = Drawing(side_of); other.mid = middle(other); skin_a, skin_b = cheek(other), cheek(front)
    rgb = side.rgb; skin = smooth((rgb[..., 0] - rgb[..., 2]), .16, .30)[..., None]
    head_ = (level > CHIN - .06)[:, None, None]
    rgb = np.where(head_, rgb * (skin * skin_b / skin_a + (1 - skin) * hair_b / hair_a), rgb)
    teal = (smooth(rgb[..., 1] - rgb[..., 0], .08, .2) * (level < .16)[:, None])[..., None]
    side.rgb = np.clip(rgb * (1 - teal) + teal * np.array([.13, .42, .28]) * (rgb.mean(-1, keepdims=True) / .5), 0, 1).astype(np.float32)

xs = np.arange(-.62, .62, VOXEL); zs = np.arange(-.02, H + .03, VOXEL); ys = np.arange(-.3, .36, VOXEL)
nx, nz = len(xs), len(zs)
col = np.clip((xs / front.step + front.mid).round().astype(int), 0, front.w - 1)
M = front.mask[front.row(np.clip(zs, 0, H - .003))][:, col]
M[(zs < 0) | (zs > H)] = False
M |= M[:, ::-1] & (np.abs(xs) > .2)[None] & (zs < 1.0)[:, None]  # both hands alike


def depth(d):
    """Front and back of the side silhouette for every height."""
    lo, hi = np.full(nz, np.nan), np.full(nz, np.nan)
    for k, z in enumerate(zs):
        if 0 <= z <= H:
            e = np.flatnonzero(d.mask[d.row(z)])
            if len(e): lo[k], hi[k] = (e[0] - d.mid) * d.step, (e[-1] - d.mid) * d.step
    ok = ~np.isnan(lo); i = np.arange(nz)
    return np.interp(i, i[ok], lo[ok]), np.interp(i, i[ok], hi[ok])


def median(a, n): return np.median(np.lib.stride_tricks.sliding_window_view(np.pad(a, n, 'edge'), 2 * n + 1), axis=1)


lo, hi = depth(side); plo, phi = depth(plain)
tail = ID == 'mucit'; long_hair = ID == 'astronom'
full_hi = hi.copy()
if tail:  # The ponytail is a part of its own.
    up = zs > 1.2; hi = np.where(up, np.minimum(hi, np.interp(zs, [1.2, 1.3, 1.4, 1.5, 1.58, 1.65], [.05, .115, .15, .135, .07, 0])), hi)
if long_hair:
    low = zs < 1.2; hi = np.where(low & (zs > .85), np.minimum(hi, phi), hi)
if side_of != ID: body_ = zs < 1.24; lo, hi = np.where(body_, plo, lo), np.where(body_, phi, hi)
# The far shoe peeks out in front of the near one.
shoe = zs < .16
# The nose is a bump in the middle of the face, not a ridge across it.
face = (zs > CHIN + .012) & (zs < 1.47)
calm = lo.copy(); calm[face] = np.interp(zs[face], [CHIN + .012, 1.28, 1.40, 1.47],
    [lo[face][0], np.interp(1.275, zs, lo), np.interp(1.405, zs, lo) , lo[face][-1]])
nose = np.clip(calm - lo, 0, .05) * face
lo = np.where(face, np.maximum(lo, calm), lo)
keep = lambda a: np.where(shoe, a, blur(a[:, None], 2, (0,))[:, 0])
lo, hi = keep(median(lo, 2)), keep(median(hi, 2))
# Locks of hair would leave steps all around the head: the skull takes the calm outline, the locks become thin.
skull = smooth(zs, CHIN + .02, CHIN + .06)
def even(a, n, r): return a * (1 - skull) + skull * blur(median(a, n)[:, None], r, (0,))[:, 0]
lo, hi = even(lo, 8, 6), even(hi, 8, 6)
left, right_ = np.zeros(nz), np.zeros(nz)
for k in range(nz):
    c = np.flatnonzero(M[k] & (np.abs(xs) < .3))
    if len(c): left[k], right_[k] = xs[c[0]], xs[c[-1]]
W = slim.mask[slim.row(np.clip(zs, 0, H - .003))][:, np.clip((xs / slim.step + slim.mid).round().astype(int), 0, slim.w - 1)]
jaw = np.array([np.abs(xs[np.flatnonzero(r & (np.abs(xs) < .3))]).max(initial=0) for r in W])
if slim is not front:  # Hair beside the face is not face.
    low = zs < 1.42; left, right_ = np.where(low, np.maximum(left, -jaw), left), np.where(low, np.minimum(right_, jaw), right_)
left, right_ = even(left, 8, 6), even(right_, 8, 6)
# The top closes like a dome.
TOP = H - .004
cap = np.sqrt(np.clip(1 - ((zs - (TOP - .14)) / .14).clip(0, 1) ** 2, 0, 1))
centre = float(np.interp(TOP - .14, zs, (lo + hi) / 2)); on_top = zs > TOP - .14
at_top = lambda a: float(np.interp(TOP - .14, zs, a))
for a, m in ((lo, centre), (hi, centre), (left, 0), (right_, 0)): a[on_top] = m + (at_top(a) - m) * cap[on_top]

NONE = 9.
y0, y1 = np.full((nz, nx), NONE), np.full((nz, nx), -NONE)  # union of depth intervals, one part at a time
parts = []
def dome(a, b, p):
    t = np.clip(np.abs((xs - (a + b) / 2) / ((b - a) / 2)), 0, 1)
    return np.where((xs >= a) & (xs <= b), (1 - t ** p) ** (1 / p), np.nan)


trunk0, trunk1 = np.full((nz, nx), NONE), np.full((nz, nx), -NONE)
armpit_row = np.searchsorted(zs, ARMPIT - .03)
# Torso width where there is air between arm and body.
widths = []
for k in range(np.searchsorted(zs, .86), np.searchsorted(zs, .96)):
    c = nx // 2
    while M[k, c]: c += 1
    widths.append(xs[c - 1])
half = float(np.median(widths)); del armpit_row
print('torso half width', round(half, 3))
for k, z in enumerate(zs):
    on = M[k].copy()
    if not on.any(): continue
    if z < 1.235: on &= np.abs(xs) < np.interp(z, [0, .9, .97, 1.08, 1.15, 1.19, 1.225, 1.235], [.25, .25, half + .004, half - .005, half - .025, .125, .125, .3])
    if long_hair and 1.15 < z < CHIN: on &= np.abs(xs) <= jaw[k] + .004
    if tail and 1.17 < z < 1.24: on = M[k] & (np.abs(xs) < .2)
    if z < .72: on &= np.abs(xs) < .24
    if CROTCH < z < ARMPIT - .02:
        c = np.flatnonzero(~on); m_ = nx // 2
        on[:c[c < m_].max(initial=0)] = False; on[c[c > m_].min(initial=nx - 1):] = False
    c = np.flatnonzero(on)
    if not len(c): continue
    runs = []
    if z < CROTCH - .01:
        for s in (-1, 1):
            e = c[xs[c] * s > 0]
            if len(e): runs.append((xs[e[0]], xs[e[-1]]))
    else: runs = [(xs[c[0]], xs[c[-1]])]
    p = 3 if z < .14 else 2.3 if z < CROTCH else 2.7 if z < 1.1 else 2.2
    for a, b in runs:
        d = dome(a, b, p); ok = ~np.isnan(d)
        f, g = lo[k], hi[k]; m = (f + g) / 2
        if z > CHIN + .06: ok &= on  # air between two locks stays air
        if z > (CHIN + .06 if slim is front else 1.17 if tail else CHIN):
            if z < 1.42 and slim is not front: m = calm[k] + .12
            d = np.nan_to_num(dome(left[k], right_[k], p)) if right_[k] - left[k] > .02 else np.zeros(nx)
            d = np.maximum(d, .016 / max(.016, (g - f) / 2)); f, g = min(f, m - .016), max(g, m + .016)
        trunk0[k, ok] = np.minimum(trunk0[k, ok], m - (m - f) * d[ok] - nose[k] * np.exp(-(xs[ok] / .021) ** 2))
        trunk1[k, ok] = np.maximum(trunk1[k, ok], m + (g - m) * d[ok])
parts.append((trunk0, trunk1))

# Arms: round limbs from the outline, solved like a membrane under pressure.
X, Z = np.meshgrid(xs, zs)
ax = np.array([WRIST[0] - SHOULDER[0], WRIST[1] - SHOULDER[1]]); ax /= np.hypot(*ax)
above = -(np.abs(X) - SHOULDER[0]) * ax[1] + (Z - SHOULDER[1]) * ax[0]
along = (np.abs(X) - SHOULDER[0]) * ax[0] + (Z - SHOULDER[1]) * ax[1]
A = M & (np.abs(X) > .07) & (above > -.095) & (Z < 1.19) & (Z > .6) & ~((np.abs(X) < half) & (Z < ARMPIT))
u = np.zeros((nz, nx))
for _ in range(900):
    s = np.zeros_like(u); s[1:-1, 1:-1] = (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2] + 2 * VOXEL ** 2) / 4
    u = np.where(A, s, 0)
r = np.sqrt(np.maximum(u, 0) * 1.0) * np.interp(along, [0, .3, .36, .45], [1, 1, .85, .8])
chest = np.searchsorted(zs, 1.05); arm_y = float((lo[chest] + hi[chest]) / 2)
parts.append((np.where(A, arm_y - r, NONE), np.where(A, arm_y + r, -NONE)))

if tail:
    a, b = np.full((nz, nx), NONE), np.full((nz, nx), -NONE)
    start, rows_ = np.full(nz, np.nan), np.flatnonzero((zs > 1.2) & (zs < H))
    for k in rows_:
        e = np.flatnonzero(side.mask[side.row(zs[k])]); jumps = np.flatnonzero(np.diff(e) > 3)
        if len(jumps): start[k] = (e[jumps[np.argmax(np.diff(e)[jumps])] + 1] - side.mid) * side.step
    ok = ~np.isnan(start); low_end = zs[ok][0]; start = np.interp(zs, zs[ok], start[ok]); start = blur(median(start, 5)[:, None], 3, (0,))[:, 0]
    tail_hi = blur(median(full_hi, 4)[:, None], 3, (0,))[:, 0]
    for k, z in enumerate(zs):
        if not low_end < z < H - .004: continue
        f, g = start[k], tail_hi[k]
        if 1.52 < z < 1.60: f = min(f, hi[k] - .04)  # the band that ties it to the head
        if g - f < .012: continue
        w = np.interp(z, [1.17, 1.25, 1.4, 1.55, 1.65], [.03, .055, .07, .06, .02])
        d = dome(-w, w, 2.1); ok = ~np.isnan(d); m = (f + g) / 2
        a[k, ok], b[k, ok] = m - (m - f) * d[ok], m + (g - m) * d[ok]
    parts.append((a, b))
if long_hair:
    a, b = np.full((nz, nx), NONE), np.full((nz, nx), -NONE)
    fall = blur(median(full_hi, 6)[:, None], 6, (0,))[:, 0]
    side_w = np.array([np.abs(xs[np.flatnonzero(r & (np.abs(xs) < .26))]).max(initial=.1) for r in M])
    side_w = blur(median(side_w, 5)[:, None], 4, (0,))[:, 0]
    for k, z in enumerate(zs):
        if not .93 < z < 1.5: continue
        w = side_w[k] if z > 1.2 else np.interp(z, [.93, .95, 1.0, 1.1, 1.2], [.08, .14, .19, .21, np.interp(1.2, zs, side_w)])
        d = dome(-w, w, 2.6); ok = ~np.isnan(d); g = fall[k]
        f = np.interp(z, [1.1, 1.24], [hi[k] - .035, calm[k] + .13]); f = min(f, g - .05); m = (f + g) / 2
        if z < .99: g = m + (g - m) * math.sqrt(1 - ((.99 - z) / .061) ** 2)  # the tips close softly
        a[k, ok], b[k, ok] = m - (m - f) * d[ok], m + (g - m) * d[ok]
    parts.append((a, b))

if long_hair:  # The locks that fall over the shoulders in front.
    hue = front.rgb[front.row(np.clip(zs, 0, H - .003))][:, col]
    L = M & (np.abs(X) > .12) & (Z > .98) & (Z < 1.36) & (hue[..., 0] - hue[..., 2] > .1) & ((np.abs(X) > half + .012) | (Z > 1.12))
    L = blur(L.astype(float), 2) > .5
    u = np.zeros((nz, nx))
    for _ in range(500):
        s = np.zeros_like(u); s[1:-1, 1:-1] = (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2] + 2 * VOXEL ** 2) / 4
        u = np.where(L, s, 0)
    r = np.sqrt(np.maximum(u, 0)); y_ = np.interp(Z, [1.0, 1.1, 1.2, 1.36], [arm_y - .045, arm_y - .035, arm_y - .015, arm_y])
    parts.append((np.where(L, y_ - r, NONE), np.where(L, y_ + .06, -NONE)))
field = np.full((nx, len(ys), nz), -1., np.float32)
for a, b in parts:
    inside = np.minimum(ys[None, :, None] - a.T[:, None, :], b.T[:, None, :] - ys[None, :, None])
    field = np.maximum(field, np.clip(inside / VOXEL / 2, -1, 1))
field = blur(field, 1, (0, 1, 2))
grid = openvdb.FloatGrid(-1.); grid.copyFromArray(field)
points, tris, quads = grid.convertToPolygons(0.0, 0.0)
points = points * VOXEL + [xs[0], ys[0], zs[0]]
faces = [tuple(map(int, f))[::-1] for f in quads] + [tuple(map(int, f))[::-1] for f in tris]
mesh = bpy.data.meshes.new(ID); mesh.from_pydata(points.tolist(), [], faces); mesh.update()
body = bpy.data.objects.new(ID, mesh); bpy.context.collection.objects.link(body)
bpy.context.view_layer.objects.active = body; body.select_set(True)
def modify(kind, **values):
    m = body.modifiers.new(kind, kind)
    for key, value in values.items(): setattr(m, key, value)
    bpy.ops.object.modifier_apply(modifier=m.name)
# Loose crumbs go, then smooth and simplify.
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
pieces = sorted(bpy.context.selected_objects, key=lambda o: -len(o.data.vertices))
for crumb in pieces[1:]: print('crumb', len(crumb.data.vertices)); bpy.data.objects.remove(crumb)
body = pieces[0]; bpy.context.view_layer.objects.active = body; body.select_set(True)
modify('SMOOTH', factor=.5, iterations=6)
modify('TRIANGULATE')
modify('DECIMATE', ratio=min(1, FACES / len(body.data.polygons)))
mesh = body.data
volume = sum(p.center.dot(p.normal) * p.area for p in mesh.polygons)
if volume < 0: mesh.flip_normals()
mesh.shade_smooth()
print('faces', len(mesh.polygons), 'volume sign', volume > 0)

# ---- Colours: each point takes them from the drawing that sees it best, then they are baked.
n = len(mesh.vertices)
co = np.empty(n * 3); mesh.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
no = np.empty(n * 3); mesh.vertex_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
edges = np.empty(len(mesh.edges) * 2, int); mesh.edges.foreach_get('vertices', edges); edges = edges.reshape(-1, 2)
def relax(v, times):
    for _ in range(times):
        s, c = v.copy(), np.ones(n)
        np.add.at(s, edges[:, 0], v[edges[:, 1]]); np.add.at(s, edges[:, 1], v[edges[:, 0]])
        np.add.at(c, edges[:, 0], 1); np.add.at(c, edges[:, 1], 1)
        v = s / c
    return v
facing = relax(no[:, 1], 2)
w_back = smooth(facing, -.12, .12)
across = np.abs(relax(no[:, 0], 2))
head_zone = smooth(co[:, 2], CHIN - .03, CHIN + .01)
w_side = smooth(across, .62, .86) * np.maximum(head_zone, smooth(-co[:, 2], -.12, -.09))
# The eye and the mouth of the side drawing stay away: the front drawing has them.
w_side *= 1 - smooth(co[:, 2], .3, .5) * (1 - smooth(co[:, 2], 1.50, 1.56)) * (1 - smooth(co[:, 1] - np.interp(co[:, 2], zs, calm), .08, .11))
if tail: w_side = np.maximum(w_side, smooth(across, .35, .6) * (co[:, 1] > np.interp(co[:, 2], zs, hi) - .01) * (co[:, 2] > 1.17))
if long_hair: w_side = np.maximum(w_side, smooth(across, .5, .75) * smooth(co[:, 1], arm_y + .05, arm_y + .07) * (co[:, 2] > .93) * (np.abs(co[:, 0]) < .23))
w_soft = smooth(np.abs(facing), .45, .12)
# In the front drawing the ears are the edge of the head; cheeks take their colour from further in.
k_ = smooth(co[:, 2], CHIN - .01, CHIN + .03) * (1 - smooth(co[:, 2], 1.38, 1.43))
mesh.attributes.new('inner', 'FLOAT', 'POINT').data.foreach_set('value', (co[:, 0] * (1 - k_) + np.clip(co[:, 0], -.095, .095) * k_).astype(np.float32))
for name, value in (('back', w_back), ('side', relax(w_side, 1)), ('soft', w_soft)):
    mesh.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', value.astype(np.float32))

bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
material = bpy.data.materials.new('drawing'); material.use_nodes = True; mesh.materials.append(material)
tree = material.node_tree; tree.nodes.clear(); node, link = tree.nodes.new, tree.links.new
place = node('ShaderNodeTexCoord').outputs['Object']; split = node('ShaderNodeSeparateXYZ'); link(place, split.inputs[0])
def math_(op, a, b, c=None):
    m = node('ShaderNodeMath'); m.operation = op
    for i, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): m.inputs[i].default_value = v
        else: link(v, m.inputs[i])
    return m.outputs[0]
def look(d, name, axis, sign=1, soft=0):
    across_ = split.outputs['X' if axis == 'inner' else axis]
    if axis == 'inner': a_ = node('ShaderNodeAttribute'); a_.attribute_name = 'inner'; across_ = a_.outputs['Fac']
    u_ = math_('MULTIPLY_ADD', across_, sign / d.step / d.w, d.mid / d.w)
    v_ = math_('MULTIPLY_ADD', split.outputs['Z'], 1 / d.step / d.h, d.low / d.h)
    uv = node('ShaderNodeCombineXYZ'); link(u_, uv.inputs[0]); link(v_, uv.inputs[1])
    t = node('ShaderNodeTexImage'); t.image = d.save(name, soft); t.extension = 'EXTEND'; link(uv.outputs[0], t.inputs[0])
    return t.outputs[0]
def mix(name, a, b):
    attribute = node('ShaderNodeAttribute'); attribute.attribute_name = name
    m = node('ShaderNodeMix'); m.data_type = 'RGBA'; link(attribute.outputs['Fac'], m.inputs[0]); link(a, m.inputs[6]); link(b, m.inputs[7])
    return m.outputs[2]
f = mix('soft', look(front, 'front', 'X'), look(front, 'front-soft', 'inner', 1, 4))
b = mix('soft', look(back, 'back', 'X', -1), look(back, 'back-soft', 'X', -1, 4))
colour = mix('side', mix('back', f, b), look(side, 'side', 'Y'))
glow, end = node('ShaderNodeEmission'), node('ShaderNodeOutputMaterial'); link(colour, glow.inputs[0]); link(glow.outputs[0], end.inputs[0])
target = node('ShaderNodeTexImage'); target.image = bpy.data.images.new(ID + '-skin', TEXTURE, TEXTURE); tree.nodes.active = target
scene = bpy.context.scene; scene.render.engine = 'CYCLES'; scene.cycles.samples = 4; scene.view_settings.view_transform = 'Standard'
bpy.ops.object.bake(type='EMIT', margin=8)
target.image.pack()
for other in [x for x in tree.nodes if x != target]: tree.nodes.remove(other)
shader, end = node('ShaderNodeBsdfPrincipled'), node('ShaderNodeOutputMaterial')
link(target.outputs[0], shader.inputs['Base Color']); link(shader.outputs[0], end.inputs[0]); shader.inputs['Roughness'].default_value = .75
for name in ('back', 'side', 'soft', 'inner'): mesh.attributes.remove(mesh.attributes[name])

# ---- Skeleton. The names are the ones src/core/student-model.js looks for.
rig = bpy.data.objects.new('Armature', bpy.data.armatures.new('Armature')); bpy.context.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
leg_x = .085; hip_y = float(np.interp(.4 if COAT else HIP, zs, (lo + hi) / 2)); neck_y = float(np.interp(NECK, zs, (plo + phi) / 2))
def bone(name, parent, a, b_):
    e = rig.data.edit_bones.new(name); e.head, e.tail = a, b_
    if parent: e.parent = rig.data.edit_bones[parent]
bone('Hips', None, (0, hip_y, HIP), (0, hip_y, .78)); bone('Spine', 'Hips', (0, hip_y, .78), (0, arm_y, 1.1))
bone('Head', 'Spine', (0, neck_y, NECK), (0, neck_y, 1.5))
for s, way in (('Left', 1), ('Right', -1)):
    at = lambda p: (way * p[0], arm_y, p[1])
    bone(s + 'Arm', 'Spine', at(SHOULDER), at(ELBOW)); bone(s + 'ForeArm', s + 'Arm', at(ELBOW), at(WRIST)); bone(s + 'Hand', s + 'ForeArm', at(WRIST), at(HAND))
    bone(s + 'UpLeg', 'Hips', (way * leg_x, hip_y, HIP - .02), (way * leg_x, hip_y, KNEE)); bone(s + 'Leg', s + 'UpLeg', (way * leg_x, hip_y, KNEE), (way * leg_x, hip_y, ANKLE))
    bone(s + 'Foot', s + 'Leg', (way * leg_x, hip_y, ANKLE), (way * leg_x, hip_y - .12, .04))
bpy.ops.object.mode_set(mode='OBJECT')
x, y, z = co.T; ax_ = np.abs(x)
s_along = (ax_ - SHOULDER[0]) * ax[0] + (z - SHOULDER[1]) * ax[1]; s_above = -(ax_ - SHOULDER[0]) * ax[1] + (z - SHOULDER[1]) * ax[0]
arm = smooth(s_along, -.045, .05) * smooth(s_above, -.1, -.06) * (z > .6)
arm = np.where(ax_ > half + .06, np.maximum(arm, (z > .6) * (z < 1.1)), arm)
# Hair and hood stay with the body when the arms move.
if long_hair:
    arm *= 1 - smooth(y, arm_y + .045, arm_y + .07) * (z > .92) * (ax_ < .24)
    arm *= 1 - L[np.clip(((z - zs[0]) / VOXEL).astype(int), 0, nz - 1), np.clip(((x - xs[0]) / VOXEL).astype(int), 0, nx - 1)] * (y < arm_y - .03)
arm *= 1 - smooth(z, 1.17, 1.2)
L_E, L_W = math.dist(SHOULDER, ELBOW), math.dist(SHOULDER, ELBOW) + math.dist(ELBOW, WRIST)
fore, hand = smooth(s_along, L_E - .035, L_E + .035), smooth(s_along, L_W - .015, L_W + .02)
head = (1 - arm) * smooth(z, NECK - .02, NECK + .025)
if long_hair: head = np.where((y > neck_y + .04), (1 - arm) * smooth(z, 1.02, 1.28), head)
if tail: head = np.where((y > np.interp(NECK, zs, hi) + .015) & (z > 1.16), 1, head)
leg = (1 - arm) * (1 - smooth(z, HIP - .06, HIP + .035)); shin = 1 - smooth(z, KNEE - .045, KNEE + .045); foot = 1 - smooth(z, ANKLE - .02, ANKLE + .03)
trunk = np.clip(1 - arm - head - leg, 0, 1); spine = smooth(z, .72, .86); right = smooth(x, -.02, .02)
if COAT:  # Cloth gives way slowly and hangs between the legs.
    leg = (1 - arm) * (1 - smooth(z, .42, .74)); wide_ = .02 + .12 * smooth(z, .40, .49); right = smooth(x / wide_, -1, 1)
    trunk = np.clip(1 - arm - head - leg, 0, 1)
weights = {'Hips': trunk * (1 - spine), 'Spine': trunk * spine, 'Head': head}
for s, w in (('Left', right), ('Right', 1 - right)):
    weights |= {s + 'Arm': arm * w * (1 - fore), s + 'ForeArm': arm * w * fore * (1 - hand), s + 'Hand': arm * w * hand,
                s + 'UpLeg': leg * w * (1 - shin), s + 'Leg': leg * w * shin * (1 - foot), s + 'Foot': leg * w * shin * foot}
for name, w in weights.items():
    g = body.vertex_groups.new(name=name)
    for i in np.flatnonzero(w > .004): g.add([int(i)], float(w[i]), 'REPLACE')
body.parent = rig; body.modifiers.new('Armature', 'ARMATURE').object = rig

# ---- Idle, walk and run. Angles turn around world axes: X swings forward and back.
scene.render.fps = 30
rest = {b.name: b.matrix_local.to_quaternion() for b in rig.data.bones}
from mathutils import Quaternion
def key(frame, turns, lift=0):
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'; world = Quaternion()
        for axis, angle in turns.get(pb.name, ()): world = Quaternion(axis, angle) @ world
        pb.rotation_quaternion = rest[pb.name].inverted() @ world @ rest[pb.name]
        pb.keyframe_insert('rotation_quaternion', frame=frame)
    pb = rig.pose.bones['Spine']; pb.location = (0, lift, 0); pb.keyframe_insert('location', frame=frame)
EX, EY, EZ = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
DOWN = math.atan2(ax[0], -ax[1]) - .16  # from the A-pose to hanging arms
def pose(t, kind):
    c, s = math.cos(t), math.sin(t); move = {'idle': 0, 'walk': 1, 'run': 1.6}[kind]; turns = {}
    for name, way, phase in (('Left', 1, 0), ('Right', -1, math.pi)):
        swing = math.sin(t + phase); lift = max(0, math.cos(t + phase))
        # Swing forward is a negative turn around X because the face looks to -Y.
        turns[name + 'UpLeg'] = [(EX, -(.42 * swing + .05) * move)] if move else []
        knee = (.12 + .75 * lift * (1 if move < 1.5 else 1.35)) * move
        turns[name + 'Leg'] = [(EX, knee)] if move else []
        turns[name + 'Foot'] = [(EX, (.18 * lift - .12 * max(0, swing)) * move)] if move else []
        turns[name + 'Arm'] = [(EY, way * (DOWN + (.015 * s if not move else 0))), (EX, (.38 * swing) * move)]
        bend = .14 if not move else .28 if move < 1.5 else 1.35
        # The elbow bends around the axis that points sideways once the arm hangs.
        turns[name + 'ForeArm'] = [(Quaternion(EY, way * DOWN).inverted() @ EX, -bend - (.12 * -swing * move if move else .02 * s))]
        turns[name + 'Hand'] = []
    turns['Spine'] = [(EZ, -.07 * s * move), (EX, .012 * s if not move else .03 if move < 1.5 else .13)]
    turns['Head'] = [(EZ, .05 * s * move), (EX, -.01 * s if not move else -.02 if move < 1.5 else -.1)] if move else [(EZ, .05 * s), (EY, .018 * c)]
    return turns, (.002 * s if not move else .012 * math.cos(2 * t) * move)
rig.animation_data_create()
for kind, frames in (('idle', 120), ('walk', 30), ('run', 20)):
    action = bpy.data.actions.new(kind); rig.animation_data.action = action
    count = 12
    for i in range(count + 1): key(1 + i * frames / count, *pose(i / count * math.tau, kind))
    track = rig.animation_data.nla_tracks.new(); track.name = kind
    if rig.animation_data.action_slot is None: rig.animation_data.action_slot = action.slots[0]
    strip = track.strips.new(kind, 1, action); track.mute = False
    if strip.action_slot is None: strip.action_slot = action.slots[0]
    rig.animation_data.action = None
for pb in rig.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.splitext(OUT)[0] + '.blend')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
    export_image_format='WEBP', export_image_quality=86, export_yup=True, export_skins=True)
print('DONE', OUT, os.path.getsize(OUT) // 1024, 'KiB')
