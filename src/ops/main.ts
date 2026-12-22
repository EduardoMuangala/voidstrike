import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';
import { Governor, Lods, PRESETS, choose } from './detail';
import { Fx } from './fx';
import { Guard, type GuardWorld } from './guard';
import { FAR, Lens, NEAR } from './lens';
import { Level, patch, zoneOf } from './level';
import { Player, type Keys } from './player';
import { Sound } from './sound';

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

const canvas = $<HTMLCanvasElement>('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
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
let mode = 'auto', autoLevel = 1, level_ = 1, sens = 1, ticks = 0;
const gov = new Governor(), lods = new Lods();
let owned: THREE.Material[] = [];
const actors = new THREE.Group();

function material(src: GLTF, probe: THREE.Vector3[], o: { tint?: [number, number]; weave?: boolean } = {}) {
  const s = src.scene.getObjectByProperty('type', 'SkinnedMesh') ?? src.scene.getObjectByProperty('type', 'Mesh');
  const m = ((s as THREE.Mesh).material as THREE.MeshStandardMaterial).clone();
  m.metalness = 0;
  m.shadowSide = THREE.FrontSide;
  m.envMap = level.env[0];
  for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 8;
  owned.push(m);
  patch(m, { probe: { value: probe }, tint: { value: (o.tint ?? [0xffffff, 0xffffff]).map((c) => new THREE.Color(c)) }, weave: o.weave ? level.weave : undefined });
  return m;
}
/** Gun metal reads the third channel as real metalness instead of a tint mask. */
function gunMaterial(src: GLTF, probe: THREE.Vector3[]) {
  const m = material(src, probe);
  m.metalness = 1;
  patch(m, { probe: { value: probe } });
  return m;
}
function dress(o: THREE.Object3D, m: THREE.Material, shadow = true) {
  o.traverse((c) => {
    const k = c as THREE.Mesh;
    if (!k.isMesh) return;
    k.material = m;
    k.castShadow = shadow;
    k.receiveShadow = true;
    k.frustumCulled = false;
  });
  return o;
}

function reset() {
  actors.clear();
  const old = owned;
  owned = [];
  guards = ROUTES.map((r, i) => {
    const probe = Array.from({ length: 6 }, () => new THREE.Vector3());
    const gun = new THREE.Group();
    const gm = gunMaterial(models.gun, probe);
    const parts = [dress(models.gun.scene.clone(), gm), dress(models.mag.scene.clone(), gunMaterial(models.mag, probe))];
    for (const p of parts) p.traverse((o) => { o.frustumCulled = true; });
    gun.add(...parts);
    const man = dress(clone(models.guard.scene), material(models.guard, probe, { tint: TINTS[i], weave: true }));
    const g = new Guard(man, gun, r, actors);
    const set = [lods.attach(man, 'guard'), lods.attach(parts[0], 'carbine'), lods.attach(parts[1], 'mag')];
    g.detail = (d) => { for (const f of set) f(d); };
    g.probe = probe;
    return g;
  });
  const probe = Array.from({ length: 6 }, () => new THREE.Vector3());
  player = new Player(dress(clone(models.arms.scene), material(models.arms, probe, { weave: true })), dress(models.gun.scene.clone(), gunMaterial(models.gun, probe)), dress(models.mag.scene.clone(), gunMaterial(models.mag, probe)), level, snd);
  player.probe = probe;
  player.onFire = playerFire;
  actors.add(player.gun, player.rig.root);
  // hands and gun hide a good part of the room, so paint them first
  for (const o of [player.gun, player.rig.root]) o.traverse((c) => { c.renderOrder = -5; });
  // hold on to the compiled shaders before letting the old materials go
  if (old.length) for (const lit of [true, false]) { player.spot.visible = lit; renderer.compile(scene, cam); }
  for (const m of old) m.dispose();
  time = 0;
  lens.dead = lens.damage = 0;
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

function resize() {
  const w = innerWidth, h = innerHeight, q = PRESETS[level_];
  const r = Math.min(devicePixelRatio, Math.sqrt((q.mp * 1e6) / (w * h)));
  const W = Math.max(2, Math.round(w * r)), H = Math.max(2, Math.round(h * r));
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  lens.resize(W, H, q);
  const sh = level.sun.shadow;
  if (sh.mapSize.x !== q.shadow) { sh.mapSize.set(q.shadow, q.shadow / 2); sh.map?.dispose(); sh.map = null; }
  sh.needsUpdate = true;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}

function setLevel(l: number) {
  if (l === level_) return;
  level_ = l;
  resize();
  showFps();
}
function showFps() {
  const q = PRESETS[level_], t = `${gov.fps ? Math.round(gov.fps) : '--'} fps · qualidade ${q.name}`;
  $('bl').textContent = t;
  $('fps').textContent = state === 'menu' ? `Escolhida para este computador: ${PRESETS[autoLevel].name}` : t;
}
const text = (id: string, t: string) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

function osd() {
  const d = new Date(), z = (n: number) => String(n).padStart(2, '0');
  const on = time % 1.2 < 0.7 ? '1' : '0.15';
  if ($('rec').style.opacity !== on) $('rec').style.opacity = on;
  text('now', `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}  ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`);
  text('tr', `VOID CAM 03\nUNIDADE 7 · ${z(Math.floor(time / 60))}:${z(Math.floor(time % 60))}`);
  text('br', `${player.ammo} / ${player.reserve}`);
  const eye = $('eye');
  let top: Guard | null = null;
  for (const g of guards) if (g.mood !== 'dead' && g.mood !== 'combat' && g.notice > 0.04 && (!top || g.notice > top.notice)) top = g;
  eye.style.opacity = top ? String(Math.min(1, 0.25 + top.notice)) : '0';
  if (top) {
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), t = top.pos.clone().sub(player.pos);
    const a = Math.atan2(f.x, f.z) - Math.atan2(t.x, t.z);
    eye.style.transform = `rotate(${a}rad)`;
    (eye.firstElementChild as HTMLElement).style.borderColor = top.notice > 0.6 ? '#ff5a3c' : '#fff';
  }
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
  (player.gun.children[0] as THREE.Object3D).traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m) m.envMap = level.env[zoneOf(player.pos.x, player.pos.z)]; });
  world.eye.copy(player.eye);
  world.alive = player.hp > 0;
  world.visible = 0.42 + player.noise * 0.35 + (player.torch ? 0.7 : 0) - (keys.crouch ? 0.17 : 0);
  if (player.noise > 0.9 && state === 'play' && Math.random() < dt * 3) noise(player.pos, 6.5, false);
  if (state !== 'menu') for (const g of guards) g.update(dt, world);
  for (const g of guards) g.detail?.(g.pos.distanceTo(player.pos) * (1 - player.ads * 0.3));
  fx.update(dt, renderer.domElement.height);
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
  osd();
}

