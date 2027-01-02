import { Elevador } from './elevador';
import { Escadas } from './escadas';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';
import './touch.css';
import './bag.css';
import './cinema.css';
import { ARSENAL, SIDEARMS, THROWS, type GunId, type ThrowId, type Weapon } from './arsenal';
import { LOOKS, Lods, Pacer, Stopwatch, dense, plan, rhythm, type Plan } from './detail';
import type { Studio } from './cinema';
import { Film } from './film';
import { Fx } from './fx';
import { NEEDS, SHOTS, MUSIC } from './takes';
import { fingers } from './hands';
import { kit } from './kit';
import { Ghost } from './ghost';
import { Throws } from './grenade';
import { Guard, Squad, type GuardWorld, type Stop } from './guard';
import { Bag, type Tab } from './bag';
import { Beams, Birds, Load, Logs, Tree, Wagon } from './hazard';
import { Chart } from './chart';
import { Drive, type Pedals } from './drive';
import { Hud } from './hud';
import { FAR, Lens, NEAR } from './lens';
import { GHOST, Level, MOVING } from './level';
import * as cloud from './cloud';
import { BADGES, count, score, tier } from './skills';
import { Menu, load, record, store } from './menu';
import { SPARE } from './bandeira';
import { Mission, type Armed, type Result, type Stage } from './mission';
import { CHATTER, CONTROL_LINES, MISSIONS, NIGHTS, type Bark, type MissionDef, type Person, TRADE, short } from './missions';
import { Player, type Gear, type Keys } from './player';
import { Tableware } from './service';
import { Riddle, type Secret } from './riddle';
import { Body } from './rig';
import { POST } from './post';
import { Press } from './press';
import { Sail } from './sea';
import { Serra } from './serra';
import { Fists } from './fight';
import { Crowd, mingle } from './crowd';
import { Hero } from './hero';
import { Panes } from './panes';
import { Trail } from './trail';
import { steady } from './fetching';
import { CROWDS } from './crowds';
import { Street } from './street';
import { STREETS } from './streets';
import { Tunnel } from './tunnel';
import { AGAIN } from './calls';
import { Goggles } from './goggles';
import { Phone, Pocket } from './phone';
import { Twin } from './twin';
import { Ox } from './ox';
import { WORN } from './goods';
import { CERCA, Cerca } from './cerca';
import { Lorry } from './camiao';
import { Life } from './life';
import { Mouse } from './mouse';
import type { Keep } from './story';
import { Loose, bundle, sight } from './sight';
import { Showcase } from './showcase';
import { Signs } from './signs';
import { Sound, type Cut } from './sound';
import { planta } from './planta';
import { Barraca } from './barraca';
import { snap } from './chifre';
import { BEYOND, RICH, actorMaterial, depthOnly, direct3d, forgeMaterial, setAniso, varnished } from './surface';
import { isPistol, pistol } from './pistols';
import { Things } from './things';
import { Awake, Touch, spoken, turn, upright, whole, type Now } from './touch';
import { Watch } from './watch';
import * as nuvem from './nuvem';
import { Ceu } from './ceu';
import { Voo } from './voo';
import { Mexe } from './mexe';
import { Cartazes } from './cartazes';
import { Farol, Grua } from './cenas';

const BASE = import.meta.env.BASE_URL + 'ops/';
steady(BASE);
/** The training floor has no story, only five armed men on their rounds. */
const TRAINERS: Person[] = ([
  [[0, 11.5], [0, 18.2], [0.2, 14]],
  [[-2.2, 6.4], [-5.0, 9.2], [-4.6, 5.4]],
  [[3.6, 8.4], [5.0, 10.2], [2.6, 10.2]],
  [[-1.2, 17.6], [-3.4, 21.2], [0.4, 22]],
  [[3.4, 21.8], [1.0, 18.4], [3.2, 23.2]],
] as [number, number][][]).map((r, i) => ({ id: 't' + i, role: 'guard', model: 'guard', suit: 'guarda', voice: `g${(i % 3) + 1}`, stops: r.map(([x, z]): Stop => ({ x, z })) }));
const TINTS: [number, number][] = [[0xffffff, 0xffffff], [0xb8c4d8, 0x8f959c], [0xe6cfa8, 0xd8d0bd], [0x9a9a9a, 0x707070], [0xc9d8b4, 0xc2c4ae]];
/** Where one trains. While developing, any place can be looked at with ?lugar=name. */
const HALL = (import.meta.env.DEV && new URLSearchParams(location.search).get('lugar')) || 'edificio';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const save = load(), hud = new Hud(), chart = new Chart(hud.root);
const menu = new Menu(save, BASE, { prepare, enter, finale: (m) => void tell(m, () => quit(), 'fim'), story: (m) => void prepare(m).then(() => tell(m, () => menu.open('missao', { mission: m }))), resume, restart, quit, options, arrange: () => { menu.root.hidden = true; touch.arrange(() => { store(save); menu.open('definicoes'); }); }, record: putAside, loose: () => (mission && state === 'play' ? Math.max(0, mission.time - safeAt) : 0) });
THREE.DefaultLoadingManager.onProgress = (_url, got, all) => menu.progress(got, all);
// the last pass covers every pixel, so the canvas itself needs no depth, no smoothing and no see-through
const context = canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false, powerPreference: 'high-performance' });
if (!context) { menu.open('erro', { error: 'O jogo precisa de WebGL 2. Atualiza o navegador ou ativa a aceleração gráfica e recarrega a página.' }); throw new Error('no WebGL 2'); }
bundle(context);
const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: false });
// asking for the compiler's log stalls the first use of every shader
renderer.debug.checkShaderErrors = import.meta.env.DEV;
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(86, 1, NEAR, FAR);
const snd = new Sound();
/** Half of all computers have no memory to spare, and what the graphics take is missing everywhere else. */
// an iPad says that it is a Mac, and with a pencil or a keyboard even that it has a mouse
const pocket = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const memory = pocket ? 4 : (navigator as { deviceMemory?: number }).deviceMemory ?? 8, press = new Press(renderer);
/** A telephone or a tablet that has the memory for it, as far as one can know. */
const strong = pocket && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) > 4 && press.ok;
/** It says itself that it has eight gigabytes: the best picture then, unasked. */
const ample = strong && ((navigator as { deviceMemory?: number }).deviceMemory ?? 0) >= 8;
press.fine = memory > 4 || strong && (Number(save.q) > 2 || ample && !LOOKS[Number(save.q)]) && brave();
/** Fine pictures in the pocket, unless the last game with them ended by itself: then the memory was not enough, and they stay away until the quality is chosen anew. */
function brave() {
  try {
    if (localStorage.getItem('mukixi-fino')) { localStorage.setItem('mukixi-fino', 'nao'); return false; }
    const mark = () => { if (document.visibilityState === 'visible') localStorage.setItem('mukixi-fino', 'aberto'); else localStorage.removeItem('mukixi-fino'); };
    mark(); document.addEventListener('visibilitychange', mark); addEventListener('pagehide', () => localStorage.removeItem('mukixi-fino'));
    return true;
  } catch { return false; }
}
// drawing without a card takes long to pack them, and most checks do not look at that
if (import.meta.env.DEV && location.search.includes('cru')) press.ok = false;
const gltf = new GLTFLoader();
const riddle = new Riddle(hud.root, snd), signs = new Signs(), cams = new Watch();
const keys: Keys = { f: 0, r: 0, lean: 0, run: false, crouch: false, ads: false, fire: false };
const down = new Set<string>(), awake = new Awake();
/** Two thumbs instead of a keyboard and a mouse. */
const touch: Touch = new Touch(hud.root, chart.root, save, {
  press: (code) => press_(code), lift: (code) => lift_(code), fire: (on) => trigger(on), pause: () => pause(),
  aim: (on) => { if (playing()) keys.ads = on ?? !keys.ads; }, swap: () => player.draw(), zoom: () => player.wheel(true, true),
  look: (t, x, y) => { if (playing()) mouse.push(t, (x * guide.slow) / save.sens, (y * guide.slow) / save.sens); },
});
/** Keys that went down since the last step, and those of them that are up again already: a quick tap counts even when pictures come slowly. */
const fresh = new Set<string>(), brief = new Set<string>();

let level: Level, things: Things, solid = 0, place = '';
/** What the folder of a place by night ends with. */
const DARK = '_noite';
let lens: Lens, fx: Fx, player: Player, guards: Guard[] = [], targets: Guard[] = [];
let models: { arms: GLTF; gun: GLTF; mag: GLTF };
let state: 'menu' | 'film' | 'play' | 'over' = 'menu';
/** The story that is being told. */
let film: Film | null = null;
/** Who of the place has to step out of the picture, and for which one. */
const aside = new Map<Guard, boolean>();
const recall = () => { for (const [g, gun] of aside) if (g.gun && !g.hidden) g.gun.visible = gun; aside.clear(); };
let mission: Mission | null = null, def: MissionDef | null = null, result: Result | null = null;
/** The road up to a place, for the missions that begin on one. */
let ride: Drive | null = null;
let tick_ = 0;
const lag: number[] = [];
let time = 0, clock = 0, overT = 0, ambT = 0, lux = 0;
let best: Plan = { look: 1, scale: 1, every: 1, cost: () => 10 }, shown = -1, zone = -1, stale = true;
/** What lies and grows on the ground close by, for looks from "média" up; and the old shed in the forest. */
let mato: import('./mato').Mato | null = null, sowing = false, shed_: Barraca | null = null;
/** It is asked for while a place loads, where nobody has to wait for it. Later on it is made ready behind the picture, and only then shown. */
function sow(): Promise<void> {
  if (mato || sowing || pacer.look < 2 || !level.flora) return Promise.resolve();
  const here = level, where = place.replace(DARK, '');
  sowing = true;
  return (async () => {
    const { Mato, FLOWERS } = await import('./mato'), flowers = (await Promise.all(['arbusto', ...(FLOWERS[where] ?? []).map((q) => q[0])].map((n) => planta(n).catch(() => null)))).filter((p) => !!p);
    if (level !== here || mato) return;
    level.chart(renderer);
    const made = new Mato(renderer, level, where, shed_ ? Barraca.in : undefined, flowers);
    await made.ready(scene, cam, lens.main);
    if (level !== here || mato) { made.dispose(); return; }
    mato = made; level.group.add(mato.group);
  })().catch((e) => console.warn('mato', e)).finally(() => { sowing = false; });
}
const pacer = new Pacer(), lods = new Lods();
lods.first = press.fine ? 0 : 1;
let watch: Stopwatch;
const ware = new Tableware();
const beams = new Beams();
const actors = new THREE.Group(), things_ = new THREE.Group(), yard = new THREE.Group();

const cube = () => Array.from({ length: 6 }, () => new THREE.Vector3());
function material(src: GLTF, probe: THREE.Vector3[], o: { tint?: THREE.Color[]; weave?: boolean; metal?: boolean; lift?: boolean; face?: THREE.Vector4; white?: boolean; hem?: number; coat?: boolean } = {}) {
  const own = src.scene.getObjectByProperty('isMesh', true) as THREE.Mesh, m = (own.material as THREE.MeshStandardMaterial).clone(), { lid, lip } = own.userData as { lid?: number[]; lip?: number[] };
  // gun metal reads the third channel as real metalness, people as a tint mask
  m.metalness = o.metal ? 1 : 0;
  m.envMap = level.env[0];
  return actorMaterial(m, { probe: { value: probe }, tint: o.tint && { value: o.tint }, weave: o.weave ? level.weave : undefined, lift: o.lift, white: o.white, hem: o.hem, coat: o.coat, face: o.face && lid && lip ? { now: { value: o.face }, lid, lip } : undefined });
}
/** Materials outlive a round, so starting again builds nothing the graphics card has to wait for. */
type Kit = { probe: THREE.Vector3[]; skin: THREE.Material; gun: THREE.MeshStandardMaterial; mag: THREE.MeshStandardMaterial; forge: THREE.MeshStandardMaterial; tint: THREE.Color[] };
let hands: Kit, sharp: THREE.Texture[] = [];
/** Everybody the chosen place needs. */
interface Actor { who: Person; src: GLTF; probe: THREE.Vector3[]; face: THREE.Vector4; skin: THREE.Material; tint: THREE.Color[]; gun: { src: GLTF; mat: THREE.MeshStandardMaterial }[] }
let cast: Actor[] = [];
/** The guns only the player has. */
const rack: Partial<Record<GunId, { src: GLTF; mat: THREE.MeshStandardMaterial }>> = {};
let throws: Throws, canister: THREE.Vector3[] = [];
const bag = {} as Record<ThrowId, number>;
let held: ThrowId = 'capsula', wind = -1, letgo = -1, cooked = 0;
/** People and things that belong to one contract, loaded once. */
const cache = new Map<string, Promise<GLTF>>();
/** What the place at hand has asked for; everything else can go once it is open. */
let asked = new Set<string>(), always: Set<string> | null = null, kept = new Set<string>();
const fetchModel = (path: string) => {
  asked.add(path);
  let p = cache.get(path);
  if (!p) cache.set(path, (p = Promise.all([gltf.loadAsync(`${BASE}${path}.glb`), lods.bring(BASE, path).catch(() => undefined)]).then(([g]) => {
    if (/^(people\/|bracos$)/.test(path)) fingers(g.scene);
    // hands are in every picture, and seen from close by
    press.model(g.scene, press.fine ? (/^(bracos|carbine)/.test(path) ? 2048 : 1024) : /^(bracos|carbine|guns)/.test(path) ? 1024 : 512);
    Reflect.deleteProperty(g, 'parser'); // it keeps the whole file
    return g;
  })));
  // what has failed may be asked for again
  p.catch(() => { if (cache.get(path) === p) cache.delete(path); });
  return p;
};
/** Lets go of the models of other places. */
function tidy(keep: Set<string>) {
  for (const [path, p] of [...cache]) {
    if (keep.has(path)) continue;
    cache.delete(path);
    lods.forget(path);
    void p.then((g) => g.scene.traverse((o) => { const m = o as THREE.Mesh, q = m.material as THREE.MeshStandardMaterial | undefined; if (!m.isMesh) return; lods.drop(m.geometry); for (const t of [q?.map, q?.normalMap, q?.roughnessMap, q?.metalnessMap, q?.aoMap]) t?.dispose(); }));
  }
}
type Extra = { root: THREE.Object3D; probe: THREE.Vector3[]; mat: THREE.MeshStandardMaterial };
const props = new Map<string, Extra>();
/** Models that a round moves around: trunks that roll, a crate on a hook. */
/** Things of which there may be several, each with the light of its own place. */
let loose: { o: THREE.Object3D; probe: THREE.Vector3[]; mat: THREE.Material; far?: (d: number) => void }[] = [];
/** All single things of the round, so that none is drawn behind one's back. */
const singles = new Loose();
let life: Life | null = null;
/** The helicopter, while there is one; and a curtain for what is not shown, such as a ride in a lift. */
let lift: Elevador | null = null, stairs_: Escadas | null = null;
let voo: Voo | null = null, veiled = 0;
const shade = document.createElement('div');
shade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:4;display:none;align-items:center;justify-content:center;color:#f2e3b3;font:600 clamp(15px,2.2vmin,22px)/1.4 inherit;letter-spacing:.04em';
document.body.append(shade);
const curtain = (k: number, text = '') => { shade.style.display = k > 0.001 ? 'flex' : 'none'; shade.style.opacity = String(Math.min(1, k)); if (shade.textContent !== text) shade.textContent = text; };
let hidden_: { t: number; run: (() => void) | null; text: string } | null = null;
let ceu: Ceu | null = null, mexe: Mexe | null = null, cartazes: Cartazes | null = null;
let crowd: Crowd | null = null;
let street: Street | null = null;
let tunnel: Tunnel | null = null;
/** When somebody last shouted in the street. */
let cried = -9;
const twin = new Twin();
let dressing = '';
/** Over his shoulder, or through his eyes. */
function over(on = !twin.on) { twin.on = save.third = on; store(save); lens.cut(); if (state === 'play') hud.say('', on ? 'Vês-te por trás. Y volta aos teus olhos.' : 'Vês pelos teus olhos. Y volta a mostrar-te por trás.', 2.6); }
/** Is there anything to wear here that brings a herdsman's stick and his hat? */
const sticks = (d: MissionDef | null) => !!d && Object.values(d.suits).some((s) => s.staff);
/** Something to hold, in the light of whoever holds it. */
const tool = (n: string, probe: THREE.Vector3[]) => { const src = heavy.get(n)!.src; return dress(src.scene.clone(), material(src, probe, { metal: true })); };
/** The body behind which the camera goes wears what he wears. */
function outfit() {
  const n = (def && mission && WORN[`${def.id}.${mission.suit}`]) || 'palanca';
  if (!twin.on || twin.worn === n || dressing === n) return;
  dressing = n;
  const [who, white] = n.split(':');
  void fetchModel('people/' + who).then((g) => { if (dressing !== n) return; dressing = ''; const man = dress(clone(g.scene), material(g, twin.probe, { white: !!white, hem: 1.52 })); twin.dress(n, man, lods.attach(man, who, [2.6, 6, 12]), kit('telemovel', twin.probe), sticks(def) ? tool('cajado', twin.probe) : undefined); }, () => { dressing = ''; });
}
/** At a wheel or a tiller. */
const aboard = () => ride?.state === 'in' || !!mission?.local?.moving && !!player?.seat;
const pedals = (): Pedals => { const a = (x: string, y: string) => (down.has(x) ? 1 : 0) - (down.has(y) ? 1 : 0); return riddle.open ? { gas: 0, wheel: 0, hand: false, horn: false } : { gas: a('KeyW', 'KeyS'), wheel: a('KeyA', 'KeyD') || -touch.x, hand: down.has('Space'), horn: down.has('KeyH') }; };
/** The passers-by of a mission, made out of its own townsfolk. A small computer gets two thirds of them. */
const sources = new Map<string, GLTF>(), mixed = (map: string) => (memory <= 4 ? [] : CROWDS[map]?.mix ?? []);
function gather(d: MissionDef) {
  crowd?.dispose();
  crowd = null;
  const c = CROWDS[d.map];
  if (!c) return;
  const names = mingle([...new Set(d.people.filter((p) => p.role === 'civil').map((p) => p.model))].filter((n) => !/avo|menino|candengue|tomas/.test(n) && (!c.models || c.models.includes(n))), mixed(d.map)), src = names.map((n) => ({ gltf: cast.find((a) => a.who.model === n)?.src ?? sources.get(n)!, lists: lods.of(n) }));
  const shy = [...d.people.flatMap((p) => p.stops), ...d.uses.map((u) => ({ x: u.at[0], z: u.at[1] })), ...d.exits.map((u) => ({ x: u.at[0], z: u.at[1] })), { x: d.start[0], z: d.start[1] }];
  crowd = new Crowd(c, src, level, shy, memory <= 4 ? 0.65 : 1, Street.need(street?.def, 12));
  crowd.shops = (d.places ?? []).filter((q) => q.icon === 'loja' || q.icon === 'bar').map((q) => q.at);
  if (street) { street.fill(crowd); for (const o of [...(life?.taxis ?? []), ...(ride?.taxis ?? [])]) street.hand(o); }
  yard.add(crowd.group);
}
let fists: Fists, ghost: Ghost | null = null, lamp: THREE.LightShadow['map'] = null;
/** Large things that are swapped for lighter ones when far away. */
const moved_: { o: THREE.Object3D; far: (d: number) => void }[] = [];
let heavy = new Map<string, { src: GLTF; probe: THREE.Vector3[]; mat: THREE.MeshStandardMaterial; one?: THREE.Object3D }>();
const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x050505 }));

