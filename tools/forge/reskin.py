"""Takes the waist of a shirt away from the arms in people who are already sculpted. `python reskin.py <file.glb> ...`

The first ones were bound with everything beyond a hand's breadth of the spine and below the armpit hanging on the arm, so that
wide waists and skirts tore open when the arms swung. folk.py does it right now; this puts the others in order without sculpting again."""
import json, struct, sys
import numpy as np
from people import SH, ARM
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for f in sys.argv[1:]:
    d = bytearray(open(f, 'rb').read()); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(bytes(d[20:20 + n])); base = 28 + n; a = j['meshes'][0]['primitives'][0]['attributes']
    def view(k):
        c = j['accessors'][a[k]]; b = j['bufferViews'][c['bufferView']]; m = dict(VEC3=3, VEC4=4)[c['type']]; t = {5126: 'f4', 5121: 'u1'}[c['componentType']]; w = np.dtype(t).itemsize * m; o = base + b.get('byteOffset', 0) + c.get('byteOffset', 0); st = b.get('byteStride') or w
        i = o + np.arange(c['count'])[:, None] * st + np.arange(w); return i, np.frombuffer(np.frombuffer(bytes(d), 'u1')[i].tobytes(), t).reshape(-1, m)
    _, P = view('POSITION'); ji, J = view('JOINTS_0'); wi, W = view('WEIGHTS_0'); names = [j['nodes'][q].get('name') for q in j['skins'][0]['joints']]; ix = {b: i for i, b in enumerate(names)}
    M = P.astype(float).copy(); M[:, 0] = np.abs(M[:, 0]); y = M[:, 1]; t = (M - SH) @ ARM; perp = np.linalg.norm(M - SH - t[:, None] * ARM, axis=1)
    full = np.zeros((len(P), len(names))); np.add.at(full, (np.arange(len(P))[:, None], J), W / 255.); arm = [ix[b + s] for b in ('arm', 'fore', 'hand') for s in 'LR']; keep = np.where(t > .16, sm(.17, .12, perp), 1.); lost = full[:, arm].sum(1) * (1 - keep); full[:, arm] *= keep[:, None]
    s1, s2 = sm(1.00, 1.10, y), sm(1.12, 1.26, y); full[:, ix['hips']] += lost * (1 - s1); full[:, ix['spine']] += lost * s1 * (1 - s2); full[:, ix['chest']] += lost * s1 * s2
    k = np.argsort(-full, 1)[:, :4]; w = np.take_along_axis(full, k, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); b = np.frombuffer(bytes(d), 'u1').copy(); ch = lost > .002; b[ji[ch]] = k[ch].astype('u1'); b[wi[ch]] = q[ch].astype('u1')
    open(f, 'wb').write(b.tobytes()); print(f.split('/')[-1], len(P), 'pontos,', int(ch.sum()), 'soltos dos braços')
