// Meltwater Curling Club — match flow: aim, release, sweep, score the end.
// You skip the amber stones against the teal AI over four ends; the hammer
// (last stone) passes to the team that did not score.
import { VIEW, HOUSE, HACK, STONES_PER_END, ENDS_IN_MATCH, HOG_X, TEAMS, otherTeam, SPEED_MIN, SPEED_MAX } from './config.js';
import { makeStone, predictPath, settleStones, anyMoving, outOfPlay, speedOf } from './physics.js';
import { planAiShot, scoreEnd, countingStone } from './ai.js';
import { drawArena, drawIce, drawTrail, drawStone, drawSweeper, drawBrushTrail, drawAim, drawScoreboard, drawControls, drawBanner } from './render.js';
import { wakeAudio, stoneClack, setRumble, crowdCheer } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
let rngState = Number(params.get('seed') || 7) >>> 0;
const rng = () => (rngState = (rngState * 1664525 + 1013904223) >>> 0) / 4294967296;

const state = {
  phase: 'aim',            // aim | slide | sweep | ai-wait | end-banner | match-banner
  end: 1, ends: ENDS_IN_MATCH,
  hammer: 'amber',
  score: { amber: 0, teal: 0 },
  endScores: [],
  stones: [],
  left: { amber: STONES_PER_END, teal: STONES_PER_END },
  turn: 'teal',
  aimAngle: 0, speed: 322, spin: 1,
  sweep: 0, brushMarks: [], sweepPhase: 0,
  message: 'Your stone. Aim for the button!',
  banner: null, bannerUntil: 0,
  thrown: null, aiTimer: 0, time: 0,
};

function status(text) {
  state.message = text;
  document.getElementById('status').textContent = text;
}

function startEnd() {
  state.stones = [];
  state.left = { amber: STONES_PER_END, teal: STONES_PER_END };
  state.turn = otherTeam(state.hammer);
  state.brushMarks = [];
  nextTurn();
}

function nextTurn() {
  if (state.left.amber === 0 && state.left.teal === 0) return finishEnd();
  if (state.left[state.turn] === 0) state.turn = otherTeam(state.turn);
  if (state.turn === 'amber') {
    state.phase = 'aim';
    status(state.left.amber === 1 && state.hammer === 'amber'
      ? 'Last stone — the hammer is yours. Make it count!'
      : 'Your stone. Mouse aims, wheel sets weight, click releases.');
  } else {
    state.phase = 'ai-wait';
    state.aiTimer = state.time + 1.15;
    status('Teal skip is reading the house…');
  }
}

function release(team, angle, speed, spin, call) {
  const stone = makeStone(team, HACK.x, HACK.y);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.thrown = true;
  stone.sweeping = true;
  state.stones.push(stone);
  state.thrown = stone;
  state.left[team]--;
  state.phase = team === 'amber' ? 'sweep' : 'slide';
  status(call ? `Teal calls ${call.toLowerCase()}…` : 'Stone away — sweep to stretch it and hold the line!');
}

function finishThrow() {
  const stone = state.thrown;
  if (stone && stone.live && stone.x < HOG_X && !state.stones.some((s) => s !== stone && s.live && Math.hypot(s.x - stone.x, s.y - stone.y) < 60)) {
    stone.live = false;
    status('Hogged! Short of the hog line, that stone comes off.');
  }
  for (const s of state.stones) if (s.live && outOfPlay(s)) s.live = false;
  state.thrown = null;
  setRumble(0);
  state.turn = otherTeam(state.turn);
  nextTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.endScores.push(result);
  if (result.team) {
    state.score[result.team] += result.points;
    state.hammer = otherTeam(result.team);
  }
  const headline = result.team
    ? `${TEAMS[result.team].name} SCORES ${result.points}`
    : 'BLANK END';
  if (state.end >= state.ends) {
    state.phase = 'match-banner';
    const winner = state.score.amber === state.score.teal ? null
      : state.score.amber > state.score.teal ? 'amber' : 'teal';
    state.banner = {
      title: winner ? `${TEAMS[winner].name} WINS THE MATCH!` : 'A DRAWN MATCH!',
      lines: [
        `Final score — Amber ${state.score.amber} · Teal ${state.score.teal}`,
        state.endScores.map((e, i) => `End ${i + 1}: ${e.team ? TEAMS[e.team].name + ' ' + e.points : 'blank'}`).join('   '),
        'Click or press R for a new match.',
      ],
    };
    if (winner === 'amber') crowdCheer();
    status(state.banner.title);
  } else {
    state.phase = 'end-banner';
    state.bannerUntil = state.time + 3.4;
    state.banner = {
      title: headline,
      lines: [
        `Score — Amber ${state.score.amber} · Teal ${state.score.teal}`,
        `${TEAMS[state.hammer].name} takes the hammer into end ${state.end + 1}.`,
      ],
    };
    status(headline);
  }
}

