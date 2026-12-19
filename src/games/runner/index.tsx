import { useEffect, useMemo, useRef, useState } from 'react';
import type { BoardProps, GameDef, GameResult, Seat } from '../../engine/types';
import { t as tx } from '../../i18n';
import { feedback, playSound } from '../../ui/sound';
import { showToast } from '../../ui/Avatar';
import { useMyStats } from '../../ui/LikeButton';
import { getPref, setPref } from '../../profile/stats';
import * as S from './sim';
import { coinShape, drawRun, H, POWER_COLOR, powerShape, runnerScreen, W } from './draw';
import { CHARACTERS, characterById, drawCharacter, isUnlocked, type Character } from './characters';
import { nightOf, THEMES, themeById, type Theme } from './themes';

interface RunState {
  score: number | null;
  tools: boolean;
  coins: number;
  city: string;
  distance?: number;
}
type RunMove = { type: 'score'; n: number; coins: number; city: string; distance?: number };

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

/** Small numbers kept on this device: the longest run, and treats collected over all runs */
const readNum = (key: string) => {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
};
const writeNum = (key: string, n: number) => {
  try {
    localStorage.setItem(key, String(n));
  } catch {
    /* storage unavailable */
  }
};
const DIST_KEY = 'oyun-masasi:runner-distance';
const TREATS_KEY = 'oyun-masasi:runner-treats';

/** Treats over all runs: kept on the device and with the profile (so it follows an account) */
const totalTreats = (pref: string | undefined) => Math.max(readNum(TREATS_KEY), Number(pref) || 0);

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

const EVENT_SOUND = { coin: 'tick', power: 'achievement', jump: null, land: null, shield: 'hit', crash: null } as const;

interface Pop {
  text: string;
  color: string;
  age: number;
  dx: number;
  /** For points pops, the running total */
  points?: number;
}

const POWER_WORD: Record<S.PowerKind, string> = { magnet: 'Magnet!', shield: 'Shield!', double: '×2 points!', balloons: 'Balloons!', springs: 'Spring shoes!' };

