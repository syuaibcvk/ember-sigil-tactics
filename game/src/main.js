// Ember Sigil Tactics — main loop and turn flow.
// One unit acts at a time in initiative order: move (blue), then attack,
// heal or wait (red/green targets), with a damage forecast before commit.
// Enemies run the same move+attack through ai.js. Two maps, then victory.
import { COLS, ROWS } from './config.js';
import { activeUnit, advanceTurn, checkWinner, createBattle, living, pushLog, unitAt } from './state.js';
import { key, pathTo, rangeTiles, reachableTiles, targetsFrom, threatTiles } from './pathfind.js';
import { forecast, fortHealing, resolveAttack } from './combat.js';
import { chooseEnemyAction } from './ai.js';
import { drawBoard, drawEffects, drawUnits } from './render.js';
import { drawBanner, drawEndScreen, drawHeader, drawHelp, drawPanel, drawTitle, drawTurnOrder } from './hud.js';
import { buttonFromPixel, clampCursor, cursorDelta, inRect, tileFromPixel } from './input.js';
import { ensureAudio, isMuted, sfx, toggleMute } from './audio.js';
import { shotNameFromUrl, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const game = {
  mode: 'title', // title | battle | end
  battle: createBattle(0, 7),
  hover: null, showCursor: false, threatOn: false, threat: null,
  help: false, anim: null, enemyTimer: 0, time: 0, lastTs: 0,
  reach: null, reachFor: null,
};

const shot = shotNameFromUrl();
if (shot) {
  const staged = stageShot(shot);
  game.battle = staged.battle;
  game.mode = staged.mode;
  game.hover = staged.hover;
  game.threatOn = !!staged.threat;
  game.showCursor = true;
}

function announce(text) { statusEl.textContent = text; }

function currentReach() {
  const active = activeUnit(game.battle);
  if (!active || active.side !== 'hero' || game.battle.phase !== 'move') return null;
  const cacheKey = `${active.id}:${active.x},${active.y}:${game.battle.round}`;
  if (game.reachFor !== cacheKey) {
    game.reach = reachableTiles(game.battle, active);
    game.reachFor = cacheKey;
  }
  return game.reach;
}

// What the board overlays show right now, plus the forecast for the panel.
function computeView() {
  const battle = game.battle;
  const active = activeUnit(battle);
  const view = { showCursor: game.showCursor, inspected: null };
  const focus = game.hover || battle.cursor;
  const hovered = focus ? unitAt(battle, focus.x, focus.y) : null;
  if (hovered && (!active || hovered.id !== active.id)) view.inspected = hovered;
  battle.forecast = null;
  if (game.threatOn) {
    if (!game.threat) game.threat = threatTiles(battle);
    view.threat = game.threat;
  }
  if (!active || battle.winner || game.mode !== 'battle') return view;

  if (active.side === 'hero' && battle.phase === 'move' && !game.anim) {
    const reach = currentReach();
    view.moveTiles = reach.tiles;
    const dest = focus && reach.dist.has(key(focus.x, focus.y)) && !unitAt(battle, focus.x, focus.y)
      ? focus : (focus && focus.x === active.x && focus.y === active.y ? focus : null);
    if (dest) {
      view.path = pathTo(reach, active, dest.x, dest.y);
      // Red range preview from the tile you would stop on.
      view.rangeTiles = rangeTiles(battle, active, dest.x, dest.y);
      const targets = targetsFrom(battle, active, dest.x, dest.y);
      view.targets = targets;
      if (targets.length) {
        // Forecast the target under the cursor when there is one, so the
        // panel never previews a different unit than the player is eyeing.
        const chosen = hovered && targets.some((u) => u.id === hovered.id) ? hovered : targets[0];
        const probe = { ...active, x: dest.x, y: dest.y, movedTiles: reach.dist.get(key(dest.x, dest.y)) || 0 };
        battle.forecast = { ...forecast(battle, probe, chosen), attacker: active, target: chosen };
      }
    }
  } else if (active.side === 'hero' && battle.phase === 'act' && !game.anim) {
    view.rangeTiles = rangeTiles(battle, active);
    const targets = targetsFrom(battle, active);
    view.targets = targets;
    const chosen = hovered && targets.some((u) => u.id === hovered.id) ? hovered : targets[0];
    if (chosen) battle.forecast = { ...forecast(battle, active, chosen), attacker: active, target: chosen };
  } else if (active.side === 'foe') {
    view.rangeTiles = rangeTiles(battle, active);
  }
  return view;
}

function startBattle(mapIndex) {
  game.battle = createBattle(mapIndex, 7 + mapIndex * 101);
  game.mode = 'battle';
  game.anim = null;
  game.reachFor = null;
  game.threat = null;
  const active = activeUnit(game.battle);
  if (active) game.battle.cursor = { x: active.x, y: active.y };
  showBanner(game.battle.map.name.toUpperCase());
  announce(`${game.battle.map.name}. ${game.battle.map.objective}.`);
  maybeEnemyTurn();
}

function showBanner(text, seconds = 1.4) {
  game.battle.banner = text;
  game.battle.bannerTimer = seconds;
}

function animatePath(unit, path, onDone) {
  if (!path.length) { onDone(); return; }
  game.anim = { unit, path, index: 0, t: 0, fromX: unit.px, fromY: unit.py, onDone };
  sfx('move');
}

function finishActivation() {
  const battle = game.battle;
  game.reachFor = null;
  game.threat = null;
  if (checkWinner(battle)) {
    game.mode = 'end';
    sfx(battle.winner === 'hero' ? 'win' : 'lose');
    announce(battle.winner === 'hero' ? 'Victory!' : 'Defeat.');
    return;
  }
  const wrapped = advanceTurn(battle);
  if (wrapped === 'round') {
    fortHealing(battle);
    showBanner(`ROUND ${battle.round}`, 1.1);
    sfx('turn');
  }
  const active = activeUnit(battle);
  if (active) {
    battle.cursor = { x: active.x, y: active.y };
    announce(`${active.name}'s turn.`);
  }
  maybeEnemyTurn();
}

function doAttack(attacker, defender) {
  const events = resolveAttack(game.battle, attacker, defender);
  for (const e of events) {
    if (e.type === 'hit') sfx(e.crit ? 'crit' : 'hit');
    else if (e.type === 'miss') sfx('miss');
    else if (e.type === 'heal') sfx('heal');
    else if (e.type === 'death') sfx('death');
  }
  game.enemyTimer = 0.85; // let floats and lunges play before next unit
  game.pendingFinish = true;
}

function maybeEnemyTurn() {
  const battle = game.battle;
  if (game.mode !== 'battle' || battle.winner || battle.frozen) return;
  const active = activeUnit(battle);
  if (active && active.side === 'foe') game.enemyTimer = Math.max(game.enemyTimer, 0.7);
}

function runEnemyActivation() {
  const battle = game.battle;
  const unit = activeUnit(battle);
  if (!unit || unit.side !== 'foe') return;
  const action = chooseEnemyAction(battle, unit);
  const startX = unit.x, startY = unit.y;
  animatePath(unit, action.path, () => {
    unit.x = action.dest.x;
    unit.y = action.dest.y;
    unit.px = unit.x; unit.py = unit.y;
    unit.movedTiles = action.path.length;
    if (unit.x !== startX || unit.y !== startY) pushLog(battle, `${unit.name} advanced.`);
    if (action.target && action.target.alive) doAttack(unit, action.target);
    else { pushLog(battle, `${unit.name} waits, watching.`); game.enemyTimer = 0.5; game.pendingFinish = true; }
  });
}

function heroMoveTo(tile) {
  const battle = game.battle;
  const active = activeUnit(battle);
  const reach = currentReach();
  if (!reach || !reach.dist.has(key(tile.x, tile.y))) return false;
  const occupant = unitAt(battle, tile.x, tile.y);
  if (occupant && occupant.id !== active.id) return false;
  battle.undo = { x: active.x, y: active.y };
  const path = pathTo(reach, active, tile.x, tile.y);
  animatePath(active, path, () => {
    active.x = tile.x; active.y = tile.y;
    active.px = tile.x; active.py = tile.y;
    active.movedTiles = path.length;
    battle.phase = 'act';
    if (!targetsFrom(battle, active).length) pushLog(battle, `${active.name} moved. No target in range — Wait.`);
    else pushLog(battle, `${active.name} moved. Choose a target!`);
  });
  return true;
}

function heroActOn(tile) {
  const battle = game.battle;
  const active = activeUnit(battle);
  const target = unitAt(battle, tile.x, tile.y);
  if (!target) return false;
  // Clicking a target during the move phase attacks from the current tile.
  const targets = targetsFrom(battle, active);
  if (!targets.some((u) => u.id === target.id)) return false;
  doAttack(active, target);
  return true;
}

function heroWait() {
  const battle = game.battle;
  const active = activeUnit(battle);
  if (!active || active.side !== 'hero' || game.anim || game.pendingFinish) return;
  pushLog(battle, `${active.name} waits.`);
  sfx('select');
  finishActivation();
}

function heroUndo() {
  const battle = game.battle;
  const active = activeUnit(battle);
  if (!active || active.side !== 'hero' || battle.phase !== 'act' || !battle.undo) return;
  active.x = battle.undo.x; active.y = battle.undo.y;
  active.px = active.x; active.py = active.y;
  active.movedTiles = 0;
  battle.phase = 'move';
  battle.undo = null;
  game.reachFor = null;
  pushLog(battle, `${active.name} stepped back.`);
  sfx('select');
}

function handleTileClick(tile) {
  const battle = game.battle;
  if (game.mode !== 'battle' || battle.winner || game.anim || game.pendingFinish) return;
  const active = activeUnit(battle);
  if (!active || active.side !== 'hero') return;
  battle.cursor = { ...tile };
  if (heroActOn(tile)) return;
  if (battle.phase === 'move') heroMoveTo(tile);
}

function handleButton(id) {
  if (id === 'wait') heroWait();
  else if (id === 'undo') heroUndo();
  else if (id === 'threat') {
    game.threatOn = !game.threatOn;
    game.threat = null;
    sfx('select');
  }
}

function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return [
    (event.clientX - rect.left) * (canvas.width / rect.width),
    (event.clientY - rect.top) * (canvas.height / rect.height),
  ];
}

