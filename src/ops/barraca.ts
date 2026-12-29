import * as THREE from 'three';
import { SHADOW } from './surface';
import { SHADE, type Level } from './level';
import { BUMP, SKIN, Shape, TAU, TOOLS, V, cloud, dice, type Kind } from './dense';

/** An old shed in the forest camp: gaping boards, a door on one hinge, mud that has come off the clay blocks, rusty sheets; and what was left lying in front of it. */
const HUT = { x: -31.6, z: 19.6, hx: 1.7, hz: 2.5, h: 2.35 };

function coat(own: Record<string, THREE.IUniform>, kind: Kind) {
  return new THREE.ShaderMaterial({
    uniforms: own, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aC; attribute vec4 aK; uniform mat4 uSunM, uMoveM; uniform vec3 uGrid0, uGrid1, uDim; uniform highp sampler3D uAmb; varying vec3 vP, vN, vC, vS, vM, vUp, vDn; varying vec4 vK; varying vec2 vU;
      vec3 air( vec3 w, float side ) { vec3 g = vec3( ( w.xz - uGrid0.xy ) / uGrid1.xy, .4 ); return textureLod( uAmb, vec3( ( g.x + .5 ) / uDim.x, ( g.y + .5 ) / uDim.y, ( g.z + .5 + side * 4. ) / 8. ), 0. ).rgb; }
      void main(){ vec4 w = vec4( position, 1. ); vC = aC; vK = aK; vU = uv; vP = position; vN = normal; vS = ( uSunM * w ).xyz; vM = ( uMoveM * w ).xyz; vUp = air( w.xyz, 0. ); vDn = air( w.xyz, 1. ); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${SHADOW.read}
      uniform highp sampler2DShadow uSunT, uMoveT; uniform vec3 uSunC, uSunD, uSoft; uniform vec4 uFlash, uHut; uniform float uFloor; varying vec3 vP, vN, vC, vS, vM, vUp, vDn; varying vec4 vK; varying vec2 vU;
      ${TOOLS} ${BUMP}
      float sun() { float f = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); mat2 t = mat2( cos( f ), sin( f ), -sin( f ), cos( f ) ); vec3 q = vS; q.z += uSoft.z; float a = 0.;
        for ( int i = 0; i < 5; i++ ) { float o = float( i ); a += .2 * shadowAt( uSunT, vec3( q.xy + t * vec2( cos( o * 2.4 ), sin( o * 2.4 ) ) * sqrt( ( o + .5 ) / 5. ) * uSoft.x, q.z ) ); }
        if ( a > 0. && all( greaterThan( vM, vec3( 0. ) ) ) && all( lessThan( vM, vec3( 1. ) ) ) ) a *= shadowAt( uMoveT, vec3( vM.xy, vM.z - .0006 ) ); return a; }
      void main(){ vec3 col = vC, n = normalize( vN ), v = normalize( cameraPosition - vP ); float rough = .8, metal = 0., through = 0., ao = vK.x; if ( ! gl_FrontFacing ) n = -n; ${SKIN[kind]}
        // little of the sky gets under a roof, and only near the opening
        vec2 q = abs( vP.xz - uHut.xy ) - uHut.zw; float in_ = smoothstep( .10, -.35, max( q.x, q.y ) ) * step( vP.y, uFloor + 2.75 ), door = exp( -length( vec2( vP.x - uHut.x - uHut.z, vP.z - uHut.y - .55 ) ) * .85 ); ao *= mix( 1., .07 + .42 * door, in_ );
        ao *= 1. - .45 * smoothstep( .9, .0, max( q.x, q.y ) ) * smoothstep( .7, .0, vP.y - uFloor ) * ( 1. - in_ );
        float nl = dot( n, uSunD ), sh = uSunC.r > 0. && nl > 0. ? sun() : 0.; vec3 L = uSunC * sh, amb = mix( vDn, vUp, n.y * .5 + .5 ) * ao, h = normalize( v + uSunD ); float nh = max( dot( n, h ), 0. ), a2 = rough * rough * rough * rough, d = nh * nh * ( a2 - 1. ) + 1., nv = max( dot( n, v ), .05 ), b0 = mix( .04, .6, metal ), fr = b0 + ( 1. - b0 ) * pow( 1. - max( dot( v, h ), 0. ), 5. ), fa = ( b0 + max( 1. - rough - b0, 0. ) * pow( 1. - nv, 5. ) ) * ( 1. - rough * .75 );
        vec3 f0 = mix( vec3( 1. ), col, metal ), o = col * ( 1. - metal * .85 ) * ( amb + L * max( nl, 0. ) ) + f0 * L * max( nl, 0. ) * min( a2 / ( d * d ) * fr * .25, 6. ) + f0 * vUp * ao * fa;
        vec3 fd = uFlash.xyz - vP; o += col * vec3( 1., .69, .4 ) * uFlash.w * max( dot( n, normalize( fd ) ), .1 ) / ( 1. + dot( fd, fd ) ); gl_FragColor = vec4( o * .3183, 1. ); }`,
  });
}

export class Barraca {
  group = new THREE.Group();
  private own: Record<string, THREE.IUniform>;
  private level: Level;
  constructor(level: Level) {
    this.level = level;
    const y = level.land(HUT.x, HUT.z);
    this.own = { ...level.flora!.light, uFloor: { value: y }, uHut: { value: new THREE.Vector4(HUT.x, HUT.z, HUT.hx, HUT.hz) }, uMoveT: { value: null }, uMoveM: { value: level.movers.shadow.matrix } };
    this.shed(level, y); this.junk(level, y);
    level.sun.shadow.needsUpdate = true;
  }
  /** Nothing grows inside it. */
  static in(x: number, z: number) { return Math.abs(x - HUT.x) < HUT.hx + 0.12 && Math.abs(z - HUT.z) < HUT.hz + 0.12; }
  private put(m: THREE.Mesh) {
    const s = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }));
    s.castShadow = true; s.layers.set(SHADE);
    for (const q of [m, s]) { q.matrixAutoUpdate = false; this.group.add(q); }
  }
  update() { this.own.uMoveT.value = this.level.movers.shadow.map?.depthTexture ?? null; }
  dispose() { this.group.removeFromParent(); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
  private shed(level: Level, y: number) {
    const r = dice(77), s = new Shape(), w = new Shape(), t = new Shape(), { x, z, hx, hz, h } = HUT, wood = () => { const k = 0.7 + r() * 0.6; return [0.165 * k, 0.110 * k, 0.070 * k]; };
    const board = (cx: number, cy: number, cz: number, L: number, H: number, T: number, ry: number, rz = 0, rx = 0) => s.board(new THREE.Matrix4().compose(V(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)), L, H, T, wood(), 0, r, 0.05);
    const post = (px: number, pz: number, H: number, q = 0.11) => board(px, y + H / 2 - 0.15, pz, H + 0.3, q, q, 0, Math.PI / 2 + (r() - 0.5) * 0.03);
    // posts and beams; the roof falls towards the back
    for (const [a, b] of [[1, -1], [1, 1], [-1, -1], [-1, 1], [1, 0.03], [1, 0.42]]) post(x + a * hx, z + b * hz, a > 0 ? h + 0.25 : h - 0.1);
    board(x + hx, y + h + 0.12, z, hz * 2 + 0.5, 0.12, 0.09, Math.PI / 2, 0.012); board(x - hx, y + h - 0.22, z, hz * 2 + 0.5, 0.12, 0.09, Math.PI / 2);
    for (let i = 0; i < 5; i++) board(x, y + h + 0.03, z - hz + (i / 4) * hz * 2, hx * 2 + 0.9, 0.10, 0.05, 0, 0.10);
    // boards with gaps on the sunny side and round the front; some are gone or hang by one nail
    for (const side of [-1, 1]) for (let i = 0, a = 0.12; a < h - 0.1; i++) { const H = 0.13 + r() * 0.06; if (!(side < 0 && (i === 6 || i === 10)) && r() > 0.05) board(x + (r() - 0.5) * 0.03, y + a + H / 2, z + side * (hz + 0.065), hx * 2 + 0.16 + r() * 0.12, H, 0.024, 0, (r() - 0.5) * 0.016 + (side < 0 && i === 4 ? 0.09 : 0)); a += H + 0.012 + r() * (side < 0 ? 0.035 : 0.012); }
    for (let i = 0, a = 0.10; a < h; i++) { const H = 0.13 + r() * 0.06; if (i !== 8) board(x + hx + 0.07, y + a + H / 2, z + (hz + 0.42 * hz) / 2 + 0.03, hz * 0.58 + 0.08 + r() * 0.1, H, 0.024, Math.PI / 2, (r() - 0.5) * 0.02 + (i === 9 ? -0.16 : 0)); a += H + 0.010 + r() * 0.022; }
    for (let i = 0, a = 0.1; a < h - 0.2; i++) { const H = 0.14 + r() * 0.05; board(x - hx - 0.07, y + a + H / 2, z, hz * 2 + 0.1, H, 0.024, Math.PI / 2, (r() - 0.5) * 0.01); a += H + 0.008 + r() * 0.02; }
    for (const b of [0.03, 0.42]) board(x + hx + 0.075, y + 1.05, z + b * hz, 2.1, 0.09, 0.03, 0, Math.PI / 2); board(x + hx + 0.08, y + 2.1, z + 0.225 * hz, 1.2, 0.11, 0.03, Math.PI / 2, 0.02);
    // the door has come off its upper hinge
    { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.03, 0.55, 0.075, 'YXZ')).setPosition(x + hx + 0.48, y + 0.98, z + 0.03 * hz - 0.28); for (let i = 0; i < 5; i++) s.board(m.clone().multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(-0.36 + i * 0.18, 0, 0)), 1.85 + r() * 0.06, 0.172, 0.026, wood(), 0, r, 0.07); for (const a of [-0.6, 0.6]) s.board(m.clone().multiply(new THREE.Matrix4().makeRotationZ(a < 0 ? 0.02 : -0.03).setPosition(0, a, 0.03)), 0.86, 0.11, 0.028, wood(), 0, r); s.board(m.clone().multiply(new THREE.Matrix4().makeRotationZ(0.95).setPosition(0, 0, 0.03)), 1.32, 0.09, 0.026, wood(), 0, r); }
    // the rest of the front is mud on clay, uneven and thicker at its foot
    { const a0 = z - hz - 0.06, a1 = z + 0.03 * hz - 0.05, n = 60, m = 60; for (const side of [1, -1]) { const base = w.P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const pz = a0 + ((a1 - a0) * i) / n, py = (j / m) * (h + 0.02), d = 0.07 + 0.07 * Math.exp(-py * 2.4) + (cloud(pz * 1.4 + side * 9, py * 1.4) - 0.5) * 0.09; w.v(V(x + hx + side * d + 0.02, y - 0.06 + py, pz), V(side, 0, 0), [1, 1, 1], [1, 0], pz + side * 7, py); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = base + j * (n + 1) + i; if (side > 0) w.I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); else w.I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } }
    // corrugated sheets, bent and slipped, one of them gone
    for (let i = 0; i < 6; i++) { if (i === 1) continue; const W = 0.98, L = hx * 2 + 1.0 + (i === 3 ? 0.35 : 0), nx = 96, nl = 10, base = t.P.length / 3, z0 = z - hz - 0.35 + i * 0.94, dy = r() * 0.03 + (i % 2) * 0.014, turn = (r() - 0.5) * 0.05, slip = i === 3 ? 0.3 : (r() - 0.5) * 0.14; for (let j = 0; j <= nl; j++) for (let k = 0; k <= nx; k++) { const a = j / nl, u = k / nx, px = (a - 0.5) * L, q = u * W, ph = q * TAU / 0.076, bend = (a > 0.9 ? (a - 0.9) * (i === 4 ? 1.8 : -0.5) : 0) * (u - 0.3), yy = 0.011 * Math.sin(ph) + bend + (cloud(px * 1.2 + i * 7, q * 2) - 0.5) * 0.04, sl = 0.011 * Math.cos(ph) * (TAU / 0.076); t.v(V(x + px + slip, y + h + 0.13 + dy + yy + px * 0.10, z0 + q + px * turn), V(-0.1, 1, -sl).normalize(), [1, 1, 1], [1, 0], q, a * L); } for (let j = 0; j < nl; j++) for (let k = 0; k < nx; k++) { const q = base + j * (nx + 1) + k; t.I.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } }
    const wall = w.geometry(); wall.computeVertexNormals();
    this.put(new THREE.Mesh(s.geometry(), coat(this.own, 'wood'))); this.put(new THREE.Mesh(wall, coat(this.own, 'wall'))); this.put(new THREE.Mesh(t.geometry(), coat(this.own, 'zinc')));
    const box = (cx: number, cz: number, ax: number, az: number) => level.add({ x: cx, y: y + 1.2, z: cz, hx: ax, hy: 1.4, hz: az, c: 1, s: 0, mat: 'oldwood', round: false, off: false, q: 0 });
    box(x, z - hz, hx + 0.1, 0.1); box(x, z + hz, hx + 0.1, 0.1); box(x - hx, z, 0.1, hz); box(x + hx, z - hz * 0.49, 0.15, hz * 0.5); box(x + hx, z + hz * 0.71, 0.1, hz * 0.3); level.refit(V(x, y, z), 4);
  }
  /** What has been left lying about: boards, a pallet against the wall, a crate, a log. */
  private junk(level: Level, y: number) {
    const r = dice(55), s = new Shape(), wood = (k = 0.7 + r() * 0.6) => [0.165 * k, 0.118 * k, 0.080 * k], put = (m: THREE.Matrix4, L: number, H: number, T: number, k?: number) => s.board(m, L, H, T, wood(k), 0, r, 0.09), M = (px: number, py: number, pz: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(px, py, pz);
    for (const [a, b, ry, up] of [[-28.4, 17.3, 0.5, 0.05], [-28.2, 17.6, 0.32, 0.08], [-28.5, 17.1, 0.9, 0.11], [-27.0, 21.9, 2.4, 0.05], [-26.7, 22.3, 2.7, 0.08], [-22.6, 17.0, 1.2, 0.05], [-29.1, 22.4, 0.2, 0.06]] as const) put(M(a, level.land( a, b) + up, b, Math.PI / 2 + (r() - 0.5) * 0.12, ry, (r() - 0.5) * 0.06), 1.0 + r() * 1.3, 0.13 + r() * 0.05, 0.024);
    const pallet = (m: THREE.Matrix4) => { for (let i = 0; i < 6; i++) if (i !== 3) put(m.clone().multiply(M(0, -0.5 + i * 0.2, 0.06)), 1.15, 0.12, 0.02); for (const a of [-0.52, 0, 0.52]) put(m.clone().multiply(M(a, 0, 0, 0, 0, Math.PI / 2)), 1.12, 0.09, 0.09); for (const a of [-0.45, 0, 0.45]) put(m.clone().multiply(M(0, a, -0.055)), 1.15, 0.11, 0.02); };
    pallet(M(HUT.x + HUT.hx + 0.42, y + 0.56, HUT.z - 1.45, -0.26, Math.PI / 2, 0.03)); pallet(M(-27.4, level.land( -27.4, 16.0) + 0.12, 16.0, -Math.PI / 2, 0.4, 0));
    { const m = M(-28.6, y + 0.27, 21.5, 0, 0.5, 0.02); for (const [px, pz, ry] of [[0, 0.3, 0], [0, -0.3, 0], [0.4, 0, Math.PI / 2], [-0.4, 0, Math.PI / 2]] as const) for (let i = 0; i < 3; i++) put(m.clone().multiply(M(px, -0.17 + i * 0.17, pz, 0, ry, (r() - 0.5) * 0.02)), ry ? 0.6 : 0.82, 0.15, 0.018); for (let i = 0; i < 3; i++) put(m.clone().multiply(M(0, 0.27 + (i === 2 ? 0.03 : 0), -0.2 + i * 0.2, Math.PI / 2, i === 2 ? 0.2 : 0, 0)), 0.86, 0.18, 0.018); }
    this.put(new THREE.Mesh(s.geometry(), coat(this.own, 'wood')));
    const log = new Shape(), pts = Array.from({ length: 9 }, (_, i) => { const a = -24.6 + i * 0.32, b = 15.1 + i * 0.13 + Math.sin(i) * 0.03; return V(a, level.land( a, b) + 0.12, b); }); log.tube(pts, 0.17, 0.12, 14, [0.10, 0.076, 0.055], 0, 4); this.put(new THREE.Mesh(log.geometry(), coat(this.own, 'stone')));
  }
}
