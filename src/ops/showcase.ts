import * as THREE from 'three';
import { Body, Rig, rest, type Stance } from './rig';

/**
 * A table with good light on it, on which one thing at a time is turned over: the game stands still meanwhile, so the graphics card is free.
 * It has a scene, lamps and a camera of its own and takes nothing from the place outside but the models.
 */
const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
const TONE = 'vec3 tone( vec3 c ) { c *= .92; return pow( clamp( ( c * ( 2.51 * c + .03 ) ) / ( c * ( 2.43 * c + .59 ) + .14 ), 0., 1. ), vec3( 1. / 2.2 ) ); }';
const flat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
const still = (): Stance => ({ vx: 0, vz: 0, aim: 0, yaw: 0, pitch: 0, crouch: 0, flinch: 0, reload: 0, kick: 0, held: 0, hands: rest(), look: 0, nod: 0 });

/** Whoever wore it does not matter: his skin turns to bronze, and he closes his eyes. */
function bronze(m: THREE.MeshStandardMaterial, lid?: number[], white = false) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uLid = { value: new THREE.Vector4(...(lid ?? [0, 0, 0, 1e-4])) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBind; float dummy = 0.;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 c = pow( diffuseColor.rgb, vec3( 1. / 2.2 ) ); float hi = max( c.r, max( c.g, c.b ) ), lo = min( c.r, min( c.g, c.b ) ), sat = ( hi - lo ) / max( hi, 1e-3 );
          float brown = step( c.b, c.g + .02 ) * step( c.g, c.r ) * smoothstep( .16, .26, sat ) * ( 1. - smoothstep( .60, .72, hi ) ), at = max( step( 1.375, vBind.y ), smoothstep( .20, .24, abs( vBind.x ) ) );
          float face = step( 1.47, vBind.y ) * step( abs( vBind.x ), .11 ) * step( vBind.y, 1.70 ) * step( .02, vBind.z );
          dummy = max( brown, face * step( sat, .30 ) * step( vBind.y, 1.67 ) ) * at; diffuseColor.rgb = mix( pow( diffuseColor.rgb, vec3( .9 ) ) * 1.25, vec3( .30, .185, .085 ), dummy );${white ? ' diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .80, .78, .73 ) * ( .72 + .5 * sqrt( dot( diffuseColor.rgb, vec3( .30, .59, .11 ) ) ) ), ( 1. - dummy ) * ( 1. - smoothstep( 1.44, 1.50, vBind.y ) ) );' : ''} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .36, dummy );')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = dummy * .85;');
  };
  m.customProgramCacheKey = () => 'bronze' + white;
  return m;
}

export interface Exhibit { root: THREE.Object3D; /** Moves by itself: breathes, sways. */ live?: (dt: number) => void; dispose(): void }

