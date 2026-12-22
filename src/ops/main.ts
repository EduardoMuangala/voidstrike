import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';
import { LOOKS, Lods, Pacer, Stopwatch, dense, plan, rhythm, type Plan } from './detail';
import { Fx } from './fx';
import { Guard, type GuardWorld } from './guard';
import { FAR, Lens, NEAR } from './lens';
import { Level, MOVING, zoneOf } from './level';
import { Player, type Keys } from './player';
import { Sound } from './sound';
import { actorMaterial, direct3d, setAniso } from './surface';

const BASE = import.meta.env.BASE_URL + 'ops/';
const ROUTES: [number, number][][] = [
  [[0, 11.5], [0, 18.2], [0.2, 14]],
  [[-2.2, 6.4], [-5.0, 9.2], [-4.6, 5.4]],
  [[3.6, 8.4], [5.0, 10.2], [2.6, 10.2]],
  [[-1.2, 17.6], [-3.4, 21.2], [0.4, 22]],
  [[3.4, 21.8], [1.0, 18.4], [3.2, 23.2]],
];
const TINTS: [number, number][] = [[0xffffff, 0xffffff], [0xb8c4d8, 0x8f959c], [0xe6cfa8, 0xd8d0bd], [0x9a9a9a, 0x707070], [0xc9d8b4, 0xc2c4ae]];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
$('hud').innerHTML = `
  <div class="osd" id="tl"><span id="rec"></span>REC\n<span id="now"></span></div><div class="osd" id="tr"></div><div class="osd" id="br"></div><div class="osd" id="bl" hidden></div><div class="osd" id="msg" role="status"></div><div id="eye"><i></i></div>
  <div id="panel"><div><h1 id="ttl">Edifício 9, terceiro piso</h1><p id="txt">Cinco guardas armados. Neutraliza-os e volta à porta por onde entraste. Eles vêem, ouvem e avisam-se uns aos outros.</p>
  <dl><dt>W A S D</dt><dd>andar</dd><dt>Rato</dt><dd>apontar · botão esquerdo dispara · direito usa a mira</dd><dt>Shift · C</dt><dd>correr · agachar</dd><dt>Q · E</dt><dd>inclinar</dd><dt>R · F</dt><dd>recarregar · lanterna</dd><dt>P</dt><dd>mostrar imagens por segundo</dd></dl>
  <form id="opt"><label>Qualidade <select id="q"><option value="auto">Automática</option><option value="1">Baixa</option><option value="2">Média</option><option value="3">Alta</option><option value="4">Máxima</option></select></label>
  <label>Sensibilidade <input id="sens" type="range" min="0.4" max="2.5" step="0.05" value="1"></label><output id="fps"></output></form>
  <button id="go" disabled>A carregar…</button></div></div>`;

function refuse() {
  $('go').textContent = 'Não foi possível carregar';
  $('txt').textContent = 'O jogo precisa de WebGL 2. Atualiza o navegador ou ativa a aceleração gráfica e recarrega a página.';
}
const canvas = $<HTMLCanvasElement>('view');
// the last pass covers every pixel, so the canvas itself needs no depth, no smoothing and no see-through
const context = canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false, powerPreference: 'high-performance' });
if (!context) { refuse(); throw new Error('no WebGL 2'); }
const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: false });
// asking for the compiler's log stalls the first use of every shader
renderer.debug.checkShaderErrors = import.meta.env.DEV;
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(86, 1, NEAR, FAR);
const snd = new Sound();
const level = new Level();
const keys: Keys = { f: 0, r: 0, lean: 0, run: false, crouch: false, ads: false, fire: false };
const down = new Set<string>();

let lens: Lens, fx: Fx, player: Player, guards: Guard[] = [];
let models: { guard: GLTF; arms: GLTF; gun: GLTF; mag: GLTF };
let state: 'menu' | 'play' | 'over' = 'menu';
let time = 0, clock = 0, overT = 0, msgT = 0;
let mode = 'auto', best: Plan = { look: 1, scale: 1, every: 1, cost: () => 10 }, shown = -1, sens = 1, osdT = 0, zone = -1, stale = true;
const pacer = new Pacer(), lods = new Lods();
let watch: Stopwatch;
const actors = new THREE.Group();

