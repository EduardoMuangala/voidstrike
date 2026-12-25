"""The name of the game, drawn: `python logo.py <folder>` writes the word and the sign as SVG, and the paths for src/ops/logo.ts.

PALANCA is the great sable antelope of Angola, and the name the man in the game works under. The A in the middle of the word is a pair of
its horns, crossed; crossed a little lower, the same horns alone are the sign."""
import math, sys, os

def bez(p, t): a, b, c, d = p; u = 1 - t; return tuple(u**3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t**3 * d[i] for i in (0, 1))
def edge(p, w0, w1, power):
    """Left and right edge of a horn along a curve, thick to thin, and half its width there."""
    def side(t):
        x, y = bez(p, t); x2, y2 = bez(p, min(1, t + 1e-3)); x1, y1 = bez(p, max(0, t - 1e-3)); l = math.hypot(x2 - x1, y2 - y1) or 1; nx, ny = -(y2 - y1) / l, (x2 - x1) / l
        w = (w1 + (w0 - w1) * (1 - t) ** power) / 2; return (x + nx * w, y + ny * w), (x - nx * w, y - ny * w), w
    return side
def horn(p, w0, w1, cuts=(), gap=.012, n=70, power=1.0, over=None, air=3.2):
    """Path data for a horn that is cut into rings, one piece for each. Where another one, `over`, passes in front of it there is some air."""
    side = edge(p, w0, w1, power); f = lambda q: f'{q[0]:.1f} {q[1]:.1f}'; pieces = []; es = [0, *cuts, 1]
    for i, (a, b) in enumerate(zip(es, es[1:])): a_ = a + (gap / 2 if i else 0); b_ = b - (gap / 2 if i < len(es) - 2 else 0); pieces.append((a_, b_, a_, b_))
    if over:
        q, v0, v1, pw = over; other = [(bez(q, t / 400), edge(q, v0, v1, pw)(t / 400)[2]) for t in range(401)]
        hit = lambda pt: any(math.hypot(pt[0] - c[0], pt[1] - c[1]) < w + air for c, w in other); R = [[t / 800 for t in range(801) if hit(side(t / 800)[k])] for k in (0, 1)]
        (l0, l1), (r0, r1) = ((r[0], r[-1]) for r in R); new = []
        for a, b, c, d in pieces:
            if a < l0: new.append((a, min(b, l0), c, min(d, r0)))
            if b > l1: new.append((max(a, l1), b, max(c, r1), d))
        pieces = new
    out = []
    for a, b, c, d in pieces:
        k = max(4, int(n * (b - a))); L = [side(a + (b - a) * j / k)[0] for j in range(k + 1)]; Q = [side(c + (d - c) * j / k)[1] for j in range(k + 1)]
        end = f'A{side(1)[2]:.1f} {side(1)[2]:.1f} 0 0 0 {f(Q[-1])}' if b == 1 else f'L{f(Q[-1])}'
        out.append(f'M{f(L[0])}L' + ' '.join(f(q) for q in L[1:]) + end + 'L' + ' '.join(f(q) for q in Q[-2::-1]) + 'Z')
    return ''.join(out)
def mirror(d, w):
    """The same path the other way round, about x = w / 2."""
    import re
    out = ''
    for cmd, args in re.findall(r'([MLAZ])([^MLAZ]*)', d):
        v = [float(x) for x in args.split()] if args.strip() else []
        if cmd in 'ML': v = [w - x if i % 2 == 0 else x for i, x in enumerate(v)]
        if cmd == 'A': v[4] = 1 - v[4]; v[5] = w - v[5]
        out += cmd + ' '.join(f'{x:.1f}'.rstrip('0').rstrip('.') for x in v)
    return out

H, S = 112, 22                                                             # how high the letters are, and how thick
def word():
    """Letters as if carved with a chisel, all of them straight cuts. The one in the middle is a pair of horns."""
    x = 0; letters, horns = [], []
    def put(pts, w, gap=9):
        nonlocal x; letters.append((x, ''.join('M' + 'L'.join(f'{a:g} {b:g}' for a, b in q) + 'Z' for q in pts))); x += w + gap
    A = [[(0, H), (37, 0), (61, 0), (98, H), (74, H), (49, 33), (24, H)], [(39.5, 79), (58.5, 79), (64, 97), (34, 97)]]
    put([[(0, 0), (S, 0), (S, H), (0, H)], [(27, 0), (63, 0), (84, 20), (84, 54), (63, 74), (27, 74), (27, 53), (54, 53), (62, 45), (62, 29), (54, 21), (27, 21)]], 84, -10)
    put(A, 98, 5)
    put([[(0, 0), (S, 0), (S, 90), (68, 90), (68, H), (0, H)]], 68, 5)
    W = 104; c = ((12, 111), (38, 46), (97, -44), (76, -98)); d = tuple((W - a, b) for a, b in c); rings = (.52, .575, .628, .680, .730, .778, .824, .866)
    front = horn(c, 25, 4.6, cuts=rings, power=.85); back = horn(d, 25, 4.6, cuts=rings, power=.85, over=(c, 25, 4.6, .85)); horns += [(x, front), (x, back)]; x += W + 7
    put([[(0, H), (0, 0), (20, 0), (66, 66), (66, 0), (88, 0), (88, H), (68, H), (S, 46), (S, H)]], 88, 10)
    put([[(82, 0), (21, 0), (0, 21), (0, 91), (21, H), (82, H), (82, 90), (31, 90), (S, 81), (S, 31), (31, 22), (82, 22)]], 82, 5)
    put(A, 98, 0)
    return letters, horns, x
if __name__ == '__main__':
    out = sys.argv[1]; st, fi, w = word(); f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
    letters = ''.join(f'<path d="{d}" transform="translate({f(x)})"/>' for x, d in st); horns = ''.join(f'<path d="{d}" transform="translate({f(x)})"/>' for x, d in fi)
    box = f'-3 -103 {f(w + 6)} {H + 106}'; svg = f'<g fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round">{letters}</g><g class="horn">{horns}</g>'
    c = ((15, 111), (34, 78), (100, 32), (87, -66)); o = dict(cuts=(.575, .632, .685, .735, .782, .827, .87), power=.85); d = tuple((104 - a, b) for a, b in c)
    horns_ = ''.join(f'<path d="{q}"/>' for q in (horn(c, 25, 4.6, **o), horn(d, 25, 4.6, **o, over=(c, 25, 4.6, .85)))); hbox = '-46 -74 196 196'
    open(os.path.join(out, 'word.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" color="#fff" fill="#f0b13a">{svg}</svg>')
    tile = '<defs><radialGradient id="g" cx=".3" cy=".08" r="1.15"><stop offset="0" stop-color="#ffe9ae"/><stop offset=".45" stop-color="#f3b640"/><stop offset="1" stop-color="#d4830f"/></radialGradient></defs>'
    open(os.path.join(out, 'sign.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{hbox}">{tile}<rect x="-46" y="-74" width="196" height="196" rx="50" fill="url(#g)"/><g fill="#1c1206" transform="translate(5.2 2.4) scale(.9)">{horns_}</g></svg>')
    open(os.path.join(out, 'logo.ts'), 'w').write(f"/** Drawn by tools/forge/logo.py: the word, with a pair of crossed horns for the letter in its middle. */\nexport const WORD = {{ box: '{box}', svg: '{svg}' }};\n")
    print(box, len(svg))
