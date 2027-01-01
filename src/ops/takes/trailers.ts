import { P } from '../tales/baia';
import { aim, blast, brawl, burst, drive, face, fly, grab, hunt, leap, sneak, sprint, type Act } from './accao';

/**
 * The action of every trailer. The first `abre` of them open it, each in its first camera; for the climax all of them come back in their
 * other ones, and `fica` is what it ends on. `som`: which of the three pieces of music it is cut to.
 */
export interface Trailer { som: 'alto' | 'perto' | 'duro'; acts: Act[]; fica: number }
const ring = (a: number, r: number, turn = 0): [number, number, number] => [...P(a, r), -a + turn] as [number, number, number];
const BEACH = { look: 'noite' as const, key: 1.9 };
const DARK = { look: 'noite' as const };
export const TRAILERS: Record<string, Trailer> = {
  maianga: { som: 'duro', fica: 1, acts: [
    sprint([-43, -25.5, 90], 'palanca', ['capanga', 'capanga2']), face([-20, -24, 90], 'palanca'), drive([-36, -25.5, 90], 'candongueiro', { v: 17, w: 1.25 }), brawl([5, -30, 90], 'palanca', 'capanga'),
    burst([0, 0], ['capanga2', 'capanga']), leap([5, -30, 90], 'palanca'), face([-22.3, -14.2, 90], 'luzia', { notes: true, size: 0.94 }), fly([35, 24, -50], [0, 11, -28], [-20, 2, 0], [-30, 3, 6]), grab([0, 0], 'capanga', 'cofre', { size: 0.62 }),
  ] },
  saopaulo: { som: 'perto', fica: 1, acts: [
    sprint([-26.6, -12, 0], 'nando', ['capanga', 'capanga2']), face([-6, -32, 90], 'palanca', { rim: 0xffa040 }), hunt([-26, 16, 90], ['capanga', 'candimba', 'capanga2']), drive([-22, 36, 90], 'mota_gente', { v: 17, w: 0.8 }),
    leap([-22, 36, 90], 'nando'), brawl([-6, -32, 90], 'palanca', 'capanga2'), fly([-46, 15, 46], [-16, 8, 40], [10, 3, 32], [24, 4, 24]), burst([0, 0], ['candimba', 'capanga']), sneak([-10, 36, 90], 'nando', 'capanga'),
  ] },
  rangel: { som: 'duro', fica: 1, acts: [
    drive([1, -25, 90], 'camiao', { ...DARK, v: 15, from: -24, w: 1.5, lights: true }), face([6.4, -16.5], 'palanca', { ...DARK, key: 1.5 }), face([24.5, -13], 'doutora', { ...DARK, alarm: true, size: 0.95 }), sprint([1, -25, 90], 'palanca', ['capanga'], DARK),
    burst([0, 0], ['palanca'], { hex: 0xff9a4a }), blast([1, -25, 90], ['eletricista', 'relojoeiro'], DARK), brawl([1, -25, 90], 'palanca', 'fundidor', DARK), hunt([-19, -1, 90], ['capanga', 'fundidor'], DARK), leap([1, -25, 90], 'palanca', DARK),
  ] },
  mussulo: { som: 'alto', fica: 2, acts: [
    drive([22, -176, 62], 'lancha', { ...BEACH, key: 2.6, floor: 3.15, water: true, v: 15, from: -20, w: 1.8, y: -0.1, follow: { model: 'bote', gap: 12 } }), hunt([-25, 29, 90], ['capanga', 'vip', 'capanga'], BEACH), face([4, -30, 90], 'palanca', BEACH), sprint([3, -31, 90], 'palanca', ['capanga'], BEACH),
    fly([-26, 9, -30], [-8, 3.4, -14], [4, 1, 6], [8, 1.4, 10]), brawl([35, 13, 90], 'palanca', 'capanga', BEACH), blast([3, -31, 90], ['palanca', 'firmino'], BEACH), sneak([35, 13, 90], 'palanca', 'capanga', BEACH), burst([0, 0], ['palanca'], { hex: 0x8fd0ff }),
  ] },
  baia: { som: 'alto', fica: 3, acts: [
    leap([93.4, 3.6, 45], 'palanca'), drive([93.4, 3.6, 45], 'turismo', { v: 19, w: 1.1, follow: { model: 'jipe', gap: 8 } }), fly([-60, 42, 40], [-10, 24, 10], [50, 12, -30], [62, 20, -40]), face(ring(30, 131.4), 'palanca'),
    sprint([93.4, 3.6, 45], 'palanca', ['mala2', 'mala3']), burst([0, 0], ['mala1', 'mala4']), brawl([93.4, 3.6, 45], 'palanca', 'mala1'), grab([0, 0], 'faria', 'mala'), aim(ring(30, 131.4), 'mala4'), face(ring(14, 162.6), 'faria', { alarm: true }),
  ] },
  luanda: { som: 'perto', fica: 1, acts: [
    drive([-9, -38, 90], 'mota_gente', { ...DARK, v: 18, w: 0.8 }), face([7, -45.2, -90], 'palanca', DARK), fly([40, 17, -52], [8, 8, -42], [-20, 3, -30], [-26, 2, -10]), sprint([-9, -38, 90], 'palanca', ['convidado', 'marinheiro'], DARK),
    grab([0, 0], 'dario'), leap([-9, -38, 90], 'palanca', DARK), brawl([7, -38, 90], 'palanca', 'marinheiro', DARK), burst([0, 0], ['palanca']), drive([7, -38, 90], 'jipe', { ...DARK, v: 17, lights: true, follow: { model: 'jipe', gap: 8 } }), face([7, -38, 90], 'dario', { ...DARK, alarm: true }),
  ] },
  maiombe: { som: 'alto', fica: 1, acts: [
    sprint([2, -31, 135], 'palanca', ['capanga', 'capanga2']), face([-17, 9, 90], 'palanca', { hex: 0xd8f0c0 }), blast([-8, 9, 90], ['palanca', 'operario']), hunt([-15, 9, 90], ['capanga', 'operario2', 'capanga2']),
    drive([-15, 9, 90], 'camiao', { v: 11, w: 1.4, lights: true }), brawl([-17, 9, 90], 'palanca', 'capanga2'), face([27, -57], 'baltazar', { alarm: true }), sneak([-12, 9, 90], 'palanca', 'capanga'), grab([0, 0], 'operario', 'taca', { wood: true }), burst([0, 0], ['palanca']),
  ] },
  benguela: { som: 'duro', fica: 2, acts: [
    drive([-48, -46, 90], 'camiao', { v: 15, from: -24, w: 1.5, follow: { model: 'jipe', gap: 10 } }), sprint([8, -34, 90], 'palanca', ['estivador', 'estivador2']), face([6, 32], 'palanca'), brawl([8, -34, 90], 'palanca', 'estivador2'),
    fly([-50, 22, 70], [-8, 11, 52], [10, 4, 30], [30, 5, 10]), blast([-48, -46, 90], ['operario', 'palanca']), leap([8, -34, 90], 'palanca'), hunt([8, -34, 90], ['estivador', 'operario2', 'estivador2']), face([6, 32], 'duarte', { act: 'phone' }), burst([0, 0], ['palanca']),
  ] },
  huila: { som: 'perto', fica: 2, acts: [
    drive([0, -40, 0], 'jipe', { v: 18, w: 1, follow: { model: 'jipe', gap: 9 } }), fly([0, 20, -62], [4, 5.5, -26], [0, 4, 0], [0, 3, 4]), face([0, -22, 180], 'palanca'), sprint([0, -44, 0], 'palanca', ['capanga', 'capanga2']),
    blast([0, -33, 0], ['palanca']), brawl([0, -24, 0], 'palanca', 'capanga'), grab([0, 0], 'vip'), leap([0, -40, 0], 'palanca'), burst([0, 0], ['capanga', 'capanga2']), aim([0, -24, 180], 'capanga2'), face([0, -24, 180], 'varela', { rim: 0xffb060 }),
  ] },
  // no blows here: everybody runs, but towards him
  fim: { som: 'alto', fica: 1, acts: [
    drive([0, -40, 0], 'jipe', { v: 17, from: -27 }), sprint([269, 13, -90], 'nando', ['paulina'], { v: 4.6 }), face([269, 13, -90], 'palanca', { rim: 0xffb060 }), grab([0, 0], 'palanca'),
    fly([0, 20, -62], [4, 5.5, -26], [0, 4, 0], [0, 3, 4]), sprint([262, 16, -90], 'pescador', ['peixeira', 'luzia'], { v: 4.2 }), face([269, 13, -90], 'firmino', { rim: 0xffb060 }),
  ] },
};
