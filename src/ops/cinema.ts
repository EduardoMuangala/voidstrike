import * as THREE from 'three';
import type { Fx } from './fx';
import type { Hold, Side } from './hands';
import { kit, shape, type KitId } from './kit';
import type { Cinema, Lens } from './lens';
import type { Level } from './level';
import { Body, Rig, rest, type Act, type Hands, type Stance, type Thing } from './rig';
import type { Sound } from './sound';
import { smallMaterial } from './surface';

/**
 * The stories before the missions are not videos: they are played on the spot, in the place where the mission is, by the people and with
 * the things of the game. This file knows how to put a picture together; which pictures there are stands in the files under films/.
 */
export type P3 = [number, number, number];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const ease = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before a, 1 after b, smooth between them. */
export const ramp = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const six = () => Array.from({ length: 6 }, () => V());
const AXES = [V(1), V(-1), V(0, 1), V(0, -1), V(0, 0, 1), V(0, 0, -1)];

/** What a story borrows from the game. */
export interface Studio {
  scene: THREE.Scene; cam: THREE.PerspectiveCamera; lens: Lens; level: Level; fx: Fx; snd: Sound; lamp: THREE.SpotLight; base: string;
  person(model: string, probe: THREE.Vector3[], face: THREE.Vector4): { man: THREE.Object3D; far: (d: number) => void };
  thing(model: string, probe: THREE.Vector3[]): { o: THREE.Object3D; far: (d: number) => void };
  /** Shows the people of the place, or none of them, and keeps them out of the way. */
  among(stage: Stage, anew: boolean): void;
  /** Makes room among the plants for those who play: [x, z, radius]. */
  clearing(spots: [number, number, number][] | null): void;
  /** Leaves out things of the place that were not there at the time. */
  veil(names: string[] | null): void;
  /** Whoever goes from here to there finds the door open. */
  door(a: THREE.Vector3, b: THREE.Vector3): void;
  /** What was drawn by lot for the mission that follows: an attentive eye may find some of it in the story. */
  secret: Record<string, string>;
  /** The road of the place, point by point. */
  road: [number, number, number][];
}

/** Colours and brightness of a picture. The brightness is a part of what the place has by day or by night. */
interface Look { key?: number; tone?: P3; sat?: number; wash?: [number, number, number, number] }
export const LOOKS = {
  hoje: {},
  /** By a fire, long ago. */
  lume: { key: 0.80, tone: [1.05, 0.97, 0.86], sat: 0.96, wash: [1, 0.80, 0.54, 0.12] },
  /** By day, long ago. */
  antigo: { key: 1.0, tone: [1.07, 1.0, 0.88], sat: 0.84, wash: [1.05, 0.92, 0.70, 0.16] },
  /** The sun filmed as if it were the moon, as in old westerns: what burns has to burn much brighter for it. */
  luar: { key: 0.42, tone: [0.40, 0.60, 1.0], sat: 0.72, wash: [0.42, 0.62, 1.0, 0.22] },
  /** The same, with something that burns in the picture. */
  serao: { key: 0.60, tone: [0.92, 0.82, 0.80], sat: 0.80, wash: [0.86, 0.72, 0.62, 0.14] },
  /** Action by day: warm skin, blue shadows. */
  /** Action in the dark: steel, and whatever light there is. */
  noite: { key: 0.74, tone: [0.66, 0.90, 1.14], sat: 0.95, wash: [0.55, 0.82, 1.0, 0.14] },
  frio: { key: 0.85, tone: [0.86, 0.96, 1.10], sat: 0.72, wash: [0.72, 0.88, 1.0, 0.14] },
  tarde: { key: 0.95, tone: [1.12, 0.98, 0.82], sat: 0.95, wash: [1.05, 0.82, 0.56, 0.14] },
  alva: { key: 0.62, tone: [0.92, 0.94, 1.06], sat: 0.85, wash: [0.80, 0.82, 1.0, 0.12] },
} satisfies Record<string, Look>;

/** One picture: where the camera stands and where it goes. Metres from the middle of the scene; heights above its ground. */
export interface Take {
  /** What happens here has to be seen whole: never from nearer. */
  keep?: boolean;
  from: P3; to?: P3; at: P3; at2?: P3;
  /** From top to bottom, in degrees. */
  fov?: number; fov2?: number;
  /** What is sharp, as a distance or as a point; and how soft the horizon is, in lines of 1080. */
  focus?: number | P3; focus2?: number | P3; blur?: number;
  look?: keyof typeof LOOKS; key?: number;
  /** How restless the hand is that holds the camera. */
  hand?: number;
  /** Moves evenly, instead of setting off and coming to rest. */
  even?: boolean;
  /** Seconds it takes to open from black, and to close. */
  open?: number; close?: number;
}
export type Tunes = Partial<Record<'calma' | 'festa' | 'tensao', number>>;
export type Moment = (t: number, k: number, dt: number) => void;
export interface Shot {
  /** Which sentence is heard. */
  id: string;
  /** The middle of the scene: x, z and the direction that counts as forward, in degrees. */
  at: [number, number, number?];
  take: Take;
  /** Stands on a floor of its own, so many metres above the ground in its middle. */
  floor?: number;
  /** The people and the traffic of today are there. */
  live?: boolean;
  tunes?: Tunes;
  /** Things of today that have to go. */
  veil?: string[];
  /** What is heard of the place. */
  hear?: { kind: string; at: P3; r: number }[];
  set?: (s: Stage) => Moment | void;
}

