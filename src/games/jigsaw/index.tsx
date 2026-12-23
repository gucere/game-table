import { useEffect, useMemo, useRef, useState } from 'react';
import type { BoardProps, GameDef } from '../../engine/types';
import { t as tx } from '../../i18n';
import { playSound } from '../../ui/sound';
import { useSettings } from '../../theme/settings';
import { PUZZLE_TABLES } from '../../theme/themes';
import * as S from '../runner/sim';
import { drawRun, H, W } from '../runner/draw';
import { characterById } from '../runner/characters';
import { nightOf, THEMES, themeById } from '../runner/themes';
import * as L from './logic';

/** Canvas pixels per canvas unit, so pieces stay sharp on phones */
const U = 2;

/** One side of a piece, from (x0, y0) to (x1, y1) going clockwise; `out` 1 knob, -1 hole, 0 flat */
function edge(path: Path2D, x0: number, y0: number, x1: number, y1: number, out: number) {
  if (!out) {
    path.lineTo(x1, y1);
    return;
  }
  const dx = x1 - x0;
  const dy = y1 - y0;
  // Outward normal for a clockwise walk (y points down)
  const nx = dy * out;
  const ny = -dx * out;
  const at = (u: number, v: number): [number, number] => [x0 + dx * u + nx * v, y0 + dy * u + ny * v];
  path.lineTo(...at(0.35, 0));
  path.bezierCurveTo(...at(0.4, 0.01), ...at(0.42, 0.05), ...at(0.39, 0.1));
  path.bezierCurveTo(...at(0.34, 0.2), ...at(0.44, 0.25), ...at(0.5, 0.25));
  path.bezierCurveTo(...at(0.56, 0.25), ...at(0.66, 0.2), ...at(0.61, 0.1));
  path.bezierCurveTo(...at(0.58, 0.05), ...at(0.6, 0.01), ...at(0.65, 0));
  path.lineTo(x1, y1);
}

export function piecePath(p: number, [top, right, bottom, left]: [number, number, number, number]) {
  const path = new Path2D();
  path.moveTo(0, 0);
  edge(path, 0, 0, p, 0, top);
  edge(path, p, 0, p, p, right);
  edge(path, p, p, 0, p, bottom);
  edge(path, 0, p, 0, 0, left);
  path.closePath();
  return path;
}

/** The finished picture: a street from Şehir Koşusu, drawn at board size */
function paintPicture(pic: L.Picture, seed: number) {
  const c = document.createElement('canvas');
  const scale = (U * 360) / W;
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const ctx = c.getContext('2d')!;
  ctx.scale(scale, scale);
  let a = seed % 2147483647 || 7;
  const random = () => {
    a = (a * 48271) % 2147483647;
    return a / 2147483647;
  };
  const run = S.newRun(random, true);
  for (let i = 0; i < 50; i++) S.step(run, 1 / 120);
  const base = themeById(pic.place);
  drawRun(ctx, pic.night ? nightOf(base) : base, run, { character: characterById(pic.runner) });
  return c;
}

interface Pieces {
  pic: HTMLCanvasElement;
  paths: Path2D[];
  images: HTMLCanvasElement[];
}

function cutPieces(v: L.JigView): Pieces {
  const pic = paintPicture(v.picture, v.seed);
  const p = L.pieceSize(v);
  const k = L.knob(p);
  const sides = L.knobs(v.cols, v.rows, v.seed);
  const paths: Path2D[] = [];
  const images: HTMLCanvasElement[] = [];
  for (let i = 0; i < v.cols * v.rows; i++) {
    const path = piecePath(p, sides(i));
    paths.push(path);
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil((p + 2 * k) * U);
    const ctx = c.getContext('2d')!;
    ctx.scale(U, U);
    ctx.translate(k, k);
    ctx.save();
    ctx.clip(path);
    ctx.drawImage(pic, -(i % v.cols) * p, -Math.floor(i / v.cols) * p, 360, 540);
    // A soft bevel so neighbours are easy to tell apart
    ctx.lineWidth = Math.max(1.5, p * 0.035);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.translate(0.6, 0.6);
    ctx.stroke(path);
    ctx.restore();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.stroke(path);
    images.push(c);
  }
  return { pic, paths, images };
}

interface Drag {
  piece: number;
  dx: number;
  dy: number;
  x: number;
  y: number;
}

