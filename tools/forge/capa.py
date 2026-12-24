"""The picture on the front page: the mask among its own copies. `python capa.py mesh <mask.npz>` sculpts it, `python capa.py <mask.npz> <out.png> [width] [samples]` takes the picture."""
import sys, os
from sdfkit import *
from sdfkit import _pool, _blk, _normals, _par, _wrapn
from props import Mask, PAINT, layers

class Hero(Mask):
    """The same mask from close by: rings on the horns, a chiselled brow, lines on the cheeks, the mark on the forehead."""
    def sdf(self, P):
        x, y, z = P.T; m = P.copy(); m[:, 0] = np.abs(x); ax = m[:, 0]
        d = super().sdf(P)[0]
        # the horns are ringed all the way, closer towards the tip
        horn = z < -.085; k = np.clip((-z - .085) / .42, 0, 1); ring = np.maximum(np.cos(2 * np.pi * (k * 17 + k * k * 9)), 0) ** 1.5; d = d - np.where(horn, .0022 * ring * (1 - .75 * k) * np.clip((-z - .085) / .02, 0, 1) * (k < .88), 0)
        face = y > .02
        # brow and eyelids
        d = d - .0012 * np.exp(-((np.hypot(ax - .041, (z - .016) * 1.25) - .030) / .0022) ** 2) * (z < .020) * face
        d = d + .0016 * np.exp(-((np.hypot((ax - .041) / 1.25, z - .036) - .0125) / .0012) ** 2) * face
        # tears and rows of dots on the cheeks, a band round the face
        for q, w in ((.034, 1.), (.041, .8), (.048, .6)): d = d + .0014 * w * np.exp(-((ax - q - .05 * (z - .06)) / .0010) ** 2) * (z > .058) * (z < .100) * face
        a = np.arctan2(ax, z - .055); rim = np.hypot(ax / .094, (z - .060) / .152); d = d - .0014 * np.exp(-((rim - .90) / .018) ** 2) * (np.cos(a * 60) > -.2) * (z > -.05)
        # the mark: a cross with rounded ends inside the ring
        c = np.minimum(np.maximum(np.abs(x) - .0028, np.abs(z + .044) - .0125), np.maximum(np.abs(z + .044) - .0028, ax - .0125)); d = d + .0016 * np.clip(.5 - c / .0009, 0, 1) * face
        for u in (-.020, -.010, 0, .010): d = d - .0012 * np.exp(-((np.hypot(ax - .026 - .35 * (u + .02), z - u) / .0022) ** 2)) * face
        return d, np.full(len(P), PAINT)

