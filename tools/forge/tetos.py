"""Ceilings get their light only at second hand, so they come out speckled. This smooths the picture of the light on them, sheet by sheet.
python tetos.py <folder of a map> x0 x1 z0 z1"""
import sys, json, struct, numpy as np
from PIL import Image, ImageDraw
d = sys.argv[1].rstrip('/'); x0, x1, z0, z1 = map(float, sys.argv[2:6])
f = open(d + '/level.glb', 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; j = json.loads(f[20:20 + n]); T = {5126: '<f4', 5125: '<u4', 5123: '<u2'}; C = dict(SCALAR=1, VEC2=2, VEC3=3)
def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = C[a['type']]; return np.frombuffer(f, T[a['componentType']], a['count'] * c, 28 + n + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
im = np.asarray(Image.open(d + '/light.webp').convert('RGB')).astype(np.float32); H, W = im.shape[:2]; out = im.copy(); sheets = {}
for m in j['meshes']:
    for p in m['primitives']:
        if not j['materials'][p['material']]['name'] in ('stucco', 'caiado'): continue
        P = acc(p['attributes']['POSITION']); U = acc(p['attributes']['TEXCOORD_1']); I = acc(p['indices']).reshape(-1, 3).astype(int); q = P[I]; c = q.mean(1); k = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); size = np.linalg.norm(k, axis=1) / 2; down = k[:, 1] < -.98 * size * 2
        for i in np.flatnonzero(down & (size > .8) & (c[:, 0] > x0) & (c[:, 0] < x1) & (c[:, 2] > z0) & (c[:, 2] < z1) & (c[:, 1] > 2.4)):
            u = U[I[i]] * (W, H); sheets.setdefault(tuple(sorted(I[i])[:1]) if 0 else (round(float(q[i][:, 1].mean()), 2), m.get('name', ''), *sorted(map(tuple, np.round(u, 1).tolist()))[0]), []).append(u)
mask = Image.new('L', (W, H)); dr = ImageDraw.Draw(mask)
for l in sheets.values(): [dr.polygon([tuple(v) for v in u], fill=255) for u in l]
M = (np.asarray(mask) > 0).astype(np.float32); g = np.exp(-np.arange(-14, 15) ** 2 / (2 * 5.5 ** 2)).astype(np.float32)
def blur(a):
    for ax in (0, 1): a = sum(np.roll(a, s, ax) * w for s, w in zip(range(-14, 15), g))
    return a
# twice: what sticks out as dark after the first round does not count in the second
w = blur(M); mean = blur(im * M[..., None]) / np.maximum(w, 1e-3)[..., None]; fit = M * (im.mean(-1) > .80 * mean.mean(-1)); w = blur(fit); mean = np.where((w > .5)[..., None], blur(im * fit[..., None]) / np.maximum(w, 1e-3)[..., None], mean)
out[M > 0] = mean[M > 0]; Image.fromarray(np.clip(np.round(out), 0, 255).astype(np.uint8)).save(d + '/light.webp', quality=92, method=4); print('tetos', len(sheets), 'pontos', int(M.sum()), W, H)
