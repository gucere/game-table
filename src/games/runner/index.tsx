import { useEffect, useMemo, useRef, useState } from 'react';
import type { BoardProps, GameDef, GameResult, Seat } from '../../engine/types';
import { t as tx } from '../../i18n';
import { playSound } from '../../ui/sound';
import { useMyStats } from '../../ui/LikeButton';
import { getPref, setPref } from '../../profile/stats';
import * as S from './sim';
import { coinShape, drawRun, H, POWER_COLOR, powerShape, W } from './draw';
import { nightOf, THEMES, themeById, type Theme } from './themes';

interface RunState {
  score: number | null;
  tools: boolean;
  coins: number;
  city: string;
}
type RunMove = { type: 'score'; n: number; coins: number; city: string };

const BEST_KEY = 'oyun-masasi:runner-best';
const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};
const saveBest = (n: number) => {
  try {
    if (n > readBest()) localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* storage unavailable */
  }
};

const KEYS: Record<string, S.Action> = {
  ArrowLeft: 'left',
  a: 'left',
  A: 'left',
  ArrowRight: 'right',
  d: 'right',
  D: 'right',
  ArrowUp: 'jump',
  w: 'jump',
  W: 'jump',
  ' ': 'jump',
  ArrowDown: 'slide',
  s: 'slide',
  S: 'slide',
};