const shadeMat = new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide });
/** People and stiff things need different programs for their shadows. With one material for both, the renderer would look up its program again for every one of them. */
const softDepth = new THREE.MeshDepthMaterial();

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
/** What somebody drinks, what he reads and what he talks into: the things his day needs, and no others. */
function equip(g: Guard, who: Person, probe: THREE.Vector3[], n: number) {
  const acts = new Set(who.stops.flatMap((s) => [s.act, s.also])), tags = who.stops.map((s) => s.tag), k = g.body.kit;
  const guest = def?.jobs?.some((j) => j.kind === 'serve' && who.stops[0].act === 'sit' && j.seats.some((q) => Math.hypot(q.at[0] - who.stops[0].x, q.at[1] - who.stops[0].z) < 1.3));
  if (acts.has('drink') || guest) k.drink = tags.includes('cafe') || tags.includes('vinho') ? kit('chavena', probe) : tags.includes('copo') ? kit('copo', probe, '#c3e6ea') : n % 3 === 0 ? kit('garrafa', probe, n % 2 ? '#1c4a22' : '#5a2a0c') : kit('copo', probe, n % 3 === 1 ? '#d07f0a' : '#d9400f');
  if (acts.has('phone')) k.phone = kit('telemovel', probe);
  if (acts.has('read')) k.read = kit(who.role === 'civil' && who.suit !== 'escritorio' ? 'prancheta' : 'folha', probe);
  for (const o of Object.values(k)) g.rig.root.add(o);
  if (who.mala) { g.load = kit('mala', probe); g.load.visible = true; g.side = who.mala === 'L' ? 'L' : 'R'; g.rig.root.add(g.load); }
}
/** Only the shadow maps see this copy, made of the lightest mesh. */
function caster(o: THREE.Object3D, layer = MOVING) {
  const m = o.getObjectByProperty('isMesh', true) as THREE.SkinnedMesh, g = lods.least(o);
  const c = m.isSkinnedMesh ? new THREE.SkinnedMesh(g, shadeMat) : new THREE.Mesh(g, shadeMat);
  if (m.isSkinnedMesh) (c as unknown as THREE.SkinnedMesh).bind(m.skeleton, m.bindMatrix);
  c.castShadow = true;
  c.frustumCulled = false;
  c.layers.set(layer);
  if (m.isSkinnedMesh) c.customDepthMaterial = softDepth;
  m.parent!.add(c);
}

/** Seconds for which he still counts as being among the leaves. */
let nested = 0, fence: Cerca | null = null;
/** Everybody in the warm colours of the goggles. */
const goggles = new Goggles((g) => { let b: THREE.SkinnedMesh | null = null; g.rig.root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!b && m.isSkinnedMesh && m.customDepthMaterial) b = m; }); return b; });
/** Is this round played at night? Chosen in the menu, where the place has both, or with `?noite` in the address. */
let night = false;
if (new URLSearchParams(location.search).has('noite')) save.dark = true;
/** Everybody takes their place for a new round. */
function reset() {
  heard = [];
  hero.reset();
  phone.drop(); ringer.quiet(); goggles.clear();
  panes?.reset();
  trail_?.hide();
  actors.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
  actors.clear();
  yard.clear();
  life = null;
  ceu?.dispose(); ceu = null;
  voo?.dispose(); voo = null; lift?.dispose(); lift = null; stairs_?.dispose(); stairs_ = null; hidden_ = null; veiled = 0; curtain(0);
  crowd?.dispose();
  crowd = null;
  snd.passing(null, 0, false);
  if (ride) { snd.engine('stop'); snd.music(level.data.music ?? null); lens.shade(0); ride.dispose(); ride = null; }
  for (const l of loose) l.mat.dispose();
  loose = [];
  singles.clear();
  signs.clear();
  cams.set([], () => new THREE.Object3D());
  riddle.close();
  satchel.forget();
  mission?.local?.dispose?.();
  fence?.dispose(); fence = null;
  mexe?.dispose(); mexe = null;
  cartazes?.dispose(); cartazes = null;
  mission = null;
  result = null;
  fx.clear();
  ware.clear();
  level.flora?.replant();
  level.strip(solid);
  things.reset();
  const diff = menu.level, by = new Map<string, Guard>();
  guards = cast.filter((a) => (!a.who.hard || diff.more) && !(def && SPARE[def.id]?.includes(a.who.id))).map((a, i) => {
    const { who } = a, gun = a.gun.length ? new THREE.Group() : null, man = dress(clone(a.src.scene), a.skin);
    if (!def) a.tint.forEach((c, j) => c.set(TINTS[i][j]));
    const parts = a.gun.map((g) => dress(g.src.scene.clone(), g.mat));
    for (const p of parts) p.traverse((o) => { o.frustumCulled = true; });
    if (gun) gun.add(...parts);
    const g = new Guard(man, gun, who.role, who.stops, actors, { id: who.id, gun: who.gun === 'pistola' ? 'pistol' : 'rifle', size: who.size, range: who.range, suit: who.suit, name: who.name });
    const set = [lods.attach(man, who.model), ...parts.map((p, k) => lods.attach(p, k ? 'mag' : who.gun === 'ak' ? 'ak' : who.gun ? 'pistol' : 'carbine'))];
    g.detail = (d) => { for (const f of set) f(d); };
    g.probe = a.probe;
    g.face = a.face.set(0, 0, 0, 0);
    g.voice = who.voice;
    equip(g, who, a.probe, i);
    if (who.safe) g.safe = who.safe;
    if (def) g.exit = def.flee;
    g.depth = who.y ?? null;
    if (level.data.torre && (who.y === 0 || level.inTower(who.stops[0].x, who.stops[0].z))) g.home = level.floorOf(who.y ?? 0);
    caster(man);
    if (parts[0] && who.gun !== 'pistola') caster(parts[0]);
    by.set(who.id, g);
    return g;
  });
  for (const a of cast) if (a.who.ward && by.has(a.who.id)) by.get(a.who.id)!.ward = by.get(a.who.ward) ?? null;
  // whoever the contract is about comes first
  targets = guards.filter((g) => g.role === 'target');
  world.people = guards;
  const arms = dress(clone(models.arms.scene), hands.skin), gun = dress(models.gun.scene.clone(), hands.gun), main = new THREE.Group(), clip = dress(models.mag.scene.clone(), hands.mag);
  main.add(gun, clip);
  const gear: Partial<Record<GunId, Gear>> = { carbine: { root: main, mag: clip } };
  for (const k of SIDEARMS) if (isPistol(k)) { const moving = pistol(k, hands.forge); gear[k] = { root: moving.root, mag: moving.mag, moving }; }
  for (const k in rack) { if (isPistol(k)) continue; const g = rack[k as GunId]!, root = new THREE.Group(); root.add(dress(g.src.scene.clone(), g.mat)); gear[k as GunId] = { root, mag: null }; }
  if (player) scene.remove(player.beacon);
  player = new Player(arms, gear, level, snd);
  scene.add(player.beacon);
  player.probe = hands.probe;
  fists = new Fists(player, snd, () => guards, world);
  fists.onMiss = () => { elbow(); };
  fists.onPunch = (at) => { noise(at, 7, false); mission?.violence(); };
  player.onFire = playerFire;
  // his head, his hands and what lies around come first; the gun stays hidden until he asks for it
  player.outfit([...SIDEARMS], 1);
  player.onDump = (n) => { const q = player.gunQ.clone(); for (let i = 0; i < n; i++) fx.shell(player.gun.localToWorld(new THREE.Vector3(0.03 + Math.random() * 0.02, 0.0, -0.004)), new THREE.Vector3(0.25 + Math.random() * 0.5, -0.4, -0.35 - Math.random() * 0.4).applyQuaternion(q), q); };
  player.away = true;
  player.regen = diff.regen;
  taste();
  world.acuity = def ? diff.acuity : 1;
  world.skill = diff.skill;
  world.squad.reset();
  throws.clear();
  clear_();
  for (const t of THROWS) bag[t.id] = t.id === 'capsula' || t.id === 'fumo' ? t.count : 0;
  held = 'capsula';
  wind = letgo = -1;
  lens.blind = lens.shock = lens.scope = 0;
  sleeve(def ? def.suits[def.own].sleeve : [1, 1, 1]);
  // what is held is drawn twice in every picture, so its finest version is only for the finest pictures
  { const held_ = [lods.attach(arms, 'bracos', [1]), lods.attach(gun, 'carbine', [1]), lods.attach(clip, 'mag', [1])]; for (const [k, n] of [['shotgun', 'shotgun'], ['marksman', 'marksman'], ['ak', 'ak']]) if (gear[k as GunId]) held_.push(lods.attach(gear[k as GunId]!.root, n, [1])); grip = (fine) => { for (const f of held_) f(fine ? 0 : 2); }; grip(pacer.look > 2); }
  caster(gun);
  // the torch keeps its shadow map from round to round
  if (lamp) { player.spot.shadow.map = lamp; player.spot.shadow.mapSize.set(lamp.width, lamp.height); } else { depthOnly(renderer, player.spot.shadow, 1024, 1024); lamp = player.spot.shadow.map; }
  player.phone = kit('telemovel', player.probe);
  actors.add(player.gun, player.rig.root, twin.root, player.phone);
  if (sticks(def)) { player.staff = tool('cajado', player.probe); player.hat = tool('chapeu', player.probe); player.staff.visible = player.hat.visible = false; actors.add(player.staff, player.hat); }
  { const a = cast.find((q) => q.who.role === 'guard') ?? cast[0], man = clone(a.src.scene), skins: THREE.Object3D[] = []; lods.attach(man, a.who.model); man.traverse((o) => { if ((o as THREE.Mesh).isMesh) skins.push(o); }); caster(man, GHOST); for (const o of skins) o.visible = false; ghost = new Ghost(man); actors.add(ghost.root); }
  // hands and gun hide a good part of the room, so paint them first
  for (const o of [player.gun, player.rig.root]) o.traverse((c) => { c.renderOrder = -5; });
  if (def) [player.pos.x, player.pos.z, player.yaw] = def.start;
  level.climbed(player.pos.setY(-9));
  player.pos.y = level.ground(player.pos.x, player.pos.z);
  if (def?.quiet) player.away = true;
  player.swims = !!def?.swim;
  if (!level.powered) { level.power(true); snd.ambient({ power: true }); }
  level.pits = [];
  things_.visible = !!def;
  for (const [n, p] of props) p.root.visible = !!def && (n === 'cup' || def.items.some((i) => i.id === n));
  cable.visible = false;
  keys.crouch = false;
  time = 0;
  zone = -1;
  lens.dead = lens.damage = 0;
  lens.cut();
  hud.hush();
  hud.marks([], cam);
  hud.badge(null);
  hud.tip('');
}
/** The colour of the sleeves while they are dry; wet cloth is darker. */
const cloth = new THREE.Color(1, 1, 1);
function sleeve(c: [number, number, number]) { hands.tint[0].copy(cloth.setRGB(...c)); }
/** Hands the settings of the mouse to the player. */
function taste() { twin.on = !!save.third; mouse.soft = save.soft; if (player) player.taste = { sens: save.sens, aim: save.aim, invert: save.invert, fov: save.fov }; }
/** Light of the room on things that lie around. */
function lightThings() {
  if (throws.live.length) level.probe(throws.live[0].p.clone().setY(throws.live[0].p.y + 0.5), canister);
  for (const [n, h] of heavy) if (h.one) {
    level.probe(h.one.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1, 0)), h.probe);
    // a roof keeps out half of the sky
    if (n === 'cabine' || n === 'volante') for (const v of h.probe) v.multiplyScalar(0.5);
  }
  for (const p of props.values()) if (p.root.visible) level.probe(p.root.position.clone().setY(p.root.position.y + 0.3), p.probe);
  for (const l of loose) { const at = l.o.getWorldPosition(spot_); l.far?.(at.distanceTo(cam.position)); level.probe(at.setY(at.y + 0.6), l.probe); }
  for (const l of moved_) l.far(l.o.position.distanceTo(cam.position));
  life?.shine(lightAt);
  signs.light(level, lightAt);
  if (ride) { const g = ride.at(def!.ride!.gate); ride.shine(lightAt(new THREE.Vector3(g.x, g.y + 1.2, g.z))); }
}

const amb = (p: THREE.Vector3[]) => new THREE.Color((p[2].x + p[0].x + p[1].x) / 9.4, (p[2].y + p[0].y + p[1].y) / 9.4, (p[2].z + p[0].z + p[1].z) / 9.4);

/** Who still has to make up his mind about what he heard. Each looks for a way through the whole place, so they do it a few at a time, nearest first. */
let heard: { g: Guard; p: THREE.Vector3; loud: boolean }[] = [];
const listen = (n: number) => { for (const q of heard.splice(0, n)) if (q.g.alive) q.g.hear(q.p, q.loud, world); };
function noise(p: THREE.Vector3, r: number, loud: boolean) {
  if (r <= 0) return;
  if (loud && r > 20) crowd?.scare();
  if (def?.rain) r *= 0.65;
  // engines and music cover small sounds
  r *= 1 - 0.75 * snd.mask(p) * (r > 25 ? 0.5 : 1);
  const near: { g: Guard; d: number }[] = [];
  for (const g of guards) {
    const d = g.pos.distanceTo(p);
    const walls = level.clear(g.pos.clone().setY(g.pos.y + 1.5), p.clone().setY(level.ground(p.x, p.z) + 1.5)) ? 1 : 0.6;
    if (d < r * walls) near.push({ g, d });
  }
  near.sort((a, b) => a.d - b.d);
  near.forEach(({ g }, i) => { if (i < 2) g.hear(p, loud, world); else if (heard.length < 80) heard.push({ g, p: p.clone(), loud }); });
}

