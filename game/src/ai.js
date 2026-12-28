// The teal skip: reads the house, calls a draw, a guard or a takeout,
// and throws it with human error so ends stay winnable.
import { HOUSE, HACK, STONE_R } from './config.js';
import { predictPath } from './physics.js';

const distToButton = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);

export function countingStone(stones) {
  const inHouse = stones.filter((s) => s.live && distToButton(s) <= HOUSE.rings[0] + STONE_R);
  if (!inHouse.length) return null;
  return inHouse.sort((a, b) => distToButton(a) - distToButton(b))[0];
}

export function scoreEnd(stones) {
  const best = countingStone(stones);
  if (!best) return { team: null, points: 0 };
  const rivalBest = Math.min(...stones
    .filter((s) => s.live && s.team !== best.team)
    .map(distToButton), Infinity);
  const points = stones.filter((s) =>
    s.live && s.team === best.team &&
    distToButton(s) <= HOUSE.rings[0] + STONE_R &&
    distToButton(s) < rivalBest).length;
  return { team: best.team, points };
}

// Pick a target point and weight. Aim is corrected for curl by simulating
// the throw and nudging the angle until the rest point lands on target.
export function planAiShot(stones, stonesLeft, rng) {
  const shot = countingStone(stones);
  const mine = stones.filter((s) => s.live && s.team === 'teal');
  let target, speed, call;
  if (shot && shot.team === 'amber' && distToButton(shot) < 120 && stonesLeft <= 4) {
    target = { x: shot.x, y: shot.y }; speed = 492; call = 'TAKEOUT';
  } else if (shot && shot.team === 'teal' && mine.length >= 2 && stonesLeft > 2) {
    target = { x: HOUSE.x - 235, y: HOUSE.y + (rng() < 0.5 ? -46 : 46) }; speed = 272; call = 'GUARD';
  } else {
    target = { x: HOUSE.x + (rng() - 0.5) * 70, y: HOUSE.y + (rng() - 0.5) * 90 };
    speed = 322; call = 'DRAW';
  }
  const spin = rng() < 0.5 ? -1 : 1;
  let angle = Math.atan2(target.y - HACK.y, target.x - HACK.x);
  for (let i = 0; i < 6; i++) {
    const { rest } = predictPath(HACK.x, HACK.y, angle, speed, spin);
    angle += Math.atan2(target.y - HACK.y, target.x - HACK.x) -
             Math.atan2(rest.y - HACK.y, rest.x - HACK.x);
  }
  // Human error: a touch of angle and weight wobble.
  angle += (rng() + rng() - 1) * 0.011;
  speed *= 1 + (rng() + rng() - 1) * 0.022;
  return { angle, speed, spin, call };
}