// ------------------------------------------------------------------ people
interface Man { act?: Act | Partial<Hands>; size?: number; child?: boolean; /** Above the ground. */ y?: number; speed?: number; talks?: number; give?: Partial<Record<Thing, KitId>> }
/** Somebody who does what he is told. */
export class Puppet {
  readonly root: THREE.Group;
  readonly rig: Rig;
  readonly body: Body;
  pos = V();
  yaw = 0;
  /** Above the ground, in metres. */
  y = 0;
  /** Metres a second, straight ahead. */
  speed = 0;
  /** What he looks at. */
  eyes: THREE.Vector3 | null = null;
  /** 1 while he speaks. */
  talks = 0;
  /** How far the lids are down. */
  lids = 0;
  st: Stance = { vx: 0, vz: 0, aim: 0, yaw: 0, pitch: 0, crouch: 0, flinch: 0, reload: 0, kick: 0, held: 0, hands: rest(), look: 0, nod: 0 };
  want = rest();
  readonly probe = six();
  readonly far: (d: number) => void;
  private face = new THREE.Vector4();
  private t = Math.random() * 9;
  private blink = 1 + Math.random() * 3;
  private hold: Partial<Record<Side, { at: THREE.Vector3; pole?: THREE.Vector3; hold?: Hold; to: number; k: number }>> = {};
  constructor(s: Studio, model: string, o: Man) {
    const { man, far } = s.person(model, this.probe, this.face);
    this.far = far;
    this.rig = new Rig(man);
    this.root = this.rig.root;
    this.body = new Body(this.rig);
    this.body.close = true;
    const size = o.size ?? 1;
    this.root.scale.setScalar(size * (o.child ? 0.66 : 1));
    // a child is not a small man: its head is large for it
    if (o.child) this.rig.bones.head.scale.setScalar(1.30);
    this.y = o.y ?? 0;
    this.speed = o.speed ?? 0;
    this.talks = o.talks ?? 0;
    for (const k in o.give) { const q = kit(o.give[k as Thing]!, this.probe); this.body.kit[k as Thing] = q; this.root.add(q); }
    if (o.act) this.act(o.act, true);
  }
  /** A pistol, for whoever needs both hands for it. */
  arm(gun: THREE.Object3D) { gun.position.set(0, 0, 0); gun.rotation.set(0, 0, 0); this.body.weapon.add(gun); this.root.add(this.body.weapon); }
  /** What the hands do from now on. */
  act(a: Act | Partial<Hands> | null, now = false) {
    this.want = rest();
    if (a) Object.assign(this.want, typeof a === 'string' ? { [a]: 1 } : a);
    if (now) Object.assign(this.st.hands!, this.want);
  }
  /** Puts a hand at a point of the world, or lets it go. */
  touch(side: Side, at: THREE.Vector3 | null, k = 1, o: { pole?: P3; hold?: Hold } = {}) {
    const h = (this.hold[side] ??= { at: V(), to: 0, k: 0 });
    h.to = at ? k : 0;
    if (at) { h.at.copy(at); h.pole = o.pole && V(...o.pole); h.hold = o.hold; }
  }
  /** Something that goes with a bone, such as a hat. */
  wear(o: THREE.Object3D, bone: string, at: P3, turn: P3 = [0, 0, 0], size = 1) { this.rig.bones[bone].add(o); o.position.set(...at); o.rotation.set(...turn); o.scale.setScalar(size); return o; }
  /** Where a joint is in the world. */
  joint(n: string, off: P3 = [0, 0, 0]) { return this.rig.at[n].clone().add(V(...off).applyQuaternion(this.rig.rot[n])).applyMatrix4(this.root.matrixWorld); }
  /** The palm of a hand in the world. */
  palm(side: Side) { return this.joint('hand' + side, [side === 'L' ? 0.055 : -0.055, -0.065, 0.012]); }
  update(dt: number, ground: (x: number, z: number) => number, now = false) {
    const h = this.st.hands!, q = now ? 1 : Math.min(1, dt * 4.5), s = this.st;
    this.t += dt;
    for (const k in h) h[k as Act] += (this.want[k as Act] - h[k as Act]) * q;
    this.pos.x += Math.sin(this.yaw) * this.speed * dt;
    this.pos.z += Math.cos(this.yaw) * this.speed * dt;
    s.vz = this.speed / this.root.scale.x;
    this.pos.y = ground(this.pos.x, this.pos.z) + this.y;
    // the eyes go first and the head follows
    const c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    let side = 0, up = 0;
    if (this.eyes) { const x = this.eyes.x - this.pos.x, z = this.eyes.z - this.pos.z, y = this.eyes.y - this.pos.y - 1.62 * this.root.scale.x; side = Math.atan2(x * c - z * n, x * n + z * c); up = Math.atan2(y, Math.hypot(x, z)); }
    const r = now ? 1 : Math.min(1, dt * 3.2);
    s.look = s.look! + (Math.max(-1.0, Math.min(1.0, side * 0.86)) - s.look!) * r;
    s.nod = s.nod! + (Math.max(-0.55, Math.min(0.5, up * 0.8)) - s.nod!) * r;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    this.root.updateMatrixWorld(true);
    for (const sd of ['L', 'R'] as const) {
      const g = this.hold[sd];
      if (!g) continue;
      g.k += (g.to - g.k) * (now ? 1 : Math.min(1, dt * 6));
      this.body.reach[sd] = { at: this.root.worldToLocal(g.at.clone()).sub(V()), k: ease(g.k), pole: g.pole, hold: g.hold };
    }
    this.body.tick(s, dt);
    this.body.pose(s);
    this.root.updateMatrixWorld(true);
    // lids, lips and eyes
    if (this.t > this.blink + 0.2) this.blink = this.t + 1.6 + Math.random() * 3.6;
    const b = this.t - this.blink, shut = b < 0 ? 0 : b < 0.06 ? b / 0.06 : Math.max(0, 1 - (b - 0.06) / 0.13), f = this.face;
    f.x = Math.max(shut, this.lids);
    f.y += (this.talks * Math.max(0, 0.38 + 0.5 * Math.sin(this.t * 25) * Math.sin(this.t * 6.3 + 1)) - f.y) * Math.min(1, dt * 22);
    f.z += (Math.max(-0.28, Math.min(0.28, side - s.look! + 0.05 * Math.sin(this.t * 0.7))) - f.z) * Math.min(1, dt * 14);
    f.w += (Math.max(-0.18, Math.min(0.16, up - s.nod!)) - f.w) * Math.min(1, dt * 14);
  }
}

