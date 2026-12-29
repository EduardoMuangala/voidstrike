import * as THREE from 'three';
import { PISTOL_L, type Clasp, type Hold } from './hands';
import { GRIP } from './rig';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export type GunId = 'carbine' | 'shotgun' | 'marksman' | 'pistol' | 'classica' | 'revolver' | 'ak';
export interface Weapon {
  id: GunId;
  name: string;
  about: string;
  auto: boolean;
  /** Seconds between shots, and for a new magazine (or one shell). */
  gap: number;
  reload: number;
  single?: boolean;
  /** Fires darts that send to sleep. `push`: how hard they hit; `slow`: whoever is hit in the body stays on his feet for a moment. */
  dart?: { push: number; slow: boolean };
  /** Six chambers instead of a magazine: nothing jumps out until it is opened. */
  drum?: boolean;
  size: number;
  reserve: number;
  head: number; body: number; limb: number;
  pellets: number;
  /** Radians the shots stray: always, and more from the hip. */
  cone: number;
  hipCone: number;
  /** Climb of the camera, jolt of the gun and of the picture. */
  climb: number;
  kick: number;
  shock: number;
  /** How far the shot is heard, and how bright the muzzle is. */
  noise: number;
  flash: number;
  /** Enlargement while aiming, chosen with the wheel. */
  zoom: number[];
  scope: boolean;
  /** Reflector pane, where there is one. */
  pane?: { at: THREE.Vector3; size: number };
  sight: THREE.Vector3;
  muzzle: THREE.Vector3;
  port: THREE.Vector3;
  /** Distance from the eye to the sight, and where the gun hangs from the hip. */
  relief: number;
  hip: THREE.Vector3;
  left: Clasp;
  /** How far the fingers are closed, where it is not the usual way. */
  holdL?: Hold;
  /** Where the left hand goes to reload. */
  feed: THREE.Vector3;
}
export const ARSENAL: Record<GunId, Weapon> = {
  carbine: {
    id: 'carbine', name: 'Carabina', about: 'Automática e calada. Serve para qualquer maka.', auto: true, gap: 0.082, reload: 2.35, size: 30, reserve: 90, head: 200, body: 42, limb: 26, pellets: 1, cone: 0.0008, hipCone: 0.006,
    climb: 1.25, kick: 1.7, shock: 0.75, noise: 9, flash: 9, zoom: [1.25, 2.5], scope: false, pane: { at: V(0, 0.1105, 0.045), size: 1 }, sight: V(0, 0.1105, 0.045), muzzle: V(0, 0.045, 0.59), port: V(-0.03, 0.05, 0.06), relief: 0.225, hip: V(), left: GRIP.L, feed: V(0.005, -0.150, -0.172),
  },
  shotgun: {
    id: 'shotgun', name: 'Caçadeira', about: 'Nove bagos por tiro. De perto não é preciso segundo, mas a banda inteira ouve.', auto: false, gap: 0.86, reload: 0.58, single: true, size: 7, reserve: 28, head: 34, body: 19, limb: 12, pellets: 9, cone: 0.034, hipCone: 0.020,
    climb: 4.6, kick: 4.6, shock: 1.6, noise: 40, flash: 46, zoom: [1.2], scope: false, sight: V(0, 0.0835, -0.018), muzzle: V(0, 0.056, 0.585), port: V(-0.03, 0.045, 0.05), relief: 0.19, hip: V(0, 0.012, 0.01), left: { p: V(0, 0.022, 0.300), f: GRIP.L.f, t: GRIP.L.t }, feed: V(0.02, 0.0, -0.22),
  },
  marksman: {
    id: 'marksman', name: 'Sniper silenciosa', dart: { push: 5.4, slow: false }, about: 'Alta precisão, com silenciador e mira telescópica até 14 vezes, que mede a distância. Um dardo, e quem o leva adormece logo. Ninguém ouve nada. A roda do rato aproxima e afasta.', auto: false, gap: 0.62, reload: 2.7, size: 8, reserve: 40, head: 200, body: 200, limb: 200, pellets: 1, cone: 0.0001, hipCone: 0.030,
    climb: 2.2, kick: 3.0, shock: 0.8, noise: 0, flash: 3, zoom: [4, 8, 14], scope: true, sight: V(0, 0.1165, -0.110), muzzle: V(0, 0.045, 0.75), port: V(-0.03, 0.05, 0.07), relief: 0.085, hip: V(0, -0.015, -0.02), left: { p: V(0, 0.038, 0.300), f: GRIP.L.f, t: GRIP.L.t }, feed: V(0.004, -0.10, -0.17),
  },
  pistol: {
    id: 'pistol', name: 'Pistola silenciosa', dart: { push: 3.4, slow: true }, about: 'Atira dardos de dormir, e ninguém a ouve, nem quem estiver ao lado. Só para quando não houver outro remédio: se te virem com ela na mão, disparam.', auto: false, gap: 0.34, reload: 1.7, size: 12, reserve: 120, head: 200, body: 200, limb: 200, pellets: 1, cone: 0.0014, hipCone: 0.010,
    climb: 2.4, kick: 3.0, shock: 0.7, noise: 0, flash: 3, zoom: [1.25, 1.9], scope: false, pane: { at: V(0, 0.0615, -0.013), size: 0.62 }, sight: V(0, 0.0615, -0.013), muzzle: V(0, 0.030, 0.30), port: V(-0.01, 0.045, 0.04), relief: 0.43, hip: V(0.035, 0.02, 0.17), left: PISTOL_L, holdL: PISTOL_L.hold, feed: V(0.0, -0.09, -0.02),
  },
  classica: {
    id: 'classica', name: 'Pistola clássica', dart: { push: 5.2, slow: true }, about: 'Toda em aço, pesada, com o cão à vista e mira de ponto. Também atira dardos de dormir, mas dá coice, e ouve-se bem longe.', auto: false, gap: 0.30, reload: 1.9, size: 8, reserve: 64, head: 200, body: 200, limb: 200, pellets: 1, cone: 0.0018, hipCone: 0.013,
    climb: 4.6, kick: 5.2, shock: 1.25, noise: 32, flash: 32, zoom: [1.25, 1.9], scope: false, pane: { at: V(0, 0.0615, -0.001), size: 0.62 }, sight: V(0, 0.0615, -0.001), muzzle: V(0, 0.0305, 0.145), port: V(-0.01, 0.042, 0.04), relief: 0.44, hip: V(0.035, 0.022, 0.15), left: PISTOL_L, holdL: PISTOL_L.hold, feed: V(0.0, -0.09, -0.02),
  },
  revolver: {
    id: 'revolver', name: 'Revólver', dart: { push: 7.0, slow: false }, about: 'Seis dardos grossos num tambor, e mira de ponto. Quem leva um cai logo, mas o estrondo acorda o bairro inteiro, e carregar demora.', auto: false, gap: 0.46, reload: 2.7, drum: true, size: 6, reserve: 36, head: 200, body: 200, limb: 200, pellets: 1, cone: 0.0010, hipCone: 0.015,
    climb: 7.0, kick: 7.2, shock: 1.75, noise: 46, flash: 46, zoom: [1.25, 1.9], scope: false, pane: { at: V(0, 0.0680, 0.021), size: 0.62 }, sight: V(0, 0.0680, 0.021), muzzle: V(0, 0.0346, 0.170), port: V(0.03, 0.01, 0.0), relief: 0.45, hip: V(0.035, 0.018, 0.14), left: PISTOL_L, holdL: PISTOL_L.hold, feed: V(0.030, 0.012, -0.03),
  },
  ak: {
    id: 'ak', name: 'Carabina curva', about: 'A arma dos seguranças. Bate forte, e ouve-se na outra ponta da banda.', auto: true, gap: 0.10, reload: 2.7, size: 30, reserve: 30, head: 300, body: 58, limb: 34, pellets: 1, cone: 0.0022, hipCone: 0.012,
    climb: 2.4, kick: 2.9, shock: 1.2, noise: 44, flash: 44, zoom: [1.25], scope: false, sight: V(0, 0.0925, 0.130), muzzle: V(0, 0.045, 0.61), port: V(-0.03, 0.045, 0.06), relief: 0.30, hip: V(0, 0.004, 0), left: { p: V(0, 0.030, 0.275), f: GRIP.L.f, t: GRIP.L.t }, feed: V(0.005, -0.150, -0.172),
  },
};
/** What he carries hidden in every mission. */
export const SIDEARMS: GunId[] = ['pistol', 'marksman', 'classica', 'revolver'];
export const PRIMARY: GunId[] = ['carbine', 'shotgun', 'marksman'];

export type ThrowId = 'capsula' | 'fumo' | 'atordoar' | 'fragmentacao';
export interface Throwable { id: ThrowId; name: string; model: string | null; /** Seconds until it goes off (0 on landing). */ fuse: number; count: number }
export const THROWS: Throwable[] = [
  { id: 'capsula', name: 'Cápsula', model: null, fuse: 0, count: 6 },
  { id: 'fumo', name: 'Fumo', model: 'smoke', fuse: 1.3, count: 2 },
  { id: 'atordoar', name: 'Atordoamento', model: 'flash', fuse: 1.7, count: 2 },
  { id: 'fragmentacao', name: 'Fragmentação', model: 'frag', fuse: 3.4, count: 2 },
];
