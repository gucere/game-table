/**
 * Yapboz: a jigsaw of a Şehir Koşusu street scene. The pieces start scattered around the
 * board; drop one close enough to its own spot and it clicks into place.
 */
import type { GameCtx, GameResult, Seat } from '../../engine/types';
import { THEMES } from '../runner/themes';
import { CHARACTERS } from '../runner/characters';

/**
 * Two table shapes, in canvas units: tall for phones (pieces below and beside the picture)
 * and wide for computers (pieces either side). The picture keeps the 480 × 720 shape of the
 * street scenes.
 */
export const LAYOUTS = {
  tall: { cw: 600, ch: 960, board: { x: 120, y: 12, w: 360, h: 540 } },
  wide: { cw: 1040, ch: 600, board: { x: 340, y: 30, w: 360, h: 540 } },
};
export type LayoutName = keyof typeof LAYOUTS;
type Rect = { x: number; y: number; w: number; h: number };
/** Where loose pieces start */
const TRAYS: Record<LayoutName, Rect[]> = {
  tall: [
    { x: 0, y: 552, w: 600, h: 408 },
    { x: 0, y: 0, w: 120, h: 552 },
    { x: 480, y: 0, w: 120, h: 552 },
  ],
  wide: [
    { x: 0, y: 0, w: 340, h: 600 },
    { x: 700, y: 0, w: 340, h: 600 },
  ],
};

export const SIZES: Record<string, [number, number]> = {
  '12': [3, 4],
  '24': [4, 6],
  '54': [6, 9],
  '96': [8, 12],
};

export interface Picture {
  place: string;
  night: boolean;
  runner: string;
}

export interface JigState {
  layout: LayoutName;
  cols: number;
  rows: number;
  /** Shapes the knobs and the scene, so every game looks different */
  seed: number;
  picture: Picture;
  /** Top-left corner of each piece's square, in canvas units */
  pos: { x: number; y: number }[];
  placed: boolean[];
  /** Loose pieces from bottom to top */
  order: number[];
  moves: number;
  startedAt: number;
  finishedAt: number | null;
}
export type JigMove = { type: 'drop'; piece: number; x: number; y: number };
export type JigView = JigState;

export const layoutOf = (s: Pick<JigState, 'layout'>) => LAYOUTS[s.layout] ?? LAYOUTS.tall;
export const pieceSize = (s: Pick<JigState, 'cols'>) => 360 / s.cols;
/** How far a knob reaches past the edge of its square */
export const knob = (p: number) => p * 0.28;
export const home = (s: Pick<JigState, 'cols' | 'layout'>, i: number) => {
  const p = pieceSize(s);
  const b = layoutOf(s).board;
  return { x: b.x + (i % s.cols) * p, y: b.y + Math.floor(i / s.cols) * p };
};
/** How close a piece has to be dropped to click into place */
export const snapDistance = (p: number) => Math.max(16, p * 0.36);

function shuffle<T>(xs: T[], random: () => number): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Spread the pieces around the board, overlapping as little as there is room for */
export function scatter(layout: LayoutName, cols: number, rows: number, random: () => number) {
  const { cw, ch, board } = LAYOUTS[layout];
  const p = board.w / cols;
  const k = knob(p);
  const gap = p * 1.1;
  /** Evenly spaced starts along one side of a tray */
  const even = (from: number, length: number) => {
    const inner = length - p - k;
    if (inner <= 0) return [from + (length - p) / 2];
    const n = Math.floor(inner / gap) + 1;
    return n === 1 ? [from + (length - p) / 2] : Array.from({ length: n }, (_, i) => from + k / 2 + (i * inner) / (n - 1));
  };
  const slots: { x: number; y: number }[] = [];
  for (const t of TRAYS[layout]) for (const y of even(t.y, t.h)) for (const x of even(t.x, t.w)) slots.push({ x, y });
  const offBoard = (x: number, y: number) => {
    const cx = x + p / 2;
    const cy = y + p / 2;
    return cx <= board.x || cx >= board.x + board.w || cy <= board.y || cy >= board.y + board.h;
  };
  const clampX = (x: number) => Math.min(cw - p, Math.max(0, x));
  const clampY = (y: number) => Math.min(ch - p, Math.max(0, y));
  const order = shuffle(slots, random);
  return Array.from({ length: cols * rows }, (_, i) => {
    const s = order[i % order.length];
    // More pieces than slots: the extras land half on top of another one
    const spread = i >= order.length ? p * 0.4 : p * 0.08;
    for (let tries = 0; tries < 12; tries++) {
      const x = clampX(s.x + (random() * 2 - 1) * spread);
      const y = clampY(s.y + (random() * 2 - 1) * spread);
      if (offBoard(x, y)) return { x, y };
    }
    return { x: clampX(s.x), y: clampY(s.y) };
  });
}