const facing = (g: Guard, p: THREE.Vector3) => { const a = Math.atan2(p.x - g.pos.x, p.z - g.pos.z) - g.yaw; return Math.cos(a) > 0.3 || g.pos.distanceTo(p) < 2; };
/** Seconds for which the barrel still smokes after a shot. */
let barrel = 0;
function smoulder(dt: number) {
  const was = barrel;
  if ((barrel -= dt) <= 0 || player.away || player.scoped || Math.floor(was / 0.07) === Math.floor(barrel / 0.07)) return;
  fx.puff(player.gun.localToWorld(player.weapon.muzzle.clone()), new THREE.Vector3((Math.random() - 0.5) * 0.06, 0.16 + Math.random() * 0.10, (Math.random() - 0.5) * 0.06), 0.9, 0.006, 0.055, amb(player.probe).multiplyScalar(0.75), 0.17 * Math.min(1, barrel), -0.1);
}
function playerFire(w: Weapon, m: THREE.Vector3, dirs: THREE.Vector3[]) {
  mission?.shot();
  snd.gun(w.id);
  const a = amb(player.probe), loud = w.flash > 30;
  fx.flash(m, cam.position, loud ? 0.38 : 0.20, w.flash);
  barrel = 1.3;
  fx.smoke(m, dirs[0], a, loud ? 3 : 1);
  const gq = player.gunQ.clone(), eject = () => fx.shell(player.gun.localToWorld(w.port.clone()), new THREE.Vector3(-1.9 - Math.random() * 0.6, 1.4 + Math.random() * 0.5, -0.3).applyQuaternion(gq), gq);
  if (w.single) setTimeout(eject, 430); else if (!w.drum) eject();
  // a muzzle poking through cover must not shoot past it
  const eyeTo = m.clone().sub(player.eye), l = eyeTo.length();
  const o = level.raycast(player.eye, eyeTo.divideScalar(l), l) ? player.eye.clone() : m.clone();
  const FAR = w.scope ? 260 : 90, struck = new Map<Guard, { dmg: number; p: THREE.Vector3; d: THREE.Vector3; head: boolean }>();
  let heard = 0, headed = false, last: THREE.Vector3 | null = null;
  for (const d of dirs) {
    const wall = level.raycast(o, d, FAR);
    panes?.pierce(o, o.clone().addScaledVector(d, wall?.t ?? FAR));
    const lens_ = cams.shot(o, d, wall?.t ?? FAR);
    if (lens_) { fx.impact(lens_.root.position, new THREE.Vector3(0, 1, 0), 'metal', a, 1); snd.impact(lens_.root.position, true); }
    let max = wall?.t ?? FAR, hit: { g: Guard; t: number; part: string } | null = null;
    for (const g of guards) { if (g.hidden || !g.alive) continue; const h = g.trace(o, d, max); if (h) { max = h.t; hit = { g, ...h }; } }
    const p = o.clone().addScaledVector(d, max);
    // those who only live and work there get a fright, and no more
    if (hit && hit.g.role === 'civil') { snd.flesh(p); hit.g.fright(player.eye.clone(), world); }
    else if (hit) {
      const dmg = hit.part === 'head' ? w.head : hit.part === 'body' ? w.body : w.limb, k = struck.get(hit.g);
      if (hit.part === 'head') headed = true;
      if (!k) { snd.flesh(p); struck.set(hit.g, { dmg, p, d, head: hit.part === 'head' }); fx.impact(p, d.clone().negate(), 'fabric', a, 0.5, false); } else k.dmg += dmg;
    } else if (wall) {
      fx.impact(p, wall.n, wall.mat, a, w.pellets > 1 ? 0.55 : w.body > 60 ? 1.7 : 1);
      if (heard++ < 3) snd.impact(p, wall.mat === 'metal');
      last = p;
    }
  }
  if (struck.size) mission?.struck(headed);
  // whoever suspects nothing does not see it coming: one dart is enough, wherever it goes in, and he has no time to call anybody
  if (w.dart) for (const [g, k] of struck) if (g.calm) k.dmg = Math.max(k.dmg, 1000);
  for (const [g, k] of struck) if (g.hurt(k.dmg, player.eye, k.p, k.d, world, w.dart?.push ?? (w.body > 60 || w.pellets > 1 ? 7.5 : 4.2), !!w.dart?.slow && !k.head)) {
    // whoever sees a colleague drop does not need to wonder
    for (const o of guards) if (o !== g && o.alive && !o.hidden && o.pos.distanceTo(g.pos) < 40 && level.clear(o.head, k.p) && facing(o, k.p) && (level.flora?.veil(o.head, k.p) ?? 1) > 0.35) {
      // a dart makes no noise: who has not seen where it came from only sees a man lie down, and goes to look
      if (w.dart && mission && !o.sees) mission.found(o, g); else o.alert(world, 0.6);
    }
  }
  noise(player.pos, w.noise, true);
  // from a gun that nobody hears, not even the dart that misses is heard
  if (last && !struck.size && w.noise > 0) noise(last, w.pellets > 1 ? 12 : 5, false);
}

/** A charge meant for rock: louder and dirtier than anything that is thrown by hand. */
function charge(p: THREE.Vector3) {
  const d = p.distanceTo(player.eye), light = lightAt(p), floor = level.ground(p.x, p.z);
  crash = true; panes?.blast(p, 16); crash = false;
  snd.blast(p, d * 0.45);
  for (const [x, y, z] of [[0, 0.2, 0], [0.9, 0.7, -0.6], [-0.7, 1.1, 0.8]]) fx.blast(p.clone().add(new THREE.Vector3(x, y, z)), light, floor);
  throws.clouds.push({ p: p.clone().setY(floor + 1.3), r: 0.6, t: 0 });
  player.rock(Math.max(0.2, 1 - d / 50));
  if (state === 'play' && d < 10) player.hurt(190 * Math.pow(1 - d / 10, 1.1));
  for (const g of guards) if (g.alive && !g.hidden && g.role !== 'civil' && g.mood !== 'held' && g.chest.distanceTo(p) < 5.5) g.hurt(260, p, g.chest, g.chest.clone().sub(p).setY(0.9).normalize(), world, 9);
}

/** Something thrown goes off. */
function burst(kind: ThrowId, p: THREE.Vector3, by: Guard | null) {
  const d = p.distanceTo(player.eye), open = level.clear(p.clone().setY(p.y + 0.2), player.eye), light = lightAt(p);
  if (kind === 'fragmentacao') {
    snd.blast(p, d);
    crash = true; panes?.blast(p, 9); crash = false;
    fx.blast(p, light, level.ground(p.x, p.z));
    player.rock(Math.max(0, 1 - d / 18));
    if (open && d < 7.5 && state === 'play') player.hurt(175 * Math.pow(1 - d / 7.5, 1.25) * (by ? menu.level.damage : 1));
    for (const g of guards) {
      if (!g.alive || g.hidden) continue;
      const c = g.chest, l = c.distanceTo(p);
      if (l < 6.8 && level.clear(p.clone().setY(p.y + 0.2), c)) g.hurt(230 * Math.pow(1 - l / 6.8, 1.15), by ? g.pos : player.eye, c, c.clone().sub(p).setY(0.9).normalize(), world, 9);
    }
    noise(p, 60, true);
    mission?.boom(p);
  } else if (kind === 'atordoar') {
    snd.bang(p);
    fx.light.position.copy(p).setY(p.y + 0.5);
    fx.light.intensity = 900;
    if (open && d < 13) {
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).dot(p.clone().sub(player.eye).normalize());
      lens.blind = Math.max(lens.blind, Math.min(1, (1 - d / 14) * (f > 0.35 ? 1.5 : 0.45)));
      snd.ring(1 - d / 14);
      player.rock(0.35 * (1 - d / 13));
    }
    for (const g of guards) if (g.alive && !g.hidden && g.head.distanceTo(p) < 10 && level.clear(p.clone().setY(p.y + 0.3), g.head)) g.daze(6 * (1 - g.head.distanceTo(p) / 14), world);
    noise(p, 26, true);
  } else {
    const g = guards.find((x) => x.alive && x.mood === 'combat' && x.pos.distanceTo(p) < 14);
    if (g) bark(g, 'smoke');
    noise(p, 9, false);
  }
}
const box = cube();
function lightAt(p: THREE.Vector3) { level.probe(p, box); return amb(box); }

const world: GuardWorld = {
  get level() { return level; }, eye: new THREE.Vector3(), alive: true, bare: false, visible: 0.5, acuity: 1, gloom: 1, rush: 0, people: [], skill: menu.level.skill, squad: new Squad(),
  murmur: () => snd.murmur(),
  hazy: (a, b) => throws.blocks(a, b),
  grave: (g) => (mission ? mission.grave(g) : true),
  veil: (a, b) => level.flora?.veil(a, b) ?? 1,
  leafy: false,
  pass: (a, b) => things.pass(a, b),
  tell: (_who, to, at) => mission?.tell(to, at),
  report: (g, at) => mission?.report(g, at),
  danger: (p) => throws.live.find((l) => l.kind === 'fragmentacao' && l.p.distanceTo(p) < 5.5 && level.clear(p.clone().setY(p.y + 1), l.p.clone().setY(l.p.y + 0.3)))?.p ?? null,
  lob(g, to) {
    const from = g.head.add(new THREE.Vector3(Math.sin(g.yaw) * 0.4, 0.15, Math.cos(g.yaw) * 0.4)), v = to.clone().setY(level.ground(to.x, to.z) + 0.1).sub(from), t = Math.max(0.75, Math.min(1.5, Math.hypot(v.x, v.z) / 9));
    throws.throw('fragmentacao', from, new THREE.Vector3(v.x / t, (v.y + 4.9 * t * t) / t, v.z / t), g);
  },
  cover: (g, d) => (mission ? mission.cover(g, d) : 1),
  found: (g, b) => mission?.found(g, b),
  arrive: (g, s) => mission?.arrive(g, s),
  fell(g, fate) {
    if (mission) mission.fell(g, fate); else { const b = g.pos.clone(); setTimeout(() => snd.thud(b), 480); }
  },
  shoot(g, o, d) {
    const wall = level.raycast(o, d, 60);
    const to = player.eye.clone().setY(player.eye.y - 0.22).sub(o), t = to.dot(d);
    const miss = o.clone().addScaledVector(d, t).distanceTo(player.eye.clone().setY(player.eye.y - 0.22));
    snd.shot(o, !level.clear(o, player.eye));
    fx.flash(o, cam.position, 0.46, 110);
    fx.smoke(o, d, amb(g.probe));
    fx.shell(o.clone().addScaledVector(d, -0.42), new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(1.6 + Math.random()).setY(1.5 + Math.random() * 0.6), cam.quaternion.clone());
    const end = o.clone().addScaledVector(d, Math.min(wall?.t ?? 60, 60));
    if (Math.random() < 0.4) fx.tracer(o, end);
    panes?.pierce(o, end);
    if (t > 0 && miss < 0.24 && t < (wall?.t ?? 60)) player.hurt((g.small ? 13 + Math.random() * 7 : 17 + Math.random() * 9) * menu.level.damage);
    else {
      if (t > 0 && miss < 1.2) { snd.crack(player.eye); player.rock(0.06); }
      if (wall) { fx.impact(end, wall.n, wall.mat, amb(player.probe)); snd.impact(end, wall.mat === 'metal'); }
    }
    for (const o2 of guards) if (o2 !== g && o2.mood !== 'combat' && o2.pos.distanceTo(g.pos) < 16) o2.hear(player.pos.clone(), true, world);
  },
  step(p) { snd.step(p); },
  blow(g, dmg) { const left = fists.take(dmg * menu.level.damage, g.pos); player.hurt(left, left > 6); },
  call(g, kind) {
    if (mission) mission.call(g, kind); else bark(g, kind, kind === 'contact');
    if (kind === 'contact') for (const o of guards) if (o !== g && o.pos.distanceTo(g.pos) < 11) o.hear(player.pos.clone(), true, world);
  },
};

/** The player says something himself: it is heard close by, and stands above the subtitles. Returns how long it takes. */
function utter(text: string, aside = false) {
  const [len, words] = snd.line(['palanca'], text, { radio: true, aside }), s = len || Math.min(2.6, 0.7 + words.length * 0.036);
  hud.me(words, s + 0.5);
  return s;
}
let thrown = 0;
/** The way to the next task, drawn on the ground. */
let trail_: Trail | null = null, strode = 0, facing_ = false;
/** Windows with glass in them. */
let panes: Panes | null = null, crash = false, ahead = { glass: false, over: false }, aheadT = 0;
/** Glass breaks, and everybody near hears it. */
function shattered(p: { mid: THREE.Vector3 }) {
  snd.pane(p.mid);
  if (state !== 'play') return;
  // a noise worth a look, but nobody takes it for a shot
  noise(p.mid, crash ? 19 : 11, false);
  hero.cry('glass', hud.speaking || riddle.open);
}
/** The elbow, wrapped in a sleeve. */
function elbow() {
  const p = panes?.before(player.pos, player.yaw);
  if (!p) return false;
  crash = false;
  const f = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
  player.grab(p.mid.clone().setY(player.eye.y - 0.15));
  panes!.smash(p, player.eye.clone().addScaledVector(f, 0.6).setY(player.eye.y - 0.2), f, 1.4);
  return true;
}
/** Space: over it, through it, or just up. */
function leap() {
  if (!player || riddle.open || mission?.story.talking) return;
  const to = player.ledge(), way = player.leap();
  if (way !== 'over' || !to || !panes) return;
  const a = player.pos.clone().setY(player.pos.y + to.top + 0.5), h = panes.cross(a, to.to.clone().setY(a.y));
  if (!h) return;
  // through the closed window: loud, and not without a scratch
  crash = true;
  panes.smash(h.p, h.at, to.to.clone().sub(player.pos).setY(0).normalize(), 3.2);
  crash = false;
  player.hurt(6);
}
const hero = new Hero((t) => utter(t, hud.speaking || snd.speaking));
/** A guard says one of the usual lines: heard in the room when close, picked up from their radio when far. */
/** What is said to the player is always heard. What they tell each other only when it matters: close by from them, further away over their radio. */
const TO_PLAYER = new Set<Bark>(['who', 'leave', 'last', 'gone']), WORTH_READING = new Set<Bark>(['roll', 'door', 'body', 'dead', 'sack', 'power', 'frag']);
let lastBark = '', lastAt = -99;
function bark(g: Guard, kind: Bark, now = false) {
  const list = CHATTER[kind], t = list[Math.floor(Math.random() * list.length)], d = g.pos.distanceTo(player.pos), heard = TO_PLAYER.has(kind);
  if (d > 60 || !(heard || WORTH_READING.has(kind)) || (!heard && kind === lastBark && clock - lastAt < 10)) return;
  lastBark = kind;
  lastAt = clock;
  if (now || !hud.speaking) hud.say(d < 14 ? (g.name ? short(g.name) : TRADE[g.suit] ?? 'Segurança') : 'Rádio deles', t, undefined, now, () => (heard || d < 14 ? snd.line([g.name, g.voice], t, { p: g.head, from: () => g.head, wall: !level.clear(player.eye, g.head) }) : snd.line([g.name, g.voice], t, { radio: true, gain: 0.7 })));
}

function finish(r: Result) {
  idle();
  state = 'over';
  overT = 0;
  result = r;
  if (r.won && def) { snd.feat(2); hud.feat('Missão concluída', def.title, '', 2); }
  const st = mission?.stats, tally = save.tally;
  if (st) { tally.seen += st.seen; tally.shots += st.shots; }
  if (!r.won || !def) {
    // whoever takes up a kept game after this goes back in time
    if (mission) trail(mission.trail, mission.steps, true);
    store(save);
    return;
  }
  tally.wins++;
  save.slots = save.slots.filter((q) => !(q.auto && q.keep.id === def!.id));
  const b = save.best[def.id];
  if (!b || r.stars > b.stars || (r.stars === b.stars && r.time < b.time)) save.best[def.id] = { stars: r.stars, time: r.time, ending: r.ending ?? b?.ending };
  // what it is worth here, and then what the ranking makes of it
  const f = mission!.facts(r), lvl = mission!.level.n + 1, was = save.counts;
  r.score = score(f, lvl);
  save.counts = count(was, f, r.score, def.id, lvl);
  r.badges = BADGES.flatMap((g) => { const t = tier(save.counts, g); return t > tier(was, g) ? [{ id: g.id, tier: t }] : []; });
  r.sent = mission!.run ? cloud.finish(mission!.run, f) : null;
  r.sent?.catch(() => undefined);
  store(save);
}
const lost = (): Result => ride?.state === 'in' && !(mission && mission.hot > 0) ? { won: false, title: 'Despiste na serra', stars: 0, rank: 'Falhaste', checks: [], time, text: ['O jipe ficou atravessado na estrada, com os faróis acesos e o rádio a tocar uma kizomba.', 'Trava antes das curvas, encosta-te à direita, e buzina quando houver bois no caminho.'] } : ({ won: false, title: 'Foste de vela', stars: 0, rank: 'Falhaste', checks: [], time, text: [def ? 'A câmara ficou a gravar o teto mais onze minutos, até a bateria morrer.' : `Ficaram ${guards.filter((g) => g.alive).length} de ${guards.length} guardas de pé.`, 'Vai devagar, agachado, e de lanterna apagada. Quem topa primeiro, ganha.'] });

