// Combat maths and resolution: damage forecast first (what the player sees
// before committing), then the roll, splash, counterattack and deaths.
import { terrainAt } from './config.js';
import { addFloat, burst, pushLog, roll } from './state.js';
import { effectiveRange, manhattan } from './pathfind.js';

export const HEAL_AMOUNT = 12;

export function chargeBonus(attacker) {
  return attacker.kind === 'lancer' && attacker.movedTiles >= 3 ? 3 : 0;
}

// The forecast panel's numbers: damage, hit chance, crit, and the counter.
export function forecast(battle, attacker, defender) {
  if (attacker.healer) {
    return { heal: Math.min(HEAL_AMOUNT, defender.maxHp - defender.hp), hit: 100, crit: 0, counter: null };
  }
  const ground = terrainAt(battle.map, defender.x, defender.y);
  const dmg = Math.max(1, attacker.atk + chargeBonus(attacker) - defender.def - ground.def);
  const hit = Math.max(30, Math.min(100, attacker.hit - ground.evade));
  let counter = null;
  const [lo, hi] = effectiveRange(battle, defender);
  const d = manhattan(attacker, defender);
  if (!defender.healer && d >= lo && d <= hi) {
    const aGround = terrainAt(battle.map, attacker.x, attacker.y);
    counter = {
      dmg: Math.max(1, defender.atk - attacker.def - aGround.def),
      hit: Math.max(30, Math.min(100, defender.hit - aGround.evade)),
    };
  }
  return { dmg, hit, crit: 10, counter, terrainDef: ground.def, terrainEvade: ground.evade };
}

function strike(battle, attacker, defender, events) {
  const f = forecast(battle, attacker, defender);
  attacker.lunge = 1;
  attacker.lungeDir = [Math.sign(defender.x - attacker.x), Math.sign(defender.y - attacker.y)];
  if (roll(battle) * 100 >= f.hit) {
    addFloat(battle, defender.x, defender.y, 'MISS', '#e8e2d4');
    pushLog(battle, `${attacker.name} missed ${defender.name} (${f.hit}% to hit).`);
    events.push({ type: 'miss', attacker, defender });
    return;
  }
  const crit = roll(battle) * 100 < f.crit;
  const dmg = crit ? Math.round(f.dmg * 1.5) : f.dmg;
  hurt(battle, defender, dmg, crit ? 'CRIT ' : '', events);
  pushLog(battle, `${attacker.name} hit ${defender.name} for ${dmg}${crit ? ' (critical!)' : ''}.`);
  events.push({ type: 'hit', attacker, defender, dmg, crit });
  // Mage and shaman splash: half damage to the target's neighbours.
  if (attacker.kind === 'mage' || attacker.kind === 'shaman') {
    for (const u of battle.units) {
      if (!u.alive || u.id === defender.id || u.side === attacker.side) continue;
      if (manhattan(u, defender) === 1) {
        hurt(battle, u, Math.max(1, Math.floor(dmg / 2)), 'splash ', events);
        pushLog(battle, `  splash burned ${u.name}.`);
      }
    }
  }
}

function hurt(battle, unit, dmg, prefix, events) {
  unit.hp -= dmg;
  unit.flash = 1;
  addFloat(battle, unit.x, unit.y, `${prefix}-${dmg}`, unit.side === 'hero' ? '#ff9d8a' : '#ffd76a');
  burst(battle, unit.x, unit.y, unit.side === 'hero' ? '#ff8a70' : '#ffc44d', 12);
  battle.shake = Math.max(battle.shake, 0.35);
  if (unit.hp <= 0 && unit.alive) {
    unit.hp = 0;
    unit.alive = false;
    burst(battle, unit.x, unit.y, '#ffffff', 26);
    addFloat(battle, unit.x, unit.y, 'DEFEATED', '#ffffff');
    pushLog(battle, `${unit.name} is defeated!`);
    if (unit.side === 'foe') battle.kills++; else battle.heroesLost++;
    events.push({ type: 'death', unit });
  }
}

// Resolve one attack (or heal) including a possible counterattack.
// Returns event list so the caller can play sounds and check the winner.
export function resolveAttack(battle, attacker, defender) {
  const events = [];
  if (attacker.healer) {
    const healed = Math.min(HEAL_AMOUNT, defender.maxHp - defender.hp);
    defender.hp += healed;
    addFloat(battle, defender.x, defender.y, `+${healed} HP`, '#9fe870');
    burst(battle, defender.x, defender.y, '#9fe870', 16);
    pushLog(battle, `${attacker.name} healed ${defender.name} for ${healed}.`);
    events.push({ type: 'heal', attacker, defender, dmg: healed });
    return events;
  }
  strike(battle, attacker, defender, events);
  if (defender.alive && attacker.alive) {
    const f = forecast(battle, attacker, defender);
    if (f.counter) {
      pushLog(battle, `${defender.name} counterattacks!`);
      strike(battle, defender, attacker, events);
    }
  }
  return events;
}

// Forts mend whoever holds them at the start of a new round.
export function fortHealing(battle) {
  for (const u of battle.units) {
    if (!u.alive) continue;
    const t = terrainAt(battle.map, u.x, u.y);
    if (t.heal > 0 && u.hp < u.maxHp) {
      const healed = Math.min(t.heal, u.maxHp - u.hp);
      u.hp += healed;
      addFloat(battle, u.x, u.y, `fort +${healed}`, '#9fe870');
      pushLog(battle, `${u.name} recovered ${healed} HP on the fort.`);
    }
  }
}
