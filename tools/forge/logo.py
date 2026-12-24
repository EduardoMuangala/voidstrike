"""The name of the game, drawn: `python logo.py <folder>` writes the word and the sign as SVG, and the paths for src/ops/logo.ts.

MUKIXI is what the Cokwe of Angola call a mask and the spirit in it: whoever puts it on is somebody else. The X of the word
is a pair of sable horns, crossed; the sign is the mask itself, seen from the front, in a ring of dots like those that
are pressed into the sand before a drawing is begun."""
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
    """Letters as if carved with a chisel, all of them straight cuts."""
    x = 0; letters, horns = [], []
    def put(pts, w, gap=11):
        nonlocal x; letters.append((x, ''.join('M' + 'L'.join(f'{a:g} {b:g}' for a, b in q) + 'Z' for q in pts))); x += w + gap
    put([[(0, H), (0, 0), (19, 0), (49, 55), (79, 0), (98, 0), (98, H), (98 - S, H), (98 - S, 48), (53, 91), (45, 91), (S, 48), (S, H)]], 98)
    put([[(0, 0), (S, 0), (S, 77), (32, 90), (52, 90), (84 - S, 77), (84 - S, 0), (84, 0), (84, 86), (63, H), (21, H), (0, 86)]], 84)
    put([[(0, 0), (S, 0), (S, H), (0, H)], [(27, 50), (57, 0), (83, 0), (49.5, 55), (85, H), (59, H), (27, 61)]], 85)
    put([[(0, 0), (S, 0), (S, H), (0, H)]], S, 6)
    W = 104; c = ((15, 111), (34, 78), (100, 32), (87, -66)); d = tuple((W - a, b) for a, b in c); rings = (.575, .632, .685, .735, .782, .827, .87)
    front = horn(c, 25, 4.6, cuts=rings, power=.85); back = horn(d, 25, 4.6, cuts=rings, power=.85, over=(c, 25, 4.6, .85)); horns += [(x, front), (x, back)]; x += W + 6
    put([[(0, 0), (S, 0), (S, H), (0, H)]], S, 0)
    return letters, horns, x
def sign():
    """The mask in 100 by 100, horns and all."""
    face = 'M50 97C39 92 31.5 78 31.5 63C31.5 52 39.5 46.5 50 46.5C60.5 46.5 68.5 52 68.5 63C68.5 78 61 92 50 97Z'
    c = ((43.5, 49), (33, 34), (22, 22), (31, 3)); a = horn(c, 8.6, 2.2, cuts=(.30, .39, .475, .555, .63, .70), gap=.02, power=.8)
    eyes = 'M35.6 66.2Q41 61.6 46.2 66.6Q41 69.6 35.6 66.2ZM64.4 66.2Q59 61.6 53.8 66.6Q59 69.6 64.4 66.2Z'; nose = 'M48.7 60H51.3L53 77.5H47Z'; mouth = 'M44 84.4Q50 81.2 56 84.4Q50 89.6 44 84.4Z'; mark = 'M50 50.4A2.9 2.9 0 1 0 50 56.2A2.9 2.9 0 1 0 50 50.4Z'
    return face, a, mirror(a, 100), eyes + nose + mouth + mark
def dots(n=30, R=48.4): return [(50 + R * math.sin(2 * math.pi * i / n), 50 - R * math.cos(2 * math.pi * i / n)) for i in range(n)]

if __name__ == '__main__':
    out = sys.argv[1]; st, fi, w = word(); f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
    letters = ''.join(f'<path d="{d}" transform="translate({f(x)})"/>' for x, d in st); horns = ''.join(f'<path d="{d}" transform="translate({f(x)})"/>' for x, d in fi)
    box = f'-3 -73 {f(w + 6)} {H + 82}'; svg = f'<g fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round">{letters}</g><g class="horn">{horns}</g>'
    face, a, b, cut = sign(); ring = ''.join(f'<circle cx="{f(x)}" cy="{f(y)}" r="1.15"/>' for x, y in dots())
    mask = f'<path fill-rule="evenodd" d="{face}{cut}"/><path d="{a}{b}"/>'
    open(os.path.join(out, 'word.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" color="#fff" fill="#f0b13a">{svg}</svg>')
    open(os.path.join(out, 'sign.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="#f0b13a">{mask}</svg>')
    open(os.path.join(out, 'logo.ts'), 'w').write(f"/** Drawn by tools/forge/logo.py: the word with its horns, and the mask from the front. */\nexport const WORD = {{ box: '{box}', svg: '{svg}' }};\nexport const SIGN = '{mask}', RING = '{ring}';\n")
    print(box, len(svg), len(mask))
