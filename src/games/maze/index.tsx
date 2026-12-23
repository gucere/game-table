import { useEffect, useMemo, useRef, useState } from 'react';
import type { BoardProps, GameDef } from '../../engine/types';
import { t as tx } from '../../i18n';
import { useSettings } from '../../theme/settings';
import { MAZE_STYLES, type MazeStyle } from '../../theme/themes';
import * as L from './logic';

/** Canvas size in units, and canvas pixels per unit */
const SIZE = 600;
const U = 2;
const MARGIN = 14;
/** Cells per second when sliding along a corridor */
const SPEED = 26;

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

/** The walls never change during a game, so draw them once */
function paintWalls(v: L.MazeView, cell: number, look: MazeStyle) {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE * U;
  const ctx = c.getContext('2d')!;
  ctx.scale(U, U);
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = look.floor;
  ctx.fillRect(MARGIN, MARGIN, v.w * cell, v.h * cell);
  // Start and finish squares
  ctx.fillStyle = 'rgba(80, 200, 120, 0.22)';
  ctx.fillRect(MARGIN, MARGIN, cell, cell);
  ctx.fillStyle = 'rgba(233, 196, 106, 0.22)';
  ctx.fillRect(MARGIN + (v.goal % v.w) * cell, MARGIN + Math.floor(v.goal / v.w) * cell, cell, cell);
  ctx.strokeStyle = look.wall;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, cell * 0.14);
  ctx.shadowColor = look.glow;
  ctx.shadowBlur = cell * 0.25;
  ctx.beginPath();
  for (let i = 0; i < v.w * v.h; i++) {
    const x = MARGIN + (i % v.w) * cell;
    const y = MARGIN + Math.floor(i / v.w) * cell;
    if (!(v.open[i] & L.N)) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + cell, y);
    }
    if (!(v.open[i] & L.Wd)) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + cell);
    }
    if (i % v.w === v.w - 1 && !(v.open[i] & L.E)) {
      ctx.moveTo(x + cell, y);
      ctx.lineTo(x + cell, y + cell);
    }
    if (Math.floor(i / v.w) === v.h - 1 && !(v.open[i] & L.S)) {
      ctx.moveTo(x, y + cell);
      ctx.lineTo(x + cell, y + cell);
    }
  }
  ctx.stroke();
  return c;
}

function flag(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, time: number) {
  const s = cell * 0.62;
  const wave = Math.sin(time * 4) * s * 0.06;
  ctx.save();
  ctx.translate(x - s * 0.3, y + s * 0.5);
  ctx.strokeStyle = '#dfe6f3';
  ctx.lineWidth = Math.max(1.2, s * 0.08);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -s);
  ctx.stroke();
  const fw = s * 0.75;
  const fh = s * 0.5;
  const n = 3;
  for (let r = 0; r < 2; r++)
    for (let k = 0; k < n; k++) {
      ctx.fillStyle = (r + k) % 2 ? '#1b1f2a' : '#f4f6fb';
      ctx.fillRect((k * fw) / n, -s + (r * fh) / 2 + wave * (k / n), fw / n + 0.3, fh / 2 + 0.3);
    }
  ctx.restore();
}

