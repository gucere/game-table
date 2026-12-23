import { expect, it } from 'vitest';
import { GAMES } from '../games';
import { hasTranslation } from './index';
import { GAME_NAMES, GAME_TEXT_TR } from './games';

/** Source of every game file, so we can find the tx('…') strings */
const SOURCES = import.meta.glob('../games/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** Every visible English string that has no Turkish translation */
function missingTurkish() {
  const keys = new Set<string>();
  for (const g of GAMES) {
    for (const o of g.options ?? []) {
      keys.add(o.label);
      for (const c of o.choices) keys.add(c.label);
    }
  }
  for (const src of Object.values(SOURCES)) {
    for (const m of src.matchAll(/tx\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
  }
  return [...keys].filter((k) => /[A-Za-z]/.test(k) && !hasTranslation('tr', k) && !/^[\d\s×–-]+[a-z ]*$/.test(k) && !/^[XOK]$/.test(k));
}

it('every game has a Turkish and an international name, tagline and rules', () => {
  expect(GAMES.filter((g) => !GAME_NAMES[g.id]).map((g) => g.id)).toEqual([]);
  expect(GAMES.filter((g) => !GAME_TEXT_TR[g.id]?.tagline || (g.rules && !GAME_TEXT_TR[g.id]?.rules)).map((g) => g.id)).toEqual([]);
});

it('every interface string has Turkish', () => {
  expect(missingTurkish()).toEqual([]);
});

it('every look in Customize has a unique id and a Turkish name', async () => {
  const L = await import('../theme/themes');
  const lists: { id: string; name: string }[][] = [L.THEMES, L.PIECE_SETS, L.CARD_BACKS, L.TILE_STYLES, L.BOARD_STYLES, L.FONTS, L.MAZE_STYLES, L.PUZZLE_TABLES];
  for (const list of lists) {
    expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    expect(list.filter((x) => !hasTranslation('tr', x.name)).map((x) => x.name)).toEqual([]);
  }
  for (const title of ['Table background', 'Lettering', 'Player colors', 'Card backs', 'Card faces', 'Okey tiles', 'Chess and dama boards', 'Maze look', 'Jigsaw table', ...L.THEME_GROUPS.map((g) => g.name)]) {
    expect(hasTranslation('tr', title)).toBe(true);
  }
});

it('every table background is in a group and has readable text colours', async () => {
  const L = await import('../theme/themes');
  expect(L.THEMES.length).toBeGreaterThanOrEqual(50);
  for (const th of L.THEMES) {
    expect(L.THEME_GROUPS.some((g) => g.id === (th.group ?? 'classic'))).toBe(true);
    for (const k of ['--bg', '--text', '--muted', '--surface', '--accent', '--accent-text', '--board', '--board-line']) expect(th.vars[k], `${th.id} ${k}`).toBeTruthy();
  }
});