/** Fits the picture to the window; `mp` million scene pixels, or as many as the look asks for. */
function resize(mp = 0) {
  const w = innerWidth, h = innerHeight, q = LOOKS[pacer.look];
  RICH.value = pacer.look > 1 ? 1 : 0;
  lens.mirror = pacer.look < 1 ? 0 : pacer.look < 2 ? 7 : 14;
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
let grip = (_fine: boolean) => { /* nobody holds anything yet */ };
/** Shows what the pacer asks for. */
function apply() {
  stale = true;
  grip(pacer.look > 2);
  if (life) life.lean = pacer.look < 1;
  if (pacer.look !== shown) resize(); else lens.density(pacer.scale);
  showFps();
}
/** Milliseconds and size of the two scenes that were measured. */
let sample: [number, number, number, number] = [10, 1, 20, 2], planned = 1;
function choose() {
  const ms = pacer.period * 1000, l = Number(save.q);
  // sixty pictures a second are enough for most, and keep a laptop cool
  const least = save.fast ? 1 : Math.max(1, Math.floor(17.5 / ms));
  best = plan(...sample, pacer.period, pacer.win, least);
  pacer.top = press.fine ? LOOKS.length - 1 : strong ? 3 : 2;
  best.look = Math.min(best.look, pacer.top);
  planned = pacer.win;
  pacer.auto = !LOOKS[l] || save.q === 'auto';
  if (pacer.auto) pacer.set(best.look, best.scale, best.every);
  else {
    let n = least;
    while (best.cost(l) > n * ms * 0.9 && (n + 1) * ms < 17.5) n++;
    pacer.set(l, 1, n);
    // in the hand a choice is where it begins and the most it may be: when the picture stops being smooth it still gives way, and comes back later
    if (pocket) { pacer.auto = true; pacer.top = l; }
  }
  menu.simple(!press.fine || software || pacer.look === 0);
  apply();
}
function showFps() {
  const q = LOOKS[pacer.look];
  hud.fps(`${pacer.fps ? Math.round(pacer.fps) : '--'} fps · ecrã ${Math.round(1 / pacer.period)} Hz · ${q.name} ${Math.round(pacer.scale * 100)}%${pacer.gpu ? ` · placa ${pacer.gpu.toFixed(1)} ms` : ''}`);
  // laptops with two cards often give the browser the weak one
  const weak = best.look < 2 && /intel|radeon(\(tm\))? graphics/i.test(card);
  menu.machine(warning || `Placa gráfica: ${card}. Qualidade: ${q.name}.${weak ? ' Se este computador tiver uma segunda placa, escolhe-a para o navegador nas definições gráficas do sistema.' : ''}`, !!warning);
}

/** Points at whoever is about to notice the player. */
function warnEye() {
  let top: { pos: THREE.Vector3; notice: number } | null = null;
  if (state === 'play') for (const g of guards) if (g.alive && g.mood !== 'combat' && g.mood !== 'panic' && g.notice > 0.04 && (!top || g.notice > top.notice)) top = g;
  const eye = cams.worst;
  if (state === 'play' && eye && (!top || eye.notice > top.notice)) top = { pos: eye.root.position, notice: eye.notice };
  hud.warn(top ? player.yaw - Math.atan2(top.pos.x - player.pos.x, top.pos.z - player.pos.z) : null, top?.notice);
}

/** In the menu the camera wanders through the rooms by itself. */
function wander(dt: number) {
  const e = level.eyes, n = e.length, k = clock / 14, i = Math.floor(k) % n, f = k % 1, [x, y, z] = e[i];
  const a = clock * 0.07 + i * 2.1;
  cam.position.set(x + Math.sin(clock * 0.21) * 0.35, y + 0.05 + Math.sin(clock * 0.6) * 0.02, z + Math.cos(clock * 0.17) * 0.35);
  cam.quaternion.setFromEuler(new THREE.Euler(-0.03, a, Math.sin(clock * 0.4) * 0.012, 'YXZ'));
  if (Math.abs(cam.fov - 86) > 0.02) { cam.fov = 86; cam.updateProjectionMatrix(); }
  if (f * 14 < dt * 1.5) lens.cut();
  world.eye.set(0, -50, 0);
  player.gun.visible = player.rig.root.visible = false;
}

/** From pulling the pin to letting go. */
function throwing() {
  const d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), k = held === 'capsula' ? 9 : keys.crouch ? 8.5 : 12.5;
  const from = player.eye.clone().addScaledVector(d, 0.35).add(new THREE.Vector3(Math.cos(player.yaw) * 0.18, 0, -Math.sin(player.yaw) * 0.18));
  return { from, v: d.multiplyScalar(k).add(new THREE.Vector3(0, held === 'capsula' ? 1.8 : 2.7, 0)) };
}
function hurl(dt: number) {
  if (wind >= 0) {
    wind += dt;
    const { from, v } = throwing();
    throws.aim(from, v);
    if (held === 'fragmentacao' && wind > 3.1) release_();
  }
  if (letgo >= 0 && (letgo -= dt) < 0) {
    letgo = -1;
    const { from, v } = throwing();
    if (held === 'capsula') fx.shell(from, v, cam.quaternion.clone(), true); else throws.throw(held, from, v, null, held === 'fragmentacao' ? cooked : 0);
    if (!--bag[held]) held = THROWS.find((t) => bag[t.id] > 0)?.id ?? held;
  }
}
function wind_() {
  if (state !== 'play' || wind >= 0 || letgo >= 0 || player.free || player.hp <= 0 || !bag[held]) return;
  wind = 0;
  if (held !== 'capsula') snd.pin();
}
function release_() {
  if (wind < 0) return;
  cooked = wind;
  wind = -1;
  throws.aim(null);
  player.toss = 0.55;
  letgo = 0.2;
  thrown++;
  snd.rustle();
}

/** Thumbs are less exact than a mouse, so they get some help: the sight slows down on whoever is dangerous, keeps up with him, and finds him when it is raised. */
const guide = { slow: 1, who: null as Guard | null, yaw: 0, pitch: 0, find: 0, up: false };
function lend(dt: number) {
  const p = player, g_ = guide, was = g_.who;
  g_.slow = 1; g_.who = null;
  if (!touch.on || !save.help || p.bare || p.away || p.free || p.hp <= 0 || p.seat) { g_.up = false; return; }
  if (keys.ads && !g_.up) g_.find = 0.2;
  g_.up = keys.ads;
  g_.find -= dt;
  let du = 0, dv = 0, half = 0, best = 0.12, yaw = 0, pitch = 0;
  for (const g of guards) {
    if (!g.alive || g.hidden || g.mood === 'held' || (g.role === 'civil' && g.mood !== 'combat')) continue;
    const x = g.chest.x - p.eye.x, y = g.chest.y - p.eye.y, z = g.chest.z - p.eye.z, d = Math.hypot(x, z);
    if (d > 45 || d < 0.6) continue;
    const a = Math.atan2(x, z), b = Math.atan2(-y, d), u = Math.atan2(Math.sin(a - p.yaw), Math.cos(a - p.yaw)), v = b - p.pitch, w = 0.26 / d, off = Math.max(0, Math.hypot(u, v * 0.7) - w);
    if (off < best && level.clear(p.eye, g.chest)) { best = off; du = u; dv = v; half = w; yaw = a; pitch = b; g_.who = g; }
  }
  if (!g_.who) return;
  const k = Math.max(0, 1 - best / (half + 0.035));
  g_.slow = 1 - 0.42 * k;
  if (was === g_.who && (keys.ads || keys.fire)) { p.yaw += Math.atan2(Math.sin(yaw - g_.yaw), Math.cos(yaw - g_.yaw)) * 0.55 * k; p.pitch += (pitch - g_.pitch) * 0.4 * k; }
  g_.yaw = yaw; g_.pitch = pitch;
  // raising the sight brings it onto him, if he is about there
  if (g_.find > 0) { const s = 1 - Math.exp(-dt * 13); p.yaw += du * s; p.pitch += dv * s * 0.8; }
}
/** His own breath: hardly there while he walks, deep and fast when he runs, and it takes a while to calm down. */
const lungs = { t: 0, in: false, heart: 0 };
function pant(dt: number) {
  const p = player, low = Math.max(0, 1 - p.hp / 55), hunted = !p.safe ? 0.3 : 0, k = Math.min(1, Math.max(p.puff, low * 0.8, hunted));
  if (p.hp <= 0 || state !== 'play') return;
  if (low > 0.25 && (lungs.heart -= dt) <= 0) { lungs.heart = 1.05 - low * 0.42; snd.heart(low); }
  if ((lungs.t -= dt) > 0 || p.steady) return;
  if (k < 0.16) { lungs.t = 0.2; lungs.in = false; return; }
  lungs.in = !lungs.in;
  const s = (lungs.in ? 0.82 : 1.0) * (1.55 - 1.02 * k) * (0.94 + Math.random() * 0.12);
  lungs.t = s;
  snd.pant(lungs.in, k, s, low);
}
/** What two thumbs could do at this moment. */
function now_(): Now {
  const p = player, sits = aboard(), busy = phone.open || riddle.reading || chart.open || satchel.open || !!voo?.films || state !== 'play', gun = !p.bare && !p.away && !p.free, t = THROWS.find((x) => x.id === held)!, s = gun ? p.stock[p.weapon.id] : null;
  return {
    mode: busy ? '' : sits ? 'carro' : 'pe', idle: !!mission?.local?.passenger, gun, away: !p.bare && p.away && !p.free, fists: !gun && !mission?.story.job && fists.due,
    arm: p.weapon.name, left: s ? `${s.ammo} / ${s.reserve}` : '', dry: !!s && s.reserve > 0 && s.ammo < p.weapon.size, two: p.carry.length > 1, aiming: keys.ads, scoped: gun && p.scoped, low: keys.crouch, torch: p.torch, goggles: goggles.on, run: keys.run,
    toss: t.name, tosses: p.free || p.busy ? 0 : bag[held] ?? 0, kinds: THROWS.filter((x) => bag[x.id] > 0).length > 1, bomb: !!mission && mission.bombs > 0 && !p.free && !mission.story.job, armed: !!mission?.charges.length, plans: !!mission?.story.chapter?.plans,
  };
}
/** The keys that stay on the screen of a computer, with what they do at this moment. */
function shelf_() {
  if (touch.on || !save.bar || !mission || film || state !== 'play' || phone.open || riddle.reading || riddle.open || chart.open || satchel.open || mission.story.talking || hud.wide) return [];
  const n = now_(), list: Parameters<Hud['dock']>[0] = [{ key: 'I', pic: 'saco', name: 'Inventário' }, { key: 'N', pic: 'caderno', name: 'Caderno' }, { key: 'M', pic: 'mapa', name: 'Mapa' }, { key: 'Tab', pic: 'lista', name: 'Missão' }];
  if (n.plans) list.push({ key: 'O', pic: 'planos', name: 'Planos' });
  list.push({ key: 'T', pic: 'dica', name: 'Pedir dica' });
  if (n.mode === 'pe') list.push({ key: 'U', pic: 'oculos', name: 'Visão noturna', on: n.goggles, call: night && !goggled });
  if (!n.idle) list.push({ key: 'F', pic: n.mode === 'carro' ? 'farois' : 'lanterna', name: n.mode === 'carro' ? 'Faróis' : 'Lanterna', on: n.torch });
  if (n.mode === 'pe') { list.push({ key: 'C', pic: 'agachar', name: 'Agachar', on: n.low }); if (n.gun || n.away) list.push({ key: 'Z', pic: 'arma', name: n.gun ? 'Guardar arma' : 'Tirar arma', on: n.gun }); if (n.gun) list.push({ key: '1 a 4', pic: 'trocar', name: 'Trocar de arma' }); if (n.bomb) list.push({ key: 'B', pic: 'bomba', name: 'Montar bomba' }); if (n.armed) list.push({ key: 'K', pic: 'comando', name: 'Rebentar bomba', call: true }); if (n.tosses) list.push({ key: 'G', pic: 'atirar', name: `Atirar: ${n.toss.toLowerCase()}` }); }
  list.push({ key: 'Y', pic: 'vista', name: save.third ? 'Ver pelos olhos' : 'Ver por trás' }, { key: 'Esc', pic: 'pausa', name: 'Pausa' });
  return list;
}
/** Measured ten times a second, along the line of the barrel. */
const range = { t: 0, far: null as number | null, who: '', foe: false };
function range_(dt: number) {
  if ((range.t -= dt) <= 0) {
    range.t = 0.1;
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), wall = level.raycast(player.eye, d, 400);
    let far = wall?.t ?? 400, who: Guard | null = null;
    for (const g of guards) { if (g.hidden || g.away) continue; const h = g.alive ? g.trace(player.eye, d, far) : null; if (h) { far = h.t; who = g; } }
    range.far = far < 400 ? far : null; range.foe = !!who && who.role !== 'civil'; range.who = !who ? '' : who.role === 'target' ? 'Alvo' : range.foe ? 'Vigilante' : 'Pessoa inocente';
  }
  return { zoom: player.magnification, far: range.far, who: range.who, foe: range.foe, steady: player.steady };
}
/** Has he put the goggles on in this round? Until then their key asks for it at night. */
let goggled = false;
function see_() { goggles.on = !goggles.on; if (goggles.on) goggled = true; snd.click(0, goggles.on ? 2400 : 1100, 0.45); lens.cut(); }
/** `real`: how long it was in truth, when the computer could not keep up. A story goes by that, or its voice would run ahead of it. */
function step(dt: number, real = dt) {
  clock += dt;
  Body.beat = (film ? film.beat : snd.beat) ?? clock;
  level.beat.value = Body.beat * (100 / 60);
  beams.update(level.powered ? Body.beat : -1);
  if (film) {
    const { live } = film;
    world.alive = false;
    world.eye.set(0, -50, 0);
    fx.update(dt, cam.position);
    if (live) { for (const g of guards) if (g.pos.distanceTo(cam.position) < 60) { g.update(dt, world); g.detail?.(g.pos.distanceTo(cam.position)); } ceu?.update(dt, cam.position); life?.update(dt); crowd?.update(dt, cam.position, level.powered); }
    things.update(dt);
    if ((ambT -= dt) < 0) { ambT = 0.3; if (live) lightThings(); }
    film.update(real);
    film?.tick(real);
    return;
  }
  if (state === 'menu') {
    world.alive = false;
    wander(dt);
    for (const g of guards) if (g.pos.distanceTo(cam.position) < 55) { g.update(dt, world); g.detail?.(g.pos.distanceTo(cam.position)); }
    things.update(dt);
    fx.update(dt, cam.position);
    return;
  }
  if (voo) {
    if (ceu?.heli) ceu.heli.visible = false;
    if (state === 'play' || !voo.films) voo.update(dt, cam);
  }
  if (voo?.films && state === 'play') {
    // nobody plays while he is carried: the picture belongs to the flight
    player.rig.root.visible = player.gun.visible = false; player.spot.intensity = 0; if (player.phone) player.phone.visible = false; if (player.staff) player.staff.visible = player.hat!.visible = false; twin.root.visible = false; hud.root.hidden = true;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); world.alive = false; world.eye.set(0, -50, 0); curtain(voo.dark);
    // whoever is far below is drawn as somebody far away
    for (const g of guards) { const d = g.pos.distanceTo(cam.position); if (d < 60) g.update(dt, world); g.detail?.(d); }
    ceu?.update(dt, cam.position); snd.jet(null, voo.heli.group.position); life?.update(dt); crowd?.update(dt, cam.position, level.powered); fx.update(dt, cam.position);
    snd.listen(cam.position, new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion)); touch.show(now_());
    if (down.has('Space') || down.has('Enter') || keys.fire) voo.skip();
    return;
  }
  if (hidden_) {
    const h = hidden_; h.t += dt; if (h.t > 0.45 && h.run) { const run = h.run; h.run = null; run(); }
    curtain(h.t < 0.45 ? h.t / 0.4 : h.t < 1.5 ? 1 : 1 - (h.t - 1.5) / 0.5, h.text); veiled = h.t < 1.5 ? 1 : 0; if (h.t > 2) { hidden_ = null; curtain(0); }
  }
  const axis = (a: string, b: string) => (down.has(a) ? 1 : 0) - (down.has(b) ? 1 : 0), play = state === 'play';
  touch.show(now_());
  if (ride && play) ride.update(dt, riddle.open ? { gas: 0, wheel: 0, hand: true, horn: false } : { gas: axis('KeyW', 'KeyS'), wheel: axis('KeyA', 'KeyD') || -touch.x, hand: down.has('Space'), horn: down.has('KeyH') });
  const sits = aboard(), free = sits || riddle.open || veiled ? 0 : 1;
  if (play) { time += dt; save.tally.time += dt; }
  if (sits) keys.crouch = false;
  keys.f = (axis('KeyW', 'KeyS') || touch.y) * free;
  keys.r = (axis('KeyD', 'KeyA') || touch.x) * free;
  keys.lean = axis('KeyE', 'KeyQ') * free;
  keys.run = (down.has('ShiftLeft') || touch.run) && !sits;
  if (drag && edge) player.look(edge * dt * 2.4, 0);
  hurl(dt);
  fists.update(dt, keys.ads && play && !riddle.open && !chart.open);
  world.bare = fists.free;
  if (player.told) { mission?.note(player.told, 5); player.told = null; }
  lend(dt);
  // blood comes back once nobody is after him
  player.safe = !mission ? !guards.some((g) => g.mood === 'combat') : mission.hot <= 0 && !guards.some((g) => g.alive && g.mood === 'combat' && g.sees);
  pant(dt);
  if (play) lift?.update(dt);
  stairs_?.update(player.pos);
  player.update(keys, cam, dt);
  outfit();
  { const j = mission?.story.job, on = state === 'play' && !sits && (player.bare || player.away) && player.hp > 0;
    player.herds = !!mission && !!def?.suits[mission.suit].staff && player.hp > 0;
    const third = twin.follow(player, cam, level, dt, on, { carries: !!mission?.story.laden || !!j?.service, grabs: guards.some((g) => g.mood === 'held'), fists: fists.due, punch: fists.swing, talks: !!mission?.story.talking, phone: ringer.held, staff: player.herds && player.away && !player.free && !player.load && !player.reach && !sits && !guards.some((g) => g.mood === 'held') && !fists.due });
    if (third) { player.rig.root.visible = player.phone!.visible = false; if (player.staff) player.staff.visible = player.hat!.visible = false; }
    player.gun.visible = !third;
    // whoever has put the gun away has put its lamp away too
    if (third) { player.spot.intensity = 0; player.spot.shadow.needsUpdate = false; } }
  lens.scope = player.scoped ? 1 : 0;
  lens.shock = player.jar;
  lens.blind = Math.max(0, lens.blind - dt * (lens.blind > 0.6 ? 0.22 : 0.34));
  world.rush = player.speed;
  world.squad.update(dt, player.eye);
  throws.update(dt);
  const at = level.reflects(player.pos.x, player.pos.z);
  if (at !== zone) { zone = at; for (const m of [hands.gun, hands.mag, hands.forge, ...Object.values(rack).map((r) => r.mat)]) m.envMap = level.env[at]; snd.ambient({ rain: def?.rain ? (level.indoors(player.pos.x, player.pos.z) ? 0.045 : 0.15) : 0, open: level.big && !level.indoors(player.pos.x, player.pos.z) }); }
  world.eye.copy(player.eye);
  world.alive = player.hp > 0 && state === 'play';
  // dark corners hide people: about a hundredth of the light is too little to see by
  const l = amb(player.probe), seen = Math.min(1, Math.max(0, (Math.log10(l.r * 0.3 + l.g * 0.6 + l.b * 0.1 + 1e-5) + 1.9) / 1.7));
  lux += (Math.pow(l.g, 0.8) * 420 - lux) * Math.min(1, dt * 4);
  world.visible = (0.42 + player.noise * (mission?.welcome ? 0.12 : 0.26) - (keys.crouch ? 0.17 : 0)) * (0.35 + 0.75 * seen) * (1 + 0.5 * (mission?.flagged.k ?? 0)) + (player.torch ? 0.7 : 0);
  // among leaves nobody sees him; the gap between one bush and the next does not count
  nested = !sits && !level.indoors(player.pos.x, player.pos.z) && level.flora?.nest(player.pos, keys.crouch ? 0.55 : 0.95) ? 0.6 : nested - dt;
  // in the dark they see less far and take longer to be sure; under a lamp, or with a light in his hand, he is as plain as by day
  world.gloom = night && !player.torch ? 0.4 + 0.6 * Math.min(1, seen * 1.25) : 1;
  world.leafy = nested > 0; hud.leaf(world.leafy && state === 'play' && !!mission && (!mission.welcome || mission.shady || mission.hot > 0));
  { const v = mission?.local?.visible; if (v !== null && v !== undefined) world.visible = v; }
  // wading and running are heard, unless one is where one belongs
  const wade = player.wading > 0.12 && player.speed > 1.6;
  if ((player.noise > 0.9 || wade) && state === 'play' && Math.random() < dt * 3 && (!mission || !mission.welcome || mission.hot > 0)) noise(player.pos, wade ? 9 : 6.5, false);
  if (wade && Math.random() < dt * 2.6) snd.wade();
  things.update(dt);
  snd.live(dt, (p) => !level.clear(player.eye, p));
  // people far away are worked out less often, which nobody can see
  tick_++;
  level.climbed(player.pos);
  listen(1);
  guards.forEach((g, i) => {
    if (!g.part(level)) return;
    const d = g.pos.distanceTo(player.pos);
    const n = Math.min(player.scoped || g.mood === 'combat' || g.mood === 'held' || d < 24 ? 1 : d < 48 ? 2 : 4, Math.max(1, Math.floor(0.1 / dt)));
    lag[i] = (lag[i] ?? 0) + dt;
    if ((tick_ + i) % n) return;
    g.update(Math.min(0.1, lag[i]), world);
    lag[i] = 0;
  });
  for (const g of guards) {
    g.detail?.(g.pos.distanceTo(player.pos) * (player.scoped ? 1 / player.magnification : 1 - player.ads * 0.3));
    // people do not walk through each other
    if (!g.alive || g.hidden || g.away || g.mood === 'held' || player.busy || sits) continue;
    const x = player.pos.x - g.pos.x, z = player.pos.z - g.pos.z, d = Math.hypot(x, z);
    if (d >= 0.52 || d <= 1e-3) continue;
    // whoever has nothing against him steps out of his way, to the side he is standing on already
    const v = player.speed, give = g.role === 'civil' && g.calm && !g.seat && v > 0.6 ? 0.75 : 0, nx = x / d, nz = z / d, over = 0.52 - d;
    if (give) {
      const px = -player.vel.z / v, pz = player.vel.x / v, side = Math.sign(-(px * nx + pz * nz)) || 1;
      g.pos.x -= nx * over * give - px * side * dt * 1.3;
      g.pos.z -= nz * over * give - pz * side * dt * 1.3;
    }
    player.pos.x += nx * over * (1 - give);
    player.pos.z += nz * over * (1 - give);
  }
  if (street) street.client = play && mission && !hud.speaking && !sits && !player.free && mission.hot <= 0 && !mission.story.job && !mission.story.talking && !riddle.open ? player : null;
  if (play) { if (!life) street?.update(dt); if (ride) tunnel?.update(dt, ride.cars); ceu?.update(dt, cam.position); if (voo) snd.jet(null, voo.heli.group.position); life?.update(dt); crowd?.update(dt, player.pos, level.powered); }
  if (ride) {
    lens.shade(ride.deep);
    heavy.get('camiao')!.one = ride.truck;
    // whoever has been up there once need not drive the whole way again
    if (!save.climbed && ride.s > 905) { save.climbed = true; store(save); }
  }
  if (mission) chart.update(dt, mission, player);
  if (mission && play) {
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), c = signs.update(dt, player.eye, look, (a, b) => level.clear(a, b));
    if (c) mission.jot(c);
    cams.update(dt, level, player.eye, world.alive && !world.leafy && mission.dazed <= 0 && mission.filmable && mission.local?.cover(guards[0], 9) !== 0, seen, menu.level.acuity, (at) => mission?.filmed(at));
  }
  riddle.update(dt);
  if (play) ringer.update(dt);
  player.held = ringer.held;
  mission?.update(dt, { V: down.has('KeyV') && state === 'play', X: down.has('KeyX') && state === 'play', B: down.has('KeyB') && state === 'play', K: down.has('KeyK') && state === 'play' }, cam);
  smoulder(dt);
  fx.update(dt, cam.position);
  if ((ambT -= dt) < 0) { ambT = 0.2; lightThings(); }
  { const w = Math.max(0, (player.soaked - 62) / 18, mission?.local?.spray ?? 0); lens.wet += (w - lens.wet) * Math.min(1, dt * (w > lens.wet ? 9 : 1.4)); hands.tint[0].copy(cloth).multiplyScalar(1 - 0.42 * Math.min(1, player.soaked / 24)); }
  lens.damage += (Math.min(1, (100 - player.hp) / 85) - lens.damage) * Math.min(1, dt * 6);
  snd.listen(player.eye, new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion));
  if (state === 'play') {
    if (player.hp <= 0) finish(lost());
    else if (!def && guards.every((g) => !g.alive)) {
      if (player.pos.z < 1.6 && Math.abs(player.pos.x) < 1.2) finish({ won: true, title: 'Piso limpo', stars: 0, rank: '', checks: [], time, text: [`Saíste em ${Math.floor(time / 60)} min ${Math.floor(time % 60)} s com ${Math.round(player.hp)}% de saúde.`] });
      else if (!hud.speaking && Math.random() < dt * 0.2) hud.say('Imbondeiro', CONTROL_LINES.empty, undefined, false, () => snd.line(['controlo'], CONTROL_LINES.empty, { radio: true }));
    }
  } else {
    overT += dt;
    if (player.hp <= 0) lens.dead = Math.min(1, overT / 1.6);
    if (overT > 2.2 && !menu.visible) { release(); hud.root.hidden = true; menu.open('resultado', { result: result! }); }
  }
  // whoever sets off does not need the list any more
  const pace = player ? (mission?.local?.moving ? 3 : player.speed) : 0;
  if (hud.wide && mission && pace > 1) { if ((strode += pace * dt) > 3) { hud.way(0); strode = 0; } } else strode = 0;
  panes?.update(dt);
  { const g = state === 'play' && mission && !sits && !riddle.open && mission.hot <= 0 ? mission.lead : null; hud.guided = !!g; trail_?.update(dt, player.pos, g, player.probe[2].x);
    // he begins with his face to where he has to go
    if (facing_ && g) { const a = trail_?.heading; if (a !== null && a !== undefined) { player.yaw = a; player.pitch = 0.10; } facing_ = false; } }
  // what can be climbed is looked for a few times a second
  if (state === 'play' && (aheadT -= dt) <= 0) { aheadT = 0.18; ahead = { glass: !sits && !!panes?.before(player.pos, player.yaw), over: !sits && !!player.ledge() }; }
  if (state === 'play') hero.tick(dt, {
    hp: player.hp, hot: (mission?.hot ?? 0) > 0 || (!mission && guards.some((g) => g.alive && g.mood === 'combat')), dry: !player.bare && !player.away && player.ammo <= 0, loading: player.reloading, kills: mission?.stats.kills ?? 0, kos: mission?.stats.ko ?? 0,
    watched: guards.some((g) => g.alive && !g.hidden && g.mood === 'suspect'), winded: player.puff > 0.93, thrown, quiet: hud.speaking || riddle.open || !!mission?.story.talking,
  });
  warnEye();
  hud.optic(state === 'play' && player.scoped ? range_(dt) : null);
  hud.dock(shelf_());
  hud.dot(state === 'play' && save.dot && player.ads < 0.4 && !player.free && !player.away && !player.reloading && !keys.run ? player.aims(dt) : null, cam);
  const bomb = throws.live.find((l) => l.kind === 'fragmentacao' && l.p.distanceTo(player.pos) < 8);
  hud.alert(bomb ? player.yaw - Math.atan2(bomb.p.x - player.pos.x, bomb.p.z - player.pos.z) : null);
  const w = player.weapon, t = THROWS.find((x) => x.id === held)!;
  hud.remains = mission?.left ?? null;
  hud.tick(dt, time, sits ? ride?.panel ?? mission?.local?.panel ?? '' : player.bare ? `${t.name.toUpperCase()} ×${bag[held]}` : player.away ? `${t.name.toUpperCase()} ×${bag[held]}\n${player.weapon.name.toUpperCase()}  Z${mission?.bombs ? `\nBOMBA ×${mission.bombs}  B` : ''}` : `${w.name.toUpperCase()}${player.scoped ? ` ${player.magnification}x` : ''}  ${player.ammo} / ${player.reserve}\n${t.name.toUpperCase()} ×${bag[held]}`, lux, player.steady ? player.breath / 4.5 : -1);
}

