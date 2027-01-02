import * as THREE from 'three';
import { SHADOW } from './surface';
import type { Level } from './level';
import { form, type Planta } from './planta';
import { MID_ONLY, aim, boxed, planes, sight } from './sight';
import { BUMP, SKIN, Shape, TAU, TOOLS, V, cloud, dice, noise, step, type Kind } from './dense';

/**
 * What lies and grows on the ground close to whoever walks there: loose leaves, twigs, stones, dry grass and brush, and soil with
 * clods and ruts. Nothing of it is in the map. It is made for a few metres around the camera, always the same in the same spot,
 * and only for looks from "média" up. It changes nothing about where one can walk or who sees whom.
 */
type Item = { geo: THREE.BufferGeometry; kind: Kind | 'photo'; both: boolean; pics?: THREE.Texture[] };
/** Something that is scattered: its shapes, which list of places they share, and how far away it can still be told. */
interface Sort { parts: Item[]; /** Most of them in one square. */ cap: number; layer: 0 | 1 }
interface Patch { i: number; j: number; mid: THREE.Vector3; tall: number; lists: Float32Array[]; soil?: THREE.Mesh | null }
interface View { meshes: THREE.Mesh[][]; bufs: THREE.InstancedInterleavedBuffer[]; has: Set<Patch>; }

const SIDE = [4, 8], REACH = [13, 25], N = 12;
/** What covers the ground there, by the name of its picture. */
const HARD = new Set(['asphalt', 'calcada', 'lajeta', 'concrete', 'floor', 'marble', 'azulejo', 'stone', 'balastro', 'parquet', 'block']);
const GREEN = new Set(['grass', 'moss', 'capim']);
/** How much of each thing a place has: leaves, twigs, stones, grass, brush; the colour of dry things there, how much of the grass is green, and how rough the earth is. */
interface Feel { leaves: number; twigs: number; stones: number; grass: number; brush: number; hue: [number, number, number]; green: number; rough: number }
const FEEL: Record<string, Partial<Feel>> = {
  maiombe: { leaves: 1, twigs: 1, stones: 0.6, grass: 0.7, brush: 1, green: 0.45, rough: 1 },
  leba: { leaves: 0.35, twigs: 0.4, stones: 0.9, grass: 1.15, brush: 0.8, green: 0.75, rough: 1 },
  baia: { leaves: 0.45, twigs: 0.3, stones: 0.7, grass: 0.8, brush: 0.4, green: 0.3 },
  porto: { leaves: 0.35, twigs: 0.35, stones: 1, grass: 0.9, brush: 0.6, green: 0.15 },
  maianga: { leaves: 0.55, twigs: 0.45, stones: 1, grass: 0.8, brush: 0.4, green: 0.2 },
  saopaulo: { leaves: 0.35, twigs: 0.35, stones: 1, grass: 0.6, brush: 0.3, green: 0.15 },
  rangel: { leaves: 0.4, twigs: 0.4, stones: 1, grass: 0.8, brush: 0.4, green: 0.2 },
  ilha: { leaves: 0.4, twigs: 0.35, stones: 0.5, grass: 0.7, brush: 0.3, green: 0.4, rough: 0.8 },
  mussulo: { leaves: 0.35, twigs: 0.35, stones: 0.4, grass: 0.8, brush: 0.4, green: 0.35, rough: 0.8 },
};
/** Part of everything that a look shows. */
const PART = [0, 0, 0.30, 0.55, 0.85];

const DRY = [[0.42, 0.30, 0.18], [0.34, 0.22, 0.125], [0.27, 0.165, 0.09], [0.46, 0.36, 0.24], [0.36, 0.30, 0.22], [0.22, 0.13, 0.075], [0.40, 0.25, 0.10], [0.24, 0.22, 0.10]];

