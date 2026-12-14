// Battle state: units, the initiative turn order, and round bookkeeping.
// Turn order is per-unit by speed (fastest first), heroes winning ties, so
// the order bar at the top always shows exactly who acts next.
import { CLASSES, MAPS } from './config.js';

let nextId = 1;

export function makeUnit(kind, name, x, y, side) {
  const c = CLASSES[kind];
  return {
    id: nextId++, kind, name, x, y, side,
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def,
    move: c.move, speed: c.speed, range: [...c.range], hit: c.hit,
    healer: !!c.healer, boss: !!c.boss,
    alive: true, acted: false, movedTiles: 0,
    px: x, py: y, flash: 0, lunge: 0, lungeDir: [0, 0],
  };
}

export function createBattle(mapIndex, seed = 7) {
  const map = MAPS[mapIndex];
  const units = [
    ...map.heroes.map(([k, n, x, y]) => makeUnit(k, n, x, y, 'hero')),
    ...map.foes.map(([k, n, x, y]) => makeUnit(k, n, x, y, 'foe')),
  ];
  const battle = {
    mapIndex, map, units,
    round: 1, order: [], turnIndex: 0,
    phase: 'move', // move -> act -> (next unit) ; 'anim' while resolving
    cursor: { x: 2, y: 4 }, hover: null,
    log: [`🎯 ${map.objective}.`],
    floats: [], particles: [], shake: 0,
    rngState: seed >>> 0 || 7,
    winner: null, kills: 0, heroesLost: 0,
    undo: null, forecast: null, banner: null, bannerTimer: 0,
    frozen: false,
  };
  startRound(battle, true);
  return battle;
}

// Deterministic RNG so a battle replays the same way from its seed.
export function roll(battle) {
  battle.rngState = (battle.rngState * 1664525 + 1013904223) >>> 0;
  return battle.rngState / 4294967296;
}

export function living(battle, side) {
  return battle.units.filter((u) => u.alive && (!side || u.side === side));
}

export function unitAt(battle, x, y) {
  return battle.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function startRound(battle, first = false) {
  battle.order = living(battle)
    .sort((a, b) => b.speed - a.speed || (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1))
    .map((u) => u.id);
  battle.turnIndex = 0;
  for (const u of battle.units) u.acted = false;
  if (!first) pushLog(battle, `— Round ${battle.round} —`);
}

export function activeUnit(battle) {
  while (battle.turnIndex < battle.order.length) {
    const u = battle.units.find((v) => v.id === battle.order[battle.turnIndex]);
    if (u && u.alive) return u;
    battle.turnIndex++;
  }
  return null;
}

// Advance to the next unit; wraps into a fresh round (forts heal then).
export function advanceTurn(battle) {
  const done = activeUnit(battle);
  if (done) done.acted = true;
  battle.turnIndex++;
  battle.phase = 'move';
  battle.undo = null;
  battle.forecast = null;
  if (!activeUnit(battle)) {
    battle.round++;
    startRound(battle);
    return 'round';
  }
  return 'next';
}

export function checkWinner(battle) {
  const heroes = living(battle, 'hero').length;
  const foes = living(battle, 'foe').length;
  // The objective is the whole enemy force (Warden and his guard alike),
  // so the map ends only when every foe is down, boss included.
  if (heroes === 0) battle.winner = 'foe';
  else if (foes === 0) battle.winner = 'hero';
  return battle.winner;
}

export function pushLog(battle, text) {
  battle.log.push(text);
  if (battle.log.length > 40) battle.log.shift();
}

export function addFloat(battle, x, y, text, color) {
  battle.floats.push({ x, y, text, color, age: 0 });
}

export function burst(battle, x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 3) * 0.4;
    battle.particles.push({
      x, y, vx: Math.cos(a) * (1.2 + (i % 4) * 0.5), vy: Math.sin(a) * 1.4 - 0.8,
      age: 0, color, size: 2 + (i % 3),
    });
  }
}