const cube = () => Array.from({ length: 6 }, () => new THREE.Vector3());
function material(src: GLTF, probe: THREE.Vector3[], o: { tint?: [number, number]; weave?: boolean; metal?: boolean } = {}) {
  const m = ((src.scene.getObjectByProperty('isMesh', true) as THREE.Mesh).material as THREE.MeshStandardMaterial).clone();
  // gun metal reads the third channel as real metalness, people as a tint mask
  m.metalness = o.metal ? 1 : 0;
  m.envMap = level.env[0];
  return actorMaterial(m, { probe: { value: probe }, tint: o.tint && { value: o.tint.map((c) => new THREE.Color(c)) }, weave: o.weave ? level.weave : undefined });
}
/** Materials live as long as the page, so a new round builds nothing the graphics card has to wait for. */
type Kit = { probe: THREE.Vector3[]; skin: THREE.Material; gun: THREE.MeshStandardMaterial; mag: THREE.MeshStandardMaterial };
let kits: Kit[] = [], sharp: THREE.Texture[] = [];
const kit = (src: GLTF, o: Parameters<typeof material>[2]): Kit => {
  const probe = cube();
  return { probe, skin: material(src, probe, o), gun: material(models.gun, probe, { metal: true }), mag: material(models.mag, probe, { metal: true }) };
};
const shadeMat = new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide });

function dress(o: THREE.Object3D, m: THREE.Material) {
  o.traverse((c) => {
    const k = c as THREE.Mesh;
    if (!k.isMesh) return;
    k.material = m;
    k.receiveShadow = true;
    k.frustumCulled = false;
  });
  return o;
}
/** Only the shadow maps see this copy, made of the lightest mesh. */
function caster(o: THREE.Object3D) {
  const m = o.getObjectByProperty('isMesh', true) as THREE.SkinnedMesh, g = lods.least(o);
  const c = m.isSkinnedMesh ? new THREE.SkinnedMesh(g, shadeMat) : new THREE.Mesh(g, shadeMat);
  if (m.isSkinnedMesh) (c as unknown as THREE.SkinnedMesh).bind(m.skeleton, m.bindMatrix);
  c.castShadow = true;
  c.frustumCulled = false;
  c.layers.set(MOVING);
  m.parent!.add(c);
}

function reset() {
  actors.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
  actors.clear();
  guards = ROUTES.map((r, i) => {
    const k = kits[i], gun = new THREE.Group();
    const parts = [dress(models.gun.scene.clone(), k.gun), dress(models.mag.scene.clone(), k.mag)];
    for (const p of parts) p.traverse((o) => { o.frustumCulled = true; });
    gun.add(...parts);
    const man = dress(clone(models.guard.scene), k.skin);
    const g = new Guard(man, gun, r, actors);
    const set = [lods.attach(man, 'guard'), lods.attach(parts[0], 'carbine'), lods.attach(parts[1], 'mag')];
    g.detail = (d) => { for (const f of set) f(d); };
    g.probe = k.probe;
    caster(man);
    caster(parts[0]);
    return g;
  });
  const k = kits[ROUTES.length], arms = dress(clone(models.arms.scene), k.skin), gun = dress(models.gun.scene.clone(), k.gun);
  player = new Player(arms, gun, dress(models.mag.scene.clone(), k.mag), level, snd);
  player.probe = k.probe;
  player.onFire = playerFire;
  lods.attach(gun, 'carbine');
  caster(gun);
  arms.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.layers.enable(MOVING); } });
  actors.add(player.gun, player.rig.root);
  // hands and gun hide a good part of the room, so paint them first
  for (const o of [player.gun, player.rig.root]) o.traverse((c) => { c.renderOrder = -5; });
  time = 0;
  zone = -1;
  lens.dead = lens.damage = 0;
  lens.cut();
}

