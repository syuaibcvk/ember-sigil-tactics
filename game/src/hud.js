// HUD: title/objective header, the initiative turn-order bar, the right
// panel (active unit card, damage forecast, buttons, battle log) and the
// title / victory / defeat / help overlays.
import { CLASSES, terrainAt } from './config.js';
import { activeUnit, living } from './state.js';

export const PANEL_X = 800;
export const BUTTONS = [
  { id: 'wait', label: 'Wait  [Space]', x: PANEL_X + 16, y: 470, w: 138, h: 42 },
  { id: 'undo', label: 'Undo  [U]', x: PANEL_X + 166, y: 470, w: 138, h: 42 },
  { id: 'threat', label: 'Threat  [T]', x: PANEL_X + 316, y: 470, w: 148, h: 42 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelBox(ctx, x, y, w, h, fill = 'rgba(28,21,15,0.92)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawHeader(ctx, battle) {
  ctx.fillStyle = '#1c140e';
  ctx.fillRect(0, 0, 1280, 92);
  ctx.fillStyle = '#c9a45c';
  ctx.fillRect(0, 90, 1280, 3);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText('EMBER SIGIL TACTICS', 16, 36);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  const heroes = living(battle, 'hero').length;
  const foes = living(battle, 'foe').length;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`${battle.map.name} · Round ${battle.round} · Heroes ${heroes} vs Enemies ${foes} · 🎯 ${battle.map.objective}`, 16, 64);
}

// Initiative bar: every living unit in acting order, active one enlarged,
// already-acted ones dimmed, next ones queued to the right.
export function drawTurnOrder(ctx, battle) {
  const active = activeUnit(battle);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TURN ORDER →', PANEL_X + 16, 30);
  let x = PANEL_X + 16;
  const y = 38;
  for (let i = 0; i < battle.order.length; i++) {
    const u = battle.units.find((v) => v.id === battle.order[i]);
    if (!u || !u.alive) continue;
    const isActive = active && u.id === active.id;
    const w = isActive ? 54 : 34;
    if (x + w > 1268) break;
    ctx.globalAlpha = u.acted && !isActive ? 0.38 : 1;
    ctx.fillStyle = CLASSES[u.kind].color;
    roundRect(ctx, x, y, w, 44, 9);
    ctx.fill();
    ctx.strokeStyle = isActive ? '#ffe27a' : u.side === 'hero' ? '#57b6ff' : '#ff5a47';
    ctx.lineWidth = isActive ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = `900 ${isActive ? 22 : 18}px system-ui, sans-serif`;
    ctx.fillText(CLASSES[u.kind].glyph, x + w / 2, y + (isActive ? 24 : 22));
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText(isActive ? 'NOW' : (u.name === 'Ash Wolf' ? 'Wolf' : u.name === 'THE WARDEN' ? 'Warden' : u.name === 'Crossbow' ? 'Xbow' : u.name).slice(0, 5), x + w / 2, y + 38);
    ctx.globalAlpha = 1;
    x += w + 4;
  }
  ctx.textAlign = 'left';
}

function drawUnitCard(ctx, battle, unit, title) {
  const x = PANEL_X + 16, y = 104, w = 448;
  panelBox(ctx, x, y, w, 150);
  const c = CLASSES[unit.kind];
  ctx.fillStyle = c.color;
  roundRect(ctx, x + 14, y + 14, 62, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.glyph, x + 45, y + 58);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText(title, x + 90, y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(`${unit.name} · ${c.label}`, x + 90, y + 60);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#e8dcc0';
  const range = unit.range[0] === unit.range[1] ? `${unit.range[0]}` : `${unit.range[0]}-${unit.range[1]}`;
  ctx.fillText(`HP ${unit.hp}/${unit.maxHp}   ATK ${unit.atk}   DEF ${unit.def}   MOVE ${unit.move}   RANGE ${range}`, x + 16, y + 102);
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(x + 16, y + 112, w - 32, 12);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#5ee870' : frac > 0.25 ? '#ffc44d' : '#ff5040';
  ctx.fillRect(x + 16, y + 112, (w - 32) * frac, 12);
  ctx.fillStyle = '#cbbd9d';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`${c.weapon} — ${c.blurb}`, x + 16, y + 142);
}

export function drawPanel(ctx, battle, view) {
  const active = activeUnit(battle);
  const shown = view.inspected || active;
  if (shown) drawUnitCard(ctx, battle, shown, view.inspected && shown !== active ? 'INSPECTING' : active && active.side === 'hero' ? 'YOUR TURN — ACT NOW' : 'ENEMY TURN');

  // Phase instruction / forecast box.
  const x = PANEL_X + 16, y = 266, w = 448, h = 192;
  panelBox(ctx, x, y, w, h, 'rgba(20,26,34,0.94)');
  ctx.textAlign = 'left';
  if (battle.forecast && battle.forecast.target) {
    const f = battle.forecast;
    const a = f.attacker, d = f.target;
    ctx.fillStyle = '#ffd76a';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText(f.heal !== undefined ? '✚ HEAL FORECAST' : '⚔ DAMAGE FORECAST', x + 16, y + 32);
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    if (f.heal !== undefined) {
      ctx.fillText(`${a.name} → ${d.name}: +${f.heal} HP`, x + 16, y + 68);
      ctx.fillStyle = '#9fe870';
      ctx.fillText(`${d.name} HP ${d.hp} → ${d.hp + f.heal}`, x + 16, y + 98);
    } else {
      ctx.fillText(`${a.name} → ${d.name}`, x + 16, y + 68);
      ctx.fillStyle = '#ffd76a';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText(`${f.dmg} dmg · ${f.hit}% hit · ${f.crit}% crit`, x + 16, y + 106);
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillStyle = f.dmg >= d.hp ? '#5ee870' : '#e8dcc0';
      ctx.fillText(f.dmg >= d.hp ? `☠ Lethal! ${d.name} HP ${d.hp} → 0` : `${d.name} HP ${d.hp} → ${d.hp - f.dmg}`, x + 16, y + 136);
      ctx.fillStyle = '#ff9d8a';
      ctx.fillText(f.counter ? `Counter: ${f.counter.dmg} dmg · ${f.counter.hit}% hit` : 'No counterattack', x + 16, y + 164);
    }
    ctx.fillStyle = '#cbbd9d';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('Click target to confirm · Esc to cancel', x + 16, y + 186);
  } else {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '900 19px system-ui, sans-serif';
    const phaseText = !active ? 'Battle over'
      : active.side === 'foe' ? `☠ ${active.name} is moving…`
      : battle.phase === 'move' ? `➤ Move ${active.name} (blue tiles)`
      : `⚔ ${active.name}: click a red target, or Wait`;
    ctx.fillText(phaseText, x + 16, y + 34);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#e8dcc0';
    const lines = [
      'Blue = move range · Red = attack range',
      'Forest +2 DEF/+20 evade · Fort +3 DEF, heals',
      'Hill: archers shoot 1 tile farther',
      'Hover a target for its damage forecast',
      'Keys: Arrows/WASD cursor · Enter confirm',
      'Space wait · U undo · T threat · H help · M mute',
    ];
    lines.forEach((line, i) => ctx.fillText(line, x + 16, y + 68 + i * 21));
  }

  for (const b of BUTTONS) {
    const enabled = active && active.side === 'hero' && !battle.winner;
    ctx.fillStyle = b.id === 'threat' && view.threat ? '#7a3a8a' : enabled || b.id === 'threat' ? '#3d5a80' : '#3a352e';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 27);
  }
  ctx.textAlign = 'left';

  // Battle log.
  const ly = 524;
  panelBox(ctx, x, ly, w, 180, 'rgba(24,18,12,0.92)');
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('BATTLE LOG', x + 16, ly + 26);
  ctx.font = '15px system-ui, sans-serif';
  const recent = battle.log.slice(-6);
  recent.forEach((line, i) => {
    ctx.fillStyle = i === recent.length - 1 ? '#ffffff' : '#cbbd9d';
    ctx.fillText(line.slice(0, 54), x + 16, ly + 52 + i * 21);
  });
}