function Board({ view: v, canMove, onMove }: BoardProps<L.JigView, L.JigMove>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<Drag | null>(null);
  const [guide, setGuide] = useState(false);
  const tableId = useSettings().puzzleTable;
  const table = PUZZLE_TABLES.find((x) => x.id === tableId) ?? PUZZLE_TABLES[0];
  const [, setTick] = useState(0);
  const pieces = useMemo(() => cutPieces(v), [v.seed, v.cols, v.rows, v.picture.place, v.picture.night, v.picture.runner]);
  const p = L.pieceSize(v);
  const k = L.knob(p);
  const done = v.finishedAt !== null;
  const { cw, ch, board: b } = L.layoutOf(v);
  const placedCount = v.placed.filter(Boolean).length;

  const draw = () => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(U, 0, 0, U, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = table.board;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    if (guide || done) {
      ctx.globalAlpha = done ? 1 : 0.22;
      ctx.drawImage(pieces.pic, b.x, b.y, b.w, b.h);
      ctx.globalAlpha = 1;
    }
    if (!done) {
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < v.cols; c++) {
        ctx.moveTo(b.x + c * p, b.y);
        ctx.lineTo(b.x + c * p, b.y + b.h);
      }
      for (let r = 1; r < v.rows; r++) {
        ctx.moveTo(b.x, b.y + r * p);
        ctx.lineTo(b.x + b.w, b.y + r * p);
      }
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = done ? '#e9c46a' : 'rgba(255,255,255,0.25)';
    ctx.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
    if (done) return;
    const put = (i: number, x: number, y: number) => ctx.drawImage(pieces.images[i], x - k, y - k, p + 2 * k, p + 2 * k);
    v.placed.forEach((on, i) => on && put(i, v.pos[i].x, v.pos[i].y));
    const d = drag.current;
    for (const i of v.order) if (!v.placed[i] && i !== d?.piece) put(i, v.pos[i].x, v.pos[i].y);
    if (d) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      put(d.piece, d.x, d.y);
      ctx.restore();
    }
  };

  useEffect(draw);

  const toUnits = (e: React.PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) * cw) / rect.width, y: ((e.clientY - rect.top) * ch) / rect.height };
  };

  const hitTest = (x: number, y: number) => {
    const ctx = canvas.current!.getContext('2d')!;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    try {
      for (let n = v.order.length - 1; n >= 0; n--) {
        const i = v.order[n];
        if (v.placed[i]) continue;
        if (ctx.isPointInPath(pieces.paths[i], x - v.pos[i].x, y - v.pos[i].y)) return i;
      }
      // Fingers are fat: take the nearest piece under a small radius as a fallback
      let best = -1;
      let bestD = p * 0.6;
      for (const i of v.order) {
        if (v.placed[i]) continue;
        const dd = Math.hypot(x - v.pos[i].x - p / 2, y - v.pos[i].y - p / 2);
        if (dd < bestD) [best, bestD] = [i, dd];
      }
      return best >= 0 ? best : null;
    } finally {
      ctx.restore();
    }
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canMove || done) return;
    const at = toUnits(e);
    const i = hitTest(at.x, at.y);
    if (i === null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Not a live pointer (some synthetic events): dragging still works without capture
    }
    drag.current = { piece: i, dx: at.x - v.pos[i].x, dy: at.y - v.pos[i].y, x: v.pos[i].x, y: v.pos[i].y };
    draw();
  };
  const moveTo = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const at = toUnits(e);
    d.x = at.x - d.dx;
    d.y = at.y - d.dy;
    draw();
  };
  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const h = L.home(v, d.piece);
    if (Math.hypot(d.x - h.x, d.y - h.y) <= L.snapDistance(p)) playSound('move');
    onMove({ type: 'drop', piece: d.piece, x: d.x, y: d.y });
    setTick((t) => t + 1);
  };

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [done]);

  const place = themeById(v.picture.place);
  return (
    <div className="stack center">
      <div className="action-bar">
        <button className={'btn small' + (guide ? ' primary' : '')} onClick={() => setGuide((g) => !g)} disabled={done}>
          {tx('👁 Show the picture')}
        </button>
        <span className="chip">
          {tx('{placed} / {total} pieces', { placed: placedCount, total: v.placed.length })}
        </span>
        <span className="chip">⏱ {L.clock((v.finishedAt ?? now) - v.startedAt)}</span>
      </div>
      <div className={'jig-wrap ' + v.layout} style={{ ['--ratio' as string]: cw / ch }}>
        <canvas
          ref={canvas}
          className="jig-canvas"
          style={{ aspectRatio: `${cw} / ${ch}`, background: table.bg }}
          width={cw * U}
          height={ch * U}
          onPointerDown={down}
          onPointerMove={moveTo}
          onPointerUp={up}
          onPointerCancel={up}
          aria-label={tx('Jigsaw board')}
        />
      </div>
      <p className="small muted">
        {place.icon} {tx(place.name)}
        {v.picture.night ? ' · ' + tx('Night') : ''}
        {' · '}
        {tx('Drag each piece to its spot on the board. It clicks in when it is close.')}
      </p>
    </div>
  );
}

export const jigsaw: GameDef<L.JigState, L.JigMove, L.JigView> = {
  id: 'yapboz',
  name: 'Jigsaw',
  tagline: 'Piece together a city street, by day or by night.',
  icon: '🧩',
  minPlayers: 1,
  maxPlayers: 1,
  hiddenInfo: false,
  noTurnTimer: true,
  options: [
    {
      id: 'pieces',
      label: 'Pieces',
      default: '24',
      choices: [
        { value: '12', label: '12 pieces' },
        { value: '24', label: '24 pieces' },
        { value: '54', label: '54 pieces' },
        { value: '96', label: '96 pieces' },
      ],
    },
    {
      id: 'picture',
      label: 'Picture',
      default: 'any',
      choices: [{ value: 'any', label: 'Surprise me' }, ...THEMES.map((t) => ({ value: t.id, label: t.name }))],
    },
    {
      id: 'light',
      label: 'Time of day',
      default: 'any',
      choices: [
        { value: 'any', label: 'Surprise me' },
        { value: 'day', label: 'Day' },
        { value: 'night', label: 'Night' },
      ],
    },
  ],
  rules:
    'The picture is a street from City Run, cut into pieces that start scattered around the board. Drag a piece to where it belongs: when it is close to its own spot it clicks into place and stays. Edge pieces have a straight side, which makes them a good place to start. Stuck? Show the picture faintly on the board. Finish every piece to complete the puzzle; the clock shows how long it took.',
  setup: L.setup,
  activePlayers: L.activePlayers,
  view: (s) => L.view(s),
  move: (s, seat, m, ctx) => L.move(s, seat, m, ctx),
  result: L.result,
  Board,
};