function leaf(v: number): Item {
  const s = new Shape(), q = dice(20 + v), curl = [0.6, 2.1, -1.0, 1.2][v];
  s.leaf(V(-0.5, 0.02 + Math.max(0, -curl) * 0.16, 0), V(1, -Math.max(0, curl) * 0.05, 0).normalize(), V(0, 1, 0), 1, [0.52, 0.48, 0.60, 0.34][v], curl, [0.25, 0.7, 0.4, 0.35][v], 4, [1, 1, 1], [1, 0, 0.55], [0, 0, 2, 1][v], q);
  if (v < 2) s.tube([V(-0.72, 0.03, 0.02), V(-0.5, 0.02, 0)], 0.008, 0.012, 3, [0.7, 0.6, 0.5]);
  return { geo: s.geometry(), kind: 'leaf', both: true };
}
function twig(v: number): Item {
  const s = new Shape(), q = dice(40 + v), pts = [V(-0.5, 0, 0)];
  for (let i = 1; i < 5; i++) pts.push(V(-0.5 + i * 0.25, (q() - 0.3) * 0.05, pts[i - 1].z + (q() - 0.5) * 0.12));
  s.tube(pts, 0.014, 0.006, 4, [1, 1, 1], 0, v);
  for (let b = 0; b < 2; b++) { const o = pts[1 + b], d = V(0.12 + q() * 0.14, 0.02 + q() * 0.07, (q() - 0.5) * 0.4); s.tube([o, o.clone().add(d)], 0.007, 0.003, 3, [0.95, 0.95, 0.95]); }
  return { geo: s.geometry(), kind: 'stick', both: false };
}
function stone(v: number): Item {
  const g = new THREE.IcosahedronGeometry(0.5, v ? 0 : 1), s = new Shape(), P = g.attributes.position, q = V();
  for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); const n = q.clone().normalize(), d = Math.min(0.92, 0.62 + 0.75 * noise(n.x * 2.6 + v * 9 + 5, n.y * 2.6 + n.z * 2.1 + 5)); s.I.push(s.v(V(n.x * d * 0.55, n.y * d * 0.36, n.z * d * 0.45), n, [1, 1, 1], [1, 0])); }
  return { geo: s.geometry(), kind: 'stone', both: false };
}
/** Thin blades that bow and break. */
function tuft(v: number): Item {
  const s = new Shape(), q = dice(60 + v);
  for (let i = 0; i < 20; i++) {
    const a = q() * TAU, l = 0.32 + q() * 0.75, lean = 0.12 + q() * q() * 1.0, w = 0.0066 + q() * 0.0058, side = V(Math.cos(a), 0, -Math.sin(a)), base = s.P.length / 3, n = 3, tone = 0.75 + q() * 0.5, o = q() * 0.075;
    let p = V(Math.sin(a) * o, -0.02, Math.cos(a) * o), e = lean * 0.3;
    for (let k = 0; k <= n; k++) { const t = k / n, nn = V(-Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); for (const d of [-1, 1]) s.v(p.clone().addScaledVector(side, d * w * (1 - t * 0.85)), nn, [tone, tone, tone * 0.95], [0.10 + 0.9 * Math.min(1, t * 1.3), 0.020 * t * t * l, 0.7], (d + 1) / 2, t); e += (lean / n) * 1.6; p = p.clone().add(V(Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e)).multiplyScalar(l / n)); }
    for (let k = 0; k < n; k++) { const b = base + k * 2; s.I.push(b, b + 1, b + 3, b, b + 3, b + 2); }
  }
  return { geo: s.geometry(), kind: 'leaf', both: true };
}
/** Branches that branch again. Its wood and its leaves are two shapes in the same place. */
function shrub(v: number, green: boolean): Item[] {
  const s = new Shape(), leaves = new Shape(), q = dice(80 + v);
  const grow = (o: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, depth: number) => {
    const pts = [o], n = 2; let e = d.clone();
    for (let i = 0; i < n; i++) { e = e.add(V((q() - 0.5) * 0.5, (q() - 0.35) * 0.3, (q() - 0.5) * 0.5)).normalize(); pts.push(pts[i].clone().addScaledVector(e, len / n)); }
    s.tube(pts, rad, rad * 0.55, depth > 1 ? 4 : 3, green ? [0.085, 0.064, 0.045] : [0.175, 0.135, 0.098], 0.010, q() * 9);
    if (depth <= 1) for (let i = 0; i < (green ? 4 : 1); i++) { if (!green && q() > 0.35) continue; const b = pts[1 + Math.floor(q() * n)], a = q() * TAU, f = V(Math.sin(a), 0.1 + q() * 0.5, Math.cos(a)).normalize(), k = 0.7 + q() * 0.6; leaves.leaf(b, f, V(0, 1, 0), 0.06 + q() * 0.06, 0.036 + q() * 0.028, -0.4 - q() * 0.7, 0.3, 2, green ? q() < 0.45 ? [0.150 * k, 0.098 * k, 0.040 * k] : [0.078 * k, 0.076 * k, 0.027 * k] : [0.19 * k, 0.105 * k, 0.045 * k], [0.35 + 0.65 * Math.min(1, b.y / 0.9), 0.012 * b.y, 0.6], 0, q); }
    if (depth > 0) for (let i = 0, m = depth > 2 ? 4 : 3; i < m; i++) { const b = pts[1 + Math.floor(q() * n)], a = q() * TAU, f = e.clone().multiplyScalar(0.7).add(V(Math.sin(a) * 0.8, 0.15 + q() * 0.4, Math.cos(a) * 0.8)).normalize(); grow(b, f, len * (0.55 + q() * 0.25), rad * 0.55, depth - 1); }
  };
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + q(); grow(V(Math.sin(a) * 0.04, -0.02, Math.cos(a) * 0.04), V(Math.sin(a) * (0.35 + q() * 0.6), 1, Math.cos(a) * (0.35 + q() * 0.6)).normalize(), 0.40 + q() * 0.25, 0.008, 3); }
  return [{ geo: s.geometry(), kind: 'stick', both: false }, { geo: leaves.geometry(), kind: 'leaf', both: true }];
}

