// Drawing the rink from above: arena, pebbled ice, the house, granite
// stones with coloured handles, sweepers and their brush trails, and the
// club scoreboard with end, hammer and score always on screen.
import { VIEW, SHEET, HOUSE, HACK, STONE_R, TEAMS, HOG_X, weightName, SPEED_MIN, SPEED_MAX, WEIGHTS } from './config.js';

const pebbles = [];
{
  let seed = 1234567;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 1500; i++) pebbles.push({ x: SHEET.x + rand() * SHEET.w, y: SHEET.y + rand() * SHEET.h, r: 0.8 + rand() * 1.7, a: 0.05 + rand() * 0.13 });
}
const crowd = [];
{
  let seed = 987654;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const coats = ['#274b5c', '#7a4a2b', '#5c2e3e', '#2e5c46', '#54457a', '#8a6d1f', '#33566e'];
  for (let i = 0; i < 210; i++) {
    const top = i % 2 === 0;
    crowd.push({ x: 26 + rand() * (VIEW.w - 52), y: top ? 105 + rand() * 3 : 611 + rand() * 3, c: coats[i % coats.length], bob: rand() * 6.28 });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawArena(ctx, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#0a2e3d'); bg.addColorStop(0.5, '#0e3d4f'); bg.addColorStop(1, '#08222e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Wooden boards around the sheet.
  ctx.fillStyle = '#6d4a2f'; roundRect(ctx, SHEET.x - 16, SHEET.y - 16, SHEET.w + 32, SHEET.h + 32, 18); ctx.fill();
  ctx.fillStyle = '#7d5738'; roundRect(ctx, SHEET.x - 10, SHEET.y - 10, SHEET.w + 20, SHEET.h + 20, 14); ctx.fill();
  for (const p of crowd) {
    const bob = Math.sin(time * 2.2 + p.bob) * 1.2;
    ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y + bob, 5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.arc(p.x, p.y - 4 + bob, 2.6, 0, 6.29); ctx.fill();
  }

}

export function drawIce(ctx) {
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#dceef5'); ice.addColorStop(0.45, '#eef7fa'); ice.addColorStop(1, '#d4e8f2');
  ctx.fillStyle = ice; roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 10); ctx.fill();
  ctx.save(); roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 10); ctx.clip();
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(120,165,190,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  // Skate-polished lanes.
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(150,190,215,0.08)';
    ctx.fillRect(SHEET.x, SHEET.y + i * (SHEET.h / 7), SHEET.w, SHEET.h / 7);
  }
  // Club crest frozen into the ice at the delivery end.
  ctx.save();
  ctx.translate(430, HOUSE.y); ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(18,110,140,0.13)';
  ctx.font = '900 44px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('❄ MELTWATER ❄', 0, 14);
  ctx.restore();
  ctx.fillStyle = 'rgba(18,110,140,0.10)';
  ctx.font = '900 120px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('❄', 620, HOUSE.y - 118);
  ctx.fillText('❄', 620, HOUSE.y + 168);
  ctx.strokeStyle = 'rgba(30,90,130,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x + 8, HOUSE.y); ctx.lineTo(SHEET.x + SHEET.w - 8, HOUSE.y); ctx.stroke(); // centre line
  ctx.strokeStyle = 'rgba(190,60,60,0.75)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(HOG_X, SHEET.y + 4); ctx.lineTo(HOG_X, SHEET.y + SHEET.h - 4); ctx.stroke(); // hog line
  ctx.strokeStyle = 'rgba(30,90,130,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y + 4); ctx.lineTo(HOUSE.x, SHEET.y + SHEET.h - 4); ctx.stroke(); // tee line
  ctx.beginPath(); ctx.moveTo(HOUSE.x + HOUSE.rings[0] + 26, SHEET.y + 4); ctx.lineTo(HOUSE.x + HOUSE.rings[0] + 26, SHEET.y + SHEET.h - 4); ctx.stroke(); // back line
  // The house: amber and teal rings on white.
  const ringColours = ['#f5a623', '#ffffff', '#12b5a5', '#ffffff'];
  HOUSE.rings.forEach((r, i) => {
    ctx.fillStyle = ringColours[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,90,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.fillStyle = '#17384a'; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(23,56,74,0.8)';
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BUTTON', HOUSE.x, HOUSE.y + HOUSE.rings[0] + 24);
  ctx.fillText('HOG LINE', HOG_X, SHEET.y + 24);
  // The hack.
  ctx.fillStyle = '#33424e'; roundRect(ctx, HACK.x - 26, HACK.y - 13, 30, 26, 5); ctx.fill();
  ctx.fillStyle = '#57687a'; roundRect(ctx, HACK.x - 22, HACK.y - 9, 22, 18, 4); ctx.fill();
  ctx.fillStyle = 'rgba(23,56,74,0.8)'; ctx.fillText('HACK', HACK.x - 11, HACK.y + 34);
  ctx.restore();
}

export function drawTrail(ctx, stone) {
  if (stone.trail.length < 2) return;
  ctx.strokeStyle = stone.team === 'amber' ? 'rgba(245,166,35,0.4)' : 'rgba(18,181,165,0.4)';
  ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
  for (const p of stone.trail) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
}

export function drawStone(ctx, stone, highlighted = false) {
  const team = TEAMS[stone.team];
  ctx.fillStyle = 'rgba(20,50,75,0.3)';
  ctx.beginPath(); ctx.ellipse(stone.x + 4, stone.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 6.29); ctx.fill();
  const granite = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_R + 2);
  granite.addColorStop(0, '#9fb2bd'); granite.addColorStop(0.55, '#5d707d'); granite.addColorStop(1, '#37454f');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(15,30,45,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Running band and speckles.
  ctx.strokeStyle = 'rgba(230,240,246,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R - 3.5, 0, 6.29); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 7; i++) {
    const a = stone.angle + i * 0.9;
    ctx.beginPath(); ctx.arc(stone.x + Math.cos(a) * 10, stone.y + Math.sin(a) * 10, 1.3, 0, 6.29); ctx.fill();
  }
  // Handle: coloured grip on a stem, turned by the stone's spin.
  ctx.save(); ctx.translate(stone.x, stone.y); ctx.rotate(stone.angle);
  ctx.fillStyle = '#2c3944'; ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = team.handle; roundRect(ctx, -11, -4.2, 22, 8.4, 4.2); ctx.fill();
  ctx.fillStyle = team.deep; roundRect(ctx, -11, 1.2, 22, 3, 1.5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; roundRect(ctx, -8, -3.4, 12, 2.2, 1.1); ctx.fill();
  ctx.restore();
  if (highlighted) {
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R + 7, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// A top-down sweeper: coat, head, and a broom working the ice ahead.
export function drawSweeper(ctx, x, y, teamId, phase, power) {
  const team = TEAMS[teamId];
  const swing = Math.sin(phase) * (12 + power * 18);
  // Broom first, working the ice well ahead of the stone.
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 6, y); ctx.lineTo(x + 46, y + swing); ctx.stroke();
  ctx.save(); ctx.translate(x + 54, y + swing); ctx.rotate(0.45 + Math.sin(phase) * 0.3);
  ctx.fillStyle = team.deep; roundRect(ctx, -6, -21, 12, 42, 5); ctx.fill();
  ctx.fillStyle = team.handle; roundRect(ctx, -6, -21, 12, 12, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = -18; i <= 18; i += 5) ctx.fillRect(4, i, 9, 2.6);
  ctx.restore();
  // Skating legs, jacket with a team stripe, head and cap.
  ctx.strokeStyle = '#22303c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x - 2, y + 6); ctx.lineTo(x - 16, y + 16 + Math.sin(phase) * 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 2, y - 4); ctx.lineTo(x - 18, y - 12 - Math.sin(phase) * 5); ctx.stroke();
  ctx.fillStyle = 'rgba(20,50,75,0.28)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 7, 16, 11, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = team.deep;
  ctx.beginPath(); ctx.ellipse(x, y, 15, 18, 0.35, 0, 6.29); ctx.fill();
  ctx.fillStyle = team.handle;
  ctx.beginPath(); ctx.ellipse(x - 1, y - 1, 11, 14, 0.35, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 9, y + 8); ctx.lineTo(x + 7, y - 10); ctx.stroke();
  ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.arc(x - 7, y - 10, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = team.deep; ctx.beginPath(); ctx.arc(x - 8, y - 12, 7, 3.2, 6.1); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - 8, y - 18, 3, 0, 6.29); ctx.fill();
}

// Glossy brush streaks left on the ice where the brooms have worked.
export function drawBrushTrail(ctx, marks) {
  for (const m of marks) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * m.life})`;
    ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(m.x - 16, m.y); ctx.lineTo(m.x + 16, m.y); ctx.stroke();
    ctx.strokeStyle = `rgba(140,200,230,${0.45 * m.life})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(m.x - 16, m.y + 4); ctx.lineTo(m.x + 16, m.y + 4); ctx.stroke();
  }
}

export function drawAim(ctx, path, rest, spin) {
  ctx.fillStyle = 'rgba(23,56,74,0.85)';
  path.forEach((p, i) => {
    if (i % 2) return;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 6.29); ctx.fill();
  });
  const rx = Math.min(rest.x, SHEET.x + SHEET.w - 18);
  const ry = Math.max(SHEET.y + 18, Math.min(SHEET.y + SHEET.h - 18, rest.y));
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rx - 11, ry - 11); ctx.lineTo(rx + 11, ry + 11);
  ctx.moveTo(rx + 11, ry - 11); ctx.lineTo(rx - 11, ry + 11);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.88)'; roundRect(ctx, HACK.x + 176, HACK.y - 92, 118, 26, 13); ctx.fill();
  ctx.fillStyle = '#17384a'; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(spin > 0 ? 'IN-TURN ↷' : 'OUT-TURN ↶', HACK.x + 235, HACK.y - 74);
}