// ------------------------------------------------------------------ fire and light
const NOISE = `float h_( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  float n_( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h_( i ), h_( i + vec2( 1., 0. ) ), f.x ), mix( h_( i + vec2( 0., 1. ) ), h_( i + vec2( 1., 1. ) ), f.x ), f.y ); }`;
const flameShader = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { t: { value: 0 }, k: { value: 1 }, seed: { value: 0 } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 c = modelMatrix * vec4( 0., 0., 0., 1. ); float s = length( modelMatrix[ 0 ].xyz ); vec3 e = cameraPosition - c.xyz; vec3 r = normalize( vec3( e.z, 0., -e.x ) ); gl_Position = projectionMatrix * viewMatrix * vec4( c.xyz + r * position.x * s + vec3( 0., position.y * s, 0. ), 1. ); }',
  fragmentShader: `uniform float t, k, seed; varying vec2 u; ${NOISE}
    void main(){ vec2 p = vec2( u.x * 2. - 1., u.y ); p.x += ( n_( vec2( p.x * 1.4 + seed, p.y * 2.2 - t * 1.9 ) ) - .5 ) * .62 * p.y;
      float f = n_( vec2( p.x * 2.6 + seed, p.y * 2.0 - t * 2.4 ) ) * .62 + n_( vec2( p.x * 6. - seed, p.y * 4.6 - t * 3.7 ) ) * .38;
      float w = .72 * pow( max( 1. - p.y, 0. ), .55 ) * smoothstep( -.25, .30, p.y ) + .02, d = 1. - abs( p.x ) / w; d = d * ( 1. - p.y * .85 ) + ( f - .55 ) * ( .9 + 1.9 * p.y ); d *= smoothstep( 0., .06, u.y ) * smoothstep( 1., .80, u.y );
      float a = smoothstep( .02, .42, d ); vec3 c = mix( vec3( 1.5, .16, .012 ), vec3( 5.2, 1.7, .26 ), smoothstep( .1, .62, d ) ); c = mix( c, vec3( 8., 5.2, 2.4 ), smoothstep( .55, 1.05, d ) );
      gl_FragColor = vec4( c * a * k, 1. ); }`,
});
const sparkShader = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, px: { value: 1 } },
  vertexShader: 'attribute vec4 s; uniform float t, k, px; varying float a; void main(){ float q = fract( t * ( .16 + .22 * s.x ) + s.y ), w = 1. - q; vec3 p = vec3( ( s.z - .5 ) * .5, .25, ( s.w - .5 ) * .5 ); p += vec3( sin( t * 1.7 + s.x * 40. ) * .28 * q + ( s.z - .5 ) * q * 1.3, q * ( 1.6 + 1.9 * s.w ), cos( t * 1.3 + s.y * 40. ) * .28 * q + ( s.w - .5 ) * q * 1.3 ); a = w * step( .02, q ) * k * ( .5 + .5 * sin( t * 19. + s.x * 60. ) ); vec4 m = modelViewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * m; gl_PointSize = max( 1., px * .016 / -m.z ); }',
  fragmentShader: 'varying float a; void main(){ vec2 q = gl_PointCoord - .5; gl_FragColor = vec4( vec3( 9., 3.2, .6 ) * a * smoothstep( .5, .1, length( q ) ), 1. ); }',
});
let halo_: THREE.Texture | null = null;
function halo() {
  if (halo_) return halo_;
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31.5), a = (1 - r) ** 2.4, i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255 * a; d[i + 3] = 255; }
  halo_ = new THREE.DataTexture(d, n, n);
  halo_.magFilter = halo_.minFilter = THREE.LinearFilter;
  halo_.needsUpdate = true;
  return halo_;
}
/** A burning thing: tongues, sparks, and light on the ground. */
export class Flame {
  readonly group = new THREE.Group();
  /** How well it burns, 0..1. */
  k = 1;
  private tongues: THREE.ShaderMaterial[] = [];
  private sparks: THREE.ShaderMaterial | null = null;
  private glow: THREE.MeshBasicMaterial;
  constructor(size: number, sparks = true) {
    const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    for (const [x, z, s, h, seed] of [[0, 0, 0.98, 1.16, 0], [0.17, 0.06, 0.66, 0.88, 4.2], [-0.17, -0.05, 0.70, 0.80, 8.7], [0.03, 0.16, 0.56, 0.60, 13.1]]) {
      const m = flameShader(), o = new THREE.Mesh(g, m);
      m.uniforms.seed.value = seed;
      o.position.set(x * size, 0.05 * size, z * size);
      o.scale.set(s * size, s * size, s * size);
      o.geometry = new THREE.PlaneGeometry(1, h / s).translate(0, h / s / 2, 0);
      o.frustumCulled = false;
      o.renderOrder = 12;
      this.tongues.push(m);
      this.group.add(o);
    }
    if (sparks) {
      const n = 46, p = new THREE.BufferGeometry(), a = new Float32Array(n * 4).map(() => Math.random());
      p.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      p.setAttribute('s', new THREE.BufferAttribute(a, 4));
      this.sparks = sparkShader();
      const o = new THREE.Points(p, this.sparks);
      o.scale.setScalar(size);
      o.frustumCulled = false;
      o.renderOrder = 13;
      this.group.add(o);
    }
    this.glow = new THREE.MeshBasicMaterial({ map: halo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.3, 0.40, 0.07) });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.glow);
    q.scale.setScalar(size * 2.6);
    q.position.y = 0.03;
    q.renderOrder = 11;
    this.group.add(q);
  }
  update(t: number, px: number) {
    for (const m of this.tongues) { m.uniforms.t.value = t; m.uniforms.k.value = this.k; }
    if (this.sparks) { this.sparks.uniforms.t.value = t; this.sparks.uniforms.k.value = this.k; this.sparks.uniforms.px.value = px; }
    this.glow.color.setRGB(1.3, 0.40, 0.07).multiplyScalar(this.k * (0.85 + 0.15 * Math.sin(t * 9.1) * Math.sin(t * 4.3)));
  }
}
/** A light of the scene. The first one is a lamp for everything around it; all of them are felt by people and things. */
export interface Light { at: THREE.Vector3; hex: number; power: number; reach: number; /** How much it trembles. */ flicker: number }

