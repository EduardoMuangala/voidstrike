"""Third step: `python pack.py <dir of bake.mjs> <public/ops/flora>`. Colour, outline and bumps as webp; the scan's own picture goes to the left half of the small plants."""
import glob, json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); root = os.path.join(src, '..', '..')
def rgb(f, s=1024): return np.asarray(Image.open(os.path.join(root, f)).convert('RGB').resize((s, s), Image.LANCZOS)).astype(np.float32)
for f in sorted(glob.glob(src + '/*.out.json')):
    n = os.path.basename(f)[:-9]; h = json.load(open(f'{src}/{n}.json')); o = json.load(open(f)); C = np.asarray(Image.open(f'{src}/{n}_c.png').convert('RGBA')).astype(np.float32); N = np.asarray(Image.open(f'{src}/{n}_n.png').convert('RGBA')).astype(np.float32); mesh = 'mesh' in h['plan']
    if not mesh:
        q = lambda x: x.reshape(x.shape[0] // 2, 2, x.shape[1] // 2, 2, 4)
        def half(x): x = q(x); a = x[..., 3:]; return np.concatenate([(x[..., :3] * a).sum((1, 3)) / np.maximum(a.sum((1, 3)), 1e-3), a.mean((1, 3))], -1)
        C, N = half(C), half(N)
    a = C[..., 3]; c = C[..., :3]; b = N[..., :3]
    if mesh:
        p = h['pics']['0']; c[:, :1024] = rgb(p[0]); a[:, :1024] = np.asarray(Image.open(os.path.join(root, p[2])).convert('L').resize((1024, 1024), Image.LANCZOS)); m = rgb(p[1]); b[:, :1024] = np.stack([m[..., 0], 255 - m[..., 1], np.full(m.shape[:2], 190.)], -1)
    # colour runs on under the outline, or every leaf would get a dark rim
    i = distance_transform_edt(a < 200, return_distances=False, return_indices=True); c, b = c[i[0], i[1]], b[i[0], i[1]]
    if not mesh: a = np.clip(a * 1.08, 0, 255)
    im = lambda x: Image.fromarray(np.clip(x, 0, 255).astype(np.uint8))
    im(c).save(f'{out}/{n}_c.webp', quality=82, method=5); im(a).convert('RGB').save(f'{out}/{n}_a.webp', quality=45, method=5); im(b).resize((b.shape[1] // 2, b.shape[0] // 2), Image.BOX).save(f'{out}/{n}_n.webp', quality=72, method=5)
    if 'WP' in h['arrays']:
        k = next(k for k, v in h['pics'].items() if not v[2]) if n != 'jacaranda' else '1'
        k = {'sombra': '2', 'jacaranda': '1', 'ilheu': '0'}[n]; im(rgb(h['pics'][k][0], 512)).save(f'{out}/{n}_bc.webp', quality=82); m = rgb(h['pics'][k][1], 512); m[..., 1] = 255 - m[..., 1]; m[..., 2] = 220; im(m).save(f'{out}/{n}_bn.webp', quality=80)
    o['bark'] = 'WP' in h['arrays']; json.dump(o, open(f'{out}/{n}.json', 'w'), separators=(',', ':'))
    print(n, sum(os.path.getsize(x) for x in glob.glob(f'{out}/{n}[._]*')) // 1000, 'KB', flush=True)
