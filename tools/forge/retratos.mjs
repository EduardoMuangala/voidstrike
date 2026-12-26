// The pictures in the files on the targets: the model itself in the light of a studio, with the place out of focus behind.
// `node retratos.mjs [names]` writes public/ops/people/<name>.webp. Needs Playwright, and the game being served at LUGAR.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.env.PASTA ?? new URL('../../public/ops/people/', import.meta.url).pathname, DIR = process.env.MODELOS ?? new URL('../../public/ops/people/', import.meta.url).pathname;
const at = process.env.LUGAR ?? 'http://localhost:5173/';
// yaw of the body, turn and tilt of the head, where the key light stands, the place
const POSE = {
  faria: { yaw: -22, turn: 10, tilt: 1, nod: 1, key: [-1.5, 1.1, 1.6], map: 'baia', at: .4, warm: 0xffd9a8, rim: 0xffc98a, y: 1.668, power: 30 },
  dario: { yaw: 24, turn: -10, tilt: 2, nod: -2, key: [1.5, 1.1, 1.6], map: 'ilha', warm: 0xffd2a0, rim: 0xff8f5a, y: 1.668, at: .3 },
  duarte: { yaw: -22, turn: 12, tilt: -1, nod: 1, key: [-1.4, 1.2, 1.6], map: 'porto', at: .35, power: 28, warm: 0xfff0dc, rim: 0xbfe0ff, y: 1.668 },
  vip: { yaw: 26, turn: -14, tilt: 0, nod: 0, key: [1.5, 1.3, 1.5], map: 'leba', at: .62, power: 30, warm: 0xffe2bd, rim: 0xffc98a, y: 1.668 },
  varela: { yaw: -26, turn: 12, tilt: 1, nod: 2, key: [-1.6, 1.0, 1.5], map: 'leba', warm: 0xfff4e6, rim: 0x9cc8ff, y: 1.668, at: .2, power: 36 },
  baltazar: { yaw: 22, turn: -8, tilt: -2, nod: 0, key: [1.4, 0.7, 1.7], map: 'maiombe', warm: 0xfff2d8, rim: 0xf0f4dc, y: 1.690, at: .5, power: 40 },
};
const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(POSE), W = 720, H = 900;
const page = (n) => { const q = POSE[n] ?? { yaw: 20, turn: -8, tilt: 0, nod: 0, key: [1.4, 1.1, 1.6], map: 'porto', at: 0.4, warm: 0xfff0dc, rim: 0xbfe0ff, y: 1.678 }; return `<!doctype html><body style="margin:0;background:#222"><canvas id="c" width="${W}" height="${H}" style="display:block"></canvas>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>
<script type="module">
import * as T from 'three';
import { GLTFLoader } from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from '/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
const q = ${JSON.stringify(q)};
const r = new T.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true }); r.setPixelRatio(1);
r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = q.expo ?? 1.0; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
const s = new T.Scene();
// the place, thrown out of focus
const im = await new T.ImageLoader().loadAsync('/ops/maps/' + q.map + '/photo.webp'), cv = document.createElement('canvas'); cv.width = 180; cv.height = 225;
const g2 = cv.getContext('2d'); g2.filter = 'blur(5px) saturate(1.15) brightness(' + (q.bright ?? .85) + ')'; const k = im.height / 225, at = (q.at ?? .5) * (im.width - 180 * k); g2.drawImage(im, at, 0, 180 * k, im.height, -14, -14, 208, 253);
const bg = new T.CanvasTexture(cv); bg.colorSpace = T.SRGBColorSpace; bg.magFilter = T.LinearFilter; s.background = bg;
const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.42;
const o = (await new GLTFLoader().loadAsync('/modelo.glb')).scene; s.add(o); const D = Math.PI / 180, B = (n) => o.getObjectByName(n);
o.rotation.y = q.yaw * D;
o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const t = m.material; t.metalnessMap = null; t.metalness = 0; t.aoMapIntensity = 1; t.envMapIntensity = 1; } });
// arms down, and a head that is not nailed on
for (const [a, z] of [['armL', -1], ['armR', 1]]) if (B(a)) { B(a).rotation.z = z * 20 * D; B(a).rotation.x = 6 * D; }
if (B('neck')) B('neck').rotation.set(q.nod * 0.5 * D, q.turn * 0.45 * D, q.tilt * 0.5 * D); if (B('head')) B('head').rotation.set(q.nod * 0.5 * D, q.turn * 0.55 * D, q.tilt * 0.5 * D);
const L = (c, i, p, sh) => { const l = new T.SpotLight(c, i, 0, 0.5, 0.9, 2); l.position.set(p[0], 1.62 + p[1], p[2]); l.target.position.set(0, 1.6, 0); s.add(l, l.target); if (sh) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0002; l.shadow.normalBias = 0.0012; l.shadow.radius = 5; l.shadow.camera.near = 0.5; l.shadow.camera.far = 5; } };
L(q.warm, q.power ?? 34, q.key, true); L(0xcfe0ff, 7, [-q.key[0] * 1.1, 0.2, 1.8]); L(q.rim, 40, [-q.key[0] * 1.1, 0.9, -1.5]); L(0xffffff, 12, [q.key[0], 1.1, -1.6]);
const c = new T.PerspectiveCamera(12.4, ${W / H}, 0.05, 20); c.position.set(0, q.y + 0.03, 1.62); c.lookAt(q.dx ?? 0, q.y, 0);
o.updateMatrixWorld(true); r.render(s, c); window.pronto = r.domElement.toDataURL('image/webp', 0.86);
</script></body>`; };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const n of names) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('ERRO', e.message));
  await p.route('**/ver.html', (q) => q.fulfill({ contentType: 'text/html', body: page(n) }));
  await p.route('**/modelo.glb', (q) => q.fulfill({ contentType: 'model/gltf-binary', body: fs.readFileSync(DIR + n + '.glb') }));
  await p.goto(at + 'ver.html'); await p.waitForFunction('window.pronto', null, { timeout: 60000 });
  const d = Buffer.from((await p.evaluate(() => window.pronto)).split(',')[1], 'base64'); fs.writeFileSync(`${out}/${n}.webp`, d); console.log(n, `${Math.round(d.length / 1024)} KB`); await p.close();
}
await b.close();