export class Showcase {
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  private hand = new THREE.Group();
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private page = new THREE.Scene();
  private eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private rt: THREE.WebGLRenderTarget | null = null;
  private room: THREE.Texture | null = null;
  private now: Exhibit | null = null;
  private table = flat(`uniform sampler2D t; uniform vec4 box; uniform float on, asp; varying vec2 u; ${TONE}
    float n( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
    void main() {
      vec2 m = box.xy + box.zw * .5, p = ( u - m ) * vec2( asp, 1. ); float d = length( p * vec2( .82, 1. ) ), f = length( ( p - vec2( 0., -box.w * .44 ) ) * vec2( 1., 4.6 ) );
      vec3 c = mix( vec3( .145, .215, .215 ), vec3( .022, .036, .038 ), smoothstep( .0, .78, d ) ); c += vec3( .11, .085, .04 ) * exp( -f * f * 14. ); c += ( n( gl_FragCoord.xy ) - .5 ) * .010;
      vec2 q = ( u - box.xy ) / box.zw; if ( on > 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. ) { vec4 o = texture2D( t, q ); if ( o.a > .001 ) c = mix( c, tone( o.rgb / o.a ), o.a * on ); }
      gl_FragColor = vec4( c, 1. ); }`, { t: { value: null }, box: { value: new THREE.Vector4(0, 0, 1, 1) }, on: { value: 0 }, asp: { value: 1 } });
  private print = flat(`uniform sampler2D t; varying vec2 u; ${TONE} void main() { vec4 o = texture2D( t, u ); gl_FragColor = o.a > .001 ? vec4( tone( o.rgb / o.a ), o.a ) : vec4( 0. ); }`, { t: { value: null } });
  yaw = 0;
  pitch = 0;
  zoom = 1;
  /** Where it is going, and how fast it still turns by itself. */
  private to = { yaw: 0, pitch: 0, zoom: 1, spin: 0 };
  private held = false;
  private rested = 0;
  private came = 0;
  constructor(r: THREE.WebGLRenderer) {
    this.r = r;
    this.quad.frustumCulled = false;
    this.page.add(this.quad);
    this.scene.add(this.hand);
    const key = new THREE.DirectionalLight(0xfff0da, 3.0), rim = new THREE.DirectionalLight(0xa9cdf5, 3.4), low = new THREE.DirectionalLight(0xffc98a, 0.9);
    key.position.set(-2.4, 2.8, 3.4); rim.position.set(2.8, 1.8, -2.6); low.position.set(1.4, -2.2, 2.0);
    this.scene.add(key, rim, low);
  }
  /** Soft lamps all around, for whatever shines. */
  private light() {
    if (this.room) return;
    const s = new THREE.Scene(), g = new THREE.PlaneGeometry(1, 1), lamp = (w: number, h: number, x: number, y: number, z: number, c: number, k: number) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.scale.set(w, h, 1); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color(0x171c1d);
    lamp(5, 3, -4, 4, 3.5, 0xfff2df, 7); lamp(1.6, 6, 5, 1.2, -1.5, 0xbfdcff, 5); lamp(1.2, 5, -5.2, 0, -2.4, 0xdfeaff, 3); lamp(7, 1.2, 0, -4.5, 3, 0xffcf94, 1.1); lamp(4, 4, 0, 6, 0, 0xffffff, 2.2);
    const p = new THREE.PMREMGenerator(this.r);
    this.room = p.fromScene(s, 0.02).texture;
    p.dispose(); g.dispose();
    s.traverse((o) => ((o as THREE.Mesh).material as THREE.Material | undefined)?.dispose());
    this.scene.environment = this.room;
    this.scene.environmentIntensity = 0.95;
  }