canvas.addEventListener('pointermove', (event) => {
  const [px, py] = toCanvas(event);
  game.hover = tileFromPixel(px, py);
  if (game.hover) game.battle.cursor = { ...game.hover };
});
canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const [px, py] = toCanvas(event);
  if (game.help) { game.help = false; return; }
  if (game.mode === 'title') { startBattle(0); sfx('turn'); return; }
  if (game.mode === 'end') {
    if (inRect(px, py, 470, 430, 340, 72)) {
      const next = game.battle.winner === 'hero' && game.battle.mapIndex === 0 ? 1 : game.battle.winner === 'hero' ? 0 : game.battle.mapIndex;
      startBattle(next);
    }
    return;
  }
  const button = buttonFromPixel(px, py);
  if (button) { handleButton(button.id); return; }
  const tile = tileFromPixel(px, py);
  if (tile) handleTileClick(tile);
});

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const k = event.key.toLowerCase();
  if (k === 'm') { announce(toggleMute() ? 'Muted.' : 'Sound on.'); return; }
  if (k === 'h') { game.help = !game.help; return; }
  if (game.help) { game.help = false; return; }
  if (game.mode === 'title' && (k === 'enter' || k === ' ')) { startBattle(0); return; }
  if (game.mode === 'end' && (k === 'enter' || k === ' ')) {
    const next = game.battle.winner === 'hero' && game.battle.mapIndex === 0 ? 1 : game.battle.winner === 'hero' ? 0 : game.battle.mapIndex;
    startBattle(next);
    return;
  }
  if (game.mode !== 'battle') return;
  if (k === 'r') { startBattle(game.battle.mapIndex); return; }
  if (k === 't') { handleButton('threat'); return; }
  if (k === 'u' || k === 'escape') { heroUndo(); return; }
  if (k === ' ') { event.preventDefault(); heroWait(); return; }
  const delta = cursorDelta(event.key);
  if (delta) {
    event.preventDefault();
    game.showCursor = true;
    game.battle.cursor.x += delta[0];
    game.battle.cursor.y += delta[1];
    clampCursor(game.battle.cursor);
    game.hover = { ...game.battle.cursor };
    return;
  }
  if (k === 'enter') handleTileClick({ ...game.battle.cursor });
});