function Board({ view: v, canMove, onMove }: BoardProps<L.MazeView, L.MazeMove>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fog = useRef<HTMLCanvasElement | null>(null);
  const cell = (SIZE - 2 * MARGIN) / Math.max(v.w, v.h);
  const lookId = useSettings().maze;
  const look = MAZE_STYLES.find((m) => m.id === lookId) ?? MAZE_STYLES[0];
  const walls = useMemo(() => paintWalls(v, cell, look), [v.open, v.w, v.h, cell, look]);
  const lookRef = useRef(look);
  lookRef.current = look;
  const [hintUntil, setHintUntil] = useState(0);
  const latest = useRef(v);
  latest.current = v;
  const hintRef = useRef(0);
  hintRef.current = hintUntil;

  /** The slide: the cells still to walk through, from the drawn position onwards */
  const anim = useRef<{ from: number; cells: number[]; t: number; lastSeen: number[] | null; face: number }>({
    from: v.pos,
    cells: [],
    t: 0,
    lastSeen: v.last,
    face: 1,
  });

  const centre = (i: number) => ({ x: MARGIN + ((i % v.w) + 0.5) * cell, y: MARGIN + (Math.floor(i / v.w) + 0.5) * cell });

  // Queue up the cells walked by each new move
  if (anim.current.lastSeen !== v.last) {
    const a = anim.current;
    a.lastSeen = v.last;
    const end = a.cells.length ? a.cells[a.cells.length - 1] : a.from;
    if (v.last.length && v.last[v.last.length - 1] === v.pos) {
      // Carry on from wherever the running slide ends
      a.cells = a.cells.concat(v.last);
    } else if (end !== v.pos) {
      // A new game, or a state we did not see arrive: just jump there
      a.from = v.pos;
      a.cells = [];
      a.t = 0;
    }
  }

  useEffect(() => {
    let raf = 0;
    let before = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      const ctx = canvas.current?.getContext('2d');
      const s = latest.current;
      const a = anim.current;
      if (ctx) {
        // Where the ball is drawn
        let px: number;
        let py: number;
        if (a.cells.length) {
          // Catch up faster when a lot is queued
          a.t += dt * SPEED * Math.max(1, (a.cells.length - a.t) / 6);
          if (a.t >= a.cells.length) {
            a.from = a.cells[a.cells.length - 1];
            a.cells = [];
            a.t = 0;
          }
        }
        if (a.cells.length) {
          const k = Math.floor(a.t);
          const c0 = centre(k === 0 ? a.from : a.cells[k - 1]);
          const c1 = centre(a.cells[k]);
          const f = a.t - k;
          px = c0.x + (c1.x - c0.x) * f;
          py = c0.y + (c1.y - c0.y) * f;
          if (c1.x !== c0.x) a.face = c1.x > c0.x ? 1 : 3;
          else if (c1.y !== c0.y) a.face = c1.y > c0.y ? 2 : 0;
        } else {
          const c = centre(s.pos);
          px = c.x;
          py = c.y;
        }
        const time = now / 1000;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, SIZE * U, SIZE * U);
        ctx.drawImage(walls, 0, 0);
        ctx.setTransform(U, 0, 0, U, 0, 0);

        // The way you came
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (s.trail.length > 1) {
          ctx.strokeStyle = lookRef.current.trail;
          ctx.lineWidth = cell * 0.2;
          ctx.beginPath();
          s.trail.forEach((i, n) => {
            const c = centre(i);
            if (n === 0) ctx.moveTo(c.x, c.y);
            else ctx.lineTo(c.x, c.y);
          });
          ctx.stroke();
        }

        // A hint: the way out, fading after a couple of seconds
        const left = hintRef.current - Date.now();
        if (left > 0) {
          const path = L.route(s, s.pos, s.goal);
          ctx.globalAlpha = Math.min(1, left / 600);
          ctx.strokeStyle = lookRef.current.hint;
          ctx.lineWidth = cell * 0.12;
          ctx.setLineDash([cell * 0.2, cell * 0.25]);
          ctx.lineDashOffset = -time * cell;
          ctx.beginPath();
          path.forEach((i, n) => {
            const c = centre(i);
            if (n === 0) ctx.moveTo(c.x, c.y);
            else ctx.lineTo(c.x, c.y);
          });
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
        }

        // Lights out: only what is near you, and a dim memory of where you have been
        if (s.dark && s.finishedAt === null) {
          if (!fog.current) {
            fog.current = document.createElement('canvas');
            fog.current.width = fog.current.height = SIZE;
          }
          const f = fog.current.getContext('2d')!;
          f.globalCompositeOperation = 'source-over';
          f.fillStyle = lookRef.current.fog;
          f.fillRect(0, 0, SIZE, SIZE);
          f.globalCompositeOperation = 'destination-out';
          f.fillStyle = 'rgba(0,0,0,0.45)';
          f.beginPath();
          s.seen.forEach((on, i) => {
            if (on) f.rect(MARGIN + (i % s.w) * cell - 1, MARGIN + Math.floor(i / s.w) * cell - 1, cell + 2, cell + 2);
          });
          f.fill();
          const r = cell * (2.6 + Math.sin(time * 3) * 0.08);
          const g = f.createRadialGradient(px, py, r * 0.35, px, py, r);
          g.addColorStop(0, 'rgba(0,0,0,1)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          f.fillStyle = g;
          f.beginPath();
          f.arc(px, py, r, 0, Math.PI * 2);
          f.fill();
          ctx.drawImage(fog.current, 0, 0, SIZE, SIZE);
        }

        // The flag, glowing so you can see it even in the dark
        const gc = centre(s.goal);
        const glow = ctx.createRadialGradient(gc.x, gc.y, 0, gc.x, gc.y, cell * 1.3);
        glow.addColorStop(0, `rgba(233, 196, 106, ${0.35 + Math.sin(time * 3) * 0.1})`);
        glow.addColorStop(1, 'rgba(233, 196, 106, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(gc.x - cell * 1.3, gc.y - cell * 1.3, cell * 2.6, cell * 2.6);
        flag(ctx, gc.x, gc.y, cell, time);

        // You
        const rad = cell * 0.31;
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = lookRef.current.ball;
        ctx.beginPath();
        ctx.arc(px, py, rad * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
        const ex = DX[a.face] * rad * 0.35;
        const ey = DY[a.face] * rad * 0.35;
        const sx = -DY[a.face] * rad * 0.38;
        const sy = DX[a.face] * rad * 0.38;
        ctx.fillStyle = '#2a2140';
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(px + ex + sx * side, py + ey + sy * side, Math.max(1, rad * 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [walls, cell]);

  const done = v.finishedAt !== null;
  const run = (dir: L.Dir) => canMove && !done && onMove({ type: 'run', dir });

  useEffect(() => {
    if (!canMove || done) return;
    const keys: Record<string, L.Dir> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
    const onKey = (e: KeyboardEvent) => {
      const d = keys[e.key];
      if (d === undefined || (e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      e.preventDefault();
      onMove(e.shiftKey ? { type: 'go', dirs: [d] } : { type: 'run', dir: d });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canMove, done, onMove]);

  // Touch and mouse: drag the ball along, swipe to run, or tap a spot straight ahead
  const press = useRef<{ x: number; y: number; dragging: boolean; time: number } | null>(null);
  const toUnits = (e: React.PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) * SIZE) / rect.width, y: ((e.clientY - rect.top) * SIZE) / rect.height };
  };
  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - MARGIN) / cell);
    const cy = Math.floor((y - MARGIN) / cell);
    return cx < 0 || cy < 0 || cx >= v.w || cy >= v.h ? null : cy * v.w + cx;
  };
  const dirsAlong = (path: number[]) =>
    path.slice(1).map((c, n) => {
      const d = c - path[n];
      return (d === -v.w ? 0 : d === 1 ? 1 : d === v.w ? 2 : 3) as L.Dir;
    });

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canMove || done) return;
    const at = toUnits(e);
    const me = centre(v.pos);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Not a live pointer (some synthetic events): dragging still works without capture
    }
    press.current = { ...at, dragging: Math.hypot(at.x - me.x, at.y - me.y) < Math.max(cell * 0.9, 18), time: Date.now() };
  };
  const drag = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p?.dragging) return;
    const at = toUnits(e);
    const target = cellAt(at.x, at.y);
    const cur = latest.current;
    if (target === null || target === cur.pos) return;
    const path = L.route(cur, cur.pos, target);
    // Only short hops: the finger should not jump through walls
    if (path.length > 1 && path.length <= 6) onMove({ type: 'go', dirs: dirsAlong(path) });
  };
  const up = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p || p.dragging) return;
    const at = toUnits(e);
    const dx = at.x - p.x;
    const dy = at.y - p.y;
    if (Math.hypot(dx, dy) > 24) {
      run(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      return;
    }
    // A tap on a spot in a straight, open line from you walks there
    const target = cellAt(at.x, at.y);
    if (target === null) return;
    const path = L.route(v, v.pos, target);
    const dirs = dirsAlong(path);
    if (dirs.length && dirs.every((d) => d === dirs[0])) onMove({ type: 'go', dirs });
  };

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [done]);

  return (
    <div className="stack center">
      <div className="action-bar">
        <span className="chip">⏱ {L.clock((v.finishedAt ?? now) - v.startedAt)}</span>
        <span className="chip">{tx('{n} steps', { n: v.steps })}</span>
        <button
          className="btn small"
          disabled={!canMove || done}
          onClick={() => {
            onMove({ type: 'hint' });
            setHintUntil(Date.now() + 2500);
          }}
        >
          {tx('💡 Show the way')}
        </button>
      </div>
      <canvas
        ref={canvas}
        className="maze-canvas"
        style={{ background: look.bg }}
        width={SIZE * U}
        height={SIZE * U}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={() => (press.current = null)}
        aria-label={tx('Maze')}
      />
      <div className="maze-pad">
        <span />
        <button className="btn" onClick={() => run(0)} disabled={!canMove || done} aria-label={tx('Up')}>▲</button>
        <span />
        <button className="btn" onClick={() => run(3)} disabled={!canMove || done} aria-label={tx('Left')}>◀</button>
        <button className="btn" onClick={() => run(2)} disabled={!canMove || done} aria-label={tx('Down')}>▼</button>
        <button className="btn" onClick={() => run(1)} disabled={!canMove || done} aria-label={tx('Right')}>▶</button>
      </div>
      <p className="small muted">{tx('Arrow keys or swipes glide along a corridor to the next turn-off. Drag the ball to walk it, or hold Shift for one step.')}</p>
    </div>
  );
}