const spot_ = new THREE.Vector3();
let shown_ = 0;
function draw(dt: number) {
  sight.set(cam);
  // the building's shadows never change, so only people in the sun cost anything
  const who = film?.stage?.middle ?? player.pos;
  let on = state !== 'menu' && level.sunny(who);
  if (state !== 'menu' && !film) for (const g of guards) on ||= !g.hidden && g.pos.distanceToSquared(player.pos) < 300 && level.sunny(g.alive ? g.pos : spot_.copy(g.chest));
  const s = level.movers.shadow;
  // on modest machines every other picture keeps the shadows of the last one
  s.needsUpdate = on && (pacer.look > 2 || shown_ % 2 === 0 || !s.intensity);
  s.intensity = on ? 1 : 0;
  if (on) level.follow(who);
  ghost?.show(player, dt, on && !film, twin.root.visible ? twin.yaw : player.yaw);
  level.tick(clock, cam);
  shed_?.update();
  fence?.show(cam.position);
  if (state !== 'menu') { void sow(); mato?.update(cam, pacer.look, !shown_); }
  things.show(cam.position);
  level.limits?.show(cam.position);
  singles.show(); crowd?.show();
  shown_++;
  if (!film || film.live) for (const g of guards) if (!film || !aside.has(g)) g.show(cam.position, on, shown_, world);
  goggles.update(state === 'menu' || film ? [] : guards, player.pos);
  lens.green += ((goggles.on && state !== 'menu' && !film ? 1 : 0) - lens.green) * Math.min(1, dt * 9);
  lens.night = night && state !== 'menu' && !film ? 1 : 0;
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
  const [x, y, z, a0] = level.heavy;
  cam.position.set(x, y, z);
  cam.quaternion.setFromEuler(new THREE.Euler(0, a0, 0, 'YXZ'));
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
  fx.update(0, cam.position);
  scene.traverse((o) => {
    if (!o.visible) { hidden.push(o); o.visible = true; }
    if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; }
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    for (const t of [m?.map, m?.normalMap, m?.roughnessMap, m?.lightMap]) if (t) renderer.initTexture(t);
  });
  things.all(true);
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
  things.all(false);
  drawn();
  for (const o of hidden) o.visible = false;
  for (const o of culled) o.frustumCulled = true;
}

/** Every shader of the place stays while the place does. A round that starts anew makes its signs, lamps and wires again, and would otherwise have their shaders built in the middle of its first pictures. */
let keeper: THREE.Material | null = null, twins_: THREE.Material[] = [];
function keep() {
  type Made = { cacheKey: string; usedTimes: number };
  const k = new THREE.MeshBasicMaterial(), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), bag_ = renderer.properties as unknown as { get(m: THREE.Material): { programs?: Map<string, Made> } };
  renderer.compile(new THREE.Mesh(g, k), cam);
  // a shader of our own is known by a number that is lost with the last thing that wears it, so something always wears it
  const gone = twins_, wore: [THREE.Mesh, THREE.Material][] = [], met = new Set<string>();
  twins_ = [];
  scene.traverse((o) => {
    const q = o as THREE.Mesh, m = q.material as THREE.ShaderMaterial | undefined;
    if (!m || Array.isArray(m) || !m.isShaderMaterial || met.has(m.vertexShader + m.fragmentShader)) return;
    met.add(m.vertexShader + m.fragmentShader);
    const t = new THREE.ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: m.fragmentShader });
    THREE.Material.prototype.copy.call(t, m); t.uniforms = m.uniforms; t.defines = m.defines; t.glslVersion = m.glslVersion; t.lights = m.lights; t.fog = m.fog;
    wore.push([q, m]); twins_.push(t); q.material = t;
  });
  const into = renderer.getRenderTarget();
  renderer.setRenderTarget(lens.main); renderer.compile(scene, cam); renderer.setRenderTarget(into);
  for (const [q, m] of wore) q.material = m;
  for (const t of gone) t.dispose();
  const has = bag_.get(k).programs, old = keeper && bag_.get(keeper).programs;
  // those that only the last place needed go with it
  if (has) for (const p of renderer.info.programs as unknown as Made[]) if (!has.has(p.cacheKey) && !(p.usedTimes === 1 && old?.has(p.cacheKey))) { p.usedTimes++; has.set(p.cacheKey, p); }
  keeper?.dispose(); keeper = k;
}

/** Signs, screens and labels are painted anew for every round: they go to the card together at the start, not one by one when he first sees them. */
function greet() {
  const sent = renderer.properties as unknown as { get(t: THREE.Texture): { __webglInit?: boolean } };
  const send = (t: unknown) => { const q = t as THREE.Texture | null; if (q?.isTexture && !q.isRenderTargetTexture && q.version > 0 && q.image && !sent.get(q).__webglInit) renderer.initTexture(q); };
  scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | THREE.Material[] | undefined; for (const k of Array.isArray(m) ? m : m ? [m] : []) {
    // thin panes, nets and signs: three.js would draw both faces one after the other, and work out their shader anew each time
    if (k.transparent && k.side === THREE.DoubleSide) k.forceSinglePass = true;
    for (const v of Object.values(k)) send(v); const u = (k as THREE.ShaderMaterial).uniforms; if (u) for (const v of Object.values(u)) send(v?.value); } });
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

let warning = '';

let lastT = 0, lastBeat = 0, shown_state = '';
function loop(t: number) {
  requestAnimationFrame(loop);
  pacer.beat((t - lastBeat) / 1000);
  lastBeat = t;
  const raw = (t - lastT) / 1000;
  if (!pacer.due(raw)) return;
  lastT = t;
  if (!ready) return;
  // nobody looks at a room behind a picture, least of all a small computer
  if (menu.covers) { stale = true; return; }
  if (shown_state !== state) { shown_state = state; document.documentElement.classList.toggle('ingame', state !== 'menu'); }
  awake.set(state !== 'menu' && !menu.visible);
  if (satchel.open && !standing()) { satchel.frame(Math.min(raw, 0.05)); return; }
  const paused = (menu.visible && state === 'play') || standing() || satchel.open;
  if ((paused || film?.halted) && !stale) return;
  stale = false;
  const dt = Math.min(pacer.snap(raw), 0.05);
  // the hand first, so that the picture shows where it is now
  const turn = mouse.take(t, raw * 1000);
  if (playing() && (turn.x || turn.y)) { if (chart.open) chart.point(turn.x, turn.y); else player.look(turn.x, turn.y); }
  if (!paused && phone.open) wait(dt); else if (!paused && !film?.halted) { step(dt, Math.min(raw, 0.25)); for (const k of brief) down.delete(k); brief.clear(); fresh.clear(); }
  watch.begin();
  draw(dt);
  watch.end();
  if (paused) return;
  pacer.gpu = watch.ms;
  const before = pacer.fps;
  if (pacer.frame(raw)) apply(); else if (pacer.fps !== before) showFps();
}

/** While he is on the telephone the street goes on without him. */
function wait(dt: number) { phone.update(dt); if (!life) street?.update(dt); ceu?.update(dt, cam.position); life?.update(dt); crowd?.update(dt, player.pos, level.powered); down.clear(); }

