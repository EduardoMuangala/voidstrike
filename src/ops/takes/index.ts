import type { Shot } from '../cinema';
import * as benguela from './benguela';
import * as huila from './huila';
import * as luanda from './luanda';
import * as maiombe from './maiombe';

/** The pictures of every story, by mission, and which models they ask for. */
export const SHOTS: Record<string, Shot[]> = { luanda: luanda.luanda, maiombe: maiombe.maiombe, benguela: benguela.benguela, huila: huila.huila };
export const NEEDS: Record<string, string[]> = { luanda: luanda.needs, maiombe: maiombe.needs, benguela: benguela.needs, huila: huila.needs };