const amb = (p: THREE.Vector3[]) => new THREE.Color((p[2].x + p[0].x + p[1].x) / 9.4, (p[2].y + p[0].y + p[1].y) / 9.4, (p[2].z + p[0].z + p[1].z) / 9.4);

function noise(p: THREE.Vector3, r: number, loud: boolean) {
  for (const g of guards) {
    const d = g.pos.distanceTo(p);
    const walls = level.clear(g.pos.clone().setY(1.5), p.clone().setY(1.5)) ? 1 : 0.6;
    if (d < r * walls) g.hear(p, loud, world);
  }
}

function playerFire(m: THREE.Vector3, d: THREE.Vector3) {
  snd.suppressed();
  const a = amb(player.probe);
  fx.flash(m, cam.position, 0.10, 6);
  fx.smoke(m, d, a);
  const gq = player.gunQ;
  fx.shell(player.gun.localToWorld(new THREE.Vector3(-0.03, 0.05, 0.06)), new THREE.Vector3(-1.7 - Math.random() * 0.5, 1.2 + Math.random() * 0.4, -0.3).applyQuaternion(gq), gq);
  // a muzzle poking through cover must not shoot past it
  const eyeTo = m.clone().sub(player.eye), l = eyeTo.length();
  const o = level.raycast(player.eye, eyeTo.divideScalar(l), l) ? player.eye.clone() : m.clone();
  const wall = level.raycast(o, d, 80);
  let max = wall?.t ?? 80, hit: { g: Guard; t: number; part: string } | null = null;
  for (const g of guards) { const h = g.trace(o, d, max); if (h) { max = h.t; hit = { g, ...h }; } }
  const p = o.clone().addScaledVector(d, max);
  if (hit) {
    fx.blood(p, d, amb(hit.g.probe));
    snd.flesh(p);
    if (hit.g.hurt(hit.part === 'head' ? 200 : hit.part === 'body' ? 42 : 26, player.eye, p, d, world)) {
      const b = hit.g.pos.clone();
      setTimeout(() => snd.thud(b), 480);
      for (const g of guards) if (g !== hit.g && g.mood !== 'dead' && level.clear(g.head, p)) g.alert(world, 0.6);
    }
  } else if (wall) { fx.impact(p, wall.n, wall.mat, a); snd.impact(p, wall.mat === 'metal'); }
  noise(player.pos, 9, true);
  if (wall && !hit) noise(p, 5, false);
}

const world: GuardWorld = {
  level, eye: new THREE.Vector3(), alive: true, visible: 0.5,
  shoot(g, o, d) {
    const wall = level.raycast(o, d, 60);
    const to = player.eye.clone().setY(player.eye.y - 0.22).sub(o), t = to.dot(d);
    const miss = o.clone().addScaledVector(d, t).distanceTo(player.eye.clone().setY(player.eye.y - 0.22));
    snd.shot(o, !level.clear(o, player.eye));
    fx.flash(o, cam.position, 0.42, 90);
    fx.smoke(o, d, amb(g.probe));
    const end = o.clone().addScaledVector(d, Math.min(wall?.t ?? 60, 60));
    if (Math.random() < 0.4) fx.tracer(o, end);
    if (t > 0 && miss < 0.24 && t < (wall?.t ?? 60)) player.hurt(17 + Math.random() * 9);
    else {
      if (t > 0 && miss < 1.2) snd.crack(player.eye);
      if (wall) { fx.impact(end, wall.n, wall.mat, amb(player.probe)); snd.impact(end, wall.mat === 'metal'); }
    }
    for (const o2 of guards) if (o2 !== g && o2.mood !== 'combat' && o2.pos.distanceTo(g.pos) < 16) o2.hear(player.pos.clone(), true, world);
  },
  step(p) { snd.step(p); },
  call(g, kind) {
    snd.radio(g.head, kind === 'contact');
    if (g.pos.distanceTo(player.pos) < 14) say(kind === 'huh' ? '[rádio] «Ouviste isto? Vou ver.»' : '[rádio] «Contacto! Contacto!»');
    if (kind === 'contact') for (const o of guards) if (o !== g && o.pos.distanceTo(g.pos) < 11) o.hear(player.pos.clone(), true, world);
  },
};