// while the files load, find out how often this screen refreshes
const beats: number[] = [];
let beat0 = 0, booting = true;
function beat(t: number) { if (beat0) beats.push((t - beat0) / 1000); beat0 = t; if (booting) requestAnimationFrame(beat); }
requestAnimationFrame(beat);

let arms_: GLTF[] = [];
let voices: Record<string, Record<string, Cut>> = {};
/** In which language the voices are, and the only one that is ever fetched; what has not been recorded in it is read, not heard. */
let tongue = '';
/** Without the voices there is still a game, so a missing file does not stop it. */
const recordings = (n: string, id = tongue) => (id && voices[n] ? snd.reel(n, `${BASE}voz/${id}/${n}.mp3`, voices[n], () => tongue === id).catch((e) => console.warn('voz', n, e)) : Promise.resolve());
async function speak(id: string) {
  if (id === tongue) return;
  tongue = id;
  snd.hush();
  voices = {};
  const list = id ? await fetch(`${BASE}voz/${id}/index.json`).then((r) => r.json()).catch(() => ({})) : {};
  if (tongue !== id) return;
  voices = list;
  await Promise.all([...new Set(['guia', 'seguranca', 'eu', 'telefone', 'rua', 'conversa', ...[def, wanted].flatMap((m) => (m ? [m.id, 'eu_' + m.id, 'conversa_' + m.id] : []))])].map((n) => recordings(n)));
}
const tongues = fetch(BASE + 'voz/linguas.json').then((r) => r.json()).then((l) => { menu.tongues = l; }, () => undefined).then(() => { if (!save.picked) menu.ask(); });
/** Everything that every place needs. */
const common = (async () => {
  // embedded textures then load as plain images, which works under stricter page policies than fetch(blob:)
  Reflect.deleteProperty(window, 'createImageBitmap');
  const [arms, gun, mag] = await Promise.all(['bracos', 'carbine', 'mag'].map(fetchModel));
  models = { arms, gun, mag };
  await tongues;
  // nothing is fetched before he has said which language he wants
  if (save.picked) await speak(save.tongue && !(save.tongue in menu.tongues) ? 'pt' : save.tongue);
  arms_ = await Promise.all(['pistol', 'shotgun', 'marksman', 'smoke', 'flash', 'frag'].map((n) => fetchModel('guns/' + n)));
})();
let ready = false, job: Promise<void> = Promise.resolve(), wanted: MissionDef | null = MISSIONS[0];

/** Loads one place at a time, in the order in which they were asked for. */
function prepare(m: MissionDef | null) {
  wanted = m;
  return (job = job.catch(() => {}).then(() => { if (wanted === m) return visit(m); }));
}
async function visit(m: MissionDef | null) {
  const map = m?.map ?? HALL;
  if (ready && def === m && state === 'menu' && place === (m && NIGHTS.includes(m.id) && save.dark ? map + DARK : map)) return;
  await common;
  always ??= new Set(asked);
  asked = new Set(always);
  // the same place by night is lit all over again: lamps, windows and fires, and next to nothing between them
  const dir = m && NIGHTS.includes(m.id) && save.dark ? map + DARK : map, next = place === dir ? null : new Level();
  const folk = m?.people ?? TRAINERS, kinds = [...new Set([...folk.map((p) => p.model), ...(m ? mixed(m.map) : [])])], drops = m ? [...new Set(['saco', ...(STREETS[m.map] ? [...(STREETS[m.map].stops.some((q) => !q.bare) ? ['paragem'] : []), ...(STREETS[m.map].cross ? ['semaforo'] : [])] : []), ...(m.sail ? ['bote', 'motor', 'lancha'] : []), ...(m.haul ? ['camiao', 'cabine', 'volante'] : []), ...[...(m.life?.lanes ?? []), ...(m.ride?.others ?? [])].flatMap((l) => (l.model === 'candongueiro' ? ['taxi', 'taxi_porta'] : l.model === 'autocarro' ? ['autocarro', 'autocarro_porta'] : [l.model])), ...(m.life?.hooks ?? []).map((l) => l.model), ...(m.life?.ride ? [m.life.ride.model] : []), ...(m.jobs ?? []).flatMap((j) => (j.kind === 'haul' ? [j.model ?? 'caixa', ...(j.cart ? ['carrinho'] : [])] : j.kind === 'gather' ? [j.model] : j.kind === 'serve' && j.cart ? ['carrinho_bar'] : [])), ...(m.ride ? [m.ride.car, 'lona', 'cabine', 'volante', 'camiao', 'boi'] : []), ...(m.cams ? ['camara'] : []), ...(m.locks ?? []).flatMap((l) => (l.model === 'cofre' ? ['cofre', 'cofre_porta'] : [])), ...(m.logs || m.wagon ? ['toro'] : []), ...(m.wagon ? ['vagao'] : []), ...(m.drop ? [m.drop.model] : []), ...(m.herd ? [m.herd.model] : []), ...(sticks(m) ? ['cajado', 'chapeu'] : []), ...(m.builds ?? []).map((b) => b.model)])] : [];
  const stuff_: [string, string][] = m ? [['cup', m.cup.model], ...m.items.map((i): [string, string] => [i.id, i.model])] : [];
  const spread = next?.load(gltf, renderer, press, BASE, map, MISSIONS.find((q) => q.map === map)?.trails?.map((t) => t.path), dir).then(() => { const t = new Things(next); return t.load(fetchModel, (n) => lods.of(n), lods.first).then((put) => ({ t, put })); });
  const [people, stuff, trunk, ak, laid] = await Promise.all([
    Promise.all(kinds.map((k) => fetchModel(k === 'guard' ? k : 'people/' + k))),
    Promise.all(stuff_.map(([, n]) => fetchModel('props/' + n))),
    Promise.all(drops.map((n) => fetchModel('props/' + n))),
    folk.some((p) => p.gun === 'ak') ? fetchModel('guns/ak') : null,
    spread,
    recordings('telefone'), recordings('rua'), recordings('conversa'),
    m && recordings(m.id),
    m && recordings('eu_' + m.id),
    m && recordings('conversa_' + m.id),
  ]);
  if (wanted !== m) { next?.dispose(); return; }
  const first = !lens;
  if (first) {
    renderer.setPixelRatio(1);
    lens = new Lens(renderer, scene);
    lens.clean = pocket;
    watch = new Stopwatch(context!);
    scene.add(actors, things_, yard, beams.group);
    things_.add(cable);
  }
  ready = false;
  if (next) {
    mato?.dispose(); mato = null; shed_?.dispose(); shed_ = null;
    if (place) { scene.remove(level.group); things.dispose(); level.dispose(); }
    level = next;
    place = dir;
    things = laid!.t;
    things.onDoor = (d, on) => snd.door(d.mid, on, d.data.kind === 'ferro' || d.data.kind === 'vidro');
    laid!.put();
    panes?.dispose();
    panes = new Panes(level);
    panes.onBreak = shattered;
    level.group.add(panes.group);
    trail_?.dispose();
    trail_ = new Trail(level);
    // it only tells which way is the right one; nothing is drawn on the ground
    level.group.add(things.group);
    if (map === 'maiombe') { shed_ = new Barraca(level); level.group.add(shed_.group); }
    solid = level.size;
    scene.add(level.group);
    actors.visible = things_.visible = yard.visible = false;
    if (fx) fx.group.visible = false;
    things.all(true);
    level.capture(renderer, scene);
    things.all(false);
    things.shine();
    actors.visible = yard.visible = true;
    beams.set(level.data.beams ?? []);
    snd.music(level.data.music ?? null);
    snd.sources(level.data.sources ?? [], level.big && !!level.flora && map === 'maiombe');
    BEYOND.value = level.data.beyond ?? (level.big ? 0.22 : 1);
    lens.film(level.sun, level.look, level.fog, level.reach);
    lens.sea = level.data.water ?? null;
  }
  if (!fx) {
    fx = new Fx(level, new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.28, emissive: 0x2a1a06, emissiveIntensity: 0.25 }));
    fx.onShell = (p, thrown) => { snd.shell(p); if (thrown) noise(p.clone(), 9, false); };
    scene.add(fx.group, ware.group);
    { const probe = cube(), tint = [new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1)]; hands = { probe, tint, skin: material(models.arms, probe, { tint, weave: true, lift: false }), gun: material(models.gun, probe, { metal: true }), mag: material(models.mag, probe, { metal: true }), forge: forgeMaterial({ value: probe }) }; /* so close to the lens skin would wash out where the picture is opened up for a dark forest */ (hands.skin as THREE.MeshStandardMaterial).color.setRGB(1, 0.94, 0.88).multiplyScalar(map === 'maiombe' ? 0.5 : 0.78); }
    (['shotgun', 'marksman'] as GunId[]).forEach((k, i) => { rack[k] = { src: arms_[i + 1], mat: material(arms_[i + 1], hands.probe, { metal: true }) }; });
    const probe = cube(), shells = (['fumo', 'atordoar', 'fragmentacao'] as ThrowId[]).map((k, i) => [k, dress(arms_[i + 3].scene.clone(), material(arms_[i + 3], probe, { metal: true }))] as const);
    throws = new Throws({ get level() { return level; }, fx, snd, light: lightAt, burst }, Object.fromEntries(shells));
    scene.add(throws.group);
    canister = probe;
  }
  fx.group.visible = true;
  fx.level = level;
  fx.reflect(level.env[0]);
  fx.rain(m?.rain ? level.roofs : null);
  def = m;
  if (ak) always.add('guns/ak');
  if (ak && !rack.ak) rack.ak = { src: ak, mat: material(ak, hands.probe, { metal: true }) };
  for (const a of cast) for (const x of [a.skin, ...a.gun.map((g) => g.mat)]) x.dispose();
  sources.clear(); kinds.forEach((k, i) => sources.set(k, people[i]));
  cast = folk.map((who) => {
    const src = people[kinds.indexOf(who.model)], probe = cube(), face = new THREE.Vector4(), tint = [new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1)], old = who.model === 'guard';
    const guns = who.role === 'civil' || who.role === 'target' ? [] : who.gun === 'ak' ? [ak!] : who.gun === 'pistola' ? [arms_[0]] : [models.gun, models.mag];
    return { who, src, probe, face, tint, skin: material(src, probe, old ? { tint, weave: true } : { weave: true, lift: false, face, white: who.white }), gun: guns.map((g) => ({ src: g, mat: material(g, probe, { metal: true }) })) };
  });
  heavy = new Map(trunk.map((src, i) => { const probe = cube(); return [drops[i], { src, probe, mat: material(src, probe, { metal: true, coat: varnished(drops[i]) }) }]; }));
  for (const [n, p] of props) if (!stuff_.some(([k]) => k === n)) { things_.remove(p.root); props.delete(n); }
  stuff_.forEach(([n], i) => { const q = props.get(n); if (q) things_.remove(q.root); const probe = cube(), mat = material(stuff[i], probe, { metal: true, coat: varnished(n) }), root = dress(stuff[i].scene.clone(), mat); if (m?.items[i - 1]?.ring) bunch(root); if (n === 'taca_falsa') snap(root); things_.add(root); props.set(n, { root, probe, mat }); });
  const all = [hands.skin, hands.gun, hands.mag, hands.forge, ...Object.values(rack).map((r) => r.mat), ...cast.flatMap((a) => [a.skin, ...a.gun.map((g) => g.mat)]), ...[...props.values()].map((p) => p.mat), ...[...heavy.values()].map((h) => h.mat)] as THREE.MeshStandardMaterial[];
  for (const x of all) x.envMap = level.env[0];
  for (const n of ['cabine', 'volante']) if (heavy.has(n)) heavy.get(n)!.mat.envMapIntensity = 0.4;
  sharp = [...level.tiles, ...all.flatMap((x) => [x.map!, x.normalMap!])].filter((t, i, a) => t && a.indexOf(t) === i);
  state = 'menu';
  reset();
  // everybody learns their round now, so no search has to happen while playing
  for (const { who } of cast) who.stops.forEach((a, i) => { const b = who.stops[(i + 1) % who.stops.length]; if (Math.hypot(a.x - b.x, a.z - b.z) > 0.6) level.path(new THREE.Vector3(a.x, 0, a.z), new THREE.Vector3(b.x, 0, b.z)); });
  if (first) resize();
  zone = -1;
  if (m) stage();
  mission = null;
  player.update(keys, cam, 0.001);
  lightThings();
  // the helicopter comes at the very worst moment, so its shaders are there before it is
  const wings = m?.pad ? new Voo(level, m.pad) : null;
  if (wings) scene.add(wings.heli.group);
  // and what the goggles show
  goggles.on = true; for (const g of guards) goggles.update([g], g.pos);
  greet();
  await warm();
  if (first) { void cloud.settle().then(() => cloud.me()).catch(() => undefined); nuvem.follow(save, () => store(save), () => { if (state === 'menu' && menu.visible && ['inicio', 'guardados', 'missoes', 'perfil'].includes(menu.page)) menu.open(menu.page); }); }
  if (first && beats.length > 11) pacer.period = rhythm(beats);
  booting = false;
  if (first || next) { benchmark(); choose(); }
  // what grows on the ground is ready before he sets off, and so are its first steps
  await sow();
  if (mato && m) { const p = cam.position.clone(), q = cam.quaternion.clone(); cam.position.copy(player.eye); cam.rotation.set(0, player.yaw, 0, 'YXZ'); sight.set(cam); mato.update(cam, pacer.look, true); cam.position.copy(p); cam.quaternion.copy(q); lens.cut(); }
  if (m) chart.load(level, m, plan_()); // the map takes a while to draw, and he opens it in the middle of things
  drawn(); // and every pass of the picture, as rich as it will be
  keep();
  goggles.on = false; goggles.update(guards, player.pos);
  if (wings) { scene.remove(wings.heli.group); wings.dispose(); }
  if (first) {
    const bad = refused();
    if (bad) warning = `A tua placa gráfica recusou um dos efeitos do jogo. Copia esta mensagem para eu o corrigir: ${card} · ${bad}`;
    else if (software) warning = 'Este navegador está a desenhar sem a placa gráfica, por isso o jogo vai ficar lento. Ativa a aceleração por hardware nas definições do navegador e reinicia-o.';
    else if (pacer.period > 1 / 40) warning = `O navegador só está a mostrar ${Math.round(1 / pacer.period)} imagens por segundo, quase sempre por poupança de energia. Desativa esse modo, ou liga o carregador, e recarrega a página.`;
    showFps();
    addEventListener('resize', () => { resize(); if (Math.abs(pacer.win / planned - 1) > 0.15) choose(); });
    requestAnimationFrame(loop);
  }
  kept = new Set(asked);
  // his clothes go with the old place: what he has on would lose its colours. He is dressed again when he plays
  if (next) { twin.strip(); dressing = ''; tidy(asked); }
  // who has not heard the story yet will hear it now
  if (m && SHOTS[m.id] && !save.films.includes(m.id)) await cutting(m.id);
  press.rest();
  lens.cut();
  ready = true;
  stale = true;
}
function stage(drawn?: Secret) {
  const d = def!, y = { level, snd, fx, light: lightAt, crush: (near: (p: THREE.Vector3) => boolean) => mission?.crush(near), noise: (p: THREE.Vector3, r: number) => noise(p, r, false) };
  secret = drawn ? { ...drawn } : d.secrets?.(Math.random) ?? {};
  for (const w of d.people) if (typeof w.mala === 'function') { const g = guards.find((q) => q.id === w.id); if (g) g.side = w.mala(secret); }
  level.cellars = d.cellars ?? [];
  if (d.pick) { const id = d.pick(secret), t = guards.find((g) => g.id === id); if (t) { t.role = 'target'; targets.splice(0, targets.length, t); } }
  const fly: Stage['fly'] = (kind, then) => {
    if (!d.pad) return then?.();
    if (!voo) { voo = new Voo(level, d.pad); scene.add(voo.heli.group); }
    voo.go(kind, () => { if (kind === 'chega') { voo?.dispose(); voo = null; curtain(0); if (!ceu) snd.jet(null, null); player.rig.root.visible = player.gun.visible = true; hud.root.hidden = false; stale = true; } then?.(); });
  };
  const s: Stage = { fly, veil: (run, text) => { hidden_ = { t: 0, run, text }; }, goggles: () => goggles.on, touch: () => touch.on, night, secret, riddle, safes: {}, known: save.climbed || !!save.best[d.id], level, player, guards, targets, world, snd, hud, things, ware, props: Object.fromEntries([...props].map(([n, p]) => [n, p.root])), noise, folk: (p, r) => crowd?.around(p, r) ?? 0, blast: charge, finish, bark, dress: sleeve, sack: sack_, plant: plant_, thing: (n, shade) => { const o = single(n); if (shade) caster(o); yard.add(o); return o; }, speak: utter, ahead: () => ahead, elbow, keep: (k) => { trail(k.trail, k.steps ?? 0); record(save, k, true); cloud.mark(k.run ?? '', k.time); safeAt = k.time; hud.saved(); } };
  const put = (n = 'toro') => { const h = heavy.get(n)!, o = dress(h.src.scene.clone(), h.mat); h.one = o; moved_.push({ o, far: lighter(o, n) }); singles.add(o); return o; };
  yard.clear();
  moved_.length = 0;
  for (const p of props.values()) singles.add(p.root);
  street = STREETS[d.map] ? new Street(STREETS[d.map], level, s.thing) : null;
  if (street) {
    yard.add(street.group);
    // the street shouts, but never over whoever has something to say to him
    street.voice = (who, text, p) => { const l = p.distanceTo(player.eye); if (l > 26 || clock - cried < 2.6 || hud.speaking || phone.open || riddle.open || mission?.story.talking || state !== 'play') return false; cried = clock; snd.line([who], text, { p, aside: true, wall: !level.clear(player.eye, p) }); return true; };
  }
  life = d.life ? new Life(memory <= 4 && d.life.lanes ? { ...d.life, lanes: d.life.lanes.filter((l) => l.model !== 'turismo').map((l) => (l.model === 'mota_gente' ? { ...l, n: 1 } : l)) } : d.life, { street, level, player, snd, guards: () => guards, thing: s.thing }) : null;
  if (life) { s.life = life; yard.add(life.group); }
  if (level.data.lift) { lift = s.lift = new Elevador(level, player, snd, level.data.lift.map((h) => ({ n: h < 2 ? 0 : Math.round((h - 5.2) / 3.4) + 1, y: h }))); stairs_ = new Escadas(level); scene.add(lift.group, stairs_.group); }
  if (d.map !== 'maiombe') { ceu = new Ceu(d.map, level, snd, level.data.sunE[0] < 2); scene.add(ceu.group); }
  if (d.tree && level.flora) s.tree = new Tree(y, level.flora, d.tree.at, d.tree.to);
  if (d.logs) { s.logs = new Logs(y, put, d.logs.at, d.logs.to); yard.add(s.logs.group); }
  if (d.wagon) { s.wagon = new Wagon(y, put('vagao'), [0, 1, 2, 3, 4].map(() => put()), d.wagon.at, d.wagon.to); yard.add(s.wagon.group); level.refit(new THREE.Vector3(d.wagon.at[0], 0, d.wagon.at[1]), 8); }
  if (d.drop) { const o = put(d.drop.model); yard.add(o); cable.scale.y = d.drop.cable ?? 9; s.load = new Load(y, o, cable, d.drop.over, d.drop.high); }
  if (d.birds) { s.birds = new Birds(d.birds.slice(0, Number(secret.aves ?? d.birds.length)), snd); yard.add(s.birds.mesh); }
  if (d.ride && level.data.road) {
    ride = new Drive(level.data.road, d.ride, { car: put(d.ride.car), cover: put('lona'), inside: put('cabine'), wheel: put('volante'), truck: () => put('camiao'), ox: (i) => { const o = single('boi'), x = new Ox(o, level, i + 1, [1, 0.94, 1.03][i % 3]); return { o, x }; }, other: (n) => put(n), street, folk: () => crowd?.on ?? [] }, { player, snd, hud, fx, level, people: () => guards });
    yard.add(ride.group);
    { const r = ride.at(1.5); tunnel = new Tunnel({ at: [r.x, r.z], y: r.y, turn: r.h + Math.PI, up: -r.up }, level, import.meta.env.BASE_URL + 'ops/', lightAt); yard.add(tunnel.group); }
  }
  gather(d);
  packed.bag = packed.o = null;
  // what is drawn by lot, and everything that shows it
  signs.set(d.signs ?? [], secret, level);
  for (const q of d.bags ?? []) { const o = single('saco'); o.position.set(q.at[0], level.ground(...q.at), q.at[1]); o.rotation.y = q.turn; yard.add(o); }
  for (const b of d.builds ?? []) {
    const o = single(b.model), y0 = (b.y ?? level.ground(...b.at)), c = Math.cos(b.turn), n = Math.sin(b.turn), k = b.size ?? 1;
    o.position.set(b.at[0], y0, b.at[1]);
    o.rotation.y = b.turn;
    o.scale.setScalar(k);
    o.updateMatrixWorld(true);
    yard.add(o);
    for (const [x, y1, z, hx, hy, hz] of b.solid) level.add({ x: b.at[0] + (c * x + n * z) * k, y: y0 + y1 * k, z: b.at[1] + (c * z - n * x) * k, hx: hx * k, hy: hy * k, hz: hz * k, c, s: n, mat: 'concrete', round: false, off: false, q: 0 });
    level.refit(o.position, 5 * k);
  }
  cams.set(d.cams ?? [], () => single('camara'));
  yard.add(signs.group, cams.group);
  for (const l of d.locks ?? []) {
    if (!l.model) continue;
    const g = new THREE.Group(), y0 = l.y !== undefined && (l.model === 'leitor' || level.inTower(...l.at)) ? l.y : level.ground(...l.at);
    g.position.set(l.at[0], y0, l.at[1]);
    g.rotation.y = l.turn ?? 0;
    const eye = cardReader();
    if (l.model === 'leitor') { eye.o.position.set(-0.015, 0.012, 0); g.add(eye.o); s.safes[l.id] = { k: 0, lamp: eye.lamp }; }
    if (l.model === 'cofre') {
      g.add(single(l.model));
      const door = single('cofre_porta');
      door.position.set(-0.25, 0, 0.237);
      eye.o.position.set(0.133, 0.342, 0.030); eye.o.scale.set(1.08, 1.28, 1);
      door.add(eye.o);
      g.add(door);
      s.safes[l.id] = { door, k: 0, lamp: eye.lamp };
      level.add({ x: l.at[0], y: y0 + 0.32, z: l.at[1], hx: 0.27, hy: 0.32, hz: 0.24, c: Math.cos(l.turn ?? 0), s: Math.sin(l.turn ?? 0), mat: 'metal', round: false, off: false, q: 0 });
      level.refit(new THREE.Vector3(l.at[0], 0, l.at[1]), 0.8);
    }
    yard.add(g);
  }
  mission = new Mission(d, menu.level, s);
  mission.story.calls = (k) => (mission!.lone ? mission!.story.tip() || true : !ringer.bad() && ringer.ring(k));
  mission.hang = () => ringer.quiet();
  mission.phone = (lines, then, last) => ringer.urge(lines, then, last);
  if (ride) mission.local = new Serra(ride, mission, s);
  if (d.sail) { const sail = new Sail(d.sail, mission, s, put('bote'), put('motor'), pedals, menu.level.n > 1); yard.add(sail.group); mission.local = sail; sail.launch = () => single('lancha'); }
  if (d.haul) { const lorry = new Lorry(d.haul, mission, s, { body: put('camiao'), inside: put('cabine'), wheel: put('volante') }, pedals); yard.add(lorry.group); mission.local = lorry; }
  if (d.scene === 'grua') mission.local = new Grua(mission, s);
  if (d.scene === 'farol') { const f = new Farol(mission, s); yard.add(f.group); mission.local = f; }
  cartazes = new Cartazes(d.map, level, level.data.sunE[0] < 2, lightAt); scene.add(cartazes.group);
  mexe = mission.mexe = new Mexe(d.map, { level, snd, hud, player, night, light: lightAt, noise }); yard.add(mexe.group);
  if (CERCA[d.map]) { fence = mission.fence = new Cerca(level, CERCA[d.map]); fence.cars = () => [...(life?.wheels ?? []), ...(mission?.local instanceof Lorry && mission.local.moving ? [mission.local.pos] : [])]; yard.add(fence.group); }
  const t = /(\d\d):(\d\d)/.exec(d.when), day = /^[A-Za-zçáâãéêíóôõú]{3}/.exec(d.when);
  if (night && t) { t[1] = '22'; t[2] = '20'; }
  hud.base = t && { day: day ? day[0].toUpperCase() : '', s: Number(t[1]) * 3600 + Number(t[2]) * 60 };
}
/** What a card is held against: a dark box with a slot, and a lamp that is red until it opens. */
function cardReader() {
  const o = new THREE.Group(), box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); o.add(q); return q; };
  const shell = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.45, metalness: 0.3 }), pale = new THREE.MeshStandardMaterial({ color: 0xb9bcbd, roughness: 0.5, metalness: 0.6 }), lamp = new THREE.MeshBasicMaterial({ color: 0xff2a1c });
  box(0.125, 0.175, 0.055, 0, 0, -0.0085, shell); box(0.098, 0.010, 0.004, 0, -0.022, 0.0195, pale); box(0.090, 0.004, 0.005, 0, -0.022, 0.0195, new THREE.MeshBasicMaterial({ color: 0 }));
  box(0.050, 0.032, 0.002, 0, -0.056, 0.0195, pale); box(0.036, 0.012, 0.004, 0, 0.052, 0.0195, lamp);
  return { o, lamp };
}
/** A copy with light of its own. */
/** Makes a bunch of keys out of one: three on a ring of wire. */
function bunch(root: THREE.Object3D) {
  const one = root.getObjectByProperty('isMesh', true) as THREE.Mesh, ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0022, 6, 20).rotateX(Math.PI / 2), one.material);
  // the ring takes its colour from the metal of the key
  const uv = one.geometry.attributes.uv, u = ring.geometry.attributes.uv;
  if (uv) for (let i = 0; i < u.count; i++) u.setXY(i, uv.getX(0), uv.getY(0));
  ring.position.y = 0.008;
  [0.5, 1.5, 2.3].forEach((a, i) => { const k = i ? one.clone() : one; k.rotation.set(0, a, i * 0.05); k.position.set(-Math.cos(a) * 0.045, i * 0.007, Math.sin(a) * 0.045); if (i) one.parent!.add(k); });
  one.parent!.add(ring);
}
function single(n: string) {
  const h = heavy.get(n)!, probe = cube(), mat = material(h.src, probe, { metal: true }), o = dress(h.src.scene.clone(), mat);
  mat.envMap = level.env[0];
  loose.push({ o, probe, mat, far: lighter(o, n) });
  singles.add(o);
  return o;
}
/** Swaps a thing for its lighter versions the further away it is. */
function lighter(o: THREE.Object3D, n: string) {
  const g = (o.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry;
  g.boundingSphere ?? g.computeBoundingSphere();
  const r = g.boundingSphere!.radius;
  return lods.attach(o, 'props/' + n, [r * 2.2, r * 10]);
}
/** The part of the place that is drawn on the plan: where the player is, or everything from the wheel of a car. */
function plan_() {
  const w = level.data.walk, p = player.pos;
  if (!w || !ride) return undefined;
  return ride.state === 'in' ? null : w.find((b) => p.x > b[0] && p.x < b[1] && p.z > b[2] && p.z < b[3]) ?? null;
}
let secret: Secret = {};

/** The bombs that lie there and wait. */
const bombs_ = new Set<THREE.Object3D>();
function plant_(at: THREE.Vector3): Armed {
  const probe = cube();
  level.probe(at.clone().setY(at.y + 0.3), probe);
  const o = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: 0x300604 }), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), glow), b = kit('bomba', probe);
  b.visible = true;
  const top = new THREE.Box3().setFromObject(b).max.y;
  lamp.position.y = top + 0.006;
  o.add(b, lamp);
  o.position.copy(at);
  o.rotation.y = player.yaw;
  yard.add(o);
  bombs_.add(o);
  return { blink: (on) => { glow.color.setRGB(on ? 14 : 0.12, on ? 0.6 : 0.01, on ? 0.3 : 0.01); }, gone: () => { yard.remove(o); bombs_.delete(o); lamp.geometry.dispose(); glow.dispose(); } };
}
function clear_() { for (const o of bombs_) yard.remove(o); bombs_.clear(); }
/** The bag with the guns, and the grenades that are in it. */
const packed = { bag: null as Record<string, number> | null, o: null as THREE.Object3D | null };
function sack_(at: THREE.Vector3 | null, lost = false) {
  if (at) {
    packed.bag = { ...bag };
    for (const t of THROWS) if (t.id !== 'capsula') bag[t.id] = 0;
    held = 'capsula';
    const o = (packed.o = single('saco'));
    o.position.copy(at);
    o.rotation.y = player.yaw + 1.2;
    yard.add(o);
    return;
  }
  if (packed.o) yard.remove(packed.o);
  if (packed.bag && !lost) for (const t of THROWS) if (t.id !== 'capsula') bag[t.id] = packed.bag[t.id];
  packed.bag = packed.o = null;
}
/** Nobody has a foot on the pedal. */
function idle() { if (ride?.state === 'in') snd.engine('run', 820); }

