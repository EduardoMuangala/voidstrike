"""The town around a place, after its real streets: `python cidade_real.py <map> <file.osm> <lat> <lon> <angle>`.

Reads a piece of OpenStreetMap (© OpenStreetMap contributors, ODbL), turns it so that the real avenue lies on the one of the game, and lines
the real streets with buildings; where a footprint is known, it is the real one. Writes cidades/<map>.json for `bairro.real`."""
import json, math, sys, xml.etree.ElementTree as E
import numpy as np
WIDE = dict(primary=9, secondary=7.5, tertiary=6, trunk=10, residential=4, unclassified=4, service=2.6, living_street=3.2)
def rect(p):
    """The smallest rectangle round a footprint: middle, half sizes, turn."""
    best = None
    for i in range(len(p)):
        e = p[(i + 1) % len(p)] - p[i]; l = np.hypot(*e)
        if l < 1: continue
        a = math.atan2(-e[1], e[0]); c, s = math.cos(a), math.sin(a); u, w = p[:, 0] * c - p[:, 1] * s, p[:, 0] * s + p[:, 1] * c; A = np.ptp(u) * np.ptp(w)
        if best is None or A < best[0]: m = ((u.max() + u.min()) / 2, (w.max() + w.min()) / 2); best = (A, m[0] * c + m[1] * s, -m[0] * s + m[1] * c, np.ptp(u) / 2, np.ptp(w) / 2, a)
    return best
def corners(b, g=0.): x, z, w, d, a = b[:5]; c, s = math.cos(a), math.sin(a); return np.array([(x + i * (w + g) * c + j * (d + g) * s, z - i * (w + g) * s + j * (d + g) * c) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
def apart(A, B):
    for P in (A, B):
        for i in range(2):
            e = P[i + 1] - P[i]; n = np.array([-e[1], e[0]]); a, b = A @ n, B @ n
            if a.max() <= b.min() or b.max() <= a.min(): return True
    return False
def main(m, path, lat, lon, turn, free, q, av=-27.):
    r = E.parse(path).getroot(); k = 111320.; cl = math.cos(math.radians(lat)); ct, st = math.cos(math.radians(turn)), math.sin(math.radians(turn)); N = {}
    for n in r.iter('node'):
        e, u = (float(n.get('lon')) - lon) * k * cl, (float(n.get('lat')) - lat) * k; e, u = e * ct + u * st, -e * st + u * ct; N[n.get('id')] = (-e, u + av)  # +x is west and +z north; the avenue lies at z = av
    roads, known = [], []
    for w in r.iter('way'):
        t = {a.get('k'): a.get('v') for a in w.iter('tag')}; p = np.array([N[a.get('ref')] for a in w.iter('nd') if a.get('ref') in N])
        if len(p) < 2: continue
        if t.get('highway') in WIDE: roads.append((p, WIDE[t['highway']]))
        elif 'building' in t and len(p) > 3: known.append((rect(p[:-1]), int(float(t.get('building:levels', 0)))))
    seg = np.concatenate([np.concatenate([p[:-1], p[1:], np.full((len(p) - 1, 1), h)], 1) for p, h in roads])
    def clear(b, lane=1.):
        c = corners(b); mid = np.concatenate([c, (c + np.roll(c, -1, 0)) / 2, [[b[0], b[1]]]]); a, e = seg[:, :2], seg[:, 2:4] - seg[:, :2]; L = np.maximum((e ** 2).sum(1), 1e-6)
        for q_ in mid: t = np.clip(((q_ - a) * e).sum(1) / L, 0, 1); d = np.hypot(*(a + e * t[:, None] - q_).T); 
        ds = [np.hypot(*(a + e * np.clip(((q_ - a) * e).sum(1) / L, 0, 1)[:, None] - q_).T) for q_ in mid]; return bool((np.min(ds, 0) > seg[:, 4] * lane).all())
    out = []
    def put(b, n, main_=False):
        c = corners(b, .3); R = math.hypot(b[0], b[1] + 9)
        if R > 260 or n < 3 and R > (210 if m == 'porto' else 125) or any(c[:, 0].min() < f[1] and c[:, 0].max() > f[0] and c[:, 1].min() < f[3] and c[:, 1].max() > f[2] for f in free): return False
        for o in out:
            if abs(o[0] - b[0]) + abs(o[1] - b[1]) < 70 and not apart(corners(o), c): return False
        kind = 3 if n < 3 else [1, 2, 4, 1, 0, 3, 2, 1][int(q.integers(8))]; h = 3.3 * n + (0.4 if n < 3 else 1.6); col = [(.74, .70, .62), (.70, .52, .30), (.72, .66, .52), (.66, .42, .36), (.46, .58, .54), (.60, .57, .50), (.44, .54, .64), (.72, .69, .64)][int(q.integers(8))]; out.append([*b, h, kind, *col]); return True
    for (A, x, z, w, d, a), n in known:
        if A > 45 and max(w, d) < 60: put([x, z, w, d, a], n or (int(q.integers(4, 9)) if A > 420 else int(q.integers(2, 5) if m == 'porto' else q.integers(1, 4)))) 
    real = len(out)
    for p, h in sorted(roads, key=lambda t: -t[1]):
        for a, b in zip(p[:-1], p[1:]):
            e = b - a; L = np.hypot(*e)
            if L < 9: continue
            e = e / L; nn = np.array([-e[1], e[0]]); an = math.atan2(-e[1], e[0])
            for s in (-1, 1):
                u = 2.
                while u < L - 3:
                    big = q.random() < (.62 if h >= 6 else .16); w, d = (q.uniform(7, 11), q.uniform(6, 8)) if big else (q.uniform(4.6, 7), q.uniform(4.4, 6.4)); c = a + e * (u + w) + nn * s * (h + 2.2 + d); bb = [c[0], c[1], w, d, an]
                    if u + 2 * w < L + 6 and clear(bb): put(bb, int(q.integers(4, 13)) if big else int(q.integers(1, 3)))
                    u += 2 * w + q.uniform(.3, 2.5)
    out.sort(key=lambda b: math.hypot(b[0], b[1])); out = out[:190]; json.dump([[round(float(v), 2) for v in b] for b in out], open(f'cidades/{m}.json', 'w')); print(m, len(out), 'buildings,', real, 'of them with their real footprint')
AT = dict(maianga=(-8.82617, 13.23527, 0., [(-104, 104, -49, -4), (-60, 60, -50, 36)]), saopaulo=(-8.81622, 13.24667, -7.5, [(-104, 104, -47, -8), (-54, 54, -50, 52)]), rangel=(-8.82741, 13.26089, -25., [(-104, 104, -48, -8), (-54, 54, -48, 46)]),
          porto=(-12.3508, 13.5478, -58.3, [(-64, 64, -62, 400), (-400, 400, -52.6, 400)]))
AVENUE = dict(porto=-45.3)
if __name__ == '__main__':
    for m in sys.argv[2:]: main(m, f'{sys.argv[1]}/{m}.osm', *AT[m], np.random.default_rng(len(m) * 7 + 3), AVENUE.get(m, -27.))