/** Score, coins and running powers along the top of the canvas */
function hud(ctx: CanvasRenderingContext2D, th: Theme, r: S.Run, best: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 150, 52, 12);
  ctx.roundRect(W - 112, 10, 102, 34, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(String(S.finalScore(r)), 22, 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.globalAlpha = 0.8;
  ctx.fillText(tx('Best {best}', { best: Math.max(best, S.finalScore(r)) }), 22, 50);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(W - 92, 27);
  coinShape(ctx, th.coin, 11);
  ctx.restore();
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(String(r.coinCount), W - 74, 28);
  // Powers: an icon with a bar running down
  let y = 56;
  for (const [kind, left, total] of [
    ['balloons', r.fly, S.TOOL_TIME.balloons],
    ['springs', r.springs, S.TOOL_TIME.springs],
    ['magnet', r.magnet, S.TOOL_TIME.magnet],
    ['double', r.double, S.TOOL_TIME.double],
    ['shield', r.shield, 1],
  ] as const) {
    if (left <= 0) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect(W - 112, y, 102, 28, 10);
    ctx.fill();
    ctx.save();
    ctx.translate(W - 96, y + 14);
    powerShape(ctx, kind, 10);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(W - 78, y + 11, 58, 6);
    ctx.fillStyle = POWER_COLOR[kind];
    ctx.fillRect(W - 78, y + 11, 58 * Math.min(1, left / total), 6);
    y += 34;
  }
  ctx.restore();
}

const EVENT_SOUND = { coin: 'tick', power: 'achievement', jump: null, land: null, shield: 'hit', crash: 'lose' } as const;

function Game({ theme, tools, onDone }: { theme: Theme; tools: boolean; onDone: (score: number, coins: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const run = useRef(S.newRun(Math.random, tools));
  const queue = useRef<S.Action[]>([]);
  const look = useRef(theme);
  look.current = theme;
  // The latest callback, so a city picked after the start is the one recorded
  const done = useRef(onDone);
  done.current = onDone;
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const state = useRef({ started, paused });
  state.current = { started, paused };
  const swipe = useRef<{ x: number; y: number; used: boolean } | null>(null);

  const press = (a: S.Action) => {
    if (run.current.over) return;
    queue.current.push(a);
    setStarted(true);
    setPaused(false);
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let finished = false;
    let lastCoin = 0;
    const best = readBest();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = run.current;
      const { started: go, paused: hold } = state.current;
      if (go && !hold) {
        for (const e of S.step(r, dt, queue.current.splice(0))) {
          const sound = EVENT_SOUND[e];
          if (!sound) continue;
          // Coins come in quick strings; don't let them turn into a buzz
          if (e === 'coin' && now - lastCoin < 70) continue;
          if (e === 'coin') lastCoin = now;
          playSound(sound);
        }
      } else queue.current.length = 0;
      const ctx = ref.current?.getContext('2d');
      if (ctx) {
        drawRun(ctx, look.current, r);
        hud(ctx, look.current, r, best);
      }
      if (r.over && !finished) {
        finished = true;
        saveBest(S.finalScore(r));
        setTimeout(() => done.current(S.finalScore(r), r.coinCount), 1400);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const a = KEYS[e.key];
      if (a) {
        e.preventDefault();
        // Holding a key down doesn't repeat the move
        if (!e.repeat) press(a);
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (state.current.started) setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    const onBlur = () => state.current.started && setPaused(true);
    window.addEventListener('blur', onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** A swipe counts as soon as the finger has moved far enough, without waiting to lift it */
  const onMove = (e: React.PointerEvent) => {
    const s = swipe.current;
    if (!s || s.used) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    s.used = true;
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'slide' : 'jump');
  };

  return (
    <div className="stack-sm center">
      <div className="run-wrap">
        <canvas
          ref={ref}
          width={W}
          height={H}
          className="run-canvas"
          onPointerDown={(e) => {
            swipe.current = { x: e.clientX, y: e.clientY, used: false };
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={onMove}
          onPointerUp={() => {
            const s = swipe.current;
            swipe.current = null;
            if (s && !s.used && !run.current.over) {
              setStarted(true);
              setPaused(false);
            }
          }}
          aria-label={tx('City Run')}
        />
        {!started && (
          <div className="run-overlay">
            <strong>{tx('Tap or press a key to run')}</strong>
            <span>{tx('Swipe or use the arrow keys: ← → change lanes, ↑ jump, ↓ slide.')}</span>
          </div>
        )}
        {started && paused && <div className="run-overlay">{tx('Paused')}</div>}
      </div>
      <div className="run-pad">
        <button className="btn" onClick={() => press('left')} aria-label={tx('Left')}>
          ◀
        </button>
        <button className="btn" onClick={() => press('jump')} aria-label={tx('Jump')}>
          ▲
        </button>
        <button className="btn" onClick={() => press('slide')} aria-label={tx('Slide')}>
          ▼
        </button>
        <button className="btn" onClick={() => press('right')} aria-label={tx('Right')}>
          ▶
        </button>
        <button className="btn" onClick={() => started && setPaused((p) => !p)} aria-label={paused ? tx('Resume') : tx('Pause')}>
          {paused ? '▶' : '⏸'}
        </button>
      </div>
    </div>
  );
}

/** The run with its city picker; the chosen city is remembered with the profile */
function Play({ tools, onDone }: { tools: boolean; onDone: (score: number, coins: number, city: string) => void }) {
  const stats = useMyStats();
  const base = themeById(getPref(stats, 'runCity'));
  const night = getPref(stats, 'runNight') === 'on';
  const theme = useMemo(() => (night ? nightOf(base) : base), [base, night]);
  return (
    <div className="stack-sm center">
      <div className="row center-row snake-skins" role="radiogroup" aria-label={tx('Time of day')}>
        <button role="radio" aria-checked={!night} className={'chip-btn small-chip' + (!night ? ' on' : '')} onClick={() => setPref('runNight', 'off')}>
          ☀️ {tx('Day')}
        </button>
        <button role="radio" aria-checked={night} className={'chip-btn small-chip' + (night ? ' on' : '')} onClick={() => setPref('runNight', 'on')}>
          🌙 {tx('Night')}
        </button>
      </div>
      <div className="row center-row snake-skins" role="radiogroup" aria-label={tx('City')}>
        {THEMES.map((k) => (
          <button key={k.id} role="radio" aria-checked={base.id === k.id} className={'chip-btn small-chip' + (base.id === k.id ? ' on' : '')} onClick={() => setPref('runCity', k.id)}>
            {k.icon} {tx(k.name)}
          </button>
        ))}
      </div>
      <Game theme={theme} tools={tools} onDone={(n, coins) => onDone(n, coins, base.id)} />
    </div>
  );
}

function Board({ view: v, canMove, onMove }: BoardProps<RunState, RunMove>) {
  if (v.score !== null) return <p className="center">{tx('Score: {score} · {coins} collected in {city}', { score: v.score, coins: v.coins, city: tx(themeById(v.city).name) })}</p>;
  if (!canMove) return null;
  return <Play tools={v.tools} onDone={(n, coins, city) => onMove({ type: 'score', n, coins, city })} />;
}

export const runner: GameDef<RunState, RunMove, RunState> = {
  id: 'sehir-kosusu',
  name: 'Şehir Koşusu',
  tagline: 'Run through cities around the world: dodge, jump and slide for as long as you can.',
  icon: '🏃',
  minPlayers: 1,
  maxPlayers: 1,
  hiddenInfo: false,
  noTurnTimer: true,
  options: [
    {
      id: 'tools',
      label: 'Mode',
      default: 'on',
      choices: [
        { value: 'on', label: 'With tools' },
        { value: 'off', label: 'Just running' },
      ],
    },
  ],
  rules:
    'You run down a street with three lanes and it keeps getting faster. Swipe or use the arrow keys (or WASD): left and right change lanes, up jumps and down slides. Jump over low things like carts and benches, slide under banners and lines of washing, and step around trams and stalls. Running earns points and every treat you pick up is worth 10 more. Before you start, choose to play with tools or just run. With tools you will now and then find a bunch of balloons that lifts you above the street for a few seconds, spring shoes that jump high enough to land on tram roofs (and run along them), a magnet that pulls treats to you, a shield that saves you from one crash, or ×2 points for a while. Each mode has its own leaderboard. Pick a city above the street: Istanbul, Boston, Munich, Tübingen, Italy, Spain, Barcelona, Paris, London, Amsterdam, Tokyo, New York or Cappadocia. The city only changes the look, and so does the Day / Night switch: every city also has a night version with stars, lit windows, glowing street lamps and headlights. Reaching 1000 points counts as a win.',
  setup: (ctx) => ({ score: null, tools: ctx.options.tools !== 'off', coins: 0, city: THEMES[0].id }),
  activePlayers: (s) => (s.score === null ? [0] : []),
  view: (s) => s,
  move: (s, _seat: Seat, m) =>
    s.score !== null
      ? 'Game over'
      : m?.type === 'score' && Number.isInteger(m.n) && m.n >= 0
        ? { ...s, score: m.n, coins: Math.max(0, Math.floor(Number(m.coins) || 0)), city: themeById(String(m.city)).id }
        : 'Bad score',
  result: (s): GameResult | null => (s.score === null ? null : { winners: s.score >= 1000 ? [0] : [], message: `Score: ${s.score} 🏃` }),
  leaderboard: { score: (v) => v.score, boardOptions: ['tools'] },
  Board,
};