function update(dt) {
  const battle = game.battle;
  if (battle.bannerTimer > 0) {
    battle.bannerTimer -= dt;
    if (battle.bannerTimer <= 0 && !battle.frozen) battle.banner = null;
  }
  for (const u of battle.units) {
    u.flash = Math.max(0, u.flash - dt * 2.2);
    u.lunge = Math.max(0, u.lunge - dt * 3.2);
  }
  for (const f of battle.floats) f.age += dt;
  battle.floats = battle.floats.filter((f) => f.age < 1.3);
  for (const p of battle.particles) p.age += dt;
  battle.particles = battle.particles.filter((p) => p.age < 0.7);
  battle.shake = Math.max(0, battle.shake - dt * 1.6);

  if (game.anim) {
    const a = game.anim;
    a.t += dt * 5.2;
    const target = a.path[a.index];
    const step = Math.min(1, a.t);
    a.unit.px = a.fromX + (target.x - a.fromX) * step;
    a.unit.py = a.fromY + (target.y - a.fromY) * step;
    if (a.t >= 1) {
      a.index++;
      a.t = 0;
      a.fromX = target.x; a.fromY = target.y;
      if (a.index >= a.path.length) {
        const done = a.onDone;
        game.anim = null;
        done();
      }
    }
    return;
  }
  if (battle.frozen || game.mode !== 'battle') return;
  if (game.enemyTimer > 0) {
    game.enemyTimer -= dt;
    if (game.enemyTimer <= 0) {
      if (game.pendingFinish) { game.pendingFinish = false; finishActivation(); }
      else runEnemyActivation();
    }
  }
}

