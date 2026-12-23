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

const DEEP_KEY = 'oyun-masasi:hook-deepest';
const readDeepest = () => {
  try {
    return Number(localStorage.getItem(DEEP_KEY)) || 0;
  } catch {
    return 0;
  }
};
const saveDeepest = (n: number) => {
  try {
    if (n > readDeepest()) localStorage.setItem(DEEP_KEY, String(n));
  } catch {
    /* storage unavailable */
  }
};

/** Names for the end-of-game summary, grouping the sizes of gold and rock together */
export const HAUL_GROUPS: { name: string; kinds: S.Kind[] }[] = [
  { name: 'Gold', kinds: ['gold-s', 'gold-m', 'gold-l'] },
  { name: 'Gems', kinds: ['gem', 'ice'] },
  { name: 'Pearls', kinds: ['pearl'] },
  { name: 'Crowns', kinds: ['crown'] },
  { name: 'Meteorites', kinds: ['meteor'] },
  { name: 'Old jars', kinds: ['amphora'] },
  { name: 'Geodes', kinds: ['geode'] },
  { name: 'Chests', kinds: ['chest'] },
  { name: 'Fossils', kinds: ['bone', 'egg'] },
  { name: 'Beetles and snails', kinds: ['beetle', 'snail'] },
  { name: 'Mushrooms', kinds: ['mushroom'] },
  { name: 'Hourglasses', kinds: ['hourglass'] },
  { name: 'Maps', kinds: ['map'] },
  { name: 'Rocks', kinds: ['rock-s', 'rock-l'] },
];
export function haulSummary(haul: S.Mine['haul']): { name: string; n: number }[] {
  return HAUL_GROUPS.map((g) => ({ name: g.name, n: g.kinds.reduce((a, k) => a + (haul[k] ?? 0), 0) })).filter((x) => x.n > 0);
}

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

type Deco = 'plain' | 'fossil' | 'crystal' | 'gold' | 'ice' | 'moss' | 'ruins' | 'lava';
interface Look {
  top: string;
  bottom: string;
  band: string;
  ceil: string;
  /** Rock colours: light and dark */
  rock: [string, string];
  deco: Deco;
}
/** How each depth looks: a different kind of rock and what grows or lies in it */
const LOOKS: Record<string, Look> = {
  topsoil: { top: '#7a5136', bottom: '#2e1c12', band: 'rgba(40,22,12,0.35)', ceil: '#21161a', rock: ['#adb5bd', '#495057'], deco: 'plain' },
  clay: { top: '#8a4a32', bottom: '#331611', band: 'rgba(60,18,10,0.35)', ceil: '#24151a', rock: ['#b9a49a', '#5c4038'], deco: 'fossil' },
  slate: { top: '#5f6168', bottom: '#202227', band: 'rgba(15,18,24,0.4)', ceil: '#17181d', rock: ['#9aa5b1', '#3d4652'], deco: 'plain' },
  amethyst: { top: '#5a4670', bottom: '#1d1428', band: 'rgba(20,10,35,0.4)', ceil: '#160f1f', rock: ['#a79bb8', '#4a3d5c'], deco: 'crystal' },
  rush: { top: '#8c6a2e', bottom: '#3a2810', band: 'rgba(255,212,59,0.12)', ceil: '#241a10', rock: ['#b0a48a', '#5a4e38'], deco: 'gold' },
  ice: { top: '#6d93ad', bottom: '#1c3346', band: 'rgba(255,255,255,0.1)', ceil: '#142230', rock: ['#c5d6e3', '#5d7487'], deco: 'ice' },
  grotto: { top: '#3f6158', bottom: '#11221f', band: 'rgba(5,25,20,0.4)', ceil: '#0f1a18', rock: ['#9fb3a8', '#3e5249'], deco: 'moss' },
  ruins: { top: '#8a7a5c', bottom: '#2f2819', band: 'rgba(30,24,10,0.35)', ceil: '#1f1b12', rock: ['#c9bfa8', '#6b604a'], deco: 'ruins' },
  lava: { top: '#3a2a2a', bottom: '#1a0c0a', band: 'rgba(255,90,30,0.1)', ceil: '#140c0c', rock: ['#5c5f66', '#16171a'], deco: 'lava' },
  heart: { top: '#2f3f6b', bottom: '#0e1426', band: 'rgba(120,160,255,0.1)', ceil: '#0c1020', rock: ['#9fb0d6', '#3a4566'], deco: 'crystal' },
};
const lookOf = (level: number) => LOOKS[S.depthOf(level).id];

