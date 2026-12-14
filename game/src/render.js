// Board rendering: terrain tiles with readable features, move/attack/threat
// overlays that tint but never hide the board, and unit figures drawn as
// distinct silhouettes per class (shield, bow, hat, staff, spear, wolf...).
import { BOARD_X, BOARD_Y, CLASSES, COLS, ROWS, TERRAIN, TILE, terrainLetter } from './config.js';
import { activeUnit } from './state.js';

export const tileCenter = (x, y) => [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];

function tileRect(ctx, x, y, inset = 0) {
  ctx.fillRect(BOARD_X + x * TILE + inset, BOARD_Y + y * TILE + inset, TILE - inset * 2, TILE - inset * 2);
}

function drawTerrainFeature(ctx, letter, x, y, t) {
  const [cx, cy] = tileCenter(x, y);
  const jitter = ((x * 31 + y * 17) % 13) - 6;
  if (letter === 'F') {
    for (const [dx, dy, s] of [[-14, 6, 15], [12, 8, 13], [0, -8, 17]]) {
      ctx.fillStyle = '#2f5527';
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + dy - s);
      ctx.lineTo(cx + dx - s * 0.72, cy + dy + s * 0.8);
      ctx.lineTo(cx + dx + s * 0.72, cy + dy + s * 0.8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5d3d22';
      ctx.fillRect(cx + dx - 2, cy + dy + s * 0.8, 4, 6);
    }
  } else if (letter === 'H') {
    ctx.fillStyle = '#c2a468';
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 16); ctx.lineTo(cx + jitter, cy - 18); ctx.lineTo(cx + 24, cy + 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(cx + jitter - 7, cy - 8); ctx.lineTo(cx + jitter, cy - 18); ctx.lineTo(cx + jitter + 7, cy - 8);
    ctx.closePath(); ctx.fill();
  } else if (letter === 'W') {
    ctx.strokeStyle = 'rgba(200,230,255,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const wy = cy - 16 + i * 16 + Math.sin(t * 2 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(cx - 24, wy);
      ctx.quadraticCurveTo(cx - 8, wy - 6, cx + 4, wy);
      ctx.quadraticCurveTo(cx + 16, wy + 6, cx + 26, wy);
      ctx.stroke();
    }
  } else if (letter === 'M') {
    ctx.fillStyle = '#574c43';
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 20); ctx.lineTo(cx - 4, cy - 24); ctx.lineTo(cx + 14, cy + 2);
    ctx.lineTo(cx + 22, cy - 12); ctx.lineTo(cx + 29, cy + 20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e9e4da';
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 13); ctx.lineTo(cx - 4, cy - 24); ctx.lineTo(cx + 3, cy - 13);
    ctx.closePath(); ctx.fill();
  } else if (letter === '+') {
    ctx.fillStyle = '#6f675c';
    ctx.fillRect(cx - 22, cy - 16, 44, 34);
    ctx.fillStyle = '#98907f';
    for (let i = 0; i < 4; i++) ctx.fillRect(cx - 22 + i * 12, cy - 24, 8, 10);
    ctx.fillStyle = '#3d3830';
    ctx.fillRect(cx - 6, cy - 2, 12, 20);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+', cx, cy - 27);
  } else if (letter === 'B') {
    ctx.fillStyle = '#7c5a36';
    for (let i = 0; i < 5; i++) ctx.fillRect(cx - 30, cy - 26 + i * 13, 60, 8);
    ctx.fillStyle = '#5d4226';
    ctx.fillRect(cx - 30, cy - 30, 60, 5);
    ctx.fillRect(cx - 30, cy + 25, 60, 5);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.ellipse(cx + jitter, cy + 12, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBoard(ctx, battle, view, t) {
  // Frame and drop shadow.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16);
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const letter = terrainLetter(battle.map, x, y);
      ctx.fillStyle = (x + y) % 2 ? TERRAIN[letter].color : TERRAIN[letter].dark;
      tileRect(ctx, x, y);
      drawTerrainFeature(ctx, letter, x, y, t);
    }
  }

  // Threat overlay (T): where enemies can strike next round.
  if (view.threat) {
    ctx.fillStyle = 'rgba(160,40,160,0.22)';
    for (const k of view.threat) {
      const [x, y] = k.split(',').map(Number);
      tileRect(ctx, x, y, 3);
    }
  }
  // Move overlay: blue tiles with cost pips, path preview in white.
  if (view.moveTiles) {
    for (const tile of view.moveTiles) {
      ctx.fillStyle = 'rgba(70,150,255,0.32)';
      tileRect(ctx, tile.x, tile.y, 2);
      ctx.strokeStyle = 'rgba(190,225,255,0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(BOARD_X + tile.x * TILE + 2, BOARD_Y + tile.y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (view.path && view.path.length) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const active = activeUnit(battle);
    let [sx, sy] = tileCenter(active.x, active.y);
    ctx.moveTo(sx, sy);
    for (const p of view.path) { const [px, py] = tileCenter(p.x, p.y); ctx.lineTo(px, py); }
    ctx.stroke();
    const last = view.path[view.path.length - 1];
    const [lx, ly] = tileCenter(last.x, last.y);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(lx, ly, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Attack overlay: red ring tiles, targets get a pulsing reticle.
  if (view.rangeTiles) {
    for (const tile of view.rangeTiles) {
      ctx.fillStyle = 'rgba(255,70,50,0.30)';
      tileRect(ctx, tile.x, tile.y, 2);
      ctx.strokeStyle = 'rgba(255,150,130,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(BOARD_X + tile.x * TILE + 2, BOARD_Y + tile.y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (view.healTiles) {
    for (const tile of view.healTiles) {
      ctx.fillStyle = 'rgba(90,220,120,0.32)';
      tileRect(ctx, tile.x, tile.y, 2);
    }
  }

  // Grid lines last so the board always reads as a grid.
  ctx.strokeStyle = 'rgba(20,16,10,0.35)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath(); ctx.moveTo(BOARD_X + x * TILE, BOARD_Y); ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE); ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath(); ctx.moveTo(BOARD_X, BOARD_Y + y * TILE); ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE); ctx.stroke();
  }

  // Keyboard cursor.
  if (view.showCursor) {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 4;
    ctx.strokeRect(BOARD_X + battle.cursor.x * TILE + 3, BOARD_Y + battle.cursor.y * TILE + 3, TILE - 6, TILE - 6);
  }
}

// One figure per class, drawn from shapes: body, head, weapon silhouette.
function drawFigure(ctx, unit, cx, cy, t) {
  const c = CLASSES[unit.kind];
  const bob = Math.sin(t * 3 + unit.id * 1.7) * 1.6;
  const y = cy + bob;
  ctx.save();
  ctx.translate(cx, y);
  // Ground shadow + side ring (blue heroes, red foes).
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(0, 24, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'hero' ? '#57b6ff' : '#ff5a47';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 24, 21, 7, 0, 0, Math.PI * 2); ctx.stroke();

  if (unit.kind === 'wolf') {
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.ellipse(-2, 8, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, 0, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(14, -16); ctx.lineTo(18, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, 4); ctx.quadraticCurveTo(-32, -6, -28, -14); ctx.stroke();
    ctx.lineWidth = 5;
    for (const lx of [-14, 10]) { ctx.beginPath(); ctx.moveTo(lx, 16); ctx.lineTo(lx, 26); ctx.stroke(); }
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(21, -2, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(24, 4); ctx.lineTo(27, 9); ctx.lineTo(21, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    return;
  }

  // Cloak/body trapezoid, belt, head.
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.moveTo(-13, 24); ctx.lineTo(-9, -6); ctx.lineTo(9, -6); ctx.lineTo(13, 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.fillRect(-10, 8, 20, 4);
  ctx.fillStyle = unit.side === 'hero' ? '#f2c79b' : '#c9a189';
  ctx.beginPath(); ctx.arc(0, -14, 9, 0, Math.PI * 2); ctx.fill();

  ctx.lineCap = 'round';
  if (unit.kind === 'knight' || unit.kind === 'warden') {
    ctx.fillStyle = '#c7d2de'; // helmet
    ctx.beginPath(); ctx.arc(0, -16, 10, Math.PI, 0); ctx.fill();
    ctx.fillRect(-10, -16, 20, 5);
    ctx.fillStyle = unit.kind === 'warden' ? '#ffd76a' : '#e05252'; // plume / crown
    if (unit.kind === 'warden') {
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 8 - 3, -24); ctx.lineTo(i * 8, -34); ctx.lineTo(i * 8 + 3, -24); ctx.closePath(); ctx.fill(); }
    } else ctx.fillRect(-2, -30, 5, 12);
    ctx.fillStyle = c.accent; // shield
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-9, -6); ctx.lineTo(-9, 12); ctx.lineTo(-15.5, 20); ctx.lineTo(-22, 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a97a5'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 5; // sword
    ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(24, -14); ctx.stroke();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(8, 2); ctx.lineTo(16, 6); ctx.stroke();
  } else if (unit.kind === 'archer' || unit.kind === 'crossbow') {
    ctx.fillStyle = c.color; // hood
    ctx.beginPath(); ctx.arc(0, -15, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 4; // bow arc
    ctx.beginPath(); ctx.arc(14, 0, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f0e6d2'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(19.5, -16); ctx.lineTo(10, 0); ctx.lineTo(19.5, 16); ctx.stroke();
    ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 3; // arrow
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(26, 0); ctx.stroke();
  } else if (unit.kind === 'mage' || unit.kind === 'shaman') {
    ctx.fillStyle = c.color; // pointed hat
    ctx.beginPath(); ctx.moveTo(-13, -18); ctx.lineTo(3, -40); ctx.lineTo(13, -18); ctx.closePath(); ctx.fill();
    ctx.fillRect(-15, -20, 30, 5);
    ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 4; // staff
    ctx.beginPath(); ctx.moveTo(16, 22); ctx.lineTo(20, -18); ctx.stroke();
    ctx.fillStyle = unit.kind === 'mage' ? '#ff9d3c' : '#9fe870'; // orb
    ctx.beginPath(); ctx.arc(20, -23, 7 + Math.sin(t * 5) * 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,160,0.8)';
    ctx.beginPath(); ctx.arc(18, -25, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (unit.kind === 'cleric') {
    ctx.fillStyle = '#ffffff'; // hood + robe trim
    ctx.beginPath(); ctx.arc(0, -15, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.strokeStyle = '#b8912f'; ctx.lineWidth = 4; // staff with cross
    ctx.beginPath(); ctx.moveTo(16, 22); ctx.lineTo(16, -22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -16); ctx.lineTo(23, -16); ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(16, -26, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (unit.kind === 'lancer') {
    ctx.fillStyle = '#d8e6f7'; // winged helm
    ctx.beginPath(); ctx.arc(0, -16, 10, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(-20, -28, -24, -20); ctx.stroke();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4; // long lance
    ctx.beginPath(); ctx.moveTo(6, 18); ctx.lineTo(28, -26); ctx.stroke();
    ctx.fillStyle = '#e8eef4';
    ctx.beginPath(); ctx.moveTo(28, -34); ctx.lineTo(24, -22); ctx.lineTo(31, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#37a08a'; // pennant
    ctx.beginPath(); ctx.moveTo(24, -18); ctx.lineTo(12, -14); ctx.lineTo(23, -10); ctx.closePath(); ctx.fill();
  } else if (unit.kind === 'brute') {
    ctx.fillStyle = '#3d2c22'; // horned helm
    ctx.beginPath(); ctx.arc(0, -16, 10, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(-18, -26, -19, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -20); ctx.quadraticCurveTo(18, -26, 19, -16); ctx.stroke();
    ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 5; // axe haft
    ctx.beginPath(); ctx.moveTo(12, 14); ctx.lineTo(22, -14); ctx.stroke();
    ctx.fillStyle = '#b9c4cf'; // axe head
    ctx.beginPath(); ctx.moveTo(22, -22); ctx.quadraticCurveTo(36, -14, 30, 0); ctx.quadraticCurveTo(24, -6, 20, -6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawUnits(ctx, battle, view, t) {
  const active = activeUnit(battle);
  const sorted = [...battle.units].filter((u) => u.alive).sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    const [cx, cy] = tileCenter(unit.px, unit.py);
    const lungeX = unit.lunge * unit.lungeDir[0] * 14;
    const lungeY = unit.lunge * unit.lungeDir[1] * 14;
    if (active && unit.id === active.id && !battle.winner) {
      const pulse = 3 + Math.sin(t * 5) * 1.5;
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(cx, cy + 24, 26 + pulse, 10 + pulse / 2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffe27a'; // bouncing arrow over the active unit
      const ay = cy - 52 + Math.sin(t * 5) * 4;
      ctx.beginPath(); ctx.moveTo(cx - 9, ay); ctx.lineTo(cx + 9, ay); ctx.lineTo(cx, ay + 13); ctx.closePath(); ctx.fill();
    }
    if (view.targets && view.targets.some((u) => u.id === unit.id)) {
      ctx.strokeStyle = unit.side === 'hero' ? '#5ee870' : '#ff4030';
      ctx.lineWidth = 4;
      const r = 27 + Math.sin(t * 6) * 2;
      ctx.strokeRect(cx - r, cy - r - 6, r * 2, r * 2 + 8);
    }
    drawFigure(ctx, unit, cx + lungeX, cy + lungeY, t);
    if (unit.flash > 0) {
      ctx.fillStyle = `rgba(255,80,60,${unit.flash * 0.45})`;
      ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2); ctx.fill();
    }
    // Name + HP bar: readable at screenshot size.
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,8,6,0.72)';
    const label = unit.name;
    const w = Math.max(46, ctx.measureText(label).width + 10);
    ctx.fillRect(cx - w / 2, cy + 30, w, 26);
    ctx.fillStyle = unit.side === 'hero' ? '#bfe0ff' : '#ffc4b8';
    ctx.fillText(label, cx, cy + 43);
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(cx - 22, cy + 47, 44, 6);
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#5ee870' : frac > 0.25 ? '#ffc44d' : '#ff5040';
    ctx.fillRect(cx - 22, cy + 47, 44 * frac, 6);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`${unit.hp}`, cx + 30, cy + 53);
  }
}

export function drawEffects(ctx, battle) {
  for (const p of battle.particles) {
    const [cx, cy] = tileCenter(p.x, p.y);
    ctx.globalAlpha = Math.max(0, 1 - p.age / 0.7);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(cx + p.vx * p.age * 42, cy + p.vy * p.age * 42 + p.age * p.age * 60, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of battle.floats) {
    const [cx, cy] = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.3);
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 5;
    const fy = cy - 44 - f.age * 42;
    ctx.strokeText(f.text, cx, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, fy);
  }
  ctx.globalAlpha = 1;
}
