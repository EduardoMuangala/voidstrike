import type { Shot } from '../cinema';
import * as benguela from './benguela';
import * as huila from './huila';
import * as luanda from './luanda';
import * as maianga from './maianga';
import * as maiombe from './maiombe';
import * as saopaulo from './saopaulo';
import * as rangel from './rangel';
import * as mussulo from './mussulo';
import * as baia from './baia';
import * as fim from './fim';

/** The pictures of every story, by mission, and which models they ask for. */
export const SHOTS: Record<string, Shot[]> = { maianga: maianga.maianga, saopaulo: saopaulo.saopaulo, rangel: rangel.rangel, mussulo: mussulo.mussulo, baia: baia.baia, luanda: luanda.luanda, maiombe: maiombe.maiombe, benguela: benguela.benguela, huila: huila.huila, fim: fim.fim };
export const NEEDS: Record<string, string[]> = { maianga: maianga.needs, saopaulo: saopaulo.needs, rangel: rangel.needs, mussulo: mussulo.needs, baia: baia.needs, luanda: luanda.needs, maiombe: maiombe.needs, benguela: benguela.needs, huila: huila.needs, fim: fim.needs };
/** The music under each of them. */
export const MUSIC: Record<string, 'alto' | 'perto' | 'duro'> = { maianga: 'duro', saopaulo: 'perto', rangel: 'duro', mussulo: 'alto', baia: 'alto', luanda: 'perto', maiombe: 'alto', benguela: 'duro', huila: 'perto', fim: 'alto' };