/** "+10" and tool names floating up from the runner */
function drawPops(ctx: CanvasRenderingContext2D, r: S.Run, pops: Pop[]) {
  if (!pops.length) return;
  const at = runnerScreen(r);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of pops) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / 0.8);
    ctx.font = `bold ${p.text.length > 4 ? 22 : 18}px system-ui, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    const x = at.x + p.dx;
    const y = at.y - 75 - p.age * 90;
    ctx.strokeText(p.text, x, y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, x, y);
  }
  ctx.restore();
}

/** A big 3, 2, 1 before the run starts or carries on */
function drawCount(ctx: CanvasRenderingContext2D, left: number) {
  const n = Math.ceil(left / 0.6);
  const f = 1 - (left % 0.6) / 0.6;
  ctx.save();
  ctx.fillStyle = 'rgba(7,11,24,0.25)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = 1 - f * 0.6;
  ctx.font = `bold ${110 + f * 50}px system-ui, sans-serif`;
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.strokeText(String(n), W / 2, H * 0.42);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(n), W / 2, H * 0.42);
  ctx.restore();
}

function Game({ theme, tools, character, onDone }: { theme: Theme; tools: boolean; character: Character; onDone: (score: number, coins: number, distance: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const run = useRef(S.newRun(Math.random, tools));
  const queue = useRef<S.Action[]>([]);
  const look = useRef(theme);
  look.current = theme;
  const who = useRef(character);
  who.current = character;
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
    const bestDistance = readNum(DIST_KEY);
    const bestLabel = tx('Best');
    const pops: Pop[] = [];
    // Seconds of countdown left; -1 before the first start
    let count = -1;
    let wasHeld = false;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = run.current;
      const { started: go, paused: hold } = state.current;
      if (go && !hold) {
        // A countdown at the start and after a pause, so nobody is caught off guard
        if (count < 0 || wasHeld) count = count < 0 ? 1.8 : 1.2;
        wasHeld = false;
        if (count > 0) {
          count = Math.max(0, count - dt);
          queue.current.length = 0;
        } else {
          const coinsBefore = r.coinCount;
          for (const e of S.step(r, dt, queue.current.splice(0))) {
            if (e === 'crash') feedback('lose');
            if (e === 'power' && r.lastPower) pops.push({ text: tx(POWER_WORD[r.lastPower]), color: POWER_COLOR[r.lastPower], age: 0, dx: 0 });
            const sound = EVENT_SOUND[e];
            if (!sound) continue;
            // Coins come in quick strings; don't let them turn into a buzz
            if (e === 'coin' && now - lastCoin < 70) continue;
            if (e === 'coin') lastCoin = now;
            playSound(sound);
          }
          const gained = r.coinCount - coinsBefore;
          if (gained > 0) {
            // A quick line of treats adds up in one number instead of a pile of them
            const points = gained * (r.double > 0 ? 20 : 10);
            const prev = [...pops].reverse().find((p) => p.points !== undefined);
            if (prev && prev.age < 0.3) {
              prev.points! += points;
              prev.text = `+${prev.points}`;
              prev.age = Math.min(prev.age, 0.12);
            } else pops.push({ text: `+${points}`, points, color: '#ffe066', age: 0, dx: (Math.random() - 0.5) * 24 });
          }
        }
      } else {
        queue.current.length = 0;
        if (go && hold) wasHeld = true;
      }
      for (const p of pops) p.age += dt;
      while (pops.length && pops[0].age > 0.8) pops.shift();
      const ctx = ref.current?.getContext('2d');
      if (ctx) {
        drawRun(ctx, look.current, r, { character: who.current, best: bestDistance, bestLabel });
        drawPops(ctx, r, pops);
        hud(ctx, look.current, r, best);
        if (count > 0) drawCount(ctx, count);
      }
      if (r.over && !finished) {
        finished = true;
        saveBest(S.finalScore(r));
        if (r.z > bestDistance) writeNum(DIST_KEY, Math.round(r.z));
        setTimeout(() => done.current(S.finalScore(r), r.coinCount, Math.round(r.z)), 1400);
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

/** A small picture of a character, drawn on its own canvas */
function Portrait({ ch, locked }: { ch: Character; locked?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 60, 80);
    ctx.save();
    ctx.translate(30, 74);
    ctx.scale(36, -36);
    drawCharacter(ctx, ch, { swing: 0.6, tuck: 0, slide: false, time: 0.3, springs: false });
    ctx.restore();
  }, [ch]);
  return <canvas ref={ref} width={60} height={80} className={'run-portrait' + (locked ? ' locked' : '')} aria-hidden="true" />;
}

type Panel = 'city' | 'runner' | null;

/** The run with its pickers for city, time of day and runner, all remembered with the profile */
function Play({ tools, onDone }: { tools: boolean; onDone: (score: number, coins: number, city: string, distance: number) => void }) {
  const stats = useMyStats();
  const base = themeById(getPref(stats, 'runCity'));
  const night = getPref(stats, 'runNight') === 'on';
  const theme = useMemo(() => (night ? nightOf(base) : base), [base, night]);
  // Space is always dark, so it has no day or night switch
  const treats = totalTreats(getPref(stats, 'runTreats'));
  const picked = characterById(getPref(stats, 'runChar'));
  const character = isUnlocked(picked, treats) ? picked : CHARACTERS[0];
  const [panel, setPanel] = useState<Panel>(null);
  const toggle = (p: Panel) => setPanel((now) => (now === p ? null : p));

  const finish = (n: number, coins: number, distance: number) => {
    const after = treats + coins;
    writeNum(TREATS_KEY, after);
    setPref('runTreats', String(after));
    const fresh = CHARACTERS.filter((c) => c.unlock > treats && c.unlock <= after);
    if (fresh.length) showToast('🎉', tx('New runner unlocked'), fresh.map((c) => tx(c.name)).join(', '));
    onDone(n, coins, base.id, distance);
  };

  return (
    <div className="stack-sm center">
      <div className="row center-row run-bar">
        <button className={'chip-btn small-chip' + (panel === 'city' ? ' on' : '')} onClick={() => toggle('city')} aria-expanded={panel === 'city'}>
          {base.icon} {tx(base.name)} ▾
        </button>
        {!base.space && (
          <button className="chip-btn small-chip" onClick={() => setPref('runNight', night ? 'off' : 'on')} aria-label={tx('Time of day')}>
            {night ? `🌙 ${tx('Night')}` : `☀️ ${tx('Day')}`}
          </button>
        )}
        <button className={'chip-btn small-chip run-who' + (panel === 'runner' ? ' on' : '')} onClick={() => toggle('runner')} aria-expanded={panel === 'runner'}>
          <Portrait ch={character} /> {tx(character.name)} ▾
        </button>
      </div>
      {panel === 'city' && (
        <div className="stack-sm" role="radiogroup" aria-label={tx('City')}>
          {[
            [tx('Cities'), THEMES.filter((k) => !k.space)],
            [tx('Space'), THEMES.filter((k) => k.space)],
          ].map(([title, list]) => (
            <div key={title as string} className="stack-sm">
              <p className="small muted center">{title as string}</p>
              <div className="row center-row snake-skins">
          {(list as Theme[]).map((k) => (
            <button
              key={k.id}
              role="radio"
              aria-checked={base.id === k.id}
              className={'chip-btn small-chip' + (base.id === k.id ? ' on' : '')}
              onClick={() => {
                setPref('runCity', k.id);
                setPanel(null);
              }}
            >
              {k.icon} {tx(k.name)}
            </button>
          ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {panel === 'runner' && (
        <div className="stack-sm">
          <div className="run-chars" role="radiogroup" aria-label={tx('Runner')}>
            {CHARACTERS.map((c) => {
              const open = isUnlocked(c, treats);
              return (
                <button
                  key={c.id}
                  role="radio"
                  aria-checked={character.id === c.id}
                  disabled={!open}
                  className={'run-char' + (character.id === c.id ? ' on' : '')}
                  onClick={() => {
                    setPref('runChar', c.id);
                    setPanel(null);
                  }}
                >
                  <Portrait ch={c} locked={!open} />
                  <span>{tx(c.name)}</span>
                  {!open && <small>🔒 {c.unlock}</small>}
                </button>
              );
            })}
          </div>
          <p className="small muted">{tx('{n} treats collected so far. More runners unlock as you collect more.', { n: treats })}</p>
        </div>
      )}
      <Game theme={theme} tools={tools} character={character} onDone={finish} />
    </div>
  );
}

function Board({ view: v, canMove, onMove }: BoardProps<RunState, RunMove>) {
  if (v.score !== null)
    return <p className="center">{tx('Score: {score} · {m} m · {coins} collected in {city}', { score: v.score, m: v.distance ?? 0, coins: v.coins, city: tx(themeById(v.city).name) })}</p>;
  if (!canMove) return null;
  return <Play tools={v.tools} onDone={(n, coins, city, distance) => onMove({ type: 'score', n, coins, city, distance })} />;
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
    'You run down a street with three lanes and it keeps getting faster. Swipe or use the arrow keys (or WASD): left and right change lanes, up jumps and down slides. Jump over low things like carts and benches, slide under banners and lines of washing, and step around trams and stalls. Running earns points and every treat you pick up is worth 10 more. Before you start, choose to play with tools or just run. With tools you will now and then find a bunch of balloons that lifts you above the street for a few seconds, spring shoes that jump high enough to land on tram roofs (and run along them), a magnet that pulls treats to you, a shield that saves you from one crash, or ×2 points for a while. Each mode has its own leaderboard. Pick a city above the street: Istanbul, Boston, Munich, Tübingen, Italy, Spain, Barcelona, Paris, London, Amsterdam, Tokyo, New York or Cappadocia. The city only changes the look, and so does the Day / Night switch: every city also has a night version with stars, lit windows, glowing street lamps and headlights. Places on Earth also include Brazil, England, Japan, China, Chinese New Year with lanterns and fireworks, and a Castle Town with a castle on the hill. Or leave Earth behind for space: the Moon Base, Mars, an Ice Moon under a giant striped planet, or a Space Station above the Earth. Out there it is always dark, and every step is a little hop, moon dust floats up around your feet and shooting stars cross the sky. Pick your runner too: the courier, skater and student are free, and the alien, chef, pirate, auntie, purple alien, street cat, ninja, viking, seagull, samurai, robot, knight, astronaut and wizard unlock as you collect treats over all your runs. A gold ribbon across the street marks where your longest run ended. Reaching 1000 points counts as a win.',
  setup: (ctx) => ({ score: null, tools: ctx.options.tools !== 'off', coins: 0, city: THEMES[0].id }),
  activePlayers: (s) => (s.score === null ? [0] : []),
  view: (s) => s,
  move: (s, _seat: Seat, m) =>
    s.score !== null
      ? 'Game over'
      : m?.type === 'score' && Number.isInteger(m.n) && m.n >= 0
        ? { ...s, score: m.n, coins: Math.max(0, Math.floor(Number(m.coins) || 0)), city: themeById(String(m.city)).id, distance: Math.max(0, Math.floor(Number(m.distance) || 0)) }
        : 'Bad score',
  result: (s): GameResult | null => (s.score === null ? null : { winners: s.score >= 1000 ? [0] : [], message: `Score: ${s.score} 🏃` }),
  leaderboard: { score: (v) => v.score, boardOptions: ['tools'] },
  Board,
};