function say(t: string, s = 2.6) { $('msg').textContent = t; $('msg').style.opacity = '.9'; msgT = s; }

function finish(win: boolean) {
  state = 'over';
  overT = 0;
  const left = guards.filter((g) => g.mood !== 'dead').length;
  $('ttl').textContent = win ? 'Piso limpo' : 'Sinal perdido';
  $('txt').textContent = win ? `Saíste em ${Math.floor(time / 60)} min ${Math.floor(time % 60)} s com ${Math.round(player.hp)}% de saúde.` : `Ficaram ${left} de ${guards.length} guardas de pé. Experimenta a lanterna apagada, agachado, e um disparo de cada vez.`;
  $('go').textContent = 'Repetir';
}

/** Fits the picture to the window; `mp` million scene pixels, or as many as the look asks for. */
function resize(mp = 0) {
  const w = innerWidth, h = innerHeight, q = LOOKS[pacer.look];
  const r = Math.min(devicePixelRatio, Math.sqrt((q.out * 1e6) / (w * h)));
  pacer.win = (w * h * devicePixelRatio ** 2) / 1e6;
  const W = Math.max(2, Math.round(w * r)), H = Math.max(2, Math.round(h * r));
  renderer.setSize(W, H, false);
  lens.resize(W, H, mp || dense(pacer.look, pacer.win), q);
  lens.density(pacer.scale);
  for (const t of sharp) setAniso(renderer, t, q.aniso);
  shown = pacer.look;
  stale = true;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
/** Shows what the pacer asks for. */
function apply() {
  stale = true;
  if (pacer.look !== shown) resize(); else lens.density(pacer.scale);
  showFps();
}
/** Milliseconds and size of the two scenes that were measured. */
let sample: [number, number, number, number] = [10, 1, 20, 2], planned = 1;
function choose() {
  const ms = pacer.period * 1000, l = Number(mode);
  best = plan(...sample, pacer.period, pacer.win);
  planned = pacer.win;
  pacer.auto = mode === 'auto';
  if (pacer.auto) pacer.set(best.look, best.scale, best.every);
  else {
    let n = 1;
    while (best.cost(l) > n * ms * 0.9 && (n + 1) * ms < 17.5) n++;
    pacer.set(l, 1, n);
  }
  apply();
}
function showFps() {
  const q = LOOKS[pacer.look];
  $('bl').textContent = `${pacer.fps ? Math.round(pacer.fps) : '--'} fps · ecrã ${Math.round(1 / pacer.period)} Hz · ${q.name} ${Math.round(pacer.scale * 100)}%${pacer.gpu ? ` · placa ${pacer.gpu.toFixed(1)} ms` : ''}`;
  // laptops with two cards often give the browser the weak one
  const weak = best.look < 2 && /intel|radeon(\(tm\))? graphics/i.test(card);
  text('fps', `Placa gráfica: ${card} · qualidade: ${LOOKS[pacer.look].name}.${weak ? ' Se este computador tiver uma segunda placa, escolhe-a para o navegador nas definições gráficas do sistema.' : ''}`);
}
const text = (id: string, t: string) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

function osd() {
  const d = new Date(), z = (n: number) => String(n).padStart(2, '0');
  const on = time % 1.2 < 0.7 ? '1' : '0.15';
  if ($('rec').style.opacity !== on) $('rec').style.opacity = on;
  text('now', `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}  ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`);
  text('tr', `VOID CAM 03\nUNIDADE 7 · ${z(Math.floor(time / 60))}:${z(Math.floor(time % 60))}`);
  text('br', `${player.ammo} / ${player.reserve}`);
}
const eye = $('eye'), arrow = eye.firstElementChild as HTMLElement;
let eyeOn = false;
/** Points at whoever is about to notice the player. */
function warnEye() {
  let top: Guard | null = null;
  for (const g of guards) if (g.mood !== 'dead' && g.mood !== 'combat' && g.notice > 0.04 && (!top || g.notice > top.notice)) top = g;
  if (!top) { if (eyeOn) eye.style.opacity = '0'; eyeOn = false; return; }
  eyeOn = true;
  eye.style.opacity = String(Math.min(1, 0.25 + top.notice));
  eye.style.transform = `rotate(${player.yaw - Math.atan2(top.pos.x - player.pos.x, top.pos.z - player.pos.z)}rad)`;
  arrow.style.borderColor = top.notice > 0.6 ? '#ff5a3c' : '#fff';
}

function step(dt: number) {
  if (state === 'play') time += dt;
  clock += dt;
  keys.f = (down.has('KeyW') ? 1 : 0) - (down.has('KeyS') ? 1 : 0);
  keys.r = (down.has('KeyD') ? 1 : 0) - (down.has('KeyA') ? 1 : 0);
  keys.lean = (down.has('KeyE') ? 1 : 0) - (down.has('KeyQ') ? 1 : 0);
  keys.run = down.has('ShiftLeft');
  if (drag && edge) player.look(edge * dt * 2.4, 0);
  player.update(keys, cam, dt);
  const at = zoneOf(player.pos.x, player.pos.z);
  if (at !== zone) { zone = at; for (const m of [kits[ROUTES.length].gun, kits[ROUTES.length].mag]) m.envMap = level.env[at]; }
  world.eye.copy(player.eye);
  world.alive = player.hp > 0;
  world.visible = 0.42 + player.noise * 0.35 + (player.torch ? 0.7 : 0) - (keys.crouch ? 0.17 : 0);
  if (player.noise > 0.9 && state === 'play' && Math.random() < dt * 3) noise(player.pos, 6.5, false);
  if (state !== 'menu') for (const g of guards) g.update(dt, world);
  for (const g of guards) g.detail?.(g.pos.distanceTo(player.pos) * (1 - player.ads * 0.3));
  fx.update(dt);
  lens.damage += (Math.min(1, (100 - player.hp) / 85) - lens.damage) * Math.min(1, dt * 6);
  snd.listen(player.eye, new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion));
  if ((msgT -= dt) < 0) $('msg').style.opacity = '0';
  if (state === 'play') {
    if (player.hp <= 0) finish(false);
    else if (guards.every((g) => g.mood === 'dead')) {
      if (player.pos.z < 1.6 && Math.abs(player.pos.x) < 1.2) finish(true);
      else if (msgT < -4) say('Piso limpo. Volta à porta de entrada.', 4);
    }
  } else if (state === 'over') {
    overT += dt;
    if (player.hp <= 0) lens.dead = Math.min(1, overT / 1.6);
    if (overT > 2.2 && $('panel').hidden) { $('panel').hidden = false; document.exitPointerLock?.(); }
  }
  warnEye();
  if ((osdT -= dt) < 0) { osdT = 0.1; osd(); }
}

