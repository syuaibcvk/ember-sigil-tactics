// Enemy AI: every foe scores every reachable tile and every target it could
// hit from there, then takes the best. Kills beat damage, damage beats
// advancing, and standing in a forest or fort breaks ties — so enemies use
// terrain and focus wounded heroes instead of wandering.
import { terrainAt } from './config.js';
import { forecast } from './combat.js';
import { manhattan, pathTo, reachableTiles, targetsFrom } from './pathfind.js';

function tileSafety(battle, unit, x, y) {
  const t = terrainAt(battle.map, x, y);
  let score = t.def * 2 + t.evade / 10;
  // Ranged units dislike standing next to a hero who can counter.
  if (unit.range[0] >= 2) {
    for (const h of battle.units) {
      if (h.alive && h.side === 'hero' && Math.abs(h.x - x) + Math.abs(h.y - y) === 1) score -= 6;
    }
  }
  return score;
}

// Returns { path, dest, target|null } for one enemy activation.
export function chooseEnemyAction(battle, unit) {
  const reach = reachableTiles(battle, unit);
  const heroes = battle.units.filter((u) => u.alive && u.side === 'hero');
  let best = null;
  for (const tile of reach.tiles) {
    const safety = tileSafety(battle, unit, tile.x, tile.y);
    const targets = targetsFrom(battle, unit, tile.x, tile.y);
    for (const target of targets) {
      const probe = { ...unit, x: tile.x, y: tile.y, movedTiles: tile.cost };
      const f = forecast(battle, probe, target);
      const expected = (f.dmg * f.hit) / 100;
      let score = expected * 3 + safety;
      if (f.dmg >= target.hp) score += 60; // secure the kill
      if (target.healer) score += 8; // cut off the healing
      if (f.counter) score -= (f.counter.dmg * f.counter.hit) / 100 * 2;
      if (!best || score > best.score) best = { score, dest: tile, target };
    }
    if (!targets.length && heroes.length) {
      const nearest = Math.min(...heroes.map((h) => Math.abs(h.x - tile.x) + Math.abs(h.y - tile.y)));
      // Advance toward the nearest hero, preferring cover on the way.
      const score = -nearest * 4 + safety - tile.cost * 0.1;
      if (!best || score > best.score) best = { score, dest: tile, target: null };
    }
  }
  if (!best) return { path: [], dest: { x: unit.x, y: unit.y }, target: null };
  return {
    path: pathTo(reach, unit, best.dest.x, best.dest.y),
    dest: best.dest,
    target: best.target,
    distance: heroes.length ? Math.min(...heroes.map((h) => manhattan(unit, h))) : 0,
  };
}