def sculpt(out, voxel=.00125):
    from skimage.measure import marching_cubes
    M = Hero(); lo, hi = v(*M.size[0]), v(*M.size[1]); dim = np.ceil((hi - lo) / voxel).astype(int) + 1; B = 24; vol = np.full(dim, 1.0, F)
    with _pool(M) as pool:
        nb = -(-dim // B); idx = np.stack(np.meshgrid(*[np.arange(n) for n in nb], indexing='ij'), -1).reshape(-1, 3); cen = lo + (idx * B + B / 2) * voxel
        d = np.concatenate(pool.map(_blk, [(c.astype(F),) for c in np.array_split(cen, 16)])); near = np.abs(d) < B * voxel * 1.4; jobs, slots = [], []
        for i, dd in zip(idx[~near], d[~near]): vol[tuple(slice(k * B, (k + 1) * B) for k in i)] = dd
        for i in idx[near]:
            ax = [np.arange(k * B, min((k + 1) * B, n)) for k, n in zip(i, dim)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); slots.append((tuple(slice(a[0], a[-1] + 1) for a in ax), G.shape[:3])); jobs.append(((lo + G.reshape(-1, 3) * voxel).astype(F),))
        for (s, sh), r in zip(slots, pool.imap(_blk, jobs, chunksize=4)): vol[s] = r.reshape(sh)
        V, T, _, _ = marching_cubes(vol, 0.0, spacing=(voxel,) * 3); V = (V + lo).astype(F); N = _par(pool, _wrapn, V)
    np.savez(out, V=V, T=T[:, ::-1].astype(np.int32), N=N); print(len(V), 'points')

def shoot(src, out, W=1920, spp=128):
    import bpy, math
    from mathutils import Matrix, Vector
    q = np.load(src); V, T, N = q['V'], q['T'], q['N']; W = int(W); H = round(W * 9 / 16)
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = int(spp); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.sample_clamp_indirect = 6; r.resolution_x, r.resolution_y = W, H; r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '16'; r.filepath = out; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .1
    # up is z, the mask looks along -y
    P = np.stack([V[:, 0], -V[:, 1], -V[:, 2]], 1); me = bpy.data.meshes.new('mask'); me.from_pydata(P.tolist(), [], T.tolist()); me.shade_smooth(); me.update()
    g = bpy.data.materials.new('gold'); g.use_nodes = True; nt = g.node_tree; b = nt.nodes['Principled BSDF']; new = lambda k, **o: [n := nt.nodes.new(k), [setattr(n, a, w) for a, w in o.items()]][0]; link = nt.links.new
    b.inputs['Metallic'].default_value = 1; tc = new('ShaderNodeTexCoord'); n1 = new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 26; n1.inputs['Detail'].default_value = 8; n2 = new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 95; n2.inputs['Detail'].default_value = 3
    for n in (n1, n2): link(tc.outputs['Object'], n.inputs['Vector'])
    ramp = new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = .34; ramp.color_ramp.elements[0].color = (.46, .225, .055, 1); ramp.color_ramp.elements[1].position = .62; ramp.color_ramp.elements[1].color = (.93, .60, .215, 1); link(n1.outputs[0], ramp.inputs[0])
    ge = new('ShaderNodeNewGeometry'); dirt = new('ShaderNodeValToRGB'); dirt.color_ramp.elements[0].position = .44; dirt.color_ramp.elements[0].color = (.06, .03, .012, 1); dirt.color_ramp.elements[1].position = .515; dirt.color_ramp.elements[1].color = (1, 1, 1, 1); link(ge.outputs['Pointiness'], dirt.inputs[0])
    mix = new('ShaderNodeMixRGB', blend_type='MULTIPLY'); mix.inputs[0].default_value = .85; link(ramp.outputs[0], mix.inputs[1]); link(dirt.outputs[0], mix.inputs[2]); link(mix.outputs[0], b.inputs['Base Color'])
    rr = new('ShaderNodeMapRange'); rr.inputs[1].default_value = .3; rr.inputs[2].default_value = .7; rr.inputs[3].default_value = .40; rr.inputs[4].default_value = .20; link(n1.outputs[0], rr.inputs[0]); link(rr.outputs[0], b.inputs['Roughness'])
    bu = new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .16; bu.inputs['Distance'].default_value = .002; link(n2.outputs[0], bu.inputs['Height']); link(bu.outputs[0], b.inputs['Normal']); me.materials.append(g)
    def put(x, y, z=0, turn=0, lean=0, tip=0): o = bpy.data.objects.new('m', me); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(lean, 4, 'Y') @ Matrix.Rotation(tip, 4, 'X'); sc.collection.objects.link(o); return o
    put(0, 0, 0, -.30, .02, -.06)
    rng = np.random.default_rng(int(os.environ.get('SEED', 5)))
    for row in range(1, 7):
        for col in range(-5, 5):
            x = (col + .5 * (row % 2)) * .52 + .10; y = row * .62
            if row == 1 and abs(x) < .3: continue
            put(x + rng.uniform(-.04, .04), y + rng.uniform(-.06, .06), rng.uniform(-.03, .03) + .02 * row, -.30 + rng.uniform(-.10, .10), rng.uniform(-.03, .03))
    def area(at, to, size, e, col, spread=math.pi):
        l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = e; l.color = col; l.spread = spread; o = bpy.data.objects.new('l', l); d = Vector(to) - Vector(at); o.matrix_world = Matrix.Translation(at) @ d.to_track_quat('-Z', 'Y').to_matrix().to_4x4(); o.visible_camera = False; sc.collection.objects.link(o)
    area((1.15, -.75, .95), (0, 0, .08), .42, 26, (1, .72, .42), 1.4)         # a work lamp, from the right
    area((-1.3, -.75, .25), (0, 0, .0), .7, 7, (.30, .66, .60))             # the night, from the left
    area((-.7, 3.9, 2.3), (0, .8, .1), 1.6, 120, (.42, .78, .70))              # and behind them all, so that the horns stand out
    area((1.9, 2.6, 1.9), (.3, .9, .1), .8, 60, (1, .60, .28))
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.010, .018, .016, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .35
    ca = bpy.data.cameras.new('c'); ca.lens = 61; ca.dof.use_dof = True; ca.dof.aperture_fstop = float(os.environ.get('F', .62)); ca.dof.aperture_blades = 8; co = bpy.data.objects.new('c', ca); at = Vector((-.45, -3.0, -.10)); to = Vector((-.375, 0, .035)); co.matrix_world = Matrix.Translation(at) @ (to - at).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); ca.dof.focus_distance = 2.96; sc.collection.objects.link(co); sc.camera = co
    bpy.ops.render.render(write_still=True); print('ok', out)

if __name__ == '__main__': sculpt(sys.argv[2]) if sys.argv[1] == 'mesh' else shoot(*sys.argv[1:])