const spot_ = new THREE.Vector3();
function draw(dt: number) {
  // the building's shadows never change, so only people in the sun cost anything
  let on = level.sunny(player.pos);
  for (const g of guards) on ||= level.sunny(g.mood === 'dead' ? spot_.copy(g.joint('hips')) : g.pos);
  const s = level.movers.shadow;
  s.needsUpdate = on;
  s.intensity = on ? 1 : 0;
  lens.render(scene, cam, clock, dt);
}

const pixel = new Uint8Array(4);
function drawn() {
  const gl = renderer.getContext(), a = performance.now();
  draw(0.016);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // waits for the graphics card
  return performance.now() - a;
}
/** Milliseconds for a frame at the heaviest spot of the building. */
function measure() {
  const t: number[] = [], t0 = performance.now();
  // cards sleep between jobs, so the first frames only wake them up
  while (t.length < 3 || (performance.now() - t0 < 180 && t.length < 60)) { t.push(drawn()); if (t[0] > 700) break; }
  return t.slice(t.length >> 1).sort((a, b) => a - b)[t.length >> 2];
}
function benchmark() {
  const p = cam.position.clone(), q = cam.quaternion.clone();
  cam.position.set(0.2, 1.6, 16.8);
  cam.quaternion.setFromEuler(new THREE.Euler(0, Math.PI - 0.1, 0, 'YXZ'));
  // both sizes are fixed, because a small window would make them the same
  const at = (look: number) => { pacer.look = look; pacer.scale = 1; resize(LOOKS[look].mp); lens.cut(); return measure(); };
  const t0 = performance.now();
  let a = at(1);
  const other = a > 40 ? 0 : a > 9 ? 2 : 4;
  let b = at(other);
  // pixels that seem to cost nothing usually mean the computer was busy with something else, so look again
  for (let i = 0; i < 2 && (other ? b - a : a - b) < a * 0.1 && performance.now() - t0 < 2500; i++) { a = Math.min(a, at(1)); b = Math.min(b, at(other)); }
  cam.position.copy(p);
  cam.quaternion.copy(q);
  lens.cut();
  sample = [a, LOOKS[1].mp, b, LOOKS[other].mp];
  shown = -1; // these buffers were only for measuring
}

