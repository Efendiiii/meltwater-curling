// Meltwater Curling Club — sheet geometry, teams and shot weights.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = { x: 64, y: 116, w: 1152, h: 486 };
export const HOUSE = { x: 1018, y: 359, rings: [152, 104, 58, 24] };
export const HACK = { x: 176, y: 359 };
export const STONE_R = 17;
export const STONES_PER_END = 6;
export const ENDS_IN_MATCH = 4;
export const FRICTION = 62;          // px/s^2 of ice drag on a sliding stone
export const HOG_X = 372;            // a stone that stops short of here is removed
export const BACK_X = 1196;          // a stone fully past here is out of play

export const TEAMS = {
  amber: { id: 'amber', name: 'AMBER', handle: '#f5a623', deep: '#b96a00', glow: '#ffd27a' },
  teal: { id: 'teal', name: 'TEAL', handle: '#12b5a5', deep: '#067a70', glow: '#7df0e2' },
};
export const otherTeam = (id) => (id === 'amber' ? 'teal' : 'amber');

// Release speed for each called weight, in px/s. The meter shows these zones.
export const WEIGHTS = [
  { name: 'GUARD', speed: 268 },
  { name: 'DRAW', speed: 322 },
  { name: 'HIT & STAY', speed: 408 },
  { name: 'TAKEOUT', speed: 512 },
];
export const SPEED_MIN = 210;
export const SPEED_MAX = 560;

export function weightName(speed) {
  let best = WEIGHTS[0];
  for (const w of WEIGHTS) if (Math.abs(w.speed - speed) < Math.abs(best.speed - speed)) best = w;
  return best.name;
}
