// Static game data: terrain, unit classes and the two battle maps.
// Terrain letters in a map row: . plain  F forest  H hill  W water
// M mountain  + fort  R road  B bridge
export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;
export const BOARD_X = 16;
export const BOARD_Y = 104;

export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, def: 0, evade: 0, heal: 0, color: '#7d9b52', dark: '#6c8a45' },
  R: { name: 'Road', cost: 1, def: 0, evade: 0, heal: 0, color: '#b39a68', dark: '#a1895a' },
  B: { name: 'Bridge', cost: 1, def: 0, evade: 0, heal: 0, color: '#9a7448', dark: '#85613a' },
  F: { name: 'Forest', cost: 2, def: 2, evade: 20, heal: 0, color: '#4d7a3d', dark: '#406633' },
  H: { name: 'Hill', cost: 2, def: 1, evade: 10, heal: 0, color: '#a58a55', dark: '#8f7647' },
  '+': { name: 'Fort', cost: 1, def: 3, evade: 10, heal: 6, color: '#8d8578', dark: '#776f62' },
  W: { name: 'River', cost: 99, def: 0, evade: 0, heal: 0, color: '#3d6f9e', dark: '#335e86' },
  M: { name: 'Mountain', cost: 99, def: 0, evade: 0, heal: 0, color: '#6e6259', dark: '#5b5149' },
};

// Every class reads at a glance: its own silhouette, weapon and colour.
// range is [min, max] in Manhattan tiles; healers target allies instead.
export const CLASSES = {
  knight: { label: 'Knight', glyph: 'K', hp: 37, atk: 11, def: 6, move: 4, speed: 6, range: [1, 1], hit: 90, color: '#4a7fc9', accent: '#d8e6f7', weapon: 'Oathblade', blurb: 'Armoured wall. Holds forts and chokes.' },
  lancer: { label: 'Lancer', glyph: 'L', hp: 28, atk: 10, def: 4, move: 6, speed: 9, range: [1, 1], hit: 88, color: '#37a08a', accent: '#d2f2e7', weapon: 'Gale Lance', blurb: 'Charge: +3 damage after moving 3+ tiles.' },
  archer: { label: 'Archer', glyph: 'A', hp: 22, atk: 10, def: 2, move: 5, speed: 8, range: [2, 3], hit: 92, color: '#7fae3f', accent: '#eef6d8', weapon: 'Yew Longbow', blurb: 'Range 2-3. On a hill, range grows to 4.' },
  mage: { label: 'Mage', glyph: 'M', hp: 20, atk: 13, def: 1, move: 4, speed: 7, range: [1, 2], hit: 86, color: '#8a5fc0', accent: '#ecdefc', weapon: 'Ember Sigil', blurb: 'Splash: neighbours of the target take half.' },
  cleric: { label: 'Cleric', glyph: 'C', hp: 24, atk: 7, def: 3, move: 5, speed: 10, range: [1, 2], hit: 100, color: '#e0c04a', accent: '#fff6d8', weapon: 'Dawn Staff', blurb: 'Heals an ally for 12 instead of attacking.', healer: true },
  brute: { label: 'Brute', glyph: 'B', hp: 30, atk: 11, def: 4, move: 4, speed: 5, range: [1, 1], hit: 84, color: '#b0402f', accent: '#f6d8d2', weapon: 'Rust Axe', blurb: 'Slow, heavy, hits like a falling gate.' },
  wolf: { label: 'Ash Wolf', glyph: 'W', hp: 19, atk: 8, def: 2, move: 7, speed: 11, range: [1, 1], hit: 90, color: '#7a4a56', accent: '#f2dde2', weapon: 'Fangs', blurb: 'Fastest thing on the field. Acts first.' },
  crossbow: { label: 'Crossbow', glyph: 'X', hp: 22, atk: 10, def: 2, move: 4, speed: 7, range: [2, 3], hit: 88, color: '#a05a2c', accent: '#f7e3cf', weapon: 'Iron Crossbow', blurb: 'Punishes heroes who stop in the open.' },
  shaman: { label: 'Shaman', glyph: 'S', hp: 21, atk: 12, def: 1, move: 4, speed: 8, range: [1, 2], hit: 84, color: '#5c7a3a', accent: '#e4f0d2', weapon: 'Hex Charm', blurb: 'Splash hex, same as your mage.' },
  warden: { label: 'Warden', glyph: '★', hp: 40, atk: 13, def: 7, move: 4, speed: 6, range: [1, 1], hit: 90, color: '#5a2d6e', accent: '#f0d8ff', weapon: 'Gatebreaker', blurb: 'Boss of the pass, guard and all.', boss: true },
};

export const MAPS = [
  {
    name: 'Map 1 · Ember Ford',
    objective: 'Defeat every enemy across the ford',
    rows: [
      '..F....W..F.',
      '.F..H..W....',
      '....F..B..F.',
      '.H.....W....',
      '..F..+.W..H.',
      '....F..W.F..',
      '.F.....B....',
      '....H..W..F.',
      '..F....W....',
    ],
    heroes: [
      ['cleric', 'Sera', 1, 1], ['archer', 'Robin', 0, 3], ['knight', 'Bram', 2, 4],
      ['mage', 'Ilya', 0, 5], ['lancer', 'Tomas', 1, 7],
    ],
    foes: [
      ['wolf', 'Ash Wolf', 9, 1], ['crossbow', 'Crossbow', 10, 3], ['brute', 'Brute', 8, 4],
      ['shaman', 'Shaman', 10, 5], ['wolf', 'Ash Wolf', 9, 7], ['brute', 'Brute', 11, 7],
    ],
  },
  {
    name: 'Map 2 · The Warden\u2019s Pass',
    objective: 'Defeat the Warden ★ and his guard',
    rows: [
      'M..F....F..M',
      '.M....H....M',
      '..F..++..F..',
      '....F..F....',
      '.H....+....H',
      '....F..F....',
      '..F..++..F..',
      '.M....H....M',
      'M..F....F..M',
    ],
    heroes: [
      ['cleric', 'Sera', 1, 2], ['archer', 'Robin', 0, 4], ['knight', 'Bram', 2, 4],
      ['mage', 'Ilya', 0, 6], ['lancer', 'Tomas', 1, 7],
    ],
    foes: [
      ['wolf', 'Ash Wolf', 8, 1], ['crossbow', 'Crossbow', 10, 2], ['shaman', 'Shaman', 9, 4],
      ['warden', 'THE WARDEN', 7, 4], ['brute', 'Brute', 8, 6], ['wolf', 'Ash Wolf', 9, 7],
    ],
  },
];

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}
export function terrainLetter(map, x, y) {
  return map.rows[y][x];
}