/** Draws everything there is once, so that nothing has to be built while playing. */
async function warm() {
  const hidden: THREE.Object3D[] = [], culled: THREE.Object3D[] = [];
  fx.puff(player.eye, new THREE.Vector3(), 1, 0.01, 0.01, new THREE.Color(), 0);
  fx.update(0);
  scene.traverse((o) => {
    if (!o.visible) { hidden.push(o); o.visible = true; }
    if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; }
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    for (const t of [m?.map, m?.normalMap, m?.roughnessMap, m?.lightMap]) if (t) renderer.initTexture(t);
  });
  await lens.compile(scene, cam);
  player.torch = true;
  for (const d of [1, 5, 20]) {
    for (const g of guards) g.detail?.(d);
    player.spot.shadow.needsUpdate = true;
    level.movers.shadow.intensity = 1;
    level.movers.shadow.needsUpdate = true;
    lens.render(scene, cam, clock, 0.016);
  }
  player.torch = false;
  drawn();
  for (const o of hidden) o.visible = false;
  for (const o of culled) o.frustumCulled = true;
}

const dbg = context.getExtension('WEBGL_debug_renderer_info');
const gpu = String(context.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : context.RENDERER));
if (/direct3d/i.test(gpu)) direct3d();
/** True when the browser is drawing 3D without the graphics card. */
const software = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
/** The card's name without the driver's details. */
const card = software ? 'nenhuma' : gpu.replace(/^ANGLE \([^,]*, (ANGLE Metal Renderer: )?/, '').replace(/( \(0x| Direct3D|, | OpenGL).*$/, '');

/** With error checks off, an effect this card refuses would only show as a black picture. */
function refused() {
  const gl = context!;
  for (const { program, name } of (renderer.info.programs ?? []) as unknown as { program: WebGLProgram; name: string }[]) {
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) continue;
    const why = [gl.getProgramInfoLog(program), ...(gl.getAttachedShaders(program) ?? []).map((x) => gl.getShaderInfoLog(x))].join(' ').replace(/\s+/g, ' ').trim();
    console.error(name, why);
    return `${name}: ${why.slice(0, 160)}`;
  }
  return '';
}

let lastT = 0, lastBeat = 0;
function loop(t: number) {
  requestAnimationFrame(loop);
  pacer.beat((t - lastBeat) / 1000);
  lastBeat = t;
  const raw = (t - lastT) / 1000;
  if (!pacer.due(raw)) return;
  lastT = t;
  const paused = !$('panel').hidden && state === 'play';
  if (paused && !stale) return;
  stale = false;
  const dt = Math.min(pacer.snap(raw), 0.05);
  if (!paused) step(dt);
  watch.begin();
  draw(dt);
  watch.end();
  if (paused) return;
  pacer.gpu = watch.ms;
  const before = pacer.fps;
  if (pacer.frame(raw)) apply(); else if (pacer.fps !== before) showFps();
}

// while the files load, find out how often this screen refreshes
const beats: number[] = [];
let beat0 = 0, booting = true;
function beat(t: number) { if (beat0) beats.push((t - beat0) / 1000); beat0 = t; if (booting) requestAnimationFrame(beat); }
requestAnimationFrame(beat);

async function boot() {
  // embedded textures then load as plain images, which works under stricter page policies than fetch(blob:)
  Reflect.deleteProperty(window, 'createImageBitmap');
  const gltf = new GLTFLoader();
  const [[guard, arms, gun, mag]] = await Promise.all([
    Promise.all(['guard', 'arms', 'carbine', 'mag'].map((n) => gltf.loadAsync(`${BASE}${n}.glb`))),
    level.load(gltf, renderer, BASE),
    lods.load(BASE),
  ]);
  booting = false;
  models = { guard, arms, gun, mag };
  renderer.setPixelRatio(1);
  scene.add(level.group, actors);
  lens = new Lens(renderer, level.sun, scene);
  watch = new Stopwatch(renderer.getContext() as WebGL2RenderingContext);
  level.capture(renderer, scene);
  fx = new Fx(level, new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.28, envMap: level.env[0], emissive: 0x2a1a06, emissiveIntensity: 0.25 }));
  fx.onShell = (p) => snd.shell(p);
  scene.add(fx.group);
  kits = [...TINTS.map((tint) => kit(guard, { tint, weave: true })), kit(arms, { weave: true })];
  sharp = [...level.tiles, ...kits.flatMap((k) => [k.skin, k.gun]).flatMap((m) => [(m as THREE.MeshStandardMaterial).map!, (m as THREE.MeshStandardMaterial).normalMap!])];
  reset();
  resize();
  addEventListener('resize', () => { resize(); if (Math.abs(pacer.win / planned - 1) > 0.15) choose(); });
  step(0.001);
  await warm();
  if (beats.length > 11) pacer.period = rhythm(beats);
  benchmark();
  try { const o = JSON.parse(localStorage.getItem('voidstrike.bodycam') ?? '{}') as { q?: string; sens?: number }; if (o.q === 'auto' || LOOKS[Number(o.q)]) mode = o.q!; if (o.sens) sens = o.sens; } catch { /* storage can be off */ }
  $<HTMLSelectElement>('q').value = mode;
  $<HTMLInputElement>('sens').value = String(sens);
  choose();
  const bad = refused();
  if (bad) $('txt').textContent = `A tua placa gráfica recusou um dos efeitos do jogo. Copia-me esta mensagem para eu o corrigir: ${card} · ${bad}`;
  else if (software) $('txt').textContent = 'Este navegador está a desenhar sem a placa gráfica, por isso o jogo vai ficar lento. Ativa a aceleração por hardware nas definições do navegador e reinicia-o.';
  else if (pacer.period > 1 / 40) $('txt').textContent = `O navegador só está a mostrar ${Math.round(1 / pacer.period)} imagens por segundo, quase sempre por poupança de energia. Liga o carregador ou desativa esse modo e recarrega a página.`;
  requestAnimationFrame(loop);
  const go = $<HTMLButtonElement>('go');
  go.disabled = false;
  go.textContent = 'Entrar';
}