// ------------------------------------------------------------------ surfaces made on the spot
type Skin = 'barro' | 'madeira' | 'papel' | 'pano' | 'parede' | 'tinta';
const skins = new Map<string, THREE.Texture>();
function skin(id: Skin) {
  let t = skins.get(id);
  if (t) return t;
  const c = document.createElement('canvas'), n = (c.width = c.height = 256), g = c.getContext('2d')!, rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const base = { barro: '#8b6344', madeira: '#a08262', papel: '#ece2c6', pano: '#e9e6dc', parede: '#a8a093', tinta: '#f4f4f4' }[id];
  g.fillStyle = base;
  g.fillRect(0, 0, n, n);
  if (id === 'madeira') {
    for (let p = 0; p < 4; p++) { g.fillStyle = `rgba(${p % 2 ? '30,16,6' : '150,100,60'},${rnd(0.05, 0.18)})`; g.fillRect(0, p * 64, n, 64); for (let i = 0; i < 46; i++) { const y = p * 64 + rnd(3, 61); g.strokeStyle = `rgba(52,32,16,${rnd(0.06, 0.24)})`; g.lineWidth = rnd(0.5, 1.6); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + rnd(-4, 4), 170, y + rnd(-4, 4), n, y); g.stroke(); } g.fillStyle = 'rgba(14,7,3,.85)'; g.fillRect(0, p * 64, n, 2.4); }
  } else {
    const m = id === 'barro' ? 1400 : id === 'parede' ? 700 : 300;
    for (let i = 0; i < m; i++) { const r = id === 'barro' ? rnd(1, 9) : rnd(1, 14), d = Math.random() < 0.5; g.fillStyle = `rgba(${d ? '40,24,12' : '255,240,214'},${rnd(0.01, id === 'barro' ? 0.10 : 0.035)})`; g.beginPath(); g.ellipse(rnd(0, n), rnd(0, n), r, r * rnd(0.4, 1), rnd(0, 3), 0, 7); g.fill(); }
    if (id === 'barro') for (let i = 0; i < 22; i++) { g.strokeStyle = `rgba(30,17,9,${rnd(0.2, 0.55)})`; g.lineWidth = rnd(0.6, 1.5); let x = rnd(0, n), y = rnd(0, n); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) g.lineTo((x += rnd(-16, 16)), (y += rnd(-4, 20))); g.stroke(); }
  }
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  skins.set(id, t);
  return t;
}