export const maze: GameDef<L.MazeState, L.MazeMove, L.MazeView> = {
  id: 'labirent',
  name: 'Maze',
  tagline: 'Find the way out of a brand-new maze.',
  icon: '🌀',
  minPlayers: 1,
  maxPlayers: 1,
  hiddenInfo: false,
  noTurnTimer: true,
  options: [
    {
      id: 'size',
      label: 'Size',
      default: 'medium',
      choices: [
        { value: 'small', label: 'Small' },
        { value: 'medium', label: 'Medium' },
        { value: 'large', label: 'Large' },
        { value: 'huge', label: 'Huge' },
      ],
    },
    {
      id: 'lights',
      label: 'Lights',
      default: 'on',
      choices: [
        { value: 'on', label: 'Lights on' },
        { value: 'off', label: 'Lights out' },
      ],
    },
  ],
  rules:
    'Get the ball from the green corner to the flag. Arrow keys, swipes or the buttons glide along a corridor until the next turn-off; drag the ball to walk it square by square, or tap a spot straight ahead. Your trail shows the way you came, and walking back rubs it out. With Lights out you only see what is near you, plus a dim memory of where you have been. Stuck? Show the way for a moment. Every maze is new and has exactly one route out.',
  setup: L.setup,
  activePlayers: L.activePlayers,
  view: (s) => L.view(s),
  move: (s, seat, m, ctx) => L.move(s, seat, m, ctx),
  result: L.result,
  Board,
};