function draw(dt: number) {
  const s = level.sun.shadow;
  if (ticks++ % PRESETS[level_].every === 0) s.needsUpdate = true;
  lens.render(scene, cam, clock, dt);
}

/** Time a few real frames so the first second of play is already smooth. */
function benchmark() {
  const gl = renderer.getContext(), px = new Uint8Array(4), t: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = performance.now();
    draw(0.016);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // waits for the GPU
    t.push(performance.now() - a);
    if (t[t.length - 1] > 400) break;
  }
  return t.sort((a, b) => a - b)[t.length >> 1];
}
/** True when the browser is drawing 3D without the graphics card. */
function software() {
  const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

let lastT = 0;
function loop(t: number) {
  requestAnimationFrame(loop);
  const raw = (t - lastT) / 1000;
  lastT = t;
  const paused = !$('panel').hidden && state === 'play';
  const dt = Math.min(raw, 0.05);
  if (!paused) step(dt);
  draw(dt);
  if (state !== 'play' || paused) return;
  const before = gov.fps, l = gov.frame(raw, level_, mode === 'auto');
  if (l !== level_) { autoLevel = l; setLevel(l); } else if (gov.fps !== before) showFps();
}

async function boot() {
  // embedded textures then load as plain images, which works under stricter page policies than fetch(blob:)
  Reflect.deleteProperty(window, 'createImageBitmap');
  const gltf = new GLTFLoader();
  const [[guard, arms, gun, mag]] = await Promise.all([
    Promise.all(['guard', 'arms', 'carbine', 'mag'].map((n) => gltf.loadAsync(`${BASE}${n}.glb`))),
    level.load(gltf, BASE, 8),
    lods.load(BASE),
  ]);
  models = { guard, arms, gun, mag };
  scene.add(level.group, actors);
  lens = new Lens(renderer, level.sun);
  level.capture(renderer, scene);
  fx = new Fx(level, new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.28, envMap: level.env[0], emissive: 0x2a1a06, emissiveIntensity: 0.25 }));
  fx.onShell = (p) => snd.shell(p);
  scene.add(fx.group);
  reset();
  level.sun.shadow.autoUpdate = false;
  resize();
  addEventListener('resize', resize);
  step(0.001);
  // build every shader and upload every texture now, not at the first shot or when the torch comes on
  scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; for (const t of [m?.map, m?.normalMap, m?.roughnessMap, m?.lightMap]) if (t) renderer.initTexture(t); });
  for (const lit of [true, false]) { player.spot.visible = lit; await renderer.compileAsync(scene, cam); draw(0.016); }
  autoLevel = choose(benchmark());
  try { const o = JSON.parse(localStorage.getItem('voidstrike.bodycam') ?? '{}') as { q?: string; sens?: number }; if (o.q === 'auto' || PRESETS[Number(o.q)]) mode = o.q!; if (o.sens) sens = o.sens; } catch { /* storage can be off */ }
  $<HTMLSelectElement>('q').value = mode;
  $<HTMLInputElement>('sens').value = String(sens);
  setLevel(mode === 'auto' ? autoLevel : Number(mode));
  showFps();
  if (software()) $('txt').textContent = 'Este navegador está a desenhar sem a placa gráfica, por isso o jogo vai ficar lento. Ativa a aceleração por hardware nas definições do navegador e reinicia-o.';
  requestAnimationFrame(loop);
  const go = $<HTMLButtonElement>('go');
  go.disabled = false;
  go.textContent = 'Entrar';
}