export function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(6,32,44,0.92)'; roundRect(ctx, 18, 12, VIEW.w - 36, 82, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(125,240,226,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a'; ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('MELTWATER CURLING CLUB', 38, 48);
  ctx.fillStyle = '#bfe3ee'; ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.fillText(state.message, 38, 74);
  // End, hammer and score — the three things the brief asks to see.
  const panel = (x, label, value, colour) => {
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; roundRect(ctx, x, 22, 168, 62, 10); ctx.fill();
    ctx.fillStyle = '#8fc3d4'; ctx.font = '700 12.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + 84, 42);
    ctx.fillStyle = colour; ctx.font = '900 25px system-ui, sans-serif';
    ctx.fillText(value, x + 84, 72);
  };
  panel(560, 'END', `${Math.min(state.end, state.ends)} of ${state.ends}`, '#ffffff');
  panel(738, 'HAMMER 🔨', TEAMS[state.hammer].name, TEAMS[state.hammer].glow);
  // Score panel is wider: both team names and the tally.
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; roundRect(ctx, 916, 22, 232, 62, 10); ctx.fill();
  ctx.fillStyle = '#8fc3d4'; ctx.font = '700 12.5px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SCORE', 1032, 42);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText(`AMBER ${state.score.amber} — ${state.score.teal} TEAL`, 1032, 72);
  // Stones still to throw, as handle-coloured pips.
  ctx.fillStyle = '#8fc3d4'; ctx.font = '700 10.5px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('LEFT', 1160, 34);
  for (const [teamId, y] of [['amber', 50], ['teal', 72]]) {
    ctx.fillStyle = TEAMS[teamId].handle;
    for (let i = 0; i < state.left[teamId]; i++) {
      ctx.beginPath(); ctx.arc(1166 + i * 16, y, 5.5, 0, 6.29); ctx.fill();
    }
  }
}