/** When the game was last put aside, on the clock of the mission. */
let safeAt = 0;
/** Puts the game aside where it stands. Says why not, if that would leave something half done. */
function putAside(): string {
  if (!mission || state !== 'play') return 'Não há nada para guardar.';
  if (mission.hot > 0) return 'Com esta maka toda não se guarda nada. Despista-os primeiro.';
  if (mission.story.job) return 'Acaba primeiro o salo que tens a meio.';
  if (mission.carrying || player.busy) return 'Tens as mãos ocupadas.';
  if (ride?.state === 'in' && ride.moving) return 'Pára o jipe primeiro.';
  const k = mission.story.keep();
  trail(k.trail, k.steps ?? 0);
  if (!record(save, k, false)) return 'Este navegador não deixa guardar nada. Vê se estás numa janela privada.';
  safeAt = k.time;
  return '';
}

/** How far a game has got, so that going back to an earlier record of it can be told from going on. */
function trail(id = '', steps: number, over = false) {
  if (!id) return;
  const t = save.trails[id], k = Object.keys(save.trails);
  delete save.trails[id];
  save.trails[id] = { s: Math.max(steps, t?.s ?? 0), r: t?.r ?? 0, ...(over ? { over } : {}) };
  if (k.length > 24) delete save.trails[k[0]];
}
// ---- the stories
/** What had been drawn by lot when the story was told stays as it was, since the story may have shown some of it. */
let told: Secret | null = null;
/** What he has on him, taken out and looked at. */
const phone = new Phone(snd, (t) => hud.words(t));
/** The same one, in his pocket, once the mission is under way. */
const ringer = new Pocket(snd, hud);
ringer.advice = () => { const s = mission?.story; return s ? [...(s.near && ringer.state === 'talks' ? [AGAIN.perto[Math.floor(clock) % AGAIN.perto.length][0]] : []), ...s.advice()] : []; };
ringer.matter = () => { if (!mission?.lone) return !!mission?.story.consult(); mission.note('Ninguém atende.', 2.5); mission.story.tip(); return true; };
ringer.bad = () => state !== 'play' || !mission || mission.hot > 0 || mission.over || mission.story.talking || riddle.open || phone.open || player.hp <= 0
  // nobody rings in the middle of a chase; and once his voice has been heard behind a door he has nothing more to say
  || guards.some((g) => g.alive && !g.hidden && g.trek && !g.trek.done && g.trek.speed > 3) || mission.has.has('gravacao');