/** Everything that belongs to one picture. */
export class Stage {
  readonly group = new THREE.Group();
  readonly men: Puppet[] = [];
  readonly flames: Flame[] = [];
  readonly lights: Light[] = [];
  /** A second lamp that throws shadows: from, to, colour, strength and half its angle. */
  beam: { from: THREE.Vector3; to: THREE.Vector3; hex: number; power: number; angle: number; reach: number; soft: number } | null = null;
  /** What the camera does. A picture may change it as it goes. */
  take: Take;
  readonly shot: Shot;
  readonly studio: Studio;
  /** Length in seconds, once it is known. */
  long = 6;
  moment: Moment | void = undefined;
  private lit: { o: THREE.Object3D; probe: THREE.Vector3[]; far?: (d: number) => void; at: THREE.Vector3 }[] = [];
  private cues: { t: number; run: () => void; done: boolean }[] = [];
  private o = V();
  private c = 1;
  private n = 0;
  private t = 0;
  private age = 0;
  /** Changes the music in the middle of a picture. */
  tune: (t: Tunes, over?: number) => void = () => undefined;
  constructor(studio: Studio, shot: Shot) {
    this.studio = studio;
    this.shot = shot;
    this.take = { ...shot.take };
    const [x, z, a = 0] = shot.at;
    this.o.set(x, studio.level.ground(x, z) + (shot.floor ?? 0), z);
    this.ground = shot.floor === undefined ? (a_, b_) => studio.level.ground(a_, b_) : () => this.o.y;
    this.c = Math.cos((a * Math.PI) / 180);
    this.n = Math.sin((a * Math.PI) / 180);
    this.turn = (a * Math.PI) / 180;
    this.group.visible = false;
    this.moment = shot.set?.(this);
  }
  readonly turn: number;
  /** What people and things stand on. */
  private ground: (x: number, z: number) => number;
  /** A point of the scene in the world; heights count from the ground in its middle. */
  w(x: number, y: number, z: number) { return V(this.o.x + this.c * x + this.n * z, this.o.y + y, this.o.z + this.c * z - this.n * x); }
  /** The same, but heights count from the ground at that very place. */
  g(x: number, y: number, z: number) { const p = this.w(x, 0, z); p.y = this.ground(p.x, p.z) + y; return p; }
  /** Somebody, at a place, turned by so many degrees. */
  man(model: string, x: number, z: number, turn = 0, o: Man = {}) {
    const m = new Puppet(this.studio, model, o);
    m.pos.copy(this.g(x, 0, z));
    m.yaw = this.turn + (turn * Math.PI) / 180;
    this.group.add(m.root);
    this.men.push(m);
    return m;
  }
  /** A model of the game. */
  put(model: string, x: number, y: number, z: number, turn = 0, size = 1) {
    const probe = six(), { o, far } = this.studio.thing(model, probe);
    o.position.copy(this.g(x, y, z));
    o.rotation.y = this.turn + (turn * Math.PI) / 180;
    o.scale.setScalar(size);
    this.group.add(o);
    this.lit.push({ o, probe, far, at: V() });
    return o;
  }
  /** A small thing of the kind that people carry. */
  small(id: KitId, x: number, y: number, z: number, turn = 0, size = 1, tone?: string) {
    const probe = six(), o = kit(id, probe, tone);
    o.visible = true;
    o.position.copy(this.g(x, y, z));
    o.rotation.y = this.turn + (turn * Math.PI) / 180;
    o.scale.setScalar(size);
    this.group.add(o);
    this.lit.push({ o, probe, at: V() });
    return o;
  }
  /** A plain box: a wall, a table top, a board. `rep`: how often its surface is repeated in a metre. */
  slab(w: number, h: number, d: number, look: Skin, x: number, y: number, z: number, turn = 0, tint = '#ffffff', rep = 1) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, probe = six();
    [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([a, b], f) => { for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a * rep, uv.getY(i) * b * rep); });
    const o: THREE.Mesh = new THREE.Mesh(g, smallMaterial(new THREE.MeshStandardMaterial({ map: skin(look), color: tint, roughness: look === 'madeira' ? 0.72 : 0.94 }), { value: probe }));
    o.position.copy(this.w(x, y, z));
    o.rotation.y = this.turn + (turn * Math.PI) / 180;
    this.group.add(o);
    this.lit.push({ o, probe, at: V() });
    return o;
  }
  /** A sheet on which something is drawn, once or in every picture. It looks along +z. `shine`: gives light of its own. */
  page(w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, t: number) => void, x: number, y: number, z: number, o: { turn?: number; tilt?: number; shine?: number; live?: boolean; /** Hangs from its upper edge in the wind. */ sway?: number; /** Only what is drawn is there, as chalk on a floor. */ clear?: boolean } = {}) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * px);
    c.height = Math.round(h * px);
    const g = c.getContext('2d')!, t = new THREE.CanvasTexture(c), probe = six();
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    draw(g, 0);
    const m = o.shine ? new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: new THREE.Color(o.shine, o.shine, o.shine) }) : smallMaterial(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide, ...(o.clear ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 } : {}) }), { value: probe });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h, o.shine ? 16 : o.sway ? 22 : 1, o.shine ? 10 : o.sway ? 12 : 1), m);
    q.position.copy(this.w(x, y, z));
    q.rotation.set(((o.tilt ?? 0) * Math.PI) / 180, this.turn + ((o.turn ?? 0) * Math.PI) / 180, 0, 'YXZ');
    this.group.add(q);
    if (!o.shine) this.lit.push({ o: q, probe, at: V() });
    if (o.sway) {
      const p = q.geometry.attributes.position as THREE.BufferAttribute, x0 = Float32Array.from(p.array), k = o.sway;
      this.pages.push((t_) => { for (let i = 0; i < p.count; i++) { const x = x0[i * 3], y = x0[i * 3 + 1], d = (h / 2 - y) / h, f = d * d * k; p.setXYZ(i, x, y + 0.05 * f * Math.sin(t_ * 1.7 + x), f * (0.34 * Math.sin(t_ * 1.25 + x * 0.8) + 0.12 * Math.sin(t_ * 3.1 - x * 2.1 + y * 2)) + 0.04 * Math.sin(x * 5 + t_) * d); } p.needsUpdate = true; q.geometry.computeVertexNormals(); });
    }
    if (o.live) { let last = -1; this.pages.push((t_) => { if (Math.abs(t_ - last) < 0.031) return; last = t_; draw(g, t_); t.needsUpdate = true; }); }
    return q;
  }
  private pages: ((t: number) => void)[] = [];
  /** A fire with its stones, or without. */
  fire(x: number, z: number, size = 1, power = 46, logs = true) {
    if (logs) this.put('fogueira', x, 0, z, 20, size);
    const f = new Flame(size);
    f.group.position.copy(this.g(x, 0, z));
    this.group.add(f.group);
    this.flames.push(f);
    this.light(x, 0.75 * size, z, power, 0xff8a3a, 0.22);
    return f;
  }
  light(x: number, y: number, z: number, power: number, hex = 0xffc07a, flicker = 0.04, reach = 15) { const l: Light = { at: this.w(x, y, z), hex, power, reach, flicker }; this.lights.push(l); return l; }
  /** The shine around a small flame. */
  glow(size: number, hex = 0xffa040, k = 1) {
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(hex).multiplyScalar(k) }));
    o.scale.setScalar(size);
    o.renderOrder = 14;
    this.group.add(o);
    return o;
  }
  /** An oil lamp that burns. It can be put into a hand with `hang`. */
  lantern(x = 0, y = 0, z = 0, power = 5, size = 1) {
    const o = this.small('candeeiro', x, y, z, 0, size), g = this.glow(0.62 * size, 0xff9a3c, 0.85), heart = this.glow(0.15 * size, 0xffc060, 2.4), l = this.light(x, y + 0.13, z, power, 0xff9a48, 0.10, 9), at = V();
    const lamp = { o, l, on: 1, /** Hangs it from a point of the world. */ hang: (p: THREE.Vector3, turn = 0) => { o.position.copy(p).y -= 0.262 * size; o.rotation.y = turn; } };
    this.each(() => { at.copy(o.position).y += 0.125 * size; l.at.copy(at); g.position.copy(at).add(V().copy(this.studio.cam.position).sub(at).setLength(0.10 * size)); l.power = power * lamp.on; heart.position.copy(at).add(V().copy(this.studio.cam.position).sub(at).setLength(0.075 * size)); (g.material as THREE.SpriteMaterial).color.setHex(0xff9a3c).multiplyScalar(0.85 * lamp.on); (heart.material as THREE.SpriteMaterial).color.setHex(0xffc060).multiplyScalar(2.4 * lamp.on); });
    return lamp;
  }
  private every: Moment[] = [];
  each(f: Moment) { this.every.push(f); }
  /** Another camera, in the middle of a sentence. */
  cut(take: Take) { this.take = take; this.since = this.t; this.room(); this.studio.among(this, true); this.studio.lens.cut(); }
  /** May it be looked at from nearer, without anybody having thought of it? Not what is drawn on a sheet or far away, and not what has cuts of its own or a camera that follows somebody. */
  get loose() { const q = this.take, d = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[2] - b[2]); return !q.keep && (q.blur ?? 5) > 0 && !this.since && !this.see && q.from === this.shot.take.from && d(q.from, q.to ?? q.from) < 2.6 && d(q.to ?? q.from, q.at2 ?? q.at) < 4.5; }
  /** The same thing from nearer and a little from the side, for as long as the sentence still lasts. */
  closer(side: number, near = 0.74) {
    const q = this.take, e = (q.even ? (k: number) => k : ease)(this.since ? Math.min(1, (this.t - this.since) / Math.max(1, this.long - this.since)) : Math.min(1, this.t / this.long)), l = (a: P3, b?: P3) => (b ? a.map((v, i) => mix(v, b[i], e)) as P3 : a), f = l(q.from, q.to), a = l(q.at, q.at2);
    // from far away the same angle would be a walk of many metres
    side *= Math.min(1, 9 / Math.max(1, Math.hypot(f[0] - a[0], f[2] - a[2])));
    const fov = mix(q.fov ?? 32, q.fov2 ?? q.fov ?? 32, e), place = (w: number): P3 => { const c = Math.cos(w), n = Math.sin(w), x = f[0] - a[0], z = f[2] - a[2]; return [a[0] + c * x + n * z, f[1], a[2] + c * z - n * x]; };
    // from the one side, from the other, or else only nearer: never from inside a wall or behind somebody's back
    const r = place([side, -side, side / 2, -side / 2].find((w) => this.sees(place(w), a)) ?? 0), to = r.map((v, i) => mix(v, a[i], 0.06)) as P3;
    // whoever had his head in the picture keeps it there
    const tall = 0.74 * Math.tan((fov * Math.PI) / 360), far = Math.hypot(r[0] - a[0], r[1] - a[1], r[2] - a[2]), lift = (p: P3): P3 => {
      const top = Math.max(-9, ...this.men.filter((m) => m.root.visible && Math.hypot(...m.pos.clone().sub(this.w(...p)).setY(0).toArray()) < 1.1).map((m) => m.joint('head').y + 0.20 * m.root.scale.x - this.o.y).filter((y) => y < p[1] + tall * far * 1.15 + 0.04));
      return [p[0], Math.min(p[1] + 0.18, Math.max(p[1], top - tall * near * far * 0.96)), p[2]];
    };
    this.cut({ ...q, from: r, to, at: lift(a), at2: q.at2 && lift(q.at2), fov: fov * near, fov2: fov * near * 0.95, focus: q.focus2 ?? q.focus, focus2: undefined, hand: Math.max(0.014, q.hand ?? 0), even: true, open: 0 });
  }
  private ray = new THREE.Raycaster();
  /** Is nothing between the camera there and what it looks at? */
  private sees(from: P3, at: P3) {
    const p = this.w(...from), q = this.w(...at), d = q.clone().sub(p), l = d.length(), { level } = this.studio;
    d.divideScalar(l || 1);
    if (!level.clear(p.clone().addScaledVector(d, -0.35), p.clone().addScaledVector(d, Math.max(0.2, l - 0.7)))) return false;
    const line = (m: THREE.Vector3, tall: number) => { const u = m.clone().sub(p), k = u.dot(V(d.x, 0, d.z)) / Math.max(1e-6, d.x * d.x + d.z * d.z); return k < l - 0.6 && k > -0.35 && Math.hypot(u.x - d.x * k, u.z - d.z * k) < 0.34 && p.y + d.y * k < m.y + tall; };
    if (this.men.some((m) => m.root.visible && line(m.pos, 1.85 * m.root.scale.x))) return false;
    this.ray.set(p.clone().addScaledVector(d, -0.35), d); this.ray.near = 0; this.ray.far = Math.max(0.2, l - 0.45); this.ray.layers.enableAll();
    return !this.ray.intersectObjects(this.lit.filter((x) => x.o.visible).map((x) => x.o), true).length;
  }
  /** Would somebody of the place, standing there, be in the way of those who play or of the camera? */
  blocks = (x: number, z: number) => {
    for (const m of this.men) if (m.root.visible && Math.hypot(m.pos.x - x, m.pos.z - z) < 0.95) return true;
    return this.aisle.some(([ax, az, bx, bz, r]) => { const ux = bx - ax, uz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(ax + ux * k - x, az + uz * k - z) < r; });
  };
  private aisle: [number, number, number, number, number][] = [];
  /** What has to be free: where the camera goes, what it looks through, and where people walk. */
  private room() {
    const q = this.take, a: [number, number, number, number, number][] = [], low = Math.min(q.from[1], (q.to ?? q.from)[1]) < 3.2, line = (p: THREE.Vector3, s: THREE.Vector3, r: number) => a.push([p.x, p.z, s.x, s.z, r]);
    const near = this.men.filter((m) => m.pos.distanceTo(this.w(0, 0, 0)) < 9);
    if (low) {
      const p = this.w(...q.from), s = this.w(...(q.to ?? q.from)); line(p, s, 1.7);
      // as far as whoever is nearest, or a few metres if there is nobody
      const reach = near.length ? Math.min(7, ...near.map((m) => m.pos.distanceTo(s))) : 5;
      for (const [f, t] of [[p, this.w(...q.at)], [s, this.w(...(q.at2 ?? q.at))]]) { const d = t.clone().sub(f).setY(0); line(f, f.clone().addScaledVector(d, Math.min(1, reach / (d.length() || 1))), 0.75); }
    }
    for (const m of near) line(m.pos, m.pos.clone().add(V(Math.sin(m.yaw), 0, Math.cos(m.yaw)).multiplyScalar(Math.min(14, m.speed * this.long))), 0.95);
    this.aisle = a;
    const spots: [number, number, number][] = [];
    for (const [ax, az, bx, bz, r] of a) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.8); for (let i = 0; i <= n; i++) spots.push([mix(ax, bx, n ? i / n : 0), mix(az, bz, n ? i / n : 0), r > 1 ? 0.55 : r > 0.8 ? 0.5 : 0.25]); }
    this.studio.clearing(this.shot.floor === undefined ? spots : []);
  }
  private since = 0;
  /** Something that happens once, so many seconds in. */
  on(t: number, run: () => void) { this.cues.push({ t, run, done: false }); }

  private shake = 0;
  /** Something that goes through the camera. */
  jolt(k: number) { this.shake = Math.max(this.shake, k); }
  private bright = 0;
  /** Too much light for a moment. */
  spark(k: number) { this.bright = Math.max(this.bright, k); }
  /** A camera that follows what happens, instead of going from here to there. */
  see: ((t: number) => Take) | null = null;
  private last: (() => void)[] = [];
  /** To be undone when the picture is over. */
  off(run: () => void) { this.last.push(run); }

  /** Everybody takes his place. */
  begin(t0 = 0) {
    this.group.visible = true;
    this.age = this.since = 0;
    this.t = t0;
    this.take = this.see ? this.see(t0) : { ...this.shot.take };
    this.shake = this.bright = 0;
    for (const c of this.cues) c.done = c.t < t0;
    this.room();
    this.studio.among(this, true);
    this.moment?.(t0, 0, 0.001);
    for (const f of this.every) f(t0, 0, 0.001);
    const { ground } = this;
    for (const m of this.men) m.update(0.001, ground, true);
    this.moment?.(t0, 0, 0.001);
    for (const m of this.men) m.update(0.001, ground, true);
    this.shoot(0);
    this.glowOn();
  }
  end() { this.group.visible = false; for (const f of this.last) f(); }
  update(dt: number) {
    this.t += dt;
    const { t, ground } = this, k = Math.min(1, t / this.long);
    if (this.see) this.take = this.see(t);
    this.shake *= Math.exp(-dt * 5); this.bright *= Math.exp(-dt * 11);
    for (const c of this.cues) if (!c.done && t >= c.t) { c.done = true; c.run(); }
    this.moment?.(t, k, dt);
    for (const m of this.men) m.update(dt, ground);
    for (const f of this.every) f(t, k, dt);
    for (const p of this.pages) p(t);
    this.studio.among(this, false);
    if ((this.age += dt) > 0.12) { this.age = 0; this.glowOn(); }
    this.shoot(this.since ? Math.min(1, (t - this.since) / Math.max(1, this.long - this.since)) : k);
  }
  private lampAt = V();
  /** Light of the place and of whatever burns, on people and things. */
  private glowOn() {
    const { level, cam } = this.studio, d = V(), c = new THREE.Color();
    const feel = (at: THREE.Vector3, probe: THREE.Vector3[]) => {
      level.probe(at, probe);
      for (const l of this.lights) {
        d.copy(l.at).sub(at);
        const r = d.length();
        if (r > l.reach) continue;
        c.setHex(l.hex).multiplyScalar((l.power / (r * r + 0.8)) * 0.16 * (1 - r / l.reach));
        d.divideScalar(r || 1);
        for (let i = 0; i < 6; i++) { const q = Math.max(0, AXES[i].dot(d)) * 0.8 + 0.2; probe[i].x += c.r * q; probe[i].y += c.g * q; probe[i].z += c.b * q; }
      }
    };
    // a long lens brings things nearer, and then their rough versions show
    const near = Math.tan((cam.fov * Math.PI) / 360) * 0.8;
    for (const m of this.men) { feel(this.lampAt.copy(m.pos).setY(m.pos.y + 1.1 * m.root.scale.x), m.probe); m.far(m.pos.distanceTo(cam.position) * near); }
    for (const l of this.lit) { l.o.getWorldPosition(l.at); l.far?.(l.at.distanceTo(cam.position) * near); l.at.y += 0.25; feel(l.at, l.probe); }
  }
  /** The middle of what is seen, for the shadows. */
  readonly middle = V();
  /** The camera at this point of its way. */
  private shoot(k: number) {
    const { cam, lens, level, fx, lamp } = this.studio, q = this.take, e = q.even ? k : ease(k), t = this.t, p = (a: P3, b?: P3) => { const u = this.w(...a); return b ? u.lerp(this.w(...b), e) : u; };
    const from = p(q.from, q.to), at = p(q.at, q.at2), h = q.hand ?? 0.006;
    cam.position.copy(from).add(V(Math.sin(t * 0.71) + 0.5 * Math.sin(t * 1.63 + 1), 0.8 * Math.sin(t * 0.93 + 2) + 0.4 * Math.sin(t * 2.1), Math.sin(t * 0.57 + 4)).multiplyScalar(h));
    const j = this.shake; if (j > 0.01) cam.position.add(V(Math.sin(t * 71), Math.sin(t * 83 + 1), Math.sin(t * 62 + 2)).multiplyScalar(0.035 * j));
    cam.up.copy(UP);
    cam.lookAt(at.add(V(Math.sin(t * 0.83 + 3), Math.sin(t * 1.07 + 5), Math.sin(t * 0.64)).multiplyScalar(h * 1.4)).add(V(Math.sin(t * 58 + 1), Math.sin(t * 67), 0).multiplyScalar(0.03 * j)));
    const fov = mix(q.fov ?? 32, q.fov2 ?? q.fov ?? 32, e);
    if (Math.abs(cam.fov - fov) > 1e-3) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld(true);
    this.middle.copy(at);
    const ahead = V(0, 0, -1).applyQuaternion(cam.quaternion), dist = (f: number | P3 | undefined) => (typeof f === 'number' ? f : Math.max(0.15, (f ? this.w(...f) : at).clone().sub(cam.position).dot(ahead)));
    const look: Look = LOOKS[q.look ?? 'hoje'], pic: Cinema = (lens.cinema ??= { focus: 5, blur: 0, tone: V(1, 1, 1), wash: new THREE.Vector4(), open: 1 });
    pic.focus = q.focus2 ? mix(dist(q.focus), dist(q.focus2), e) : dist(q.focus);
    pic.blur = q.blur ?? 5;
    pic.key = (level.data.look?.[0] ?? 0.4) * (look.key ?? 1) * (q.key ?? 1) * (1 + this.bright);
    pic.sat = look.sat ?? 1.04;
    pic.tone.set(...(look.tone ?? [1, 1, 1] as P3));
    pic.wash.set(...(look.wash ?? [1, 1, 1, 0] as [number, number, number, number]));
    // the one lamp there is stands where it matters most
    const l = this.lights[0], n = l ? 1 - l.flicker * (0.5 + 0.5 * Math.sin(t * 11.3) * Math.sin(t * 7.1 + 1) + 0.4 * Math.sin(t * 23.7)) : 0;
    fx.light.intensity = l ? l.power * n : 0;
    if (l) { fx.light.position.copy(l.at); fx.light.color.setHex(l.hex); fx.light.distance = l.reach; }
    const b = this.beam;
    lamp.intensity = b?.power ?? 0;
    if (b) {
      lamp.position.copy(b.from);
      lamp.target.position.copy(b.to);
      lamp.color.setHex(b.hex);
      lamp.angle = b.angle;
      lamp.distance = b.reach;
      lamp.penumbra = b.soft;
      lamp.shadow.intensity = 1;
      lamp.shadow.needsUpdate = true;
      lamp.target.updateMatrixWorld();
    }
    const px = this.studio.lens.height * 0.5 / Math.tan((fov * Math.PI) / 360) * 2;
    for (const f of this.flames) f.update(t + 3, px);
  }
  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh, q = m.material as THREE.Material & { map?: THREE.Texture } | undefined;
      (o as THREE.SkinnedMesh).skeleton?.dispose();
      if (!q) return;
      if (q.map && (q.map as THREE.CanvasTexture).isCanvasTexture && ![...skins.values()].includes(q.map)) q.map.dispose();
      q.dispose();
    });
  }
}
/** Lets go of what the stories made for themselves. */
export function sweep() { for (const t of skins.values()) t.dispose(); skins.clear(); }
export { shape, V };
