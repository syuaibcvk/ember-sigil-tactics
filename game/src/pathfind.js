// Movement and range maths: Dijkstra over terrain costs for the blue move
// overlay, Manhattan rings for the red attack overlay, A* paths to preview.
import { COLS, ROWS, terrainAt, terrainLetter } from './config.js';
import { unitAt } from './state.js';

export const key = (x, y) => x + ',' + y;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Effective attack range: archers and crossbows shoot one tile farther
// from a hill, which makes high ground worth fighting for.
export function effectiveRange(battle, unit) {
  const [lo, hi] = unit.range;
  const onHill = terrainLetter(battle.map, unit.x, unit.y) === 'H';
  return [lo, hi + (onHill && hi >= 3 ? 1 : 0)];
}

// Every tile the unit can stop on this activation, with its move cost.
// Enemies block passage; allies can be passed through but not stopped on.
export function reachableTiles(battle, unit) {
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    if (cur.d > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const terrain = terrainAt(battle.map, nx, ny);
      if (!terrain || terrain.cost >= 99) continue;
      const occupant = unitAt(battle, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const nd = cur.d + terrain.cost;
      if (nd > unit.move) continue;
      if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(cur.x, cur.y));
        queue.push({ x: nx, y: ny, d: nd });
      }
    }
  }
  const tiles = [];
  for (const [k, d] of dist) {
    const [x, y] = k.split(',').map(Number);
    const occupant = unitAt(battle, x, y);
    if (occupant && occupant.id !== unit.id) continue;
    tiles.push({ x, y, cost: d });
  }
  return { tiles, dist, prev };
}

export function pathTo(reach, unit, x, y) {
  const path = [];
  let k = key(x, y);
  if (!reach.dist.has(k)) return path;
  while (k !== key(unit.x, unit.y)) {
    const [px, py] = k.split(',').map(Number);
    path.unshift({ x: px, y: py });
    k = reach.prev.get(k);
    if (!k) return [];
  }
  return path;
}

// Tiles inside weapon range from a given square (the red overlay).
export function rangeTiles(battle, unit, fromX = unit.x, fromY = unit.y) {
  const [lo, hi] = effectiveRange(battle, { ...unit, x: fromX, y: fromY });
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - fromX) + Math.abs(y - fromY);
      if (d >= lo && d <= hi) tiles.push({ x, y });
    }
  }
  return tiles;
}

// Units this unit could strike (or heal) from a given square.
export function targetsFrom(battle, unit, fromX = unit.x, fromY = unit.y) {
  const [lo, hi] = effectiveRange(battle, { ...unit, x: fromX, y: fromY });
  return battle.units.filter((u) => {
    if (!u.alive || u.id === unit.id) return false;
    if (unit.healer ? u.side !== unit.side || u.hp >= u.maxHp : u.side === unit.side) return false;
    const d = Math.abs(u.x - fromX) + Math.abs(u.y - fromY);
    return d >= lo && d <= hi;
  });
}

// Threat preview: every tile any living enemy could attack next round,
// approximated as move+range reach. Toggled with T so players can plan.
export function threatTiles(battle) {
  const set = new Set();
  for (const foe of battle.units) {
    if (!foe.alive || foe.side !== 'foe') continue;
    const reach = reachableTiles(battle, foe);
    for (const t of reach.tiles) {
      for (const r of rangeTiles(battle, foe, t.x, t.y)) set.add(key(r.x, r.y));
    }
  }
  return set;
}