function crystal(ctx: Ctx, x: number, y: number, h: number, w: number, tilt: number, col: string) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x - w / 2 + tilt, y - h);
  ctx.lineTo(x + tilt, y - h - w * 0.8);
  ctx.lineTo(x + w / 2 + tilt, y - h);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(x - w / 2 + tilt * 0.5 + 1, y - h * 0.9, w * 0.25, h * 0.8);
}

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

/** What makes each depth look like itself, baked into the background */
function decorate(ctx: Ctx, deco: Deco, level: number) {
  const R = (i: number) => rnd(level * 31 + 7, i);
  const top = S.GROUND + 8;
  const span = S.H - top;
  if (deco === 'fossil') {
    // Faint shells and spirals pressed into the clay
    ctx.strokeStyle = 'rgba(255,230,200,0.12)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const x = R(i) * S.W;
      const y = top + R(i + 20) * span;
      ctx.beginPath();
      for (let k = 0; k < 30; k++) {
        const a = k * 0.45;
        const rr = 1 + k * 0.5;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.stroke();
    }
  } else if (deco === 'crystal') {
    const cols = level % 10 === 0 ? ['#74c0fc', '#91a7ff', '#e599f7'] : ['#b197fc', '#da77f2', '#9775fa'];
    for (let i = 0; i < 14; i++) {
      const x = R(i) * S.W;
      const y = top + 30 + R(i + 50) * (span - 30);
      ctx.globalAlpha = 0.28;
      for (let k = 0; k < 3; k++) crystal(ctx, x + k * 6 - 6, y, 10 + R(i * 3 + k) * 14, 6, (k - 1) * 3, cols[(i + k) % 3]);
    }
    ctx.globalAlpha = 1;
    // Crystals hanging from the tunnel roof
    for (let i = 0; i < 8; i++) {
      const x = 30 + R(i + 90) * (S.W - 60);
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(1, -1);
      ctx.globalAlpha = 0.7;
      crystal(ctx, 0, 0, 8 + R(i + 99) * 12, 6, 0, cols[i % 3]);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (deco === 'gold') {
    // Glittering seams of gold running through the rock
    ctx.strokeStyle = 'rgba(255,212,59,0.35)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      let x = R(i) * S.W;
      let y = top + R(i + 10) * span;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += 20 + R(i * 7 + k) * 30;
        y += (R(i * 11 + k) - 0.5) * 30;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,236,153,0.6)';
    for (let i = 0; i < 40; i++) ctx.fillRect(R(i + 200) * S.W, top + R(i + 300) * span, 2, 2);
  } else if (deco === 'ice') {
    // Icicles under the beam and frost in the ground
    for (let i = 0; i < 26; i++) {
      const x = 44 + i * ((S.W - 88) / 25);
      const len = 8 + R(i) * 18;
      ctx.fillStyle = 'rgba(208,235,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(x - 3, 28);
      ctx.lineTo(x + 3, 28);
      ctx.lineTo(x, 28 + len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 60; i++) {
      const x = R(i + 100) * S.W;
      const y = top + R(i + 200) * span;
      ctx.fillRect(x - 3, y, 6, 1);
      ctx.fillRect(x, y - 3, 1, 6);
    }
  } else if (deco === 'moss') {
    // Moss along the lip, vines from the roof and glowing specks
    for (let x = 0; x < S.W; x += 14) {
      ctx.fillStyle = R(x) > 0.5 ? '#2f9e44' : '#37b24d';
      ctx.beginPath();
      ctx.ellipse(x, S.GROUND + 2, 10, 5 + R(x + 1) * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(64,192,87,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const x = 20 + R(i + 40) * (S.W - 40);
      const len = 20 + R(i + 50) * 50;
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.quadraticCurveTo(x + 8, 28 + len / 2, x - 2, 28 + len);
      ctx.stroke();
    }
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = i % 3 ? 'rgba(99,230,190,0.5)' : 'rgba(192,235,117,0.5)';
      ctx.beginPath();
      ctx.arc(R(i + 300) * S.W, top + R(i + 400) * span, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (deco === 'ruins') {
    // Old columns and an arch buried in the ground
    ctx.strokeStyle = 'rgba(255,240,200,0.12)';
    ctx.fillStyle = 'rgba(255,240,200,0.06)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const x = 60 + i * 170 + R(i) * 40;
      const y = top + 60 + R(i + 9) * (span - 140);
      ctx.fillRect(x - 14, y, 28, 90);
      ctx.strokeRect(x - 14, y, 28, 90);
      ctx.strokeRect(x - 20, y - 8, 40, 8);
      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(x - 14 + k * 7, y + 4);
        ctx.lineTo(x - 14 + k * 7, y + 86);
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.arc(S.W / 2, S.H - 20, 90, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(S.W / 2, S.H - 20, 72, Math.PI, 0);
    ctx.stroke();
  } else if (deco === 'lava') {
    // Glowing cracks through dark rock
    ctx.strokeStyle = 'rgba(255,107,0,0.55)';
    ctx.shadowColor = '#ff6b00';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      let x = R(i) * S.W;
      let y = top + 40 + R(i + 10) * (span - 40);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (R(i * 5 + k) - 0.5) * 50;
        y += 8 + R(i * 9 + k) * 22;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
}

/** The cave for a level, drawn once */
function drawCave(level: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = S.W;
  c.height = S.H;
  const ctx = c.getContext('2d')!;
  const p = lookOf(level);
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
  decorate(ctx, p.deco, level);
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

interface ItemCtx {
  t: number;
  rock: [string, string];
  revealed: boolean;
}

function drawItem(ctx: Ctx, it: S.Item, ic: ItemCtx) {
  const t = ic.t;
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
      g.addColorStop(0, ic.rock[0]);
      g.addColorStop(1, ic.rock[1]);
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
      if (ic.revealed) {
        ctx.font = `bold ${Math.round(r * 0.62)}px system-ui, sans-serif`;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.strokeText(String(it.value), 0, 1);
        ctx.fillText(String(it.value), 0, 1);
      } else ctx.fillText('?', r * 0.1, 1);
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
      if (ic.revealed) {
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        const label = String(it.value) + (it.pick ? ' ⛏' : '');
        ctx.strokeText(label, 0, h / 2 + 8);
        ctx.fillStyle = '#fff';
        ctx.fillText(label, 0, h / 2 + 8);
      }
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
    case 'egg': {
      ctx.rotate(((it.seed % 60) - 30) / 100);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.2);
      g.addColorStop(0, '#fff9ec');
      g.addColorStop(1, '#c9b28a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.78, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,90,50,0.45)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc((rnd(it.seed, i) - 0.5) * r * 1.1, (rnd(it.seed, i + 9) - 0.5) * r * 1.4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(80,60,30,0.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.1);
      ctx.lineTo(-r * 0.3, r * 0.1);
      ctx.lineTo(0, -r * 0.15);
      ctx.lineTo(r * 0.3, r * 0.1);
      ctx.stroke();
      break;
    }
    case 'ice': {
      // A block of ice with a gem frozen inside
      ctx.save();
      ctx.scale(0.75, 0.75);
      drawItem(ctx, { ...it, kind: 'gem', x: 0, y: 0, r: 12 }, ic);
      ctx.restore();
      ctx.fillStyle = 'rgba(165,216,255,0.45)';
      ctx.strokeStyle = 'rgba(231,245,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-r, -r * 0.85, r * 2, r * 1.7, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(-r + 4, -r * 0.85 + 4, r * 0.5, 3);
      ctx.fillRect(-r + 4, -r * 0.85 + 4, 3, r * 0.6);
      break;
    }
    case 'pearl': {
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.2);
      glow.addColorStop(0, 'rgba(255,240,246,0.45)');
      glow.addColorStop(1, 'rgba(255,240,246,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4);
      const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 1, 0, 0, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.6, '#fce4ec');
      g.addColorStop(1, '#d6a8c0');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mushroom': {
      const hue = it.seed % 2 ? ['#63e6be', '#0ca678'] : ['#f783ac', '#c2255c'];
      const pulse = 0.35 + Math.sin(t * 2 + it.seed) * 0.12;
      const glow = ctx.createRadialGradient(0, -r * 0.3, 1, 0, -r * 0.3, r * 2.4);
      glow.addColorStop(0, hue[0] + '88');
      glow.addColorStop(1, hue[0] + '00');
      ctx.globalAlpha = pulse * 2;
      ctx.fillStyle = glow;
      ctx.fillRect(-r * 2.4, -r * 2.7, r * 4.8, r * 4.8);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#e9ecef';
      ctx.fillRect(-r * 0.22, -r * 0.2, r * 0.44, r * 1.1);
      ctx.fillStyle = hue[1];
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.2, r, r * 0.65, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = hue[0];
      for (const dx of [-0.45, 0.1, 0.5]) {
        ctx.beginPath();
        ctx.arc(dx * r, -r * 0.5, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'snail': {
      const dir = (it.vx ?? 1) >= 0 ? 1 : -1;
      ctx.scale(dir, 1);
      const stretch = Math.sin(t * 3 + it.seed) * 1.5;
      ctx.fillStyle = '#e9d8c4';
      ctx.beginPath();
      ctx.ellipse(r * 0.1 + stretch / 2, r * 0.55, r + stretch, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e9d8c4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r * 0.8 + stretch, r * 0.4);
      ctx.lineTo(r * 1.1 + stretch, -r * 0.2);
      ctx.moveTo(r * 0.65 + stretch, r * 0.4);
      ctx.lineTo(r * 0.8 + stretch, -r * 0.3);
      ctx.stroke();
      const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 1, 0, 0, r);
      g.addColorStop(0, '#f3f0ff');
      g.addColorStop(0.6, '#b197fc');
      g.addColorStop(1, '#7048e8');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(-r * 0.15, 0, r * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let k = 0; k < 20; k++) {
        const a = k * 0.6;
        const rr = r * 0.62 * (1 - k / 22);
        ctx.lineTo(-r * 0.15 + Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.stroke();
      break;
    }
    case 'amphora': {
      const g = ctx.createLinearGradient(-r, 0, r, 0);
      g.addColorStop(0, '#a63e14');
      g.addColorStop(0.45, '#e8590c');
      g.addColorStop(1, '#7a2e0e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-r * 0.25, -r);
      ctx.lineTo(r * 0.25, -r);
      ctx.quadraticCurveTo(r * 0.3, -r * 0.6, r * 0.75, -r * 0.2);
      ctx.quadraticCurveTo(r * 0.75, r * 0.6, 0, r);
      ctx.quadraticCurveTo(-r * 0.75, r * 0.6, -r * 0.75, -r * 0.2);
      ctx.quadraticCurveTo(-r * 0.3, -r * 0.6, -r * 0.25, -r);
      ctx.fill();
      ctx.strokeStyle = '#7a2e0e';
      ctx.lineWidth = 2.5;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * r * 0.25, -r * 0.85);
        ctx.quadraticCurveTo(sx * r * 0.75, -r * 0.9, sx * r * 0.55, -r * 0.35);
        ctx.stroke();
      }
      ctx.fillStyle = '#2b1d14';
      ctx.fillRect(-r * 0.7, -r * 0.05, r * 1.4, r * 0.14);
      ctx.fillStyle = '#f3d9a4';
      for (let i = 0; i < 4; i++) ctx.fillRect(-r * 0.55 + i * r * 0.33, -r * 0.03, r * 0.12, r * 0.1);
      break;
    }
    case 'crown': {
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2);
      glow.addColorStop(0, 'rgba(255,212,59,0.35)');
      glow.addColorStop(1, 'rgba(255,212,59,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
      ctx.fillStyle = '#fcc419';
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.6);
      ctx.lineTo(-r, -r * 0.5);
      ctx.lineTo(-r * 0.5, 0);
      ctx.lineTo(0, -r * 0.8);
      ctx.lineTo(r * 0.5, 0);
      ctx.lineTo(r, -r * 0.5);
      ctx.lineTo(r, r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e67700';
      ctx.fillRect(-r, r * 0.35, r * 2, r * 0.25);
      for (const [dx, col] of [
        [-0.55, '#e03131'],
        [0, '#1c7ed6'],
        [0.55, '#2f9e44'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(dx * r, r * 0.47, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const dx of [-1, 0, 1]) {
        ctx.fillStyle = '#fff3bf';
        ctx.beginPath();
        ctx.arc(dx * r, dx === 0 ? -r * 0.8 : -r * 0.5, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'meteor': {
      const pulse = 0.6 + Math.sin(t * 3 + it.seed) * 0.25;
      const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.8);
      glow.addColorStop(0, `rgba(255,120,30,${0.35 * pulse})`);
      glow.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-r * 1.8, -r * 1.8, r * 3.6, r * 3.6);
      blob(ctx, it.seed, r, 11, 0.25);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
      g.addColorStop(0, '#6c6f78');
      g.addColorStop(1, '#212226');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = `rgba(255,146,43,${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.1);
      ctx.lineTo(-r * 0.1, r * 0.15);
      ctx.lineTo(r * 0.2, -r * 0.3);
      ctx.moveTo(-r * 0.1, r * 0.15);
      ctx.lineTo(r * 0.1, r * 0.6);
      ctx.moveTo(r * 0.2, -r * 0.3);
      ctx.lineTo(r * 0.6, -r * 0.1);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc((rnd(it.seed, i + 40) - 0.5) * r, (rnd(it.seed, i + 50) - 0.5) * r, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'hourglass': {
      ctx.fillStyle = '#8a5a32';
      ctx.fillRect(-r * 0.8, -r, r * 1.6, r * 0.22);
      ctx.fillRect(-r * 0.8, r * 0.78, r * 1.6, r * 0.22);
      ctx.fillStyle = 'rgba(231,245,255,0.6)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.78);
      ctx.lineTo(r * 0.6, -r * 0.78);
      ctx.lineTo(r * 0.08, 0);
      ctx.lineTo(r * 0.6, r * 0.78);
      ctx.lineTo(-r * 0.6, r * 0.78);
      ctx.lineTo(-r * 0.08, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2c230';
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.45);
      ctx.lineTo(r * 0.35, -r * 0.45);
      ctx.lineTo(0, -r * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, r * 0.35);
      ctx.lineTo(r * 0.5, r * 0.76);
      ctx.lineTo(-r * 0.5, r * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-0.7, 0, 1.4, r * 0.4);
      break;
    }
    case 'map': {
      ctx.rotate(-0.2);
      ctx.fillStyle = '#e9d8a6';
      ctx.fillRect(-r, -r * 0.7, r * 2, r * 1.4);
      ctx.fillStyle = '#c9a96a';
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sx * r, 0, r * 0.18, r * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(120,80,40,0.7)';
      ctx.setLineDash([2, 2]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, r * 0.35);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.4, r * 0.35, r * 0.05);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#e03131';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r * 0.25, -r * 0.1);
      ctx.lineTo(r * 0.55, r * 0.2);
      ctx.moveTo(r * 0.55, -r * 0.1);
      ctx.lineTo(r * 0.25, r * 0.2);
      ctx.stroke();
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
  const look = lookOf(m.level);
  if (look.deco === 'lava') {
    // Lava glowing up from below, slowly breathing
    const k = 0.5 + Math.sin(t * 1.6) * 0.15;
    const g = ctx.createLinearGradient(0, S.H - 120, 0, S.H);
    g.addColorStop(0, 'rgba(255,80,0,0)');
    g.addColorStop(1, `rgba(255,80,0,${k * 0.55})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, S.H - 120, S.W, 120);
  }
  const ic: ItemCtx = { t, rock: look.rock, revealed: m.revealed };
  drawLanterns(ctx, t);
  for (const it of m.items) if (it !== m.hook.carry) drawItem(ctx, it, ic);
  // Rope from the drum to the claw
  const p = S.tip(m.hook);
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(S.PIVOT.x, S.PIVOT.y);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  if (m.hook.carry) drawItem(ctx, m.hook.carry, ic);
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
    ctx.fillRect(0, S.H / 2 - 64, S.W, 128);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText(tx('Level {n}', { n: m.level }), S.W / 2, S.H / 2 - 26);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd43b';
    const depth = S.depthOf(m.level);
    ctx.fillText(tx(depth.name) + (depth.rush ? ' ✨' : ''), S.W / 2, S.H / 2 + 8);
    ctx.fillStyle = '#fff';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(tx('Goal: {n}', { n: m.goal }), S.W / 2, S.H / 2 + 38);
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
        saveDeepest(m.level);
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
        <span className="chip" title={tx(S.depthOf(hud.level).name)}>
          {tx('Level {n}', { n: hud.level })}
        </span>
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
            <p className="small">
              {tx('Next: {place}', { place: tx(S.depthOf(hud.level + 1).name) })}
              {S.depthOf(hud.level + 1).rush ? ' ✨' : ''}
            </p>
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
            {haulSummary(sim.current.haul).length > 0 && (
              <p className="small hook-haul">
                {tx('Your haul:')} {haulSummary(sim.current.haul).map((x) => `${tx(x.name)} ×${x.n}`).join(' · ')}
              </p>
            )}
            <p className="small">{tx('Deepest so far: level {n}', { n: Math.max(readDeepest(), hud.level) })}</p>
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
        {tx('Tap the cave, press Space or ↓ to drop the hook as it swings. Heavy things come up slowly. Got a rock you did not want? Smash it with a pickaxe (↑). An hourglass adds 10 seconds, and a treasure map shows what is inside every geode and chest. Reach the goal before time runs out to go deeper.')}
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
    'An otter in a mine cart swings a hook back and forth over a cave. Drop it at the right moment to grab what lies below and reel it up. Gold is worth more the bigger it is, but big pieces are heavy and slow to pull up. Gems are small, deep and very valuable. Geodes and old chests hold a surprise amount, and a chest may hide a pickaxe. Rocks are nearly worthless and heavy: smash one with a pickaxe to free the hook. Gold beetles scurry about and are worth a lot if you can catch one. Reach the goal before the minute is up to go one level deeper, and pick a boost on the way down. Each level is a different part of the cave with its own treasures: fossil eggs in the red clay, gems frozen in ice and cave pearls in the ice cave, glowing mushrooms and crystal snails in the grotto, old jars and a crown in the lost ruins, meteorites in the lava depths, and gems everywhere in the crystal heart. Every fifth level is a gold rush. An hourglass adds 10 seconds; a treasure map shows what every geode and chest holds.',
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
