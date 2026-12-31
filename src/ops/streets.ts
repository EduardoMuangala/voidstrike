import type { StreetDef } from './street';

const S = Math.PI, N = 0;
/** The streets of each map: kerbs, zebras with lights, and stops. The shelter looks towards the road; traffic towards +x keeps to the +z side. */
export const STREETS: Record<string, StreetDef> = {
  ilha: { kerb: [-33, -44], cross: [2], stops: [{ at: [-18, -31.6], turn: S }, { at: [24, -45.6], turn: N, rank: true }] },
  porto: { kerb: [-41, -49.6], cross: [-7], stops: [{ at: [32, -39.6], turn: S, rank: true }, { at: [-26, -51.6], turn: N }] },
  maianga: { kerb: [-23, -31], cross: [0], stops: [{ at: [14, -21.4], turn: S, rank: true }, { at: [-8, -33.0], turn: N, bare: true }] },
  saopaulo: { kerb: [-21.6, -30], cross: [0], stops: [{ at: [25, -20.4], turn: S, rank: true }, { at: [-24, -32.2], turn: N, bare: true }] },
  rangel: { kerb: [-23.4, -30.4], cross: [6.6], stops: [{ at: [-13, -21.7], turn: S, rank: true }, { at: [20, -32.0], turn: N, bare: true }] },
  mussulo: { kerb: [-219.5, -232.5], cross: [2], stops: [{ at: [-24, -219.6], turn: S, bare: true }] },
  // the village at the foot of the mountain
  leba: { stops: [{ at: [287.6, 17.2], turn: -0.3 }] },
};