function newMatch() {
  state.end = 1; state.score = { amber: 0, teal: 0 };
  state.endScores = []; state.hammer = 'amber'; state.banner = null;
  startEnd();
}

// ---- input -------------------------------------------------------------
let mouse = { x: HOUSE.x, y: HOUSE.y, lastX: 0, lastY: 0, energy: 0 };
let shiftHeld = false;

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.w / rect.width,
    y: (event.clientY - rect.top) * VIEW.h / rect.height,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  mouse.energy = Math.min(1, mouse.energy + Math.hypot(p.x - mouse.lastX, p.y - mouse.lastY) / 260);
  mouse.lastX = p.x; mouse.lastY = p.y;
  mouse.x = p.x; mouse.y = p.y;
  if (state.phase === 'aim') {
    state.aimAngle = Math.atan2(p.y - HACK.y, Math.max(p.x, HACK.x + 60) - HACK.x);
    state.aimAngle = Math.max(-0.34, Math.min(0.34, state.aimAngle));
  }
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (state.phase === 'aim') {
    state.speed = Math.max(SPEED_MIN, Math.min(SPEED_MAX, state.speed - Math.sign(event.deltaY) * 7));
  }
}, { passive: false });

canvas.addEventListener('pointerdown', () => {
  wakeAudio();
  if (state.phase === 'aim') release('amber', state.aimAngle, state.speed, state.spin);
  else if (state.phase === 'match-banner') newMatch();
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'shift') shiftHeld = true;
  wakeAudio();
  if (state.phase === 'aim') {
    if (key === 'a' || key === 'q') state.spin = -1;
    if (key === 'd' || key === 'e') state.spin = 1;
    if (key === 'w' || key === 'arrowup') state.speed = Math.min(SPEED_MAX, state.speed + 7);
    if (key === 's' || key === 'arrowdown') state.speed = Math.max(SPEED_MIN, state.speed - 7);
    if (key === 'arrowleft') state.aimAngle = Math.max(-0.34, state.aimAngle - 0.006);
    if (key === 'arrowright') state.aimAngle = Math.min(0.34, state.aimAngle + 0.006);
    if (key === ' ' || key === 'enter') { event.preventDefault(); release('amber', state.aimAngle, state.speed, state.spin); }
  }
  if (key === 'r' && state.phase === 'match-banner') newMatch();
});
addEventListener('keyup', (event) => { if (event.key.toLowerCase() === 'shift') shiftHeld = false; });

// ---- simulation ----------------------------------------------------------
function update(dt) {
  state.time += dt;
  mouse.energy = Math.max(0, mouse.energy - dt * 1.7);
  state.sweep = state.phase === 'sweep'
    ? Math.min(1, mouse.energy + (shiftHeld ? 0.85 : 0))
    : state.phase === 'slide' ? 0.55 : 0;
  state.sweepPhase += dt * (6 + state.sweep * 22);

  if (state.phase === 'ai-wait' && state.time >= state.aiTimer) {
    const plan = planAiShot(state.stones, state.left.teal, rng);
    release('teal', plan.angle, plan.speed, plan.spin, plan.call);
  }
  if (state.phase === 'slide' || state.phase === 'sweep') {
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      settleStones(state.stones, dt / steps, state.sweep, (hit) => stoneClack(hit));
    }
    const thrown = state.thrown;
    if (thrown && thrown.live && speedOf(thrown) > 0) {
      thrown.trail.push({ x: thrown.x, y: thrown.y });
      if (thrown.trail.length > 90) thrown.trail.shift();
      if (state.sweep > 0.2) {
        state.brushMarks.push({ x: thrown.x + 44, y: thrown.y + Math.sin(state.sweepPhase) * 22, life: 1 });
        state.brushMarks.push({ x: thrown.x + 44, y: thrown.y - Math.sin(state.sweepPhase) * 22, life: 1 });
      }
      setRumble(Math.min(1, speedOf(thrown) / 420));
    }
    if (!anyMoving(state.stones)) finishThrow();
  }
  for (const m of state.brushMarks) m.life -= dt * 0.55;
  state.brushMarks = state.brushMarks.filter((m) => m.life > 0);
  if (state.phase === 'end-banner' && state.time >= state.bannerUntil) {
    state.end++; state.banner = null; startEnd();
  }
}