function options() {
  mode = $<HTMLSelectElement>('q').value;
  sens = Number($<HTMLInputElement>('sens').value);
  try { localStorage.setItem('voidstrike.bodycam', JSON.stringify({ q: mode, sens })); } catch { /* storage can be off */ }
  gov.reset();
  setLevel(mode === 'auto' ? autoLevel : Number(mode));
}
$('opt').addEventListener('input', options);
$('opt').addEventListener('submit', (e) => e.preventDefault());

const locked = () => document.pointerLockElement === canvas;
let edge = 0;
let drag = false; // fallback where the page is not allowed to capture the mouse
function enter() {
  snd.start();
  if (state !== 'play') { if (state === 'over') reset(); state = 'play'; snd.beep(); say('Três salas e um átrio. Vai com calma.', 3.5); }
  $('panel').hidden = true;
  drag = false;
  Promise.resolve(canvas.requestPointerLock?.()).catch(() => { drag = true; });
}
$('go').addEventListener('click', enter);
document.addEventListener('pointerlockerror', () => { drag = true; });
document.addEventListener('pointerlockchange', () => {
  if (locked() || state !== 'play' || drag) return;
  down.clear();
  keys.fire = keys.ads = false;
  $('ttl').textContent = 'Em pausa';
  $('go').textContent = 'Continuar';
  $('panel').hidden = false;
});
addEventListener('mousemove', (e) => { if ((locked() || drag) && $('panel').hidden) player.look(e.movementX * 0.0019 * sens, e.movementY * 0.0019 * sens);
  // without capture the cursor runs out of room, so the borders keep turning
  const u = (e.clientX / innerWidth) * 2 - 1;
  edge = Math.abs(u) > 0.72 ? Math.sign(u) * (Math.abs(u) - 0.72) * 3.5 : 0;
});
addEventListener('mousedown', (e) => { if (!$('panel').hidden) return; if (e.button === 0) keys.fire = true; if (e.button === 2) keys.ads = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) keys.fire = false; if (e.button === 2) keys.ads = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => { down.clear(); keys.fire = keys.ads = false; });
addEventListener('keydown', (e) => {
  if (!$('panel').hidden) return;
  if (['Space', 'Tab', 'KeyF', 'KeyR'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  down.add(e.code);
  if (e.code === 'KeyC') keys.crouch = !keys.crouch;
  if (e.code === 'KeyP') $('bl').hidden = !$('bl').hidden;
  if (e.code === 'KeyR') player.reload();
  if (e.code === 'KeyF') { player.torch = !player.torch; snd.click(0, 3000, 0.3); }
});
addEventListener('keyup', (e) => down.delete(e.code));

boot().catch((e) => { console.error(e); $('go').textContent = 'Não foi possível carregar'; $('txt').textContent = 'O jogo precisa de WebGL 2. Atualiza o navegador ou ativa a aceleração gráfica e recarrega a página.'; });

if (import.meta.env.DEV) Object.assign(window, { ops: { step, keys, down, cam, get player() { return player; }, get guards() { return guards; }, start() { state = 'play'; $('panel').hidden = true; }, render: (dt = 0.016) => { if (dt > 0.1) level.sun.shadow.needsUpdate = true; draw(dt); }, setLevel, scene, benchmark, get lens() { return lens; }, world, renderer, level, get state() { return state; } } });