hud.busy = () => !!mission?.story.talking || riddle.open || phone.open;
const satchel: Bag = new Bag(new Showcase(renderer), snd, { bag, held: () => held, hold: (id) => { held = id; }, torch: () => { player.torch = !player.torch; }, green: () => goggles.on, see: see_ }, async (path, whole) => { const g = await fetchModel(path); return whole ? clone(g.scene) : g.scene; }, (t) => hud.words(t));
/** What only a story needs, by mission. It is let go again when the story is over. */
const extras = new Map<string, Promise<void>>();
const roll = new Map<string, GLTF>();
let videos: Record<string, string> | null = null;
/** Fetches the people and things of a story that the mission itself does not have. */
function cutting(id: string) {
  let p = extras.get(id);
  if (!p) extras.set(id, (p = Promise.all([...new Set(NEEDS[id] ?? [])].map(async (path) => { roll.set(path, await fetchModel(path)); })).then(async () => { videos ??= await fetch(`${BASE}filmes/filmes.json`).then((r) => r.json()).catch(() => ({})); })));
  p.catch(() => { extras.delete(id); });
  // the words come with the language, which may have changed since
  return p.then(() => recordings('filme_' + id));
}
/** Who and what of the place is in this picture of a story, and who has to step aside for it. */
function among(stage: NonNullable<Film['stage']>, anew: boolean) {
  const live = !!stage.shot.live;
  if (anew) recall();
  actors.visible = things_.visible = yard.visible = live;
  // what belongs to the mission itself is not part of the story
  if (mission?.local?.group) mission.local.group.visible = false;
  if (life) life.group.visible = !stage.shot.veil?.includes('carros');
  if (!live) return;
  crowd?.apart(stage.blocks, anew);
  for (const g of guards) if (!aside.has(g) && stage.blocks(g.pos.x, g.pos.z)) { aside.set(g, !!g.gun?.visible); g.rig.root.visible = false; if (g.gun) g.gun.visible = false; }
}
function studio(): Studio {
  const model = (path: string) => { const g = roll.get(path); if (!g) throw new Error(`the story did not ask for ${path}`); return g; };
  return {
    scene, cam, lens, level, fx, snd, lamp: player.spot, base: BASE,
    person: (n, probe, face) => { const src = model('people/' + n), man = dress(clone(src.scene), material(src, probe, { weave: true, lift: false, face })), far = lods.attach(man, n); caster(man); return { man, far }; },
    thing: (n, probe) => { const src = model(n.includes('/') ? n : 'props/' + n), o = dress(src.scene.clone(), material(src, probe, { metal: true })), far = lighter(o, n); caster(o); return { o, far }; },
    among, clearing: (spots) => level.flora?.clear(spots), veil: (names) => things.veil(names), door: (a, b) => things.pass(a, b), secret: { ...secret }, road: (level.data.road as [number, number, number][] | undefined) ?? [],
  };
}
/** Tells the story of a mission, and then goes on. The first time it has to be heard to its end. */
async function tell(m: MissionDef, then: (left: boolean) => void, id: string = m.id) {
  if (film) return;
  if (touch.on) void whole();
  snd.start();
  snd.volume(save.vol);
  capture();
  const veil = document.createElement('div');
  veil.className = 'film wait';
  document.body.append(veil);
  menu.close();
  hud.root.hidden = true;
  await cutting(id);
  const { spot, beacon, gun, rig } = player, home = [spot.color.getHex(), spot.penumbra] as const;
  scene.add(spot, spot.target);
  gun.visible = rig.root.visible = false;
  const over = (left: boolean) => {
    film = null;
    f.dispose();
    beacon.add(spot, spot.target); spot.intensity = 0;
    spot.color.setHex(home[0]);
    spot.penumbra = home[1];
    fx.light.color.setHex(0xffb066);
    fx.light.distance = 14;
    fx.light.intensity = 0;
    cam.up.set(0, 1, 0);
    state = 'menu';
    snd.sources(level.data.sources ?? [], level.big && !!level.flora && level.data.green === undefined && m.map === 'maiombe');
    snd.music(level.data.music ?? null);
    things.veil(null);
    level.flora?.clear(null);
    crowd?.apart(null); recall(); if (life) life.group.visible = true;
    if (mission?.local?.group) mission.local.group.visible = true;
    actors.visible = things_.visible = yard.visible = true;
    if (!left && !save.films.includes(id)) { save.films.push(id); store(save); }
    extras.delete(id);
    for (const path of NEEDS[id] ?? []) roll.delete(path);
    tidy(new Set([...cache.keys()].filter((k) => !(NEEDS[id] ?? []).includes(k) || kept.has(k) || [twin.worn, dressing].some((n) => n && k === 'people/' + n.split(':')[0]))));
    lens.cut();
    told = { ...secret };
    then(left);
    told = null;
  };
  const f = new Film(studio(), id, SHOTS[id], { seen: save.films.includes(id), subs: save.subs, vol: save.vol, aloud: !!save.tongue, tongue, finger: touch.on, som: MUSIC[id], place: id === 'fim' ? 'A aldeia' : m.title, when: id === 'fim' ? 'Dia 16, domingo' : `${m.province}. ${place.endsWith(DARK) ? '22:20, noite cerrada' : m.when}`, video: videos?.[id] && `${BASE}filmes/${videos[id]}`, done: over });
  f.resumed = () => { if (!locked()) capture(); };
  // every shader before the first picture, so that no cut has to wait
  for (const s of f.stages) s.group.visible = true;
  await lens.compile(scene, cam);
  for (const s of f.stages) s.group.visible = false;
  film = f;
  state = 'film';
  f.start();
  if (standing()) f.halt(true);
  veil.remove();
}
/** Starts the round. `story`: tell what led to it first. */
function enter(m: MissionDef | null, from?: Keep, story = false) {
  if (!ready || def !== m) return;
  if (story && m && SHOTS[m.id]) return void tell(m, (left) => { if (left) quit(); else enter(m); });
  goggled = false;
  night = !!m && place.endsWith(DARK);
  snd.start();
  snd.volume(save.vol);
  reset();
  hud.base = null;
  if (def) {
    stage(from?.secret ?? told ?? undefined);
    if (from) { [player.pos.x, player.pos.z, player.yaw] = from.at; if (from.at[3] !== undefined) { player.pos.y = from.at[3] as number; level.climbed(player.pos); } player.pos.y = level.ground(player.pos.x, player.pos.z); }
    if (from?.local) mission!.local?.load?.(from.local);
    if (from) fence?.load(new Set(from.done));
    safeAt = from?.time ?? 0;
    mission!.begin(from);
    const now = mission!;
    if (from) {
      // taking up the latest record is going on; an older one, or one from before the end, is going back
      const t = save.trails[now.trail];
      if (t && ((from.steps ?? 0) < t.s || t.over)) { t.r++; t.s = from.steps ?? 0; t.over = false; store(save); }
      now.rewinds = Math.max(now.rewinds, t?.r ?? 0);
    } else {
      save.tally.runs++;
      now.trail = Math.random().toString(36).slice(2, 10);
      void cloud.start(m!.id, now.level.n + 1).then((run) => { now.run = run; });
    }
  }
  else hud.course('', '', 0, () => ({ known: [], all: 0, now: '', notes: [] })), hud.goals([{ text: 'Neutraliza os cinco guardas', done: false }, { text: 'Volta à porta de entrada', done: false }], true);
  greet();
  state = 'play';
  snd.beep();
  menu.playing(m);
  // the first thing there is is a telephone that rings
  hud.way(0);
  const rings = () => { if (m) phone.ring(m.id, save.heard.includes(m.id), () => { if (!save.heard.includes(m.id)) { save.heard.push(m.id); store(save); } capture(); if (night) hud.note(touch.on ? 'Está escuro. Toca no botão da visão noturna (óculos) para veres no escuro, e onde estão os vigilantes. A lanterna denuncia-te.' : 'Está escuro. U liga a visão noturna: vês no escuro, e onde estão os vigilantes. F acende a lanterna, mas denuncia-te.', 11); }); };
  if (m && !from) { if (m.arrives && mission) { mission.s.fly('chega', rings); } else rings(); }
  facing_ = !!m && !from;
  resume();
}
function resume() {
  if (touch.on) void whole();
  menu.close();
  snd.hold(false);
  hud.root.hidden = false;
  if (pacer.rise()) apply();
  drag = false;
  capture();
}
function restart() { enter(def); }
function quit() {
  release();
  snd.cut(); snd.hold(false);
  state = 'menu';
  hud.root.hidden = true;
  reset();
  level.power(true);
  store(save);
  menu.open('inicio');
}
function options() {
  if (save.picked) void speak(save.tongue);
  taste();
  touch.lay();
  hud.subtitles = save.subs;
  hud.pinned = save.pin;
  snd.volume(save.vol);
  if (ready) choose();
}
hud.subtitles = save.subs;
hud.pinned = save.pin;

canvas.addEventListener('webglcontextlost', () => { release(); menu.open('erro', { error: 'A placa gráfica reiniciou. Pode acontecer quando o aparelho acorda ou fica sem memória. Recarrega a página para continuar: o que cumpriste está guardado.' }); });

const locked = () => document.pointerLockElement === canvas;
const release = () => document.exitPointerLock?.();
let edge = 0;
let drag = false; // fallback where the page is not allowed to capture the mouse
const playing = () => state === 'play' && !menu.visible && !satchel.open && !phone.open;
let promised = false, tried = 0;
/** The mouse's own counts, without the system's acceleration. */
let direct = false;
const mouse = new Mouse();
/** Hides the cursor and reads the mouse directly, without the system's acceleration where the browser can. */
function capture(raw = true, again = true) {
  tried = performance.now();
  // fingers have nothing to catch
  if (touch.on) { drag = false; return; }
  if (!canvas.requestPointerLock) { drag = true; return; }
  const p = canvas.requestPointerLock(raw && save.raw ? { unadjustedMovement: true } : undefined) as Promise<void> | undefined;
  promised = !!p;
  direct = false;
  p?.then(() => { direct = raw && save.raw; }).catch(() => {
    if (raw) return capture(false, again);
    drag = true;
    // browsers say no for a second after Esc, so ask once more by itself and then with every click
    if (again) setTimeout(() => { if (drag && playing()) capture(true, false); }, 1300);
  });
}
/** He goes through his things, or his notes. Until he is done, nothing happens around him. */
function rummage(tab: Tab) {
  if (!mission || !playing() || riddle.open || chart.open || player.hp <= 0) return;
  down.clear();
  mouse.clear();
  keys.fire = keys.ads = false;
  if (wind >= 0) release_();
  idle();
  satchel.look(mission, tab);
  if (locked()) release();
  hud.root.hidden = true;
}
satchel.closed = () => { if (state !== 'play') return; stale = true; lens.cut(); if (menu.visible) return; hud.root.hidden = false; capture(); };
function pause() {
  satchel.close();
  if (!playing()) return;
  down.clear();
  mouse.clear();
  keys.fire = keys.ads = false;
  idle();
  // what the camera writes would only shine through the menu
  hud.root.hidden = true;
  snd.hold(true);
  menu.open('pausa');
  stale = true;
}
document.addEventListener('pointerlockerror', () => { if (!promised) drag = true; });
document.addEventListener('pointerlockchange', () => { if (touch.on || satchel.open) return; if (locked()) { drag = false; lockedAt = performance.now(); if (film?.halted) film.halt(false); } else if (film) film.halt(true); else if (!drag) pause(); });
let lockedAt = -1e9, turned = 0, quick = 0, movedAt = 0, byPointer = -1e9;
function moved(e: MouseEvent) {
  if (!(locked() || drag) || !playing() || e.timeStamp - lockedAt < 40) return;
  // without raw counts, some systems report one huge jump when the hidden cursor is put back in the middle
  const v = Math.hypot(e.movementX, e.movementY) / Math.max(8, e.timeStamp - movedAt), odd = !direct && v > 45 && quick < 5;
  movedAt = e.timeStamp;
  quick = v;
  if (!odd) mouse.feed(e);
}
// pointer events tell when each report of the mouse was made; the others only how much there was in all
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; byPointer = performance.now(); moved(e); });
addEventListener('mousemove', (e) => {
  if (touch.on) { edge = 0; return; }
  if (performance.now() - byPointer > 150) moved(e);
  // without capture the cursor runs out of room, so the borders keep turning
  const u = (e.clientX / innerWidth) * 2 - 1;
  edge = Math.abs(u) > 0.72 ? Math.sign(u) * (Math.abs(u) - 0.72) * 3.5 : 0;
});
/** The trigger: fires, strikes, throws what is in the hand, or draws the gun first. */
function trigger(on: boolean) {
  if (!on) { keys.fire = false; return; }
  if (riddle.open || ride?.state === 'in') return;
  if (wind >= 0) release_(); else if (playing() && fists.wanted) fists.hit(); else if (!player.away) keys.fire = true;
}
addEventListener('mousedown', (e) => { if (menu.visible || touch.on) return; if (chart.open && mission && playing()) { chart.click(mission, e.button === 2); snd.tick(); return; } if (drag && playing() && performance.now() - tried > 1000) capture(true, false); if (riddle.open || ride?.state === 'in') return; if (e.button === 0) trigger(true); if (e.button === 2) keys.ads = save.toggle ? !keys.ads : true; });
addEventListener('mouseup', (e) => { if (touch.on) return; if (e.button === 0) keys.fire = false; if (e.button === 2 && !save.toggle) keys.ads = false; });
addEventListener('wheel', (e) => { if (playing() && riddle.reading) return riddle.scroll(e.deltaY); if (playing() && ride?.state !== 'in' && Math.abs(e.deltaY) > 3 && performance.now() - turned > 130) { turned = performance.now(); if (!player.away) player.wheel(e.deltaY < 0); } }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => { down.clear(); keys.fire = keys.ads = false; if (film) film.halt(true); else if (drag || touch.on) pause(); });
// telephones do not say that the window has lost the focus, only that nobody sees it any more
document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (film) film.halt(true); else pause(); });
document.addEventListener('fullscreenchange', () => { if (touch.on && !document.fullscreenElement) { if (film) film.halt(true); else pause(); } });
/** Held upright there is no room to play, so everything waits until it lies on its side again. */
const standing = () => touch.on && state !== 'menu' && upright();
matchMedia('(orientation: portrait)').addEventListener('change', () => { if (!touch.on || state === 'menu') return; stale = true; touch.drop(); if (standing()) idle(); film?.halt(standing()); });
hud.words = (t) => { const q = night ? dusk(t) : t; return touch.on ? spoken(q) : q; };
/** At night nobody is brought breakfast. */
const dusk = (t: string) => t.replace(/pequeno-almoço/g, 'jantar').replace(/o almoço/g, 'o jantar');
touch.changed = () => { riddle.finger = chart.finger = hud.slim = satchel.finger = touch.on; if (touch.on) { drag = false; if (locked()) release(); } else if (state !== 'menu') drag = true; hud.fit(); menu.fingers(touch.on); };
touch.changed();
turn(() => { if (film) film.leave(true); else quit(); });
chart.tapped = () => { if (mission && playing()) { chart.click(mission, false); snd.tick(); touch.buzz(8); } };
addEventListener('keydown', (e) => {
  if (menu.visible || film) return;
  if (phone.open && !menu.visible) { if (e.code !== 'Escape' || save.heard.includes(def?.id ?? '')) { e.preventDefault(); if (!e.repeat) phone.press(e.code); return; } }
  if (satchel.open) { if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (!e.repeat || e.code.startsWith('Arrow')) satchel.press(e.code); return; }
  if (e.code === 'Escape' && drag) return pause();
  if (['Space', 'Tab', 'KeyF', 'KeyR', 'KeyG', 'KeyH', 'Backspace'].includes(e.code)) e.preventDefault();
  if (riddle.open) { if (!e.repeat || e.code === 'Backspace') riddle.key(e.code); return; }
  if (!e.repeat) press_(e.code);
});
/** A key goes down, on a keyboard or on the glass. */
function press_(code: string) {
  down.add(code);
  fresh.add(code);
  // both hands are on the wheel
  if (aboard() && !['KeyF', 'KeyM', 'KeyN', 'KeyP', 'KeyO', 'KeyT', 'KeyY', 'KeyL', 'Tab'].includes(code)) return;
  if (code === 'Space' && hud.wide) { hud.way(0); return; }
  if (code === 'Space') leap();
  if (code === 'KeyC') keys.crouch = !keys.crouch;
  if (code === 'KeyP') hud.toggleFps();
  if (code === 'KeyY') over();
  if (code === 'KeyR') player.reload();
  if (code === 'KeyG') wind_();
  if (code === 'KeyH' && wind < 0 && letgo < 0) { const i = THROWS.findIndex((t) => t.id === held); for (let k = 1; k <= THROWS.length; k++) { const t = THROWS[(i + k) % THROWS.length]; if (bag[t.id]) { held = t.id; break; } } snd.click(0, 2600, 0.3); }
  if (code === 'Digit1') player.draw(player.carry[0]);
  if (code === 'Digit2') player.draw(player.carry[1]);
  if (code === 'Digit3') player.draw(player.carry[2]);
  if (code === 'Digit4') player.draw(player.carry[3]);
  if (code === 'KeyZ') player.hide();
  if (code === 'KeyT') mission?.scan();
  if (code === 'KeyL') ringer.press();
  if (code === 'KeyM' && mission) { if (!chart.open) chart.load(level, def!, plan_()); chart.toggle(); }
  if (code === 'KeyI' || code === 'KeyN') rummage(code === 'KeyI' ? 'coisas' : 'notas');
  if (code === 'KeyO') mission?.story.choose();
  if (code === 'Tab' && mission) hud.way(hud.wide ? 0 : 20);
  if (code === 'KeyU' && mission && !film) see_();
  if (code === 'KeyF') { player.torch = !player.torch; snd.click(0, 3000, 0.3); }
}
function lift_(code: string) { if (fresh.has(code)) brief.add(code); else down.delete(code); if (code === 'KeyG') release_(); }
addEventListener('keyup', (e) => lift_(e.code));

prepare(HALL !== 'edificio' ? null : MISSIONS.find((m) => import.meta.env.DEV && m.id === new URLSearchParams(location.search).get('missao')) ?? MISSIONS.find((m) => !save.best[m.id]) ?? MISSIONS[0]).catch((e) => { console.error(e); menu.open('erro', { error: 'Um dos ficheiros do jogo não chegou. Verifica a ligação e recarrega a página.' }); });

if (import.meta.env.DEV) Object.assign(window, { ops: { noise, quit, get ceu() { return ceu; }, get mexe() { return mexe; }, get mato() { return mato; }, sow, speak, press_, get trail() { return trail_; }, get crowd() { return crowd; }, get street() { return street; }, twin, over, phone, wait, touch, chart, satchel, rummage, tell, get film() { return film; }, press, cache, cloud, get fists() { return fists; }, get life() { return life; }, step, keys, down, cam, get player() { return player; }, get things() { return things; }, get guards() { return guards; }, get targets() { return targets; }, get mission() { return mission; }, get ride() { return ride; }, get throws() { return throws; }, wind_, release_, bag, hold(t: ThrowId) { held = t; }, ARSENAL, menu, hud, save, snd, props, MISSIONS, prepare, enter(m: MissionDef | null, climb: boolean | 'liga' = false, from?: Keep) { enter(m, from); if (climb !== 'liga') phone.drop(); if (!climb && ride) { ride.move(1204); const p = ride.spot(new THREE.Vector3(1.8, 0, 0.2)); player.pos.copy(p); } }, riddle, signs, cams, get secret() { return secret; }, POST, start() { state = 'play'; menu.close(); }, render: (dt = 0.016) => draw(dt), setLevel(l: number, scale = 1) { pacer.look = l; pacer.scale = scale; apply(); }, scene, benchmark, drawn, pacer, reset, stage, get lens() { return lens; }, get fx() { return fx; }, world, renderer, get level() { return level; }, get state() { return state; }, get drag() { return drag; }, get best() { return best; }, get result() { return result; }, isReady: () => ready } });
