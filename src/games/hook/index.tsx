import { useEffect, useRef, useState } from 'react';
import type { BoardProps, GameDef, GameResult, Seat } from '../../engine/types';
import { t as tx } from '../../i18n';
import { playSound, vibrate } from '../../ui/sound';
import * as S from './sim';

type Ctx = CanvasRenderingContext2D;

interface HookState {
  money: number | null;
  level: number;
}
type HookMove = { type: 'score'; money: number; level: number };

const BEST_KEY = 'oyun-masasi:hook-best';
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

/** A repeatable 0..1 number for shapes, so a nugget looks the same every frame */
const rnd = (seed: number, i: number) => {
  const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const BOOST_INFO: Record<S.Boost, { icon: string; name: string; about: string }> = {
  reel: { icon: '💪', name: 'Strong winch', about: 'Reel in 40% faster on the next level.' },
  lamp: { icon: '🏮', name: 'Lucky lamp', about: 'Geodes and chests are worth double on the next level.' },
  time: { icon: '⏳', name: 'Extra lamp oil', about: '15 more seconds on the next level.' },
  picks: { icon: '⛏️', name: 'Two pickaxes', about: 'Smash things you did not want on the hook. Kept until used.' },
  polish: { icon: '💎', name: 'Gem polish', about: 'Gems are worth half as much again on the next level.' },
};

/** Each level goes deeper, into a different kind of rock */
const STRATA = [
  { top: '#7a5136', bottom: '#2e1c12', band: 'rgba(40,22,12,0.35)', ceil: '#21161a' },
  { top: '#8a4a32', bottom: '#331611', band: 'rgba(60,18,10,0.35)', ceil: '#24151a' },
  { top: '#5f6168', bottom: '#202227', band: 'rgba(15,18,24,0.4)', ceil: '#17181d' },
  { top: '#5a4670', bottom: '#1d1428', band: 'rgba(20,10,35,0.4)', ceil: '#160f1f' },
  { top: '#3f6158', bottom: '#11221f', band: 'rgba(5,25,20,0.4)', ceil: '#0f1a18' },
];

function blob(ctx: Ctx, seed: number, r: number, n: number, rough: number) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 - rough + rnd(seed, i) * rough * 1.4);
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** The cave for a level, drawn once */
function drawCave(level: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = S.W;
  c.height = S.H;
  const ctx = c.getContext('2d')!;
  const p = STRATA[(level - 1) % STRATA.length];
  // Ceiling and the tunnel the cart runs in
  const cg = ctx.createLinearGradient(0, 0, 0, S.GROUND);
  cg.addColorStop(0, '#0c0a0d');
  cg.addColorStop(1, p.ceil);
  ctx.fillStyle = cg;
  ctx.fillRect(0, 0, S.W, S.GROUND);
  ctx.fillStyle = '#060507';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.ellipse(i * 40 + rnd(level, i) * 20, 0, 30 + rnd(level, i + 40) * 20, 10 + rnd(level, i + 80) * 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground
  const g = ctx.createLinearGradient(0, S.GROUND, 0, S.H);
  g.addColorStop(0, p.top);
  g.addColorStop(1, p.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, S.GROUND, S.W, S.H - S.GROUND);
  // Wavy layers in the rock
  ctx.fillStyle = p.band;
  for (let b = 0; b < 5; b++) {
    const y0 = S.GROUND + 60 + b * 85 + rnd(level, b) * 30;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= S.W; x += 40) ctx.lineTo(x, y0 + Math.sin(x / 70 + b * 2 + level) * 8);
    for (let x = S.W; x >= 0; x -= 40) ctx.lineTo(x, y0 + 14 + Math.sin(x / 60 + b + level) * 6);
    ctx.closePath();
    ctx.fill();
  }
  // Pebbles
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.04 + rnd(level, i + 200) * 0.06})`;
    ctx.beginPath();
    ctx.ellipse(rnd(level, i + 300) * S.W, S.GROUND + 10 + rnd(level, i + 400) * (S.H - S.GROUND - 10), 1.5 + rnd(level, i) * 3, 1 + rnd(level, i + 1) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crystal clusters in the corners
  for (const [cx, flip, col] of [
    [18, 1, '#b197fc'],
    [S.W - 18, -1, '#66d9e8'],
  ] as const) {
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.55 + k * 0.1;
      const bx = cx + flip * k * 9;
      const hgt = 26 + rnd(level, k + 500) * 22;
      ctx.beginPath();
      ctx.moveTo(bx - 6, S.H);
      ctx.lineTo(bx - 4 + flip * 4, S.H - hgt);
      ctx.lineTo(bx + 1 + flip * 4, S.H - hgt - 8);
      ctx.lineTo(bx + 6, S.H);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Lip of the ground
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, S.GROUND, S.W, 6);
  // Wooden props holding up the tunnel
  for (const x of [70, S.W - 70]) {
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(x - 7, 18, 14, S.GROUND - 18);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + 3, 18, 4, S.GROUND - 18);
  }
  ctx.fillStyle = '#7d5833';
  ctx.fillRect(40, 16, S.W - 80, 12);
  // Rails and sleepers
  for (let x = 4; x < S.W; x += 22) {
    ctx.fillStyle = '#4a3320';
    ctx.fillRect(x, 116, 14, 8);
  }
  ctx.fillStyle = '#9aa1ab';
  ctx.fillRect(0, 113, S.W, 3);
  ctx.fillStyle = '#6c737d';
  ctx.fillRect(0, 116, S.W, 2);
  // Gap between the sleepers where the rope goes down
  ctx.fillStyle = '#0c0a0d';
  ctx.fillRect(S.PIVOT.x - 6, 116, 12, 12);
  return c;
}

function drawLanterns(ctx: Ctx, t: number) {
  for (const [x, ph] of [
    [150, 0],
    [S.W - 150, 2],
  ]) {
    const flick = 0.85 + Math.sin(t * 9 + ph) * 0.05 + Math.sin(t * 23 + ph) * 0.04;
    const glow = ctx.createRadialGradient(x, 58, 2, x, 58, 90 * flick);
    glow.addColorStop(0, 'rgba(255,200,110,0.35)');
    glow.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 100, 0, 200, 170);
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 28);
    ctx.lineTo(x, 46);
    ctx.stroke();
    ctx.fillStyle = '#343a40';
    ctx.fillRect(x - 7, 46, 14, 4);
    ctx.fillStyle = `rgba(255,212,59,${flick})`;
    ctx.fillRect(x - 5, 50, 10, 13);
    ctx.fillStyle = '#343a40';
    ctx.fillRect(x - 7, 63, 14, 3);
  }
}

/** The otter in its cart, cranking the winch */
function drawOtter(ctx: Ctx, m: S.Mine, t: number) {
  const x = S.PIVOT.x;
  const pulling = m.hook.state === 'back';
  const bob = pulling ? Math.sin(t * 18) * 1.2 : Math.sin(t * 2) * 0.8;
  // Helmet lamp beam, pointing down the rope
  const a = m.hook.angle;
  ctx.save();
  ctx.translate(x - 4, 30 + bob);
  ctx.rotate(-a * 0.6);
  const beam = ctx.createLinearGradient(0, 0, 0, 220);
  beam.addColorStop(0, 'rgba(255,244,200,0.22)');
  beam.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(4, 0);
  ctx.lineTo(60, 220);
  ctx.lineTo(-60, 220);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Otter: body, head, ears, muzzle and whiskers
  ctx.fillStyle = '#7a4e2d';
  ctx.beginPath();
  ctx.ellipse(x - 4, 70 + bob, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const hy = 46 + bob;
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#6a4226';
    ctx.beginPath();
    ctx.arc(x - 4 + sx * 14, hy - 11, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8a5a35';
  ctx.beginPath();
  ctx.arc(x - 4, hy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9d5b7';
  ctx.beginPath();
  ctx.ellipse(x - 4, hy + 7, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1d14';
  ctx.beginPath();
  ctx.ellipse(x - 4, hy + 3, 3.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(t * 1.3) > 0.97;
  for (const sx of [-1, 1]) {
    if (blink) ctx.fillRect(x - 4 + sx * 7 - 2, hy - 3, 4, 1.2);
    else {
      ctx.beginPath();
      ctx.arc(x - 4 + sx * 7, hy - 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (const sx of [-1, 1])
    for (const dy of [-1, 2]) {
      ctx.moveTo(x - 4 + sx * 6, hy + 6);
      ctx.lineTo(x - 4 + sx * 17, hy + 4 + dy * 2);
    }
  ctx.stroke();
  // Miner's helmet with a lamp
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.arc(x - 4, hy - 6, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 21, hy - 7, 34, 3);
  ctx.fillStyle = '#fff3bf';
  ctx.beginPath();
  ctx.arc(x - 4, hy - 14, 4, 0, Math.PI * 2);
  ctx.fill();
  // Cart
  ctx.fillStyle = '#5c636c';
  ctx.beginPath();
  ctx.moveTo(x - 46, 72);
  ctx.lineTo(x + 46, 72);
  ctx.lineTo(x + 40, 106);
  ctx.lineTo(x - 40, 106);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#868e96';
  ctx.fillRect(x - 48, 70, 96, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const rx of [-26, 0, 26]) ctx.fillRect(x + rx - 1, 78, 2, 26);
  for (const wx of [-28, 28]) {
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.arc(x + wx, 108, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#868e96';
    ctx.beginPath();
    ctx.arc(x + wx, 108, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Winch drum with the crank turning, and the otter's paw on the handle
  ctx.fillStyle = '#8a5a32';
  ctx.fillRect(x - 10, 96, 20, 10);
  ctx.fillStyle = '#495057';
  ctx.beginPath();
  ctx.arc(x, S.PIVOT.y, 4, 0, Math.PI * 2);
  ctx.fill();
  const cx = x + 40;
  const cy = 84;
  const ca = m.crank;
  ctx.strokeStyle = '#adb5bd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ca) * 11, cy + Math.sin(ca) * 11);
  ctx.stroke();
  ctx.fillStyle = '#495057';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6a4226';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(ca) * 11, cy + Math.sin(ca) * 11, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6a4226';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12, 66 + bob);
  ctx.lineTo(cx + Math.cos(ca) * 11, cy + Math.sin(ca) * 11);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawItem(ctx: Ctx, it: S.Item, t: number) {
  ctx.save();
  ctx.translate(it.x, it.y);
  const r = it.r;
  switch (it.kind) {
    case 'gold-s':
    case 'gold-m':
    case 'gold-l': {
      blob(ctx, it.seed, r, 10, 0.32);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
      g.addColorStop(0, '#fff3bf');
      g.addColorStop(0.45, '#fcc419');
      g.addColorStop(1, '#c77700');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,0,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(160,100,0,0.45)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc((rnd(it.seed, i + 20) - 0.5) * r, (rnd(it.seed, i + 30) - 0.3) * r, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.18, r * 0.09, -0.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rock-s':
    case 'rock-l': {
      blob(ctx, it.seed, r, 8, 0.3);
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#adb5bd');
      g.addColorStop(1, '#495057');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -r * 0.2);
      ctx.lineTo(0, r * 0.1);
      ctx.lineTo(r * 0.25, r * 0.05);
      ctx.stroke();
      break;
    }
    case 'gem': {
      const cols = [
        ['#c5f6fa', '#66d9e8', '#1098ad'],
        ['#ffdeeb', '#f783ac', '#c2255c'],
        ['#d3f9d8', '#69db7c', '#2b8a3e'],
      ][it.seed % 3];
      ctx.fillStyle = cols[1];
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.3);
      ctx.lineTo(-r * 0.5, -r * 0.8);
      ctx.lineTo(r * 0.5, -r * 0.8);
      ctx.lineTo(r, -r * 0.3);
      ctx.lineTo(0, r);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cols[0];
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.8);
      ctx.lineTo(0, -r * 0.3);
      ctx.lineTo(r * 0.5, -r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cols[2];
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.3);
      ctx.lineTo(r, -r * 0.3);
      ctx.lineTo(0, r);
      ctx.closePath();
      ctx.fill();
      // A twinkle now and then
      const tw = Math.max(0, Math.sin(t * 2.5 + it.seed));
      if (tw > 0.8) {
        const s = (tw - 0.8) * 5 * r * 0.9;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(-r * 0.4, -r * 0.9 - s);
        ctx.lineTo(-r * 0.32, -r * 0.82);
        ctx.lineTo(-r * 0.4 + s, -r * 0.9);
        ctx.lineTo(-r * 0.32, -r * 0.98);
        ctx.lineTo(-r * 0.4, -r * 0.9 + s);
        ctx.lineTo(-r * 0.48, -r * 0.98);
        ctx.lineTo(-r * 0.4 - s, -r * 0.9);
        ctx.lineTo(-r * 0.48, -r * 0.82);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'geode': {
      blob(ctx, it.seed, r, 9, 0.15);
      ctx.fillStyle = '#7d7f86';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#3b2a5a';
      ctx.beginPath();
      ctx.ellipse(r * 0.1, 0, r * 0.55, r * 0.42, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b197fc';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(r * 0.1 + Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.38);
        ctx.lineTo(r * 0.1 + Math.cos(a + 0.4) * r * 0.15, Math.sin(a + 0.4) * r * 0.12);
        ctx.lineTo(r * 0.1 + Math.cos(a + 0.8) * r * 0.5, Math.sin(a + 0.8) * r * 0.38);
        ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.round(r * 0.8)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', r * 0.1, 1);
      break;
    }
    case 'chest': {
      const w = r * 1.9;
      const h = r * 1.3;
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(-w / 2, -h / 2 + 4, w, h - 4);
      ctx.beginPath();
      ctx.ellipse(0, -h / 2 + 4, w / 2, h * 0.32, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#e9b949';
      ctx.fillRect(-w / 2, -h / 2 + 3, w, 3);
      for (const bx of [-w * 0.32, w * 0.32 - 4]) ctx.fillRect(bx, -h / 2 - h * 0.25, 4, h + h * 0.25);
      ctx.fillRect(-4, -h / 2 + 1, 8, 9);
      ctx.fillStyle = '#2b1d14';
      ctx.fillRect(-1, -h / 2 + 5, 2, 3);
      break;
    }
    case 'bone': {
      ctx.rotate((it.seed % 100) / 50 - 1);
      ctx.fillStyle = '#e9e4d4';
      ctx.fillRect(-r * 0.75, -r * 0.18, r * 1.5, r * 0.36);
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(sx * r * 0.8, sy * r * 0.2, r * 0.24, 0, Math.PI * 2);
          ctx.fill();
        }
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, 0);
      ctx.lineTo(r * 0.5, 0);
      ctx.stroke();
      break;
    }
    case 'beetle': {
      const dir = (it.vx ?? 1) >= 0 ? 1 : -1;
      ctx.scale(dir, 1);
      ctx.strokeStyle = '#2b2b2b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const lx = -r * 0.5 + i * r * 0.5;
        const kick = Math.sin(t * 22 + i * 2) * 3;
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx + kick, r * 0.95);
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx - kick, -r * 0.95);
      }
      ctx.stroke();
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r * 1.1);
      g.addColorStop(0, '#fff3bf');
      g.addColorStop(0.5, '#c0eb75');
      g.addColorStop(1, '#5c940d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(-r * 0.1, 0, r * 0.95, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r * 0.7, 0);
      ctx.stroke();
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath();
      ctx.arc(r * 0.85, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/** The claw at the end of the rope, open while searching, shut on a catch */
function drawClaw(ctx: Ctx, h: S.Hook) {
  const p = S.tip(h);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-h.angle);
  const open = h.carry ? 0.15 : 0.6;
  ctx.fillStyle = '#495057';
  ctx.fillRect(-6, -6, 12, 6);
  ctx.strokeStyle = '#ced4da';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 4, 0);
    ctx.quadraticCurveTo(sx * (8 + open * 10), 6, sx * (2 + open * 6), 14);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.restore();
}

function draw(ctx: Ctx, m: S.Mine, cave: HTMLCanvasElement, t: number) {
  ctx.drawImage(cave, 0, 0);
  drawLanterns(ctx, t);
  for (const it of m.items) if (it !== m.hook.carry) drawItem(ctx, it, t);
  // Rope from the drum to the claw
  const p = S.tip(m.hook);
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(S.PIVOT.x, S.PIVOT.y);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  if (m.hook.carry) drawItem(ctx, m.hook.carry, t);
  drawClaw(ctx, m.hook);
  drawOtter(ctx, m, t);
  for (const s of m.sparks) {
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 2));
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const f of m.floats) {
    ctx.globalAlpha = Math.min(1, f.life * 1.5);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x + 70, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x + 70, f.y);
  }
  ctx.globalAlpha = 1;
  if (m.banner > 0 && m.phase === 'play') {
    ctx.globalAlpha = Math.min(1, m.banner * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, S.H / 2 - 50, S.W, 100);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText(tx('Level {n}', { n: m.level }), S.W / 2, S.H / 2 - 14);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(tx('Goal: {n}', { n: m.goal }), S.W / 2, S.H / 2 + 22);
    ctx.globalAlpha = 1;
  }
}

const EVENT_SOUND: Partial<Record<S.MineEvent, 'move' | 'hit' | 'tick' | 'achievement' | 'win' | 'lose' | 'error'>> = {
  fire: 'move',
  grab: 'hit',
  miss: 'tick',
  cash: 'achievement',
  big: 'win',
  smash: 'error',
  level: 'win',
  over: 'lose',
};

function Game({ onDone }: { onDone: (money: number, level: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sim = useRef(S.newMine());
  const input = useRef<S.Input>({ fire: false, pick: false });
  const caveRef = useRef<{ level: number; c: HTMLCanvasElement } | null>(null);
  const [hud, setHud] = useState({ money: 0, goal: 0, time: S.LEVEL_TIME, level: 1, picks: 1, phase: 'play' as S.Mine['phase'], carrying: false, swinging: true });
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let finished = false;
    let clock = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const m = sim.current;
      if (!pausedRef.current) {
        clock += dt;
        const events = S.step(m, dt, input.current);
        const e = events.find((x) => EVENT_SOUND[x]);
        if (e) playSound(EVENT_SOUND[e]!);
        if (events.includes('big') || events.includes('smash')) vibrate('hit');
        const next = {
          money: m.money,
          goal: m.goal,
          time: Math.ceil(m.time),
          level: m.level,
          picks: m.picks,
          phase: m.phase,
          carrying: !!m.hook.carry,
          swinging: m.hook.state === 'swing',
        };
        setHud((h) => (Object.keys(next).some((k) => h[k as keyof typeof h] !== next[k as keyof typeof next]) ? next : h));
      }
      if (!caveRef.current || caveRef.current.level !== m.level) caveRef.current = { level: m.level, c: drawCave(m.level) };
      const ctx = ref.current?.getContext('2d');
      if (ctx) draw(ctx, m, caveRef.current.c, clock);
      if (m.phase === 'over' && !finished) {
        finished = true;
        saveBest(m.money);
        setTimeout(() => onDone(m.money, m.level), 1600);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const key = (e: KeyboardEvent) => {
      if ([' ', 'ArrowDown', 's', 'S', 'Enter'].includes(e.key)) input.current.fire = true;
      else if (['ArrowUp', 'w', 'W', 'x', 'X'].includes(e.key)) input.current.pick = true;
      else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') setPaused((p) => !p);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    const onBlur = () => setPaused(true);
    window.addEventListener('blur', onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', key);
      window.removeEventListener('blur', onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (b: S.Boost | null) => {
    S.nextLevel(sim.current, b);
    playSound('move');
  };

  const lowTime = hud.time <= 10 && hud.phase === 'play';
  return (
    <div className="stack-sm center">
      <div className="info-row">
        <span className={'chip' + (hud.money >= hud.goal ? ' good' : '')}>💰 {hud.money.toLocaleString()} / {hud.goal.toLocaleString()}</span>
        <span className={'chip' + (lowTime ? ' warn' : '')}>⏳ {hud.time}</span>
        <span className="chip">{tx('Level {n}', { n: hud.level })}</span>
        <span className="chip">{tx('Best {best}', { best: Math.max(readBest(), hud.money).toLocaleString() })}</span>
        <button className="btn small" onClick={() => setPaused((p) => !p)}>
          {paused ? `▶ ${tx('Resume')}` : `⏸ ${tx('Pause')}`}
        </button>
      </div>
      <div className="hook-wrap">
        <canvas
          ref={ref}
          width={S.W}
          height={S.H}
          className="hook-canvas"
          onPointerDown={(e) => {
            e.preventDefault();
            if (paused) setPaused(false);
            else input.current.fire = true;
          }}
          aria-label={tx('Treasure Hook')}
        />
        {paused && <div className="sp-paused">{tx('Paused')}</div>}
        {hud.phase === 'shop' && (
          <div className="hook-shop">
            <h3>{tx('Level {n} cleared!', { n: hud.level })}</h3>
            <p className="small">{tx('Pick one for the next level:')}</p>
            <div className="hook-boosts">
              {sim.current.offer.map((b) => (
                <button key={b} className="hook-boost" onClick={() => pick(b)}>
                  <span className="hook-boost-icon" aria-hidden>
                    {BOOST_INFO[b].icon}
                  </span>
                  <strong>{tx(BOOST_INFO[b].name)}</strong>
                  <span className="small">{tx(BOOST_INFO[b].about)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {hud.phase === 'over' && (
          <div className="hook-shop">
            <h3>{tx('Out of time!')}</h3>
            <p>{tx('You needed {goal} and had {money}.', { goal: hud.goal.toLocaleString(), money: hud.money.toLocaleString() })}</p>
          </div>
        )}
      </div>
      <div className="row center">
        <button className="btn primary" disabled={!hud.swinging || hud.phase !== 'play'} onClick={() => (input.current.fire = true)}>
          ⬇ {tx('Drop the hook')}
        </button>
        <button className="btn" disabled={!hud.carrying || hud.picks <= 0} onClick={() => (input.current.pick = true)}>
          ⛏️ {tx('Smash it')} ×{hud.picks}
        </button>
        {hud.phase === 'play' && hud.money >= hud.goal && (
          <button className="btn" disabled={!hud.swinging} onClick={() => S.finishEarly(sim.current)}>
            ⤵ {tx('Go deeper now')}
          </button>
        )}
      </div>
      <p className="small muted">
        {tx('Tap the cave, press Space or ↓ to drop the hook as it swings. Heavy things come up slowly. Got a rock you did not want? Smash it with a pickaxe (↑). Reach the goal before time runs out to go deeper.')}
      </p>
    </div>
  );
}

function Board({ view: v, canMove, onMove }: BoardProps<HookState, HookMove>) {
  if (v.money !== null) return <p className="center">{tx('Treasure: {money} 💰 · level {level}', { money: v.money, level: v.level })}</p>;
  if (!canMove) return null;
  return <Game onDone={(money, level) => onMove({ type: 'score', money, level })} />;
}

export const hook: GameDef<HookState, HookMove, HookState> = {
  id: 'kanca',
  name: 'Treasure Hook',
  tagline: 'Swing, drop and reel in the cave’s treasure.',
  icon: '⛏️',
  minPlayers: 1,
  maxPlayers: 1,
  hiddenInfo: false,
  noTurnTimer: true,
  rules:
    'An otter in a mine cart swings a hook back and forth over a cave. Drop it at the right moment to grab what lies below and reel it up. Gold is worth more the bigger it is, but big pieces are heavy and slow to pull up. Gems are small, deep and very valuable. Geodes and old chests hold a surprise amount, and a chest may hide a pickaxe. Rocks are nearly worthless and heavy: smash one with a pickaxe to free the hook. Gold beetles scurry about and are worth a lot if you can catch one. Reach the goal before the minute is up to go one level deeper, and pick a boost on the way down.',
  setup: () => ({ money: null, level: 1 }),
  activePlayers: (s) => (s.money === null ? [0] : []),
  view: (s) => s,
  move: (s, _seat: Seat, m) =>
    s.money !== null ? 'Game over' : m?.type === 'score' && Number.isInteger(m.money) && m.money >= 0 ? { money: m.money, level: Math.max(1, Math.floor(Number(m.level) || 1)) } : 'Bad score',
  // Reaching level 3 counts as a win for the stats
  result: (s): GameResult | null => (s.money === null ? null : { winners: s.level >= 3 ? [0] : [], message: `Treasure: ${s.money} 💰 · level ${s.level}` }),
  leaderboard: { score: (v) => v.money },
  Board,
};