function options() {
  mode = $<HTMLSelectElement>('q').value;
  sens = Number($<HTMLInputElement>('sens').value);
  try { localStorage.setItem('voidstrike.bodycam', JSON.stringify({ q: mode, sens })); } catch { /* storage can be off */ }
  choose();
}
canvas.addEventListener('webglcontextlost', () => {
  document.exitPointerLock?.();
  $('ttl').textContent = 'A placa gráfica reiniciou';
  $('txt').textContent = 'Pode acontecer quando o computador acorda ou atualiza. Recarrega a página para continuar.';
  $('go').textContent = 'Recarregar';
  $('go').onclick = () => location.reload();
  $<HTMLButtonElement>('go').disabled = false;
  $('panel').hidden = false;
});
$('opt').addEventListener('input', options);
$('opt').addEventListener('submit', (e) => e.preventDefault());

const locked = () => document.pointerLockElement === canvas;
let edge = 0;
let drag = false; // fallback where the page is not allowed to capture the mouse
function enter() {
  snd.start();
  if (state !== 'play') { if (state === 'over') reset(); state = 'play'; snd.beep(); say('Três salas e um átrio. Vai com calma.', 3.5); }
  $('panel').hidden = true;
  if (pacer.rise()) apply();
  drag = false;
  capture();
}
const playing = () => state === 'play' && $('panel').hidden;
let promised = false, tried = 0;
/** Hides the cursor and reads the mouse directly, without the system's acceleration where the browser can. */
function capture(raw = true, again = true) {
  tried = performance.now();
  if (!canvas.requestPointerLock) { drag = true; return; }
  const p = canvas.requestPointerLock(raw ? { unadjustedMovement: true } : undefined) as Promise<void> | undefined;
  promised = !!p;
  p?.catch(() => {
    if (raw) return capture(false, again);
    drag = true;
    // browsers say no for a second after Esc, so ask once more by itself and then with every click
    if (again) setTimeout(() => { if (drag && playing()) capture(true, false); }, 1300);
  });
}
function pause() {
  if (!playing()) return;
  down.clear();
  keys.fire = keys.ads = false;
  $('ttl').textContent = 'Em pausa';
  $('go').textContent = 'Continuar';
  $('panel').hidden = false;
  stale = true;
}
$('go').addEventListener('click', enter);
document.addEventListener('pointerlockerror', () => { if (!promised) drag = true; });
document.addEventListener('pointerlockchange', () => { if (locked()) drag = false; else if (!drag) pause(); });
let far = 0;
addEventListener('mousemove', (e) => {
  // some systems report one huge jump when the hidden cursor is put back in the middle
  const m = Math.hypot(e.movementX, e.movementY), odd = m > 600 && far < 40;
  far = m;
  if ((locked() || drag) && $('panel').hidden && !odd) player.look(e.movementX * 0.0019 * sens, e.movementY * 0.0019 * sens);
  // without capture the cursor runs out of room, so the borders keep turning
  const u = (e.clientX / innerWidth) * 2 - 1;
  edge = Math.abs(u) > 0.72 ? Math.sign(u) * (Math.abs(u) - 0.72) * 3.5 : 0;
});
addEventListener('mousedown', (e) => { if (!$('panel').hidden) return; if (drag && playing() && performance.now() - tried > 1000) capture(true, false); if (e.button === 0) keys.fire = true; if (e.button === 2) keys.ads = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) keys.fire = false; if (e.button === 2) keys.ads = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => { down.clear(); keys.fire = keys.ads = false; if (drag) pause(); });
addEventListener('keydown', (e) => {
  if (!$('panel').hidden) return;
  if (e.code === 'Escape' && drag) return pause();
  if (['Space', 'Tab', 'KeyF', 'KeyR'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  down.add(e.code);
  if (e.code === 'KeyC') keys.crouch = !keys.crouch;
  if (e.code === 'KeyP') $('bl').hidden = !$('bl').hidden;
  if (e.code === 'KeyR') player.reload();
  if (e.code === 'KeyF') { player.torch = !player.torch; snd.click(0, 3000, 0.3); }
});
addEventListener('keyup', (e) => down.delete(e.code));

boot().catch((e) => { console.error(e); refuse(); });

if (import.meta.env.DEV) Object.assign(window, { ops: { step, keys, down, cam, get player() { return player; }, get guards() { return guards; }, start() { state = 'play'; $('panel').hidden = true; }, render: (dt = 0.016) => draw(dt), setLevel(l: number, scale = 1) { pacer.look = l; pacer.scale = scale; apply(); }, scene, benchmark, drawn, pacer, reset, get lens() { return lens; }, get fx() { return fx; }, world, renderer, level, get state() { return state; }, get drag() { return drag; }, get best() { return best; } } });