/** Computers get the wide table, phones the tall one */
function pickLayout(asked: string | undefined): LayoutName {
  if (asked === 'wide' || asked === 'tall') return asked;
  if (typeof window === 'undefined') return 'tall';
  return window.innerWidth >= 860 && window.innerWidth > window.innerHeight * 1.15 ? 'wide' : 'tall';
}

export function setup(ctx: Pick<GameCtx, 'random' | 'options' | 'now'>): JigState {
  const [cols, rows] = SIZES[ctx.options.pieces ?? '24'] ?? SIZES['24'];
  const random = ctx.random;
  const wanted = THEMES.find((t) => t.id === ctx.options.picture);
  const theme = wanted ?? THEMES[Math.floor(random() * THEMES.length)];
  const light = ctx.options.light ?? 'any';
  const night = !theme.space && (light === 'night' || (light === 'any' && random() < 0.5));
  const runner = CHARACTERS[Math.floor(random() * CHARACTERS.length)].id;
  const seed = Math.floor(random() * 2 ** 31);
  const layout = pickLayout(ctx.options.layout);
  const pos = scatter(layout, cols, rows, random);
  const order = shuffle(
    Array.from({ length: cols * rows }, (_, i) => i),
    random,
  );
  return {
    layout,
    cols,
    rows,
    seed,
    picture: { place: theme.id, night, runner },
    pos,
    placed: Array(cols * rows).fill(false),
    order,
    moves: 0,
    startedAt: ctx.now(),
    finishedAt: null,
  };
}

export function move(s: JigState, _seat: Seat, m: JigMove, ctx: Pick<GameCtx, 'now'>): JigState | string {
  if (s.finishedAt !== null) return 'Finished!';
  if (m?.type !== 'drop') return 'Bad move';
  const i = m.piece;
  if (!Number.isInteger(i) || i < 0 || i >= s.pos.length || s.placed[i]) return 'Bad move';
  if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return 'Bad move';
  const p = pieceSize(s);
  const { cw, ch } = layoutOf(s);
  // Keep at least half a piece on the table
  const x = Math.min(cw - p / 2, Math.max(-p / 2, m.x));
  const y = Math.min(ch - p / 2, Math.max(-p / 2, m.y));
  const h = home(s, i);
  const snaps = Math.hypot(x - h.x, y - h.y) <= snapDistance(p);
  const pos = s.pos.slice();
  pos[i] = snaps ? h : { x, y };
  const placed = s.placed.slice();
  placed[i] = snaps;
  const order = s.order.filter((j) => j !== i);
  if (!snaps) order.push(i);
  const done = placed.every(Boolean);
  return { ...s, pos, placed, order, moves: s.moves + 1, finishedAt: done ? ctx.now() : null };
}

export const activePlayers = (s: JigState): Seat[] => (s.finishedAt === null ? [0] : []);
export const view = (s: JigState): JigView => s;

export const clock = (ms: number) => {
  const secs = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
};

export function result(s: JigState): GameResult | null {
  if (s.finishedAt === null) return null;
  return { winners: [0], message: `Puzzle done in ${clock(s.finishedAt - s.startedAt)} 🧩` };
}

/**
 * Which way each knob points: +1 sticks out of the piece to the right/bottom, -1 the other
 * way. Pieces on the outside of the picture get a straight edge.
 */
export function knobs(cols: number, rows: number, seed: number) {
  let a = seed >>> 0 || 1;
  const rnd = () => {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return (a >>> 0) / 4294967296;
  };
  /** across[r][c]: the edge between (c, r) and (c + 1, r) */
  const across = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, () => (rnd() < 0.5 ? 1 : -1)));
  /** down[r][c]: the edge between (c, r) and (c, r + 1) */
  const down = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, () => (rnd() < 0.5 ? 1 : -1)));
  /** Top, right, bottom, left of piece i: 0 flat, 1 knob out, -1 hole */
  return (i: number): [number, number, number, number] => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return [r > 0 ? -down[r - 1][c] : 0, c < cols - 1 ? across[r][c] : 0, r < rows - 1 ? down[r][c] : 0, c > 0 ? -across[r][c - 1] : 0];
  };
}
