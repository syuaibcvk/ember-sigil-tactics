// Input mapping: canvas pixels to board tiles and panel buttons, and
// keyboard cursor movement. Game rules live in main.js, not here.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';
import { BUTTONS } from './hud.js';

export function tileFromPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function buttonFromPixel(px, py) {
  return BUTTONS.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
}

export function inRect(px, py, x, y, w, h) {
  return px >= x && px <= x + w && py >= y && py <= y + h;
}

// Returns a cursor delta for movement keys, or null for other keys.
export function cursorDelta(keyName) {
  const k = keyName.toLowerCase();
  if (k === 'arrowleft' || k === 'a') return [-1, 0];
  if (k === 'arrowright' || k === 'd') return [1, 0];
  if (k === 'arrowup' || k === 'w') return [0, -1];
  if (k === 'arrowdown' || k === 's') return [0, 1];
  return null;
}

export function clampCursor(cursor) {
  cursor.x = Math.max(0, Math.min(COLS - 1, cursor.x));
  cursor.y = Math.max(0, Math.min(ROWS - 1, cursor.y));
  return cursor;
}
