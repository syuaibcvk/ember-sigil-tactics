// Screenshot staging: ?shot=cover|mage|enemy|victory freezes a real battle
// state (same units, overlays, forecast and log the player sees) so the
// screenshots are honest renders of the game, never mock-ups.
import { addFloat, createBattle, pushLog } from './state.js';

export function shotNameFromUrl() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  return ['cover', 'mage', 'enemy', 'victory'].includes(shot) ? shot : null;
}

function place(battle, name, x, y, hp = null) {
  const u = battle.units.find((v) => v.name === name && v.alive);
  if (!u) return null;
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp !== null) u.hp = hp;
  return u;
}

function putFirst(battle, unit) {
  battle.order = [unit.id, ...battle.order.filter((id) => id !== unit.id)];
  battle.turnIndex = 0;
  for (const u of battle.units) u.acted = false;
}

export function stageShot(shot) {
  if (shot === 'victory') {
    const battle = createBattle(1, 42);
    battle.round = 6;
    battle.kills = 6;
    for (const u of battle.units) if (u.side === 'foe') { u.alive = false; u.hp = 0; }
    place(battle, 'Bram', 6, 4, 19);
    place(battle, 'Robin', 5, 3, 22);
    place(battle, 'Ilya', 5, 5, 14);
    place(battle, 'Sera', 4, 4, 24);
    place(battle, 'Tomas', 6, 6, 21);
    battle.winner = 'hero';
    pushLog(battle, 'THE WARDEN is defeated!');
    battle.frozen = true;
    return { battle, mode: 'end', hover: null };
  }

  const battle = createBattle(0, 42);
  battle.round = 3;
  battle.kills = 1;
  // Mid-battle positions: heroes at the ford, enemies closing in.
  place(battle, 'Sera', 2, 2, 24);
  place(battle, 'Robin', 3, 3, 22);
  place(battle, 'Bram', 5, 4, 27);
  place(battle, 'Ilya', 4, 5, 20);
  place(battle, 'Tomas', 3, 7, 25);
  const foes = battle.units.filter((u) => u.side === 'foe');
  const spots = [[9, 1, 19], [10, 3, 22], [8, 3, 26], [9, 5, 21], [8, 7, 14], [10, 7, 30]];
  foes.forEach((u, i) => { u.x = spots[i][0]; u.y = spots[i][1]; u.px = u.x; u.py = u.y; u.hp = spots[i][2]; });

  if (shot === 'cover') {
    const robin = battle.units.find((u) => u.name === 'Robin');
    putFirst(battle, robin);
    battle.phase = 'move';
    battle.cursor = { x: 5, y: 3 };
    pushLog(battle, 'Bram held the bridge. Brute took 6.');
    pushLog(battle, 'Robin\u2019s turn — blue move, red range.');
    battle.frozen = true;
    return { battle, mode: 'battle', hover: { x: 5, y: 3 } };
  }
  if (shot === 'mage') {
    const ilya = battle.units.find((u) => u.name === 'Ilya');
    place(battle, 'Ilya', 6, 5, 20);
    const shaman = foes.find((u) => u.kind === 'shaman');
    shaman.x = 8; shaman.y = 5; shaman.px = 8; shaman.py = 5;
    const brute = foes.filter((u) => u.kind === 'brute')[1];
    brute.x = 8; brute.y = 6; brute.px = 8; brute.py = 6; brute.hp = 24;
    putFirst(battle, ilya);
    ilya.movedTiles = 2;
    battle.phase = 'act';
    battle.cursor = { x: 8, y: 5 };
    addFloat(battle, 8, 5, 'SPLASH!', '#ffb35c');
    pushLog(battle, 'Ilya moved into sigil range.');
    pushLog(battle, 'Ember Sigil: splash hits neighbours.');
    battle.frozen = true;
    return { battle, mode: 'battle', hover: { x: 8, y: 5 } };
  }
  // enemy: a wolf is mid-activation, threat range shown, log telling why.
  const wolf = foes.find((u) => u.kind === 'wolf');
  wolf.x = 6; wolf.y = 6; wolf.px = 6; wolf.py = 6;
  place(battle, 'Tomas', 5, 7, 13);
  putFirst(battle, wolf);
  battle.phase = 'move';
  battle.banner = '☠ ENEMY TURN';
  battle.cursor = { x: 5, y: 7 };
  addFloat(battle, 5, 7, '-8', '#ff9d8a');
  pushLog(battle, 'Ash Wolf lunged at Tomas for 8.');
  pushLog(battle, 'Tomas countered for 6. Forest saved him.');
  pushLog(battle, 'Purple = enemy threat range (T).');
  battle.frozen = true;
  return { battle, mode: 'battle', hover: { x: 5, y: 7 }, threat: true };
}