/** Flowers by place, and how many. */
export const FLOWERS: Record<string, [string, number][]> = {
  leba: [['gazania', 0.45], ['ursinia', 0.45], ['vinca', 0.15]], baia: [['vinca', 0.9], ['gazania', 0.5]], maiombe: [['vinca', 0.35]], porto: [['vinca', 0.5]], maianga: [['vinca', 0.9]], saopaulo: [['vinca', 0.7]], rangel: [['vinca', 0.8]], ilha: [['vinca', 0.6], ['gazania', 0.3]], mussulo: [['vinca', 0.6]],
};
/** A scanned flower, with what these shaders want to know. */
function flower(p: Planta): Item {
  const g = form(p.file.lods[0].leaves), n = g.attributes.position.count, K = g.attributes.aK, k = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) k.set([K.getX(i), K.getY(i) * 0.12, 0.7, 0], i * 4);
  g.setAttribute('aK', new THREE.BufferAttribute(k, 4)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.deleteAttribute('aT');
  const pics = p.pics.slice(0, 2).map((t, i) => { t.flipY = false; if (!i) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  p.pics[2].dispose();
  return { geo: g, kind: 'photo', both: true, pics };
}
const PHOTO = 'if ( texture2D( uPicA, vU ).g < .45 ) discard; col = texture2D( uPicC, vU ).rgb * vC; rough = .7; through = vK.z;';

export class Mato {
  group = new THREE.Group();
  private sorts: Sort[] = [];
  private views: View[] = [];
  private patches: Map<number, Patch>[] = [new Map(), new Map()];
  private feel: Feel;
  private look = -1;
  private begun = false;
  private u: Record<string, THREE.IUniform>;
  private map: THREE.WebGLRenderTarget | null = null;
  private fine = new THREE.Matrix4();
  private shot = { at: V(1e9), n: 0 };
  private stage = new THREE.Scene();
  private bloom: number[] = [];
  private soil: THREE.MeshStandardMaterial;
  private P = [new Float64Array(16), new Float64Array(16), new Float64Array(16)];
  private L = [new Float64Array(16), new Float64Array(16), new Float64Array(16)];
  private level: Level;
  private r: THREE.WebGLRenderer;
  private away: (x: number, z: number) => boolean;
  /** Triangles in the lists of the last picture. */
  triangles = 0;

  constructor(r: THREE.WebGLRenderer, level: Level, name: string, away: (x: number, z: number) => boolean = () => false, flowers: Planta[] = []) {
    this.r = r; this.level = level; this.away = away;
    this.feel = { leaves: 0.5, twigs: 0.4, stones: 0.8, grass: 0.7, brush: 0.4, hue: [1, 1, 1], green: 0.3, rough: 0.7, ...FEEL[name] };
    const blank = new THREE.DepthTexture(1, 1, THREE.FloatType);
    blank.compareFunction = THREE.LessEqualCompare;
    this.u = { ...level.flora!.light, uFine: { value: blank }, uFineM: { value: this.fine }, uFineOn: { value: 0 }, uMoveT: { value: null }, uMoveM: { value: level.movers.shadow.matrix }, uFar: { value: 1 } };
    this.soil = level.soil(this.u.uFine, this.u.uFineM, this.u.uFineOn);
    const add = (cap: number, layer: 0 | 1, ...parts: Item[]) => this.sorts.push({ parts, cap, layer });
    for (let v = 0; v < 4; v++) add(420, 0, leaf(v));
    for (let v = 0; v < 2; v++) add(50, 0, twig(v));
    for (let v = 0; v < 2; v++) add(130, 0, stone(v));
    for (let v = 0; v < 3; v++) add(150, 1, tuft(v));
    const bush = flowers.find((p) => p.name === 'arbusto'), one = bush && flower(bush);
    // three times the same scan: twice as the dry season leaves it, once still green
    for (let v = 0; v < 3; v++) if (one) add(v < 2 ? 12 : 9, 1, one); else add(9, 1, ...shrub(v, v > 1));
    this.bloom = (FLOWERS[name] ?? []).filter(([n]) => flowers.some((p) => p.name === n)).map((q) => q[1]);
    for (const [n] of FLOWERS[name] ?? []) { const p = flowers.find((q) => q.name === n); if (p) add(70, 1, flower(p)); }
    const coats = new Map<string, THREE.Material>(), coat = (p: Item, far: number) => { const k = p.kind + p.both + far + (p.pics?.[0].uuid ?? ''); if (!coats.has(k)) coats.set(k, this.coat(p.kind, p.both, far, p.pics)); return coats.get(k)!; };
    // the middle of the picture, its rim, and what throws a shadow
    for (let v = 0; v < 3; v++) {
      const view: View = { meshes: [], bufs: [], has: new Set() };
      for (const q of this.sorts) {
        const side = SIDE[q.layer], most = Math.ceil((q.cap * TAU * 0.5 * (REACH[q.layer] + side * 1.5) ** 2) / side ** 2 * (v === 2 ? 1 : 0.62)), buf = new THREE.InstancedInterleavedBuffer(new Float32Array(most * N), N, 1);
        buf.setUsage(THREE.DynamicDrawUsage);
        view.bufs.push(buf);
        view.meshes.push(q.parts.map((p) => {
          const g = new THREE.InstancedBufferGeometry();
          for (const k in p.geo.attributes) g.setAttribute(k, p.geo.attributes[k]);
          g.setIndex(p.geo.index); g.instanceCount = 0;
          g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(buf, 4, 8));
          const m = new THREE.Mesh(g, coat(p, REACH[q.layer]));
          m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false;
          if (v < 2) { m.layers.set(v ? 1 : MID_ONLY); this.group.add(m); } else this.stage.add(m);
          return m;
        }));
      }
      this.views.push(view);
    }
    for (const l of this.views[2].meshes) for (const m of l) { const own = m.material as THREE.ShaderMaterial; let k = this.cast.get(own); if (!k) { const q = own.clone(); q.uniforms = own.uniforms; q.defines = { CAST: '' }; q.side = THREE.DoubleSide; this.cast.set(own, (k = q)); } m.material = k; }
  }
  /** Builds its shaders and sends its shapes to the card before anybody sees it, so that no picture has to wait for them. `to`: what the pictures are drawn into. */
  async ready(scene: THREE.Scene, cam: THREE.Camera, to: THREE.WebGLRenderTarget) {
    const r = this.r, g = new THREE.BufferGeometry(), all = [...this.group.children, ...this.stage.children];
    // one triangle of no size stands for the soil, which is laid only where he comes by
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(12), 4, true)); g.setAttribute('uv1', new THREE.BufferAttribute(new Float32Array(6), 2)); g.setAttribute('aZone', new THREE.BufferAttribute(new Uint8Array(12), 4)); g.setIndex([0, 1, 2]);
    const soil = new THREE.Mesh(g, this.soil); soil.receiveShadow = true; soil.frustumCulled = false; this.group.add(soil);
    const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate;
    r.setRenderTarget(to);
    const made = Promise.all([r.compileAsync(this.group, cam, scene), r.compileAsync(this.stage, this.lamp)]);
    r.setRenderTarget(was);
    await made;
    this.group.remove(soil); g.dispose();
    const shown = all.map((o) => o.visible), tiny = new THREE.WebGLRenderTarget(1, 1), now = r.getRenderTarget(), eye = this.lamp.clone(), home = this.group.parent, hid = this.group.visible;
    for (const o of all) o.visible = true;
    eye.layers.enableAll(); this.group.visible = true; home?.remove(this.group);
    r.shadowMap.autoUpdate = false; r.setRenderTarget(tiny);
    r.render(this.stage, eye); r.render(this.group, eye);
    r.setRenderTarget(now); r.shadowMap.autoUpdate = auto; tiny.dispose();
    home?.add(this.group); this.group.visible = hid;
    all.forEach((o, i) => { o.visible = shown[i]; });
  }

  private coat(kind: Kind | 'photo', both: boolean, far: number, pics?: THREE.Texture[]) {
    return new THREE.ShaderMaterial({
      uniforms: { ...this.u, uFar: { value: far }, ...(pics ? { uPicC: { value: pics[0] }, uPicA: { value: pics[1] } } : {}) }, side: both ? THREE.DoubleSide : THREE.FrontSide,
      vertexShader: `attribute vec3 aC; attribute vec4 aK, iA, iB, iC; uniform mat4 uSunM, uFineM, uMoveM; uniform float uTime, uFar; uniform vec3 uGrid0, uGrid1, uDim; uniform highp sampler3D uAmb;
        varying vec3 vP, vN, vC, vS, vF, vM, vUp, vDn; varying vec4 vK; varying vec2 vU; varying float vR;
        vec3 air( vec3 w, float side ) { vec3 g = vec3( ( w.xz - uGrid0.xy ) / uGrid1.xy, .4 ); return textureLod( uAmb, vec3( ( g.x + .5 ) / uDim.x, ( g.y + .5 ) / uDim.y, ( g.z + .5 + side * 4. ) / 8. ), 0. ).rgb; }
        vec3 turn( vec3 p ) { return p + 2. * cross( iB.xyz, cross( iB.xyz, p ) + iB.w * p ); }
        void main(){ vC = aC * iC.rgb; vK = aK; vU = uv; vR = iC.w; vN = turn( normal );
          // it shrinks into the ground where it could hardly be told any more
          float s = iA.w * ( 1. - smoothstep( uFar * .74, uFar, distance( iA.xz, cameraPosition.xz ) + iC.w * uFar * .12 ) );
          #ifdef CAST
            s = iA.w;
          #endif
          vec4 w = vec4( iA.xyz + turn( position ) * s, 1. );
          #ifndef CAST
            float t = uTime * 1.5 + iA.x * .9 + iC.w * 5.; w.xyz += vec3( sin( t ) + .4 * sin( t * 2.9 ), 0., .7 * cos( t * .8 ) ) * aK.y;
          #endif
          vP = w.xyz; vS = ( uSunM * w ).xyz; vF = ( uFineM * w ).xyz; vM = ( uMoveM * w ).xyz; vUp = air( w.xyz, 0. ); vDn = air( w.xyz, 1. ); gl_Position = s < .001 ? vec4( 0., 0., 2., 1. ) : projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${SHADOW.read}
        #ifdef CAST
          ${pics ? 'uniform sampler2D uPicA; varying vec2 vU; void main(){ if ( texture2D( uPicA, vU ).g < .45 ) discard; gl_FragColor = vec4( 1. ); }' : 'void main(){ gl_FragColor = vec4( 1. ); }'}
        #else ${pics ? '\n uniform sampler2D uPicC, uPicA;' : ''}
        uniform highp sampler2DShadow uSunT, uFine, uMoveT; uniform vec3 uSunC, uSunD, uSoft; uniform vec4 uFlash; uniform float uFineOn;
        varying vec3 vP, vN, vC, vS, vF, vM, vUp, vDn; varying vec4 vK; varying vec2 vU; varying float vR; const float uFloor = -1e3;
        ${TOOLS} ${BUMP}
        float sun() { float f = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); mat2 t = mat2( cos( f ), sin( f ), -sin( f ), cos( f ) ); vec3 q = vS; q.z += uSoft.z; float a = uSoft.y, b = 1., c = 1.;
          if ( all( greaterThan( q, vec3( 0. ) ) ) && all( lessThan( q, vec3( 1. ) ) ) ) { a = 0.; for ( int i = 0; i < 3; i++ ) { float o = float( i ); a += .3333 * shadowAt( uSunT, vec3( q.xy + t * vec2( cos( o * 2.4 ), sin( o * 2.4 ) ) * sqrt( ( o + .5 ) / 3. ) * uSoft.x, q.z ) ); } }
          if ( a > 0. ) {
            if ( uFineOn > 0. && all( greaterThan( vF, vec3( 0. ) ) ) && all( lessThan( vF, vec3( 1. ) ) ) ) { b = 0.; for ( int i = 0; i < 4; i++ ) { float o = float( i ); b += .25 * shadowAt( uFine, vec3( vF.xy + t * vec2( cos( o * 2.4 ), sin( o * 2.4 ) ) * sqrt( ( o + .5 ) / 4. ) * .00055, vF.z - .00035 ) ); } }
            if ( all( greaterThan( vM, vec3( 0. ) ) ) && all( lessThan( vM, vec3( 1. ) ) ) ) c = shadowAt( uMoveT, vec3( vM.xy, vM.z - .0006 ) ); }
          return a * b * c; }
        void main(){ vec3 col = vC, n = normalize( vN ), v = normalize( cameraPosition - vP ); float rough = .8, metal = 0., through = 0., ao = vK.x;
          ${both ? 'if ( ! gl_FrontFacing ) n = -n;' : ''} ${kind === 'photo' ? PHOTO : SKIN[kind]}
          float nl = dot( n, uSunD ), sh = uSunC.r > 0. ? sun() : 0.; vec3 L = uSunC * sh, amb = mix( vDn, vUp, n.y * .5 + .5 ) * ao, h = normalize( v + uSunD ); float nh = max( dot( n, h ), 0. ), a2 = rough * rough * rough * rough, d = nh * nh * ( a2 - 1. ) + 1.;
          vec3 o = col * ( amb + L * max( nl, 0. ) ) + L * max( nl, 0. ) * min( a2 / ( d * d ) * .01, .24 );
          o += col * vec3( 1.25, 1., .6 ) * through * ( L * max( -nl, 0. ) * .8 + vUp * ao * .18 );
          vec3 fd = uFlash.xyz - vP; o += col * vec3( 1., .69, .4 ) * uFlash.w * max( dot( n, normalize( fd ) ), .1 ) / ( 1. + dot( fd, fd ) ); gl_FragColor = vec4( o * .3183, 1. ); }
        #endif`,
    });
  }

  /** How little anybody walks here: 1 along walls, trunks and things that stand about, 0 in the open. */
  private wild(x: number, z: number) {
    const c = cloud(x * 0.42 + 20, z * 0.42 + 4), n = this.level.edge(x, z);
    return Math.min(1, step(0.50, 0.70, c) * 0.8 + n * 0.85 + (cloud(x * 1.1, z * 1.1) - 0.5) * 0.5);
  }
  /** What lies under one's feet: 0 paved, 1 bare earth, 2 green, and how sandy. */
  private under(x: number, z: number) {
    const [m, g] = this.level.splat(x, z), up = Math.max(m, g), T = this.level.data.tiles, L = this.level.data.ground!.layers, name = T[up < 0.45 ? L[0] : m >= g ? L[1] : L[2]];
    return HARD.has(name) ? 0 : GREEN.has(name) ? 2 : name === 'sand' ? 3 : 1;
  }
  /** Height of the soil with its clods, and whether there is any. */
  private rise(x: number, z: number, w: number) { return 0.014 + ((0.035 + w * 0.045) * cloud(x * 1.3, z * 1.3) + (cloud(x * 3.7, z * 3.7) - 0.5) * 0.040 + (noise(x * 13, z * 13) - 0.5) * 0.010) * this.feel.rough; }
  private open(x: number, z: number) { return !this.level.covered(x, z) && !this.away(x, z) && this.level.wet(x, z) <= 0; }

  private patch(layer: number, i: number, j: number): Patch {
    const S = SIDE[layer], x0 = i * S, z0 = j * S, lv = this.level, f = this.feel, r = dice(((i * 73856093) ^ (j * 19349663) ^ (layer * 83492791)) >>> 0), mid = V(x0 + S / 2, lv.land(x0 + S / 2, z0 + S / 2), z0 + S / 2), p: Patch = { i, j, mid, tall: 0.6, lists: [] };
    let lo = Infinity, hi = -Infinity;
    for (const a of [0, 0.5, 1]) for (const b of [0, 0.5, 1]) { const y = lv.land(x0 + a * S, z0 + b * S); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    mid.y = (lo + hi) / 2; p.tall = (hi - lo) / 2 + (layer ? 1 : 0.3);
    const q = new THREE.Quaternion(), e = new THREE.Euler(), n = V(), up = V(0, 1, 0), t = new THREE.Quaternion(), rows: number[] = [];
    const put = (x: number, z: number, y: number, s: number, tilt: number, c: number[], lie: boolean) => {
      if (lie) { const h = 0.12; n.set(lv.land(x - h, z) - lv.land(x + h, z), 2 * h, lv.land(x, z - h) - lv.land(x, z + h)).normalize(); q.setFromUnitVectors(up, n); } else q.identity();
      q.multiply(t.setFromEuler(e.set((r() - 0.5) * tilt, r() * TAU, (r() - 0.5) * tilt, 'YXZ')));
      rows.push(x, y, z, s, q.x, q.y, q.z, q.w, c[0] * f.hue[0], c[1] * f.hue[1], c[2] * f.hue[2], r());
    };
    // looked up on a grid of a hand's breadth, because the same clouds are asked for a thousand times
    const n_ = 20, W = new Float32Array(n_ * n_).fill(-1), H = new Float32Array(n_ * n_), cell = (x: number, z: number) => { const a = Math.min(n_ - 1, Math.floor(((x - x0) / S) * n_)), b = Math.min(n_ - 1, Math.floor(((z - z0) / S) * n_)), o = b * n_ + a; if (W[o] < 0) { const X = x0 + ((a + 0.5) * S) / n_, Z = z0 + ((b + 0.5) * S) / n_; W[o] = Math.max(0, this.wild(X, Z)); H[o] = 0.15 + 0.95 * step(0.36, 0.62, cloud(X * 0.8 + 3, Z * 0.8)); } return o; };
    this.sorts.forEach((sort, k) => {
      if (sort.layer !== layer) return;
      const most = k < 4 ? f.leaves * 1.32 : k < 6 ? f.twigs * 0.9 : k < 8 ? f.stones : k < 11 ? f.grass * 0.65 : k < 14 ? f.brush * 0.7 : 1;
      rows.length = 0;
      for (let c = 0; c < sort.cap; c++) {
        const x = x0 + r() * S, z = z0 + r() * S, luck = r();
        if (luck > most || !this.open(x, z)) continue;
        const kind = this.under(x, z), hard = kind === 0, o = cell(x, z), w = W[o], y = () => lv.land(x, z) + (hard ? 0.004 : this.rise(x, z, this.wild(x, z)));
        if (k < 4) {
          // the wind heaps leaves where nobody walks, and there are more under trees
          const heap = H[o], tree = lv.shadeOf(x, z);
          if (luck > f.leaves * (hard ? 0.03 + 0.30 * lv.edge(x, z) * heap : 0.06 + 0.94 * w) * heap * (0.45 + 0.75 * tree) * (kind === 3 ? 0.5 : 1)) continue;
          const lift = r() * r() * 0.04 * w, d = DRY[Math.floor(r() * DRY.length)], a = (0.42 + 0.58 * step(0, 0.03, lift + 0.006)) * (0.42 + r() * 0.42);
          put(x, z, y() + lift + 0.003, 0.055 + r() * r() * 0.10, 0.35 + w * 0.7, d.map((b) => b * a), true);
        } else if (k < 6) {
          if (luck > f.twigs * (hard ? 0.02 : 0.08 + 0.8 * w)) continue;
          const a = 0.6 + r() * 0.7; put(x, z, y() + 0.012 + r() * 0.02, 0.14 + r() * r() * 0.7, 0.3, [0.15 * a, 0.115 * a, 0.083 * a], true);
        } else if (k < 8) {
          if (luck > f.stones * (hard ? 0.05 + 0.25 * lv.edge(x, z) : 0.75 - 0.3 * w)) continue;
          const a = 0.7 + r() * 0.6, b = r(); put(x, z, y(), 0.010 + Math.pow(r(), 9) * 0.10, 0.9, [0.135 * a, (0.108 - b * 0.015) * a, (0.083 - b * 0.02) * a], true);
        } else if (k < 11) {
          // in the open it stays low, so that nothing that lies there gets lost in it
          if (hard ? luck > f.grass * 0.25 * step(0.55, 1, lv.edge(x, z)) : luck > f.grass * 0.6 * (kind === 2 ? 0.55 + 0.5 * w : w * w * (kind === 3 ? 0.42 : 0.8))) continue;
          if (lv.solid(x, z, 0.06)) continue;
          const a = (0.75 + r() * 0.5) * (kind === 3 ? 1.5 : 1), fresh = r() < f.green * 0.75 + (kind === 2 ? 0.30 : 0); put(x, z, y(), (0.32 + 0.75 * w * r()) * (kind === 2 && w < 0.4 ? 0.8 : 1), 0.2, fresh ? [0.128 * a, 0.112 * a, 0.043 * a] : [0.205 * a, 0.140 * a, 0.070 * a], false);
        } else if (k > 13) {
          // flowers stand together, a little apart from where people walk
          const own = step(0.44, 0.60, cloud(x * 0.33 + 50 + k * 17, z * 0.33 - k * 9));
          if (hard || w < 0.16 || luck > this.bloom[k - 14] * own * (kind === 3 ? 0.35 : 0.85) || lv.solid(x, z, 0.08)) continue;
          const a = 0.85 + r() * 0.3; put(x, z, y(), 1.15 + r() * 0.75, 0.25, [a, a, a], false);
        } else {
          if (hard || w < 0.72 || luck > f.brush * (0.18 + 0.5 * w) || lv.solid(x, z, 0.30)) continue;
          const a = 0.75 + r() * 0.4; put(x, z, y(), 0.40 + r() * 0.45, 0.2, sort.parts[0].kind === 'photo' ? (k < 13 ? [1.45 * a, 0.98 * a, 0.72 * a] : [0.85 * a, 0.85 * a, 0.75 * a]) : [1, 1, 1], false);
        }
      }
      p.lists[k] = Float32Array.from(rows);
    });
    return p;
  }
  /** Four by four metres of soil. Where something has been built, or where there is no soil, it dives under the ground. */
  private ground(p: Patch) {
    const lv = this.level, G = lv.data.ground!, X = (G.nx - 1) * G.step, Z = (G.nz - 1) * G.step, n = 34, e = SIDE[0] / n, w = n + 3, x0 = p.i * SIDE[0], z0 = p.j * SIDE[0], H = new Float32Array(w * w);
    let any = false;
    for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) {
      const x = x0 + (a - 1) * e, z = z0 + (b - 1) * e, on = this.open(x, z) && this.under(x, z) !== 0;
      any ||= on; H[b * w + a] = lv.land(x, z) + (on ? this.rise(x, z, this.wild(x, z)) : -0.03);
    }
    if (!any) return null;
    const m = (n + 1) ** 2, P = new Float32Array(m * 3), N_ = new Int8Array(m * 4), U = new Float32Array(m * 2), zone = new Uint8Array(m * 4), I = new Uint16Array(n * n * 6), v = V();
    for (let b = 0, k = 0; b <= n; b++) for (let a = 0; a <= n; a++, k++) {
      const o = (b + 1) * w + a + 1, x = x0 + a * e, z = z0 + b * e; P.set([x, H[o], z], k * 3);
      v.set(H[o - 1] - H[o + 1], 2 * e, H[o - w] - H[o + w]).normalize(); N_.set([v.x * 127, v.y * 127, v.z * 127, 0], k * 4); U.set([(x - G.x) / X, (z - G.z) / Z], k * 2); zone[k * 4] = lv.reflects(x, z);
    }
    for (let b = 0, k = 0; b < n; b++) for (let a = 0; a < n; a++, k += 6) { const o = b * (n + 1) + a; I.set([o, o + n + 1, o + n + 2, o, o + n + 2, o + 1], k); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N_, 4, true)); g.setAttribute('uv1', new THREE.BufferAttribute(U, 2)); g.setAttribute('aZone', new THREE.BufferAttribute(zone, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const q = new THREE.Mesh(g, this.soil);
    q.receiveShadow = true; q.renderOrder = 1.5; q.frustumCulled = false; q.matrixAutoUpdate = false; q.visible = false;
    this.group.add(q);
    return q;
  }

  /** Call it once per picture, after `sight` knows the camera. */
  update(cam: THREE.PerspectiveCamera, look: number, calm = false) {
    this.group.visible = look > 1;
    if (look < 2) return;
    if (look !== this.look) { this.look = look; this.shot.n = -1; for (const v of this.views) v.has.clear(); this.resize(look); }
    const eye = sight.eye, t0 = performance.now(), slack = this.begun && !calm ? 3 : 1500;
    let fresh = 0;
    this.begun = true;
    for (const layer of [0, 1]) {
      const S = SIDE[layer], R = REACH[layer], all = this.patches[layer], ci = Math.floor(eye.x / S), cj = Math.floor(eye.z / S), k = Math.ceil(R / S);
      // from the middle outwards, a few milliseconds' worth in every picture
      for (let d = 0; d <= k; d++) for (let j = cj - d; j <= cj + d; j++) for (let i = ci - d; i <= ci + d; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== d || Math.hypot((i + 0.5) * S - eye.x, (j + 0.5) * S - eye.z) > R + S * 0.71) continue;
        const id = (i + 4096) * 8192 + j + 4096; let p = all.get(id);
        if (!p) { if (performance.now() - t0 > slack) continue; p = this.patch(layer, i, j); all.set(id, p); fresh++; }
        if (!layer && look > 2 && p.soil === undefined && performance.now() - t0 < slack) p.soil = this.ground(p);
      }
      // what has long been left behind is forgotten
      if (all.size > (2 * k + 3) ** 2 * 1.4) for (const [id, p] of all) if (Math.hypot(p.mid.x - eye.x, p.mid.z - eye.z) > R + S * 3) { if (p.soil) { p.soil.removeFromParent(); p.soil.geometry.dispose(); } all.delete(id); for (const v of this.views) v.has.delete(p); }
    }
    const near = (p: Patch, layer: number, more = 0) => Math.hypot(p.mid.x - eye.x, p.mid.z - eye.z) < REACH[layer] + SIDE[layer] * 0.71 + more;
    // exact pyramids say whether a list still holds all that is seen, wider ones fill it anew
    const [mid, full, hole] = this.P, [mid2, full2, hole2] = this.L, w = Math.min(1.9, 1 + 0.30 * sight.near), M = sight.vp;
    planes(M, 0.515, mid); planes(M, 1.02, full); planes(M, 0.42, hole); planes(M, 0.515 * w, mid2); planes(M, 1.02 * w, full2); planes(M, 0.42 * 0.7, hole2);
    this.triangles = 0;
    this.views.forEach((v, n) => {
      if (n > 1) return;
      const sees = (p: Patch, layer: number, a: Float64Array, b: Float64Array) => boxed(a, p.mid.x, p.mid.y, p.mid.z, SIDE[layer] * 0.55, p.tall) > 0 && (!n || boxed(b, p.mid.x, p.mid.y, p.mid.z, SIDE[layer] * 0.55, p.tall) < 2);
      let stale = false;
      for (const l of [0, 1]) for (const p of this.patches[l].values()) if (!v.has.has(p) && near(p, l) && sees(p, l, n ? full : mid, hole)) { stale = true; break; }
      if (stale) { v.has.clear(); for (const l of [0, 1]) for (const p of this.patches[l].values()) if (near(p, l, 1.5) && sees(p, l, n ? full2 : mid2, hole2)) v.has.add(p); this.fill(v, n); }
      for (const l of v.meshes) for (const m of l) if (m.visible) this.triangles += (m.geometry.index!.count / 3) * (m.geometry as THREE.InstancedBufferGeometry).instanceCount;
    });
    for (const p of this.patches[0].values()) if (p.soil) { const at = p.mid; if (look < 3 || !near(p, 0)) p.soil.visible = false; else aim(p.soil, (boxed(mid, at.x, at.y, at.z, 2.1, p.tall) ? 1 : 0) | (boxed(full, at.x, at.y, at.z, 2.1, p.tall) && boxed(hole, at.x, at.y, at.z, 2.1, p.tall) < 2 ? 2 : 0)); }
    this.u.uMoveT.value = this.level.movers.shadow.map?.depthTexture ?? null;
    if (look > 2 && this.map && (this.shot.n !== this.patches[0].size + this.patches[1].size && !fresh || this.shot.at.distanceTo(eye) > 3)) this.shoot(eye);
    void cam;
  }
  private fill(v: View, n: number) {
    const part = PART[this.look];
    this.sorts.forEach((_, k) => {
      const buf = v.bufs[k], out = buf.array as Float32Array; let at = 0;
      // the rim of the picture is coarse: small stones and every other leaf would not be seen there
      const share = part * (n === 1 && k < 4 ? 0.6 : 1), none = n > 0 && k > 5 && k < 8;
      if (!none) for (const p of v.has) { const l = p.lists[k]; if (!l?.length) continue; const m = Math.min(Math.ceil((l.length / N) * share) * N, out.length - at); if (m > 0) { out.set(m === l.length ? l : l.subarray(0, m), at); at += m; } }
      for (const m of v.meshes[k]) { (m.geometry as THREE.InstancedBufferGeometry).instanceCount = at / N; m.visible = at > 0; }
      if (at) { buf.clearUpdateRanges(); buf.addUpdateRange(0, at); buf.needsUpdate = true; }
    });
  }
  private resize(look: number) {
    const s = look > 3 ? 3072 : look > 2 ? 2048 : 0;
    this.u.uFineOn.value = 0;
    if (this.map?.width === s || (!this.map && !s)) return;
    this.map?.depthTexture?.dispose(); this.map?.dispose(); this.map = null;
    if (!s) return;
    const d = new THREE.DepthTexture(s, s, THREE.UnsignedIntType);
    d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    this.map = new THREE.WebGLRenderTarget(s, s, { depthTexture: d, format: THREE.RedFormat });
    this.u.uFine.value = d;
  }
  private cast = new Map<THREE.Material, THREE.Material>();
  private lamp = new THREE.OrthographicCamera(-14, 14, 14, -14, 1, 70);
  /** The shadows of all that lies about here, down to a single leaf. Drawn again only every few steps. */
  private shoot(eye: THREE.Vector3) {
    const v = this.views[2], c = this.lamp, r = this.r, was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate;
    this.shot.at.copy(eye); this.shot.n = this.patches[0].size + this.patches[1].size;
    v.has.clear();
    for (const l of [0, 1]) for (const p of this.patches[l].values()) if (Math.hypot(p.mid.x - eye.x, p.mid.z - eye.z) < 15 + SIDE[l] * 0.7) v.has.add(p);
    this.fill(v, 2);
    const mid = V(eye.x, this.level.land(eye.x, eye.z) + 0.5, eye.z);
    c.position.copy(mid).addScaledVector(this.level.sunDir, 35); c.lookAt(mid); c.updateMatrixWorld();
    this.fine.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const tex = this.u.uFine.value; this.u.uFine.value = null; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.map); r.clear(); r.render(this.stage, c); r.setRenderTarget(was);
    r.shadowMap.autoUpdate = auto; this.u.uFine.value = tex; this.u.uFineOn.value = 1;
  }
  dispose() {
    this.group.removeFromParent();
    for (const l of this.patches) for (const p of l.values()) p.soil?.geometry.dispose();
    for (const q of this.sorts) for (const p of q.parts) { p.geo.dispose(); p.pics?.forEach((t) => t.dispose()); }
    for (const v of this.views) for (const l of v.meshes) for (const m of l) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    for (const m of this.cast.values()) m.dispose();
    this.soil.dispose(); this.map?.depthTexture?.dispose(); this.map?.dispose();
  }
}
