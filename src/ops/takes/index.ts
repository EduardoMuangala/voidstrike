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
import { TRAILERS } from './trailers';

/** The pictures of every story, by mission, and which models they ask for. */
export const SHOTS: Record<string, Shot[]> = { maianga: maianga.maianga, saopaulo: saopaulo.saopaulo, rangel: rangel.rangel, mussulo: mussulo.mussulo, baia: baia.baia, luanda: luanda.luanda, maiombe: maiombe.maiombe, benguela: benguela.benguela, huila: huila.huila, fim: fim.fim };
export const NEEDS: Record<string, string[]> = { maianga: maianga.needs, saopaulo: saopaulo.needs, rangel: rangel.needs, mussulo: mussulo.needs, baia: baia.needs, luanda: luanda.needs, maiombe: maiombe.needs, benguela: benguela.needs, huila: huila.needs, fim: fim.needs };
for (const id in TRAILERS) NEEDS[id] = [...new Set([...NEEDS[id], ...TRAILERS[id].acts.flatMap((a) => a.cast)])];
export { TRAILERS };
