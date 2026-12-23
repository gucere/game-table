/**
 * Labirent: find the way from the top-left corner to the flag. Every maze is new and has
 * exactly one route between any two cells. "Lights out" only shows what is near you.
 */
import type { GameCtx, GameResult, Seat } from '../../engine/types';

/** Open sides of a cell */
export const N = 1;
export const E = 2;
export const S = 4;
export const Wd = 8;
export type Dir = 0 | 1 | 2 | 3;
const BIT = [N, E, S, Wd];
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

export const SIZES: Record<string, number> = { small: 10, medium: 16, large: 24, huge: 32 };

export interface MazeState {
  w: number;
  h: number;
  /** Bitmask of open sides per cell */
  open: number[];
  pos: number;
  goal: number;
  /** Cells from the start to where you are now (stepping back shortens it) */
  trail: number[];
  /** Cells you have been to, so Lights out can remember them */
  seen: boolean[];
  /** The cells walked by the last move, for a smooth slide */
  last: number[];
  dark: boolean;
  steps: number;
  hints: number;
  startedAt: number;
  finishedAt: number | null;
}
export type MazeMove = { type: 'go'; dirs: Dir[] } | { type: 'run'; dir: Dir } | { type: 'hint' };
export type MazeView = MazeState;

/**
 * Growing-tree maze: mostly carry on from the newest cell (long winding corridors), now and
 * then branch off from an older one (more side passages to get lost in).
 */
export function generate(w: number, h: number, random: () => number): number[] {
  const open = Array(w * h).fill(0);
  const seen = Array(w * h).fill(false);
  const start = Math.floor(random() * w * h);
  const active = [start];
  seen[start] = true;
  while (active.length) {
    const idx = random() < 0.8 ? active.length - 1 : Math.floor(random() * active.length);
    const cell = active[idx];
    const x = cell % w;
    const y = Math.floor(cell / w);
    const dirs = ([0, 1, 2, 3] as Dir[]).filter((d) => {
      const nx = x + DX[d];
      const ny = y + DY[d];
      return nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[ny * w + nx];
    });
    if (!dirs.length) {
      active.splice(idx, 1);
      continue;
    }
    const d = dirs[Math.floor(random() * dirs.length)];
    const next = (y + DY[d]) * w + x + DX[d];
    open[cell] |= BIT[d];
    open[next] |= BIT[(d + 2) % 4];
    seen[next] = true;
    active.push(next);
  }
  return open;
}

export const neighbour = (s: Pick<MazeState, 'w' | 'h' | 'open'>, cell: number, d: Dir): number | null => {
  if (!(s.open[cell] & BIT[d])) return null;
  return cell + DY[d] * s.w + DX[d];
};

const exits = (s: Pick<MazeState, 'open'>, cell: number) => BIT.filter((b) => s.open[cell] & b).length;

/** Shortest route between two cells (there is only one in a perfect maze) */
export function route(s: Pick<MazeState, 'w' | 'h' | 'open'>, from: number, to: number): number[] {
  const prev = new Int32Array(s.w * s.h).fill(-1);
  prev[from] = from;
  const queue = [from];
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q];
    if (c === to) break;
    for (const d of [0, 1, 2, 3] as Dir[]) {
      const n = neighbour(s, c, d);
      if (n !== null && prev[n] === -1) {
        prev[n] = c;
        queue.push(n);
      }
    }
  }
  if (prev[to] === -1) return [];
  const out = [to];
  while (out[out.length - 1] !== from) out.push(prev[out[out.length - 1]]);
  return out.reverse();
}

export function setup(ctx: Pick<GameCtx, 'random' | 'options' | 'now'>): MazeState {
  const n = SIZES[ctx.options.size ?? 'medium'] ?? SIZES.medium;
  const open = generate(n, n, ctx.random);
  const seen = Array(n * n).fill(false);
  seen[0] = true;
  return {
    w: n,
    h: n,
    open,
    pos: 0,
    goal: n * n - 1,
    trail: [0],
    seen,
    last: [],
    dark: ctx.options.lights === 'off',
    steps: 0,
    hints: 0,
    startedAt: ctx.now(),
    finishedAt: null,
  };
}

/** Walk one cell; walking back onto the trail rolls it back */
function walk(s: MazeState, to: number) {
  const t = s.trail;
  if (t.length > 1 && t[t.length - 2] === to) t.pop();
  else t.push(to);
  s.pos = to;
  s.seen[to] = true;
  s.last.push(to);
  s.steps++;
}

export function move(s: MazeState, _seat: Seat, m: MazeMove, ctx: Pick<GameCtx, 'now'>): MazeState | string {
  if (s.finishedAt !== null) return 'You are out!';
  if (m?.type === 'hint') return { ...s, hints: s.hints + 1, last: [] };
  const next: MazeState = { ...s, trail: s.trail.slice(), seen: s.seen.slice(), last: [] };
  if (m?.type === 'go') {
    if (!Array.isArray(m.dirs) || m.dirs.length > 64) return 'Bad move';
    for (const d of m.dirs) {
      if (![0, 1, 2, 3].includes(d)) return 'Bad move';
      const to = neighbour(next, next.pos, d);
      if (to === null) break;
      walk(next, to);
      if (next.pos === next.goal) break;
    }
  } else if (m?.type === 'run') {
    if (![0, 1, 2, 3].includes(m.dir)) return 'Bad move';
    let d = m.dir;
    let to = neighbour(next, next.pos, d);
    // Follow the corridor round its bends; stop at a fork, a dead end or the flag
    while (to !== null) {
      walk(next, to);
      if (next.pos === next.goal || exits(next, next.pos) !== 2) break;
      const back = ((d + 2) % 4) as Dir;
      d = ([0, 1, 2, 3] as Dir[]).find((k) => k !== back && next.open[next.pos] & BIT[k])!;
      to = neighbour(next, next.pos, d);
    }
  } else return 'Bad move';
  if (!next.last.length) return s;
  if (next.pos === next.goal) next.finishedAt = ctx.now();
  return next;
}

export const activePlayers = (s: MazeState): Seat[] => (s.finishedAt === null ? [0] : []);
export const view = (s: MazeState): MazeView => s;

export const clock = (ms: number) => {
  const secs = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
};

export function result(s: MazeState): GameResult | null {
  if (s.finishedAt === null) return null;
  return { winners: [0], message: `Out of the maze in ${clock(s.finishedAt - s.startedAt)} · ${s.steps} steps 🏁` };
}