function draw() {
  const battle = game.battle;
  const view = computeView();
  ctx.fillStyle = '#14100d';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  if (battle.shake > 0 && !battle.frozen) {
    ctx.translate((Math.random() - 0.5) * battle.shake * 14, (Math.random() - 0.5) * battle.shake * 10);
  }
  drawBoard(ctx, battle, view, game.time);
  drawUnits(ctx, battle, view, game.time);
  drawEffects(ctx, battle);
  ctx.restore();
  drawHeader(ctx, battle);
  drawTurnOrder(ctx, battle);
  drawPanel(ctx, battle, view);
  drawBanner(ctx, battle);
  if (game.mode === 'title') drawTitle(ctx, game.time);
  if (game.mode === 'end') drawEndScreen(ctx, battle, battle.mapIndex === 1);
  if (game.help) drawHelp(ctx);
  if (isMuted()) {
    ctx.fillStyle = '#cbbd9d';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('🔇 muted (M)', 1264, 712);
    ctx.textAlign = 'left';
  }
}

function frame(ts) {
  const dt = Math.min(0.05, game.lastTs ? (ts - game.lastTs) / 1000 : 0.016);
  game.lastTs = ts;
  game.time += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the console; harmless in production.
window.__emberSigil = { game, startBattle, living, COLS, ROWS };