export function drawControls(ctx, state) {
  ctx.fillStyle = 'rgba(6,32,44,0.92)'; roundRect(ctx, 18, 622, VIEW.w - 36, 84, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(125,240,226,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#bfe3ee'; ctx.font = '600 15.5px system-ui, sans-serif';
  ctx.fillText('Mouse aim · Wheel / W S weight · A D spin · Click or Space release · Sweep: wiggle mouse or hold Shift', 38, 652);
  ctx.fillStyle = '#7fa8ba'; ctx.font = '500 13.5px system-ui, sans-serif';
  ctx.fillText('Draw to the button, guard your shot stone, or take theirs out. Closest stone scores; the other team takes the hammer.', 38, 678);
  // Weight meter with the called zones.
  const mx = 852, mw = 380, my = 640;
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, mx, my, mw, 16, 8); ctx.fill();
  const frac = (state.speed - SPEED_MIN) / (SPEED_MAX - SPEED_MIN);
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#12b5a5'); grad.addColorStop(0.55, '#ffd27a'); grad.addColorStop(1, '#e05252');
  ctx.fillStyle = grad; roundRect(ctx, mx, my, Math.max(16, mw * frac), 16, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (const w of WEIGHTS) {
    const x = mx + mw * (w.speed - SPEED_MIN) / (SPEED_MAX - SPEED_MIN);
    ctx.fillRect(x - 1, my - 4, 2, 24);
  }
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`WEIGHT: ${weightName(state.speed)}`, mx + mw / 2, my + 42);
  if (state.phase === 'sweep') {
    ctx.fillStyle = '#ffd27a'; ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(state.sweep > 0.25 ? 'SWEEP! HARD! 🧹' : 'SWEEP! Wiggle the mouse!', 38, 700);
  }
}

export function drawBanner(ctx, title, lines) {
  ctx.fillStyle = 'rgba(6,32,44,0.78)';
  roundRect(ctx, VIEW.w / 2 - 330, 232, 660, 86 + lines.length * 34, 18); ctx.fill();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a'; ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(title, VIEW.w / 2, 292);
  ctx.fillStyle = '#eaf6fa'; ctx.font = '600 20px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, 332 + i * 34));
}