  /** Makes something for the table out of a model of the game. */
  thing(src: THREE.Object3D, own = false): Exhibit {
    const o = own ? src : src.clone(), made: THREE.Material[] = [];
    if (!own) o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false; const q = (m.material as THREE.MeshStandardMaterial).clone(); made.push(q); m.material = q; });
    const root = this.fit(o, new THREE.Box3().setFromObject(o));
    return { root, dispose: () => { for (const q of made) q.dispose(); if (own) o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const q = m.material as THREE.MeshStandardMaterial; q.map?.dispose(); q.dispose(); }); } };
  }
  /** Clothes, on somebody of bronze. */
  suit(man: THREE.Object3D, white = false): Exhibit {
    const made: THREE.Material[] = [];
    man.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false; const q = (m.material as THREE.MeshStandardMaterial).clone(); q.metalnessMap = null; made.push(bronze(q, undefined, white)); m.material = q; });
    const rig = new Rig(man), body = new Body(rig), st = still();
    body.close = true;
    body.tick(st, 0.02); body.pose(st);
    rig.root.updateMatrixWorld(true);
    const root = this.fit(rig.root, new THREE.Box3(new THREE.Vector3(-0.42, 0, -0.42), new THREE.Vector3(0.42, 1.86, 0.42)), 0.90);
    return { root, live: (dt) => { body.tick(st, dt); body.pose(st); }, dispose: () => { for (const q of made) q.dispose(); man.traverse((c) => (c as THREE.SkinnedMesh).skeleton?.dispose()); } };
  }
  /** Everything comes in the same size, with its middle in the middle. */
  private fit(o: THREE.Object3D, b: THREE.Box3, r = 0) {
    const g = new THREE.Group(), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    o.position.sub(c);
    g.add(o);
    g.scale.setScalar(1 / (r || Math.max(0.5 * s.length() * 0.94, 1e-4)));
    return g;
  }

  /** Lays something down, or takes it away. */
  put(e: Exhibit | null, pose: [number, number] = [0, 0]) {
    if (this.now) this.hand.remove(this.now.root);
    this.now = e;
    this.came = 0;
    this.rested = 0;
    const rad = Math.PI / 180;
    this.to = { yaw: pose[0] * rad, pitch: pose[1] * rad, zoom: 1, spin: 0 };
    this.yaw = this.to.yaw - 0.9; this.pitch = this.to.pitch; this.zoom = 0.92;
    if (e) this.hand.add(e.root);
  }
  grab(on: boolean) { this.held = on; this.rested = 0; if (on) this.to.spin = 0; }
  turn(dx: number, dy: number, ms = 16) { this.to.yaw += dx * 0.0095; this.to.pitch = Math.max(-1.5, Math.min(1.5, this.to.pitch + dy * 0.0085)); this.to.spin = this.to.spin * 0.6 + ((dx * 0.0095) / Math.max(ms, 6)) * 1000 * 0.4; this.rested = 0; }
  closer(k: number) { this.to.zoom = Math.max(0.75, Math.min(3.2, this.to.zoom * k)); this.rested = 0; }
  /** Shows the other side. */
  flip() { this.to.yaw += Math.PI; this.to.spin = 0; this.rested = 0; }

  private aim(w: number, h: number) {
    this.cam.aspect = w / h;
    // as large as the smaller side allows
    const half = Math.tan((this.cam.fov * Math.PI) / 360) * Math.min(1, w / h);
    this.cam.position.set(0, 0, 1.12 / half);
    this.cam.zoom = this.zoom;
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
  }
  private target(w: number, h: number) {
    if (this.rt && this.rt.width === w && this.rt.height === h) return this.rt;
    this.rt?.dispose();
    return (this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }));
  }
  private draw(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.page, this.eye); }
  /** Renders without leaving a trace in the settings of the game. */
  private alone<T>(f: () => T): T {
    const r = this.r, auto = r.autoClear, a = r.getClearAlpha(), c = r.getClearColor(new THREE.Color()), sh = r.shadowMap.enabled;
    r.autoClear = true; r.setClearColor(0x000000, 0);
    try { return f(); } finally { r.setRenderTarget(null); r.autoClear = auto; r.setClearColor(c, a); r.shadowMap.enabled = sh; }
  }
  /** One picture. `hole`: the part of the glass that is free for it, in parts of the whole, from the left and from below. */
  frame(dt: number, hole: { x: number; y: number; w: number; h: number }, lit = true) {
    this.light();
    this.came += dt;
    this.rested += dt;
    if (!this.held) { this.to.yaw += this.to.spin * dt; this.to.spin *= Math.exp(-dt * 3.2); if (this.rested > 2.6) this.to.yaw += dt * 0.34 * Math.min(1, (this.rested - 2.6) / 1.5); }
    const k = 1 - Math.exp(-dt * 11);
    this.yaw += (this.to.yaw - this.yaw) * k; this.pitch += (this.to.pitch - this.pitch) * k; this.zoom += (this.to.zoom - this.zoom) * k;
    this.hand.rotation.set(this.pitch, this.yaw, 0, 'XYZ');
    this.now?.live?.(dt);
    const cv = this.r.domElement, W = cv.width, H = cv.height, w = Math.max(16, Math.round(hole.w * W)), h = Math.max(16, Math.round(hole.h * H)), u = this.table.uniforms;
    this.alone(() => {
      if (this.now && lit) {
        const rt = this.target(w, h);
        this.aim(w, h);
        this.r.setRenderTarget(rt);
        this.r.render(this.scene, this.cam);
        u.t.value = rt.texture;
      }
      u.on.value = this.now && lit ? Math.min(1, this.came / 0.18) : 0;
      u.box.value.set(hole.x, hole.y, hole.w, hole.h);
      u.asp.value = W / H;
      this.draw(this.table, null);
    });
  }
  /** A small picture for the shelf. */
  photo(e: Exhibit, pose: [number, number], n: number): HTMLCanvasElement {
    this.light();
    const was = this.now, c = document.createElement('canvas'), rad = Math.PI / 180, big = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, samples: 4 }), small = new THREE.WebGLRenderTarget(n, n), px = new Uint8Array(n * n * 4);
    c.width = c.height = n;
    if (was) this.hand.remove(was.root);
    this.hand.add(e.root);
    this.hand.rotation.set(pose[1] * rad, pose[0] * rad, 0, 'XYZ');
    const z = this.zoom;
    this.zoom = 1.06;
    this.alone(() => {
      this.aim(n, n);
      this.r.setRenderTarget(big);
      this.r.render(this.scene, this.cam);
      this.print.uniforms.t.value = big.texture;
      this.draw(this.print, small);
      this.r.readRenderTargetPixels(small, 0, 0, n, n, px);
    });
    this.zoom = z;
    this.hand.remove(e.root);
    if (was) this.hand.add(was.root);
    big.dispose(); small.dispose();
    const im = new ImageData(n, n);
    for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4);
    c.getContext('2d')!.putImageData(im, 0, 0);
    return c;
  }
  /** Gives back what it took from the graphics card. */
  rest() { this.put(null); this.rt?.dispose(); this.rt = null; this.table.uniforms.t.value = null; }
}