function draw() {
  drawArena(ctx, state.time);
  drawIce(ctx);
  drawBrushTrail(ctx, state.brushMarks);
  const shot = countingStone(state.stones);
  for (const s of state.stones) if (s.live) drawTrail(ctx, s);
  if (state.phase === 'aim') {
    const { points, rest } = predictPath(HACK.x, HACK.y, state.aimAngle, state.speed, state.spin);
    drawAim(ctx, points, rest, state.spin);
    drawStone(ctx, { team: 'amber', x: HACK.x, y: HACK.y, angle: state.spin * 0.7 });
  }
  for (const s of state.stones) if (s.live) drawStone(ctx, s, shot === s && state.phase !== 'slide' && state.phase !== 'sweep');
  // Sweepers work either side of a sliding stone, brush trail behind them.
  const thrown = state.thrown;
  if (thrown && thrown.live && speedOf(thrown) > 0) {
    drawSweeper(ctx, thrown.x + 6, thrown.y - 52, thrown.team, state.sweepPhase, state.sweep);
    drawSweeper(ctx, thrown.x + 6, thrown.y + 52, thrown.team, state.sweepPhase + 3.14, state.sweep);
  } else if (state.phase === 'aim') {
    drawSweeper(ctx, HACK.x + 52, HACK.y - 54, 'amber', state.time * 2, 0.15);
    drawSweeper(ctx, HACK.x + 52, HACK.y + 54, 'amber', state.time * 2 + 3.14, 0.15);
  }
  drawScoreboard(ctx, state);
  drawControls(ctx, state);
  if (state.banner && (state.phase === 'end-banner' || state.phase === 'match-banner')) {
    drawBanner(ctx, state.banner.title, state.banner.lines);
  }
}

// ---- staged screenshots ----------------------------------------------------
// ?shot=cover|aim|sweep|score freezes a rich, honest mid-match scene so the
// screenshots show the real game: both teams in the house, a brush trail,
// and end, hammer and score on screen.
function stageStone(team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.angle = angle; s.thrown = true;
  state.stones.push(s);
  return s;
}

function stageScene(kind) {
  state.end = 3; state.score = { amber: 5, teal: 4 }; state.hammer = 'amber';
  state.left = { amber: 2, teal: 2 };
  stageStone('teal', HOUSE.x - 18, HOUSE.y - 34, 2.2);
  stageStone('amber', HOUSE.x + 26, HOUSE.y + 18, 0.4);
  stageStone('amber', HOUSE.x - 74, HOUSE.y + 62, 1.1);
  stageStone('teal', HOUSE.x + 88, HOUSE.y - 58, 2.9);
  stageStone('amber', HOUSE.x - 238, HOUSE.y - 66, 0.9);   // guard
  stageStone('teal', HOUSE.x - 150, HOUSE.y + 96, 1.8);
  stageStone('amber', HOUSE.x + 44, HOUSE.y - 108, 0.2);
  stageStone('teal', HOUSE.x - 52, HOUSE.y - 128, 2.5);
  if (kind === 'aim') {
    state.phase = 'aim'; state.speed = 330; state.spin = 1; state.aimAngle = -0.072;
    status('Draw weight, in-turn on — curl it around the guard to the button.');
  } else if (kind === 'sweep' || kind === 'cover') {
    const stone = stageStone('amber', 692, 334, 0.8);
    stone.vx = 190; stone.vy = -14; stone.spin = 1; stone.sweeping = true;
    for (let i = 0; i < 26; i++) stone.trail.push({ x: 428 + i * 10.5, y: 360 - i * 1.05 });
    for (let i = 0; i < 16; i++) {
      state.brushMarks.push({ x: 648 + i * 7, y: 306 + Math.sin(i * 1.7) * 20, life: 0.45 + i / 28 });
      state.brushMarks.push({ x: 648 + i * 7, y: 368 - Math.sin(i * 1.7) * 20, life: 0.45 + i / 28 });
    }
    state.thrown = stone; state.phase = 'sweep'; state.sweep = 0.95; state.sweepPhase = 2.2;
    state.left.amber = 1;
    status('Sweep! Hard! Hold the line to the button!');
    if (kind === 'cover') {
      state.end = 4; state.score = { amber: 6, teal: 6 }; state.left = { amber: 0, teal: 0 };
      status('Last stone of the match — sweep it to the button to win!');
    }
  } else if (kind === 'score') {
    state.phase = 'end-banner';
    state.banner = {
      title: 'AMBER SCORES 2',
      lines: ['Score — Amber 7 · Teal 4', 'TEAL takes the hammer into end 4.'],
    };
    status('Amber counts two. Teal takes the hammer.');
  }
}

if (shotMode) {
  stageScene(shotMode);
  draw();
} else {
  startEnd();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