export function drawBanner(ctx, battle) {
  if (!battle.banner) return;
  ctx.fillStyle = 'rgba(12,9,6,0.72)';
  ctx.fillRect(0, 322, 800, 92);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(battle.banner, 400, 384);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(14,10,7,0.88)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 76px Georgia, serif';
  ctx.fillText('EMBER SIGIL', 640, 190);
  ctx.font = '900 76px Georgia, serif';
  ctx.fillText('TACTICS', 640, 272);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText('Five heroes. Two maps. Every unit acts in speed order —', 640, 330);
  ctx.fillText('position, terrain and the damage forecast decide who falls.', 640, 362);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#cbbd9d';
  ctx.fillText('Click blue tiles to move · red targets to attack · hover for forecast', 640, 420);
  ctx.fillText('Knight · Lancer · Archer · Mage · Cleric  vs  wolves, brutes and the Warden ★', 640, 452);
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  ctx.save();
  ctx.translate(640, 545);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#b0402f';
  roundRect(ctx, -170, -36, 340, 72, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('▶  START BATTLE', 0, 11);
  ctx.restore();
  ctx.fillStyle = '#cbbd9d';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Mouse + keyboard · H for help · M mute', 640, 640);
  ctx.textAlign = 'left';
}

export function drawEndScreen(ctx, battle, isFinal) {
  ctx.fillStyle = 'rgba(14,10,7,0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  const won = battle.winner === 'hero';
  ctx.fillStyle = won ? '#ffd76a' : '#ff7a66';
  ctx.font = '900 72px Georgia, serif';
  ctx.fillText(won ? (isFinal ? '🏆 VICTORY!' : '⚔ MAP CLEARED!') : '☠ DEFEAT', 640, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillText(won
    ? (isFinal ? 'The Warden falls. The pass is yours, Ember Sigil.' : `${battle.map.name} is won — the Warden\u2019s Pass awaits.`)
    : 'Your heroes have fallen. Reposition and try again.', 640, 310);
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText(`Rounds: ${battle.round} · Enemies defeated: ${battle.kills} · Heroes lost: ${battle.heroesLost}`, 640, 360);
  ctx.fillStyle = won ? '#3d7a3a' : '#b0402f';
  roundRect(ctx, 470, 430, 340, 72, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(won ? (isFinal ? '↻ PLAY AGAIN' : '▶ NEXT MAP') : '↻ RETRY MAP', 640, 477);
  ctx.textAlign = 'left';
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(14,10,7,0.9)';
  ctx.fillRect(190, 90, 900, 540);
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.strokeRect(190, 90, 900, 540);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 36px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOW TO PLAY', 240, 150);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '20px system-ui, sans-serif';
  const lines = [
    'Units act one at a time in TURN ORDER (speed, fastest first).',
    'On your hero\u2019s turn: click a BLUE tile to move, then click a',
    'RED target to attack — or press Space to Wait. U undoes a move.',
    '',
    'Hover any target first: the forecast shows damage, hit %,',
    'crit and the counterattack before you commit.',
    '',
    'Terrain matters: Forest +2 DEF & +20 evade, Fort +3 DEF and',
    'heals 6/round, Hill lets archers shoot 1 farther, rivers and',
    'mountains block. Mage splash and Lancer charge reward setup.',
    'Cleric heals 12. Press T to see enemy threat range.',
    '',
    'Win by defeating every enemy (Map 2: fell the Warden ★).',
    'Keys: Arrows/WASD + Enter, Space, U, T, H, M, R restart.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 240, 200 + i * 30));
}
