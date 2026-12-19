/** The cities Şehir Koşusu can run through: colours, houses, skyline and street furniture. */

type Ctx = CanvasRenderingContext2D;

export type RoofStyle = 'flat' | 'gable' | 'step' | 'hip' | 'mansard' | 'pagoda';
export type WallExtra = 'none' | 'timber' | 'shutters' | 'balcony' | 'bay' | 'tiles' | 'signs' | 'fire' | 'eaves' | 'lanterns';
export type TreeKind = 'round' | 'cypress' | 'palm' | 'autumn' | 'orange' | 'cherry' | 'crystal';
export type LowKind = 'cart' | 'crates' | 'bench' | 'bikes' | 'planter' | 'mosaic' | 'barrier' | 'cones' | 'hydrant' | 'pottery';
export type HighKind = 'bunting' | 'diamonds' | 'laundry' | 'lanterns' | 'garland' | 'flags';
export type CoinKind = 'simit' | 'leaf' | 'pretzel' | 'book' | 'pizza' | 'orange' | 'tile' | 'croissant' | 'teacup' | 'tulip' | 'onigiri' | 'apple' | 'balloon' | 'star' | 'mango' | 'strawberry' | 'dango' | 'dumpling' | 'envelope' | 'gem' | 'snowflake' | 'gear' | 'goldcoin';

export interface Theme {
  id: string;
  name: string;
  icon: string;
  sky: [string, string, string];
  sun: { x: number; y: number; r: number; color: string };
  /** Far-away colour things fade into */
  haze: string;
  skyline: (ctx: Ctx, w: number, horizon: number, shift: number) => void;
  ground: string;
  curb: string;
  road: [string, string];
  lane: string;
  houses: { walls: string[]; window: string; trim: string; roof: string; roofStyle: RoofStyle; extra: WallExtra; height: [number, number] };
  tree: TreeKind;
  lamp: string;
  vehicle: { body: string; stripe: string; roof: string; window: string };
  stall: { awning: [string, string]; body: string; goods: string[] };
  low: { kind: LowKind; colors: string[] };
  high: { kind: HighKind; colors: string[] };
  coin: CoinKind;
  /** The same city after dark */
  night?: boolean;
  /** Out in space: always dark, with planets in the sky */
  space?: boolean;
  /** Which planets and moons fill a space sky */
  spaceSky?: 'moon' | 'mars' | 'ice' | 'station';
  /** Colours of the crystals that stand in for trees */
  crystal?: string[];
  /** Drawn over the sky and skyline, never darkened at night (fireworks) */
  skyExtra?: (ctx: Ctx, w: number, horizon: number) => void;
}

// --- Skyline pieces, drawn flat against the sky at the horizon ---

function hills(ctx: Ctx, w: number, base: number, color: string, height: number, waves: number, phase = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, base);
  for (let x = -20; x <= w + 20; x += 8) ctx.lineTo(x, base - height * (0.55 + 0.45 * Math.sin((x / w) * Math.PI * waves + phase)));
  ctx.lineTo(w + 20, base);
  ctx.closePath();
  ctx.fill();
}

function dome(ctx: Ctx, x: number, base: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, base, r, Math.PI, 0);
  ctx.fill();
}

function minaret(ctx: Ctx, x: number, base: number, h: number) {
  ctx.fillRect(x - 2, base - h, 4, h);
  ctx.fillRect(x - 3.5, base - h * 0.7, 7, 2.5);
  ctx.beginPath();
  ctx.moveTo(x - 2.5, base - h);
  ctx.lineTo(x, base - h - 12);
  ctx.lineTo(x + 2.5, base - h);
  ctx.fill();
}

function mosque(ctx: Ctx, x: number, base: number, s: number) {
  ctx.fillRect(x - 34 * s, base - 16 * s, 68 * s, 16 * s);
  dome(ctx, x, base - 16 * s, 22 * s);
  dome(ctx, x - 24 * s, base - 14 * s, 10 * s);
  dome(ctx, x + 24 * s, base - 14 * s, 10 * s);
  minaret(ctx, x - 44 * s, base, 58 * s);
  minaret(ctx, x + 44 * s, base, 58 * s);
}

function towers(ctx: Ctx, x: number, base: number, list: [number, number][]) {
  let at = x;
  for (const [w, h] of list) {
    ctx.fillRect(at, base - h, w, h);
    at += w + 3;
  }
}

function onionTower(ctx: Ctx, x: number, base: number, h: number) {
  ctx.fillRect(x - 7, base - h, 14, h);
  ctx.beginPath();
  ctx.ellipse(x, base - h - 6, 8, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1, base - h - 22, 2, 8);
}

function spire(ctx: Ctx, x: number, base: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x - w * 0.35, base - h * 0.75);
  ctx.lineTo(x, base - h);
  ctx.lineTo(x + w * 0.35, base - h * 0.75);
  ctx.lineTo(x + w / 2, base);
  ctx.closePath();
  ctx.fill();
}

function cypressShape(ctx: Ctx, x: number, base: number, h: number) {
  ctx.beginPath();
  ctx.ellipse(x, base - h / 2, h * 0.13, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function palmShape(ctx: Ctx, x: number, base: number, h: number) {
  ctx.fillRect(x - 1, base - h, 2, h);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i / 5) * Math.PI;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * h * 0.18, base - h + Math.sin(a) * h * 0.08, h * 0.2, 2.2, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function gull(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y);
  ctx.quadraticCurveTo(x - 3 * s, y - 4 * s, x, y);
  ctx.quadraticCurveTo(x + 3 * s, y - 4 * s, x + 6 * s, y);
  ctx.stroke();
}

function water(ctx: Ctx, w: number, base: number, color: string, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(0, base - h, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 12; i++) ctx.fillRect((i * 97) % w, base - h + 3 + (i % 3) * 3, 18, 1.2);
}

/** An iron lattice tower: a tall tapering A with an arch at the bottom */
function latticeTower(ctx: Ctx, x: number, base: number, h: number, color: string) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.22, base);
  ctx.quadraticCurveTo(x - h * 0.06, base - h * 0.45, x - 1.5, base - h);
  ctx.lineTo(x + 1.5, base - h);
  ctx.quadraticCurveTo(x + h * 0.06, base - h * 0.45, x + h * 0.22, base);
  ctx.lineTo(x + h * 0.12, base);
  ctx.quadraticCurveTo(x, base - h * 0.2, x - h * 0.12, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - h * 0.12, base - h * 0.3, h * 0.24, 2);
  ctx.fillRect(x - h * 0.07, base - h * 0.58, h * 0.14, 2);
  ctx.fillRect(x - 0.5, base - h - 8, 1, 8);
}

function wheel(ctx: Ctx, x: number, cy: number, r: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.moveTo(x, cy);
    ctx.lineTo(x + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillRect(x + Math.cos(a) * r - 2, cy + Math.sin(a) * r - 2, 4, 4);
  }
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, cy + r + 8);
  ctx.lineTo(x, cy);
  ctx.lineTo(x + r * 0.5, cy + r + 8);
  ctx.stroke();
}

function windmill(ctx: Ctx, x: number, base: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.2, base);
  ctx.lineTo(x - h * 0.12, base - h);
  ctx.lineTo(x + h * 0.12, base - h);
  ctx.lineTo(x + h * 0.2, base);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const a of [0.4, 0.4 + Math.PI / 2, 0.4 + Math.PI, 0.4 + Math.PI * 1.5]) {
    ctx.moveTo(x, base - h);
    ctx.lineTo(x + Math.cos(a) * h * 0.8, base - h + Math.sin(a) * h * 0.8);
  }
  ctx.stroke();
}

function volcano(ctx: Ctx, x: number, base: number, w: number, h: number) {
  ctx.fillStyle = '#8fa3c4';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x - w * 0.08, base - h);
  ctx.lineTo(x + w * 0.08, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.fill();
  ctx.fillStyle = '#f8fbff';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.2, base - h * 0.62);
  ctx.lineTo(x - w * 0.08, base - h);
  ctx.lineTo(x + w * 0.08, base - h);
  ctx.lineTo(x + w * 0.2, base - h * 0.62);
  for (let i = 0; i < 5; i++) ctx.lineTo(x + w * 0.2 - (i + 0.5) * w * 0.08, base - h * (0.56 + (i % 2) * 0.08));
  ctx.fill();
}

/** Rock cones with darker caps */
function chimney(ctx: Ctx, x: number, base: number, h: number) {
  ctx.fillStyle = '#e0c39a';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.28, base);
  ctx.quadraticCurveTo(x - h * 0.12, base - h * 0.6, x - h * 0.06, base - h);
  ctx.lineTo(x + h * 0.06, base - h);
  ctx.quadraticCurveTo(x + h * 0.12, base - h * 0.6, x + h * 0.28, base);
  ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath();
  ctx.ellipse(x, base - h, h * 0.12, h * 0.07, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,60,40,0.5)';
  ctx.fillRect(x - 2, base - h * 0.5, 4, 5);
}

/** A rocket standing on its launch tower */
function rocket(ctx: Ctx, x: number, base: number, h: number) {
  ctx.fillStyle = '#7d8494';
  ctx.fillRect(x - h * 0.22, base - h * 1.05, 3, h * 1.05);
  for (let i = 1; i < 6; i++) ctx.fillRect(x - h * 0.22, base - (h * i) / 5.5, h * 0.12, 1.5);
  ctx.fillStyle = '#e9ecef';
  ctx.beginPath();
  ctx.moveTo(x, base - h * 1.2);
  ctx.quadraticCurveTo(x + h * 0.1, base - h, x + h * 0.08, base - h * 0.15);
  ctx.lineTo(x - h * 0.08, base - h * 0.15);
  ctx.quadraticCurveTo(x - h * 0.1, base - h, x, base - h * 1.2);
  ctx.fill();
  ctx.fillStyle = '#e8590c';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.08, base - h * 0.35);
  ctx.lineTo(x - h * 0.17, base);
  ctx.lineTo(x - h * 0.06, base - h * 0.12);
  ctx.moveTo(x + h * 0.08, base - h * 0.35);
  ctx.lineTo(x + h * 0.17, base);
  ctx.lineTo(x + h * 0.06, base - h * 0.12);
  ctx.fill();
  ctx.fillStyle = '#4dabf7';
  ctx.beginPath();
  ctx.arc(x, base - h * 0.8, h * 0.035, 0, Math.PI * 2);
  ctx.fill();
}

/** A glass dome with a few lit windows around its base */
function glassDome(ctx: Ctx, x: number, base: number, r: number) {
  ctx.fillStyle = 'rgba(160,220,255,0.35)';
  ctx.beginPath();
  ctx.arc(x, base, r, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,240,255,0.7)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, base - r * 0.55, r * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c3c8d2';
  ctx.fillRect(x - r - 2, base - 4, r * 2 + 4, 4);
  ctx.fillStyle = '#8ff3ff';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - r * 0.7 + (i * r * 1.4) / 3, base - 3, 2, 2);
}

function pagoda(ctx: Ctx, x: number, base: number, s: number, wall: string, roof: string) {
  let y = base;
  for (let i = 0; i < 5; i++) {
    const w = (34 - i * 5) * s;
    const th = 9 * s;
    ctx.fillStyle = wall;
    ctx.fillRect(x - w * 0.3, y - th, w * 0.6, th);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 4 * s, y - th - 1 * s);
    ctx.lineTo(x - w / 2 + 3 * s, y - th + 2 * s);
    ctx.lineTo(x - w * 0.25, y - th - 3 * s);
    ctx.lineTo(x + w * 0.25, y - th - 3 * s);
    ctx.lineTo(x + w / 2 - 3 * s, y - th + 2 * s);
    ctx.lineTo(x + w / 2 + 4 * s, y - th - 1 * s);
    ctx.lineTo(x + w / 2 - 2 * s, y - th + 3.5 * s);
    ctx.lineTo(x - w / 2 + 2 * s, y - th + 3.5 * s);
    ctx.closePath();
    ctx.fill();
    y -= th + 1.5 * s;
  }
  ctx.fillRect(x - 0.8 * s, y - 12 * s, 1.6 * s, 12 * s);
}

function torii(ctx: Ctx, x: number, base: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 12 * s, base - 30 * s, 3 * s, 30 * s);
  ctx.fillRect(x + 9 * s, base - 30 * s, 3 * s, 30 * s);
  ctx.fillRect(x - 15 * s, base - 25 * s, 30 * s, 2.5 * s);
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, base - 34 * s);
  ctx.quadraticCurveTo(x, base - 30 * s, x + 20 * s, base - 34 * s);
  ctx.lineTo(x + 18 * s, base - 30 * s);
  ctx.quadraticCurveTo(x, base - 27 * s, x - 18 * s, base - 30 * s);
  ctx.fill();
}

/** Tall rounded limestone peaks */
function karst(ctx: Ctx, x: number, base: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.bezierCurveTo(x - w * 0.45, base - h * 0.8, x - w * 0.3, base - h, x, base - h);
  ctx.bezierCurveTo(x + w * 0.3, base - h, x + w * 0.45, base - h * 0.8, x + w / 2, base);
  ctx.fill();
}

/** A long wall with battlements and towers winding over the hills */
function greatWall(ctx: Ctx, w: number, base: number, color: string) {
  const y = (x: number) => base - 26 - 14 * Math.sin((x / w) * Math.PI * 3 + 0.4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = -10; x <= w + 10; x += 6) ctx.lineTo(x, y(x));
  ctx.stroke();
  ctx.fillStyle = color;
  for (let x = 0; x <= w; x += 7) ctx.fillRect(x, y(x) - 5, 3, 3);
  for (let x = 40; x <= w; x += 130) ctx.fillRect(x - 5, y(x) - 12, 10, 12);
}

/** Rounded granite peaks rising straight out of the sea */
function seaPeak(ctx: Ctx, x: number, base: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.bezierCurveTo(x - w * 0.5, base - h * 0.7, x - w * 0.25, base - h, x + w * 0.05, base - h);
  ctx.bezierCurveTo(x + w * 0.35, base - h, x + w * 0.5, base - h * 0.6, x + w / 2, base);
  ctx.fill();
}

/** Brightly painted little houses stacked up a hillside */
function hillHouses(ctx: Ctx, w: number, base: number) {
  const x0 = w * 0.55;
  const top = 72;
  ctx.fillStyle = '#4f7d45';
  ctx.beginPath();
  ctx.moveTo(x0, base);
  ctx.lineTo(w + 20, base - top);
  ctx.lineTo(w + 20, base);
  ctx.fill();
  const colors = ['#f4a261', '#e76f51', '#2a9d8f', '#e9c46a', '#8ecae6', '#f7d1e3', '#ffffff', '#c77dff'];
  let n = 0;
  for (let row = 0; row < 7; row++) {
    const y = base - 6 - row * 9;
    const from = x0 + ((base - y) / top) * (w - x0) + 6;
    for (let x = from; x < w + 10; x += 9) {
      ctx.fillStyle = colors[(n++ * 5 + row) % colors.length];
      ctx.fillRect(x, y - 7, 8, 7);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x + 2, y - 5, 2, 2);
    }
  }
}

function sheep(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.ellipse(x, y, 4, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#343a40';
  ctx.fillRect(x + 3, y - 2, 2.2, 2.2);
}

/** A burst of fireworks */
function firework(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    ctx.fillRect(x + Math.cos(a) * r * 1.15 - 1, y + Math.sin(a) * r * 1.15 - 1, 2, 2);
  }
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A flat-topped rock */
function mesa(ctx: Ctx, x: number, base: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x - w * 0.32, base - h);
  ctx.lineTo(x + w * 0.3, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(x - w * 0.3, base - h * 0.55, w * 0.6, 2);
}

function iceSpike(ctx: Ctx, x: number, base: number, w: number, h: number) {
  ctx.fillStyle = '#e7f5ff';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x + w * 0.1, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.fill();
  ctx.fillStyle = 'rgba(116,169,207,0.6)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.1, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.lineTo(x + w * 0.15, base);
  ctx.fill();
}

/** Solar panels on a long arm */
function solarArray(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#1e3a6e';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#5b7fb8';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 1; i < 6; i++) {
    ctx.moveTo(x + (w * i) / 6, y);
    ctx.lineTo(x + (w * i) / 6, y + h);
  }
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.strokeStyle = '#adb5bd';
  ctx.strokeRect(x, y, w, h);
}

function skyBalloon(ctx: Ctx, x: number, y: number, r: number, colors: string[]) {
  for (let i = 0; i < colors.length; i++) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1 - i / colors.length), r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(80,50,30,0.7)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y + r);
  ctx.lineTo(x - r * 0.2, y + r * 1.7);
  ctx.moveTo(x + r * 0.5, y + r);
  ctx.lineTo(x + r * 0.2, y + r * 1.7);
  ctx.stroke();
  ctx.fillStyle = '#7a5634';
  ctx.fillRect(x - r * 0.22, y + r * 1.7, r * 0.44, r * 0.35);
}

// --- The cities ---

export const THEMES: Theme[] = [
  {
    id: 'istanbul',
    name: 'Istanbul',
    icon: '🕌',
    sky: ['#5b3f8c', '#f2876b', '#ffd59a'],
    sun: { x: 0.72, y: 0.62, r: 26, color: '#fff1c1' },
    haze: '#f5b58f',
    skyline(ctx, w, base, shift) {
      water(ctx, w, base, '#6f7fb3', 10);
      ctx.fillStyle = '#7a5a8e';
      hills(ctx, w, base - 10, '#8a6a9a', 26, 3, 1);
      ctx.fillStyle = '#5e4276';
      mosque(ctx, w * 0.22 + shift, base - 14, 1);
      mosque(ctx, w * 0.62 + shift, base - 18, 0.8);
      // A round stone tower with a pointed cap
      const tx = w * 0.85 + shift;
      ctx.fillRect(tx - 8, base - 70, 16, 58);
      ctx.beginPath();
      ctx.moveTo(tx - 10, base - 70);
      ctx.lineTo(tx, base - 92);
      ctx.lineTo(tx + 10, base - 70);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      gull(ctx, w * 0.4, base - 120, 1.2);
      gull(ctx, w * 0.47, base - 108, 0.9);
      gull(ctx, w * 0.12, base - 96, 0.8);
    },
    ground: '#b9a58f',
    curb: '#8e7b68',
    road: ['#7d726a', '#736860'],
    lane: 'rgba(255,255,255,0.35)',
    houses: { walls: ['#e6a57e', '#f0d48a', '#9cc5a1', '#d98c8c', '#a9b8e0', '#efe3c8'], window: '#3d3550', trim: '#ffffff', roof: '#9a4a3a', roofStyle: 'hip', extra: 'bay', height: [3.6, 6.5] },
    tree: 'round',
    lamp: '#2f2a35',
    vehicle: { body: '#c8312b', stripe: '#f3e3c3', roof: '#8e1f1a', window: '#2b2f45' },
    stall: { awning: ['#c8312b', '#ffffff'], body: '#8e5a3a', goods: ['#d79a4a', '#c0702c'] },
    low: { kind: 'cart', colors: ['#c8312b', '#f6e7c6', '#d79a4a'] },
    high: { kind: 'bunting', colors: ['#e63946', '#ffffff', '#e63946', '#ffffff'] },
    coin: 'simit',
  },
  {
    id: 'boston',
    name: 'Boston',
    icon: '🦞',
    sky: ['#3f6fc1', '#86b4e8', '#e7f1fb'],
    sun: { x: 0.2, y: 0.35, r: 20, color: '#fffbe6' },
    haze: '#c9dcf0',
    skyline(ctx, w, base, shift) {
      water(ctx, w, base, '#4f78a8', 8);
      ctx.fillStyle = '#6f87a8';
      towers(ctx, w * 0.42 + shift, base - 8, [
        [22, 86],
        [16, 62],
        [26, 112],
        [18, 74],
        [14, 52],
      ]);
      ctx.fillStyle = '#7f97b5';
      towers(ctx, w * 0.08 + shift, base - 8, [
        [18, 48],
        [24, 66],
        [12, 40],
      ]);
      // A building with a golden dome
      const dx = w * 0.27 + shift;
      ctx.fillStyle = '#9a6b5a';
      ctx.fillRect(dx - 22, base - 34, 44, 26);
      ctx.fillStyle = '#e3b23c';
      dome(ctx, dx, base - 34, 13);
      ctx.fillRect(dx - 1, base - 56, 2, 9);
      // Autumn trees along the river
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = ['#d9622b', '#e9a23b', '#b8402a'][i % 3];
        ctx.beginPath();
        ctx.arc(((i * 61) % w) + shift * 0.5, base - 9, 7 + (i % 3) * 2, Math.PI, 0);
        ctx.fill();
      }
    },
    ground: '#b5715a',
    curb: '#8a5a48',
    road: ['#5d5f66', '#55575e'],
    lane: 'rgba(255,255,255,0.45)',
    houses: { walls: ['#9c3f2e', '#a8492f', '#8c3a2c', '#b5583d', '#7f3527'], window: '#1f2a3a', trim: '#f1ece4', roof: '#2f2f35', roofStyle: 'flat', extra: 'bay', height: [4.2, 7] },
    tree: 'autumn',
    lamp: '#1e2420',
    vehicle: { body: '#2f7d4f', stripe: '#f1ece4', roof: '#1f5a38', window: '#1f2a3a' },
    stall: { awning: ['#2f7d4f', '#f1ece4'], body: '#6b4a32', goods: ['#d9622b', '#e9c46a'] },
    low: { kind: 'crates', colors: ['#c4512f', '#e5c07b', '#5d3b2a'] },
    high: { kind: 'flags', colors: ['#1d3557', '#e63946', '#f1faee'] },
    coin: 'leaf',
  },
  {
    id: 'munich',
    name: 'Munich',
    icon: '🥨',
    sky: ['#2f6fd0', '#7fb4ef', '#dcecff'],
    sun: { x: 0.78, y: 0.3, r: 22, color: '#fffbe0' },
    haze: '#cfe2f7',
    skyline(ctx, w, base, shift) {
      // Snowy mountains far away
      ctx.fillStyle = '#a9bcd6';
      ctx.beginPath();
      ctx.moveTo(0, base);
      const peaks = [0, 0.12, 0.2, 0.33, 0.45, 0.58, 0.7, 0.82, 0.93, 1];
      peaks.forEach((p, i) => ctx.lineTo(p * w, base - (i % 2 ? 58 : 26) - (i % 3) * 8));
      ctx.lineTo(w, base);
      ctx.fill();
      ctx.fillStyle = '#f4f8ff';
      peaks.forEach((p, i) => {
        if (!(i % 2)) return;
        const h = 58 + (i % 3) * 8;
        ctx.beginPath();
        ctx.moveTo(p * w - 12, base - h + 14);
        ctx.lineTo(p * w, base - h);
        ctx.lineTo(p * w + 12, base - h + 14);
        ctx.fill();
      });
      ctx.fillStyle = '#7c6a5c';
      onionTower(ctx, w * 0.36 + shift, base, 64);
      onionTower(ctx, w * 0.36 + 24 + shift, base, 64);
      ctx.fillRect(w * 0.36 - 4 + shift, base - 40, 32, 40);
      ctx.fillStyle = '#8b7b6c';
      spire(ctx, w * 0.62 + shift, base, 16, 70);
      // A thin tower with a round top
      ctx.fillStyle = '#9aa6b5';
      const tx = w * 0.85 + shift;
      ctx.fillRect(tx - 2, base - 98, 4, 98);
      ctx.beginPath();
      ctx.ellipse(tx, base - 82, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [cx, cy] of [
        [0.15, 0.5],
        [0.55, 0.35],
      ]) {
        ctx.beginPath();
        ctx.ellipse(w * cx, base * cy, 30, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(w * cx + 20, base * cy - 6, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    ground: '#bdb6aa',
    curb: '#918a7e',
    road: ['#8a8a8a', '#828282'],
    lane: 'rgba(255,255,255,0.5)',
    houses: { walls: ['#f3e1b6', '#e9c7c2', '#cfe1c4', '#f6f0e2', '#e7d3a8', '#c9d8ea'], window: '#304050', trim: '#ffffff', roof: '#b4553d', roofStyle: 'step', extra: 'shutters', height: [4, 7] },
    tree: 'round',
    lamp: '#2c3440',
    vehicle: { body: '#2f6fb8', stripe: '#ffffff', roof: '#1f4f88', window: '#1e2a38' },
    stall: { awning: ['#2f6fb8', '#ffffff'], body: '#7a5634', goods: ['#b86f2a', '#e8c27a'] },
    low: { kind: 'bench', colors: ['#a8794a', '#7a5634'] },
    high: { kind: 'diamonds', colors: ['#2f6fb8', '#ffffff'] },
    coin: 'pretzel',
  },
  {
    id: 'tubingen',
    name: 'Tübingen',
    icon: '🏰',
    sky: ['#6aa7d8', '#a9d1ef', '#f6ead0'],
    sun: { x: 0.25, y: 0.55, r: 22, color: '#fff4d6' },
    haze: '#dfe6d6',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#7fa36c', 46, 2.2, 0.4);
      hills(ctx, w, base, '#6a9058', 26, 3.5, 2);
      water(ctx, w, base, '#5f8fa8', 7);
      // A castle on the hill
      const cx = w * 0.7 + shift;
      ctx.fillStyle = '#d8cbb4';
      ctx.fillRect(cx - 34, base - 66, 68, 22);
      ctx.fillRect(cx - 40, base - 80, 12, 36);
      ctx.fillRect(cx + 28, base - 80, 12, 36);
      ctx.fillStyle = '#a24c3a';
      ctx.fillRect(cx - 34, base - 72, 68, 6);
      // A church tower with a clock and a pointed roof
      const tx = w * 0.3 + shift;
      ctx.fillStyle = '#cdbfa6';
      ctx.fillRect(tx - 7, base - 72, 14, 64);
      ctx.fillStyle = '#5a6a7a';
      ctx.beginPath();
      ctx.moveTo(tx - 8, base - 72);
      ctx.lineTo(tx, base - 98);
      ctx.lineTo(tx + 8, base - 72);
      ctx.fill();
      ctx.fillStyle = '#f3e7c8';
      ctx.beginPath();
      ctx.arc(tx, base - 58, 4, 0, Math.PI * 2);
      ctx.fill();
      // Rooftops by the river
      for (let i = 0; i < 10; i++) {
        const x = ((i * 53) % w) + shift * 0.6;
        ctx.fillStyle = ['#b65a40', '#9c4a36', '#c46a4c'][i % 3];
        ctx.beginPath();
        ctx.moveTo(x - 12, base - 8);
        ctx.lineTo(x, base - 24 - (i % 2) * 6);
        ctx.lineTo(x + 12, base - 8);
        ctx.fill();
      }
    },
    ground: '#a99c8a',
    curb: '#7d7265',
    road: ['#8a7f72', '#80766a'],
    lane: 'rgba(255,255,255,0.3)',
    houses: { walls: ['#f4ecdc', '#f2e2c4', '#efd7cf', '#e8ecd8', '#f6f1e6'], window: '#3a4048', trim: '#4a3426', roof: '#a94a34', roofStyle: 'gable', extra: 'timber', height: [4.5, 7.5] },
    tree: 'round',
    lamp: '#2a2620',
    vehicle: { body: '#e9b632', stripe: '#3a3a3a', roof: '#c5961e', window: '#26303a' },
    stall: { awning: ['#3f7d4a', '#f4ecdc'], body: '#6b4a2e', goods: ['#d64545', '#e8b04a', '#7cae4a'] },
    low: { kind: 'bikes', colors: ['#2f6f9a', '#c43c3c', '#222222'] },
    high: { kind: 'garland', colors: ['#3f7d4a', '#e8b04a', '#d64545'] },
    coin: 'book',
  },
  {
    id: 'italy',
    name: 'Italy',
    icon: '🍕',
    sky: ['#4a86c8', '#f3c27a', '#fde6b4'],
    sun: { x: 0.8, y: 0.6, r: 28, color: '#fff3c4' },
    haze: '#f4d6a6',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#b9a86a', 40, 2.6, 0.2);
      hills(ctx, w, base, '#9aa060', 22, 4, 1.6);
      ctx.fillStyle = '#56663a';
      for (let i = 0; i < 9; i++) cypressShape(ctx, ((i * 71 + 20) % w) + shift * 0.4, base - 6, 22 + (i % 3) * 6);
      // A hill town with towers and a dome
      const hx = w * 0.4 + shift;
      ctx.fillStyle = '#c9925e';
      towers(ctx, hx - 40, base - 20, [
        [16, 18],
        [10, 46],
        [20, 22],
        [10, 58],
        [22, 26],
        [10, 40],
        [18, 16],
      ]);
      ctx.fillStyle = '#b86d45';
      dome(ctx, hx + 60, base - 38, 14);
      ctx.fillRect(hx + 46, base - 38, 28, 18);
      // A tower leaning a little
      ctx.save();
      ctx.translate(w * 0.84 + shift, base - 6);
      ctx.rotate(0.09);
      ctx.fillStyle = '#efe6d2';
      ctx.fillRect(-7, -62, 14, 62);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let y = -60; y < 0; y += 10) ctx.fillRect(-7, y, 14, 2);
      ctx.restore();
    },
    ground: '#c9a27a',
    curb: '#a37f5c',
    road: ['#9a8670', '#8f7c67'],
    lane: 'rgba(255,255,255,0.3)',
    houses: { walls: ['#e3a35f', '#d98a5a', '#efc57d', '#c96f4e', '#f0d9a8'], window: '#2e2a26', trim: '#3f7d4a', roof: '#b4553d', roofStyle: 'hip', extra: 'shutters', height: [4, 6.5] },
    tree: 'cypress',
    lamp: '#2e2a26',
    vehicle: { body: '#6fa8dc', stripe: '#ffffff', roof: '#4a86c8', window: '#26303a' },
    stall: { awning: ['#3f7d4a', '#ffffff'], body: '#7a5634', goods: ['#f2d23c', '#e8902a'] },
    low: { kind: 'crates', colors: ['#c49a5a', '#f2d23c', '#7a5634'] },
    high: { kind: 'laundry', colors: ['#ffffff', '#e76f51', '#2a9d8f', '#e9c46a', '#8ecae6'] },
    coin: 'pizza',
  },
  {
    id: 'spain',
    name: 'Spain',
    icon: '🍊',
    sky: ['#1f78d1', '#6fb6f2', '#ffe6b0'],
    sun: { x: 0.18, y: 0.4, r: 30, color: '#fff6cc' },
    haze: '#f6dfb8',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#d2b07c', 30, 2, 0.8);
      // Whitewashed town
      for (let i = 0; i < 16; i++) {
        const x = ((i * 37) % w) + shift * 0.6;
        ctx.fillStyle = i % 4 ? '#f6f2ea' : '#e9d9bf';
        ctx.fillRect(x, base - 14 - (i % 3) * 5, 22, 14 + (i % 3) * 5);
        ctx.fillStyle = '#c76a3c';
        ctx.fillRect(x - 1, base - 16 - (i % 3) * 5, 24, 3);
      }
      // A tall bell tower
      const tx = w * 0.58 + shift;
      ctx.fillStyle = '#d9a66e';
      ctx.fillRect(tx - 10, base - 92, 20, 92);
      ctx.fillStyle = '#e8c08e';
      ctx.fillRect(tx - 7, base - 116, 14, 24);
      ctx.beginPath();
      ctx.moveTo(tx - 5, base - 116);
      ctx.lineTo(tx, base - 132);
      ctx.lineTo(tx + 5, base - 116);
      ctx.fill();
      ctx.fillStyle = '#8a5a32';
      for (let y = base - 86; y < base - 10; y += 16) ctx.fillRect(tx - 3, y, 6, 8);
      ctx.fillStyle = '#4f6b3a';
      for (let i = 0; i < 5; i++) palmShape(ctx, ((i * 113 + 40) % w) + shift * 0.4, base - 4, 34 + (i % 2) * 8);
    },
    ground: '#e3cfa8',
    curb: '#bfa57a',
    road: ['#c9b48c', '#bfaa82'],
    lane: 'rgba(255,255,255,0.4)',
    houses: { walls: ['#fbf8f2', '#f6f1e6', '#fffdf8', '#f2ead8'], window: '#2b4f8a', trim: '#e3b23c', roof: '#c76a3c', roofStyle: 'flat', extra: 'balcony', height: [3.6, 5.5] },
    tree: 'orange',
    lamp: '#2a2420',
    vehicle: { body: '#e9e2d0', stripe: '#c8312b', roof: '#c9bfa8', window: '#26303a' },
    stall: { awning: ['#e3b23c', '#c8312b'], body: '#7a4e2c', goods: ['#f08a24', '#f6b24a'] },
    low: { kind: 'planter', colors: ['#2b6cb0', '#ffffff', '#e63946', '#3f8f3f'] },
    high: { kind: 'lanterns', colors: ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f'] },
    coin: 'orange',
  },
  {
    id: 'barcelona',
    name: 'Barcelona',
    icon: '🌊',
    sky: ['#1d8fe0', '#6ec9f5', '#d8f3ff'],
    sun: { x: 0.85, y: 0.32, r: 24, color: '#fffbe0' },
    haze: '#c6e8f6',
    skyline(ctx, w, base, shift) {
      water(ctx, w, base, '#2a8fc9', 12);
      hills(ctx, w * 0.45, base - 12, '#6f9a6a', 40, 1, 2.2);
      // A cluster of tall spiky towers
      const cx = w * 0.55 + shift;
      ctx.fillStyle = '#b79c7a';
      ctx.fillRect(cx - 34, base - 46, 68, 34);
      for (const [dx, h] of [
        [-28, 96],
        [-14, 112],
        [0, 136],
        [14, 112],
        [28, 96],
      ])
        spire(ctx, cx + dx, base - 40, 12, h - 40);
      ctx.fillStyle = '#e3b23c';
      ctx.beginPath();
      ctx.arc(cx, base - 136 + 40 - 40, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // A round-topped glass tower
      const tx = w * 0.86 + shift;
      ctx.fillStyle = '#4f8fc0';
      ctx.beginPath();
      ctx.moveTo(tx - 12, base - 12);
      ctx.lineTo(tx - 12, base - 70);
      ctx.quadraticCurveTo(tx, base - 102, tx + 12, base - 70);
      ctx.lineTo(tx + 12, base - 12);
      ctx.fill();
      ctx.fillStyle = '#3f6f45';
      for (let i = 0; i < 6; i++) palmShape(ctx, ((i * 89 + 10) % w) + shift * 0.4, base - 10, 30 + (i % 2) * 8);
    },
    ground: '#d9c9b0',
    curb: '#b3a184',
    road: ['#9aa0a6', '#91979d'],
    lane: 'rgba(255,255,255,0.45)',
    houses: { walls: ['#f2d6b3', '#e9c9a0', '#f6e6cc', '#e2b98e', '#efd9c0'], window: '#24323f', trim: '#3a5a4a', roof: '#a86a4a', roofStyle: 'flat', extra: 'tiles', height: [5, 8] },
    tree: 'palm',
    lamp: '#2e3a3a',
    vehicle: { body: '#1f1f1f', stripe: '#f2c230', roof: '#f2c230', window: '#3a4a5a' },
    stall: { awning: ['#2a8fc9', '#f6e6cc'], body: '#3a5a4a', goods: ['#e76f51', '#f2c230', '#2a9d8f'] },
    low: { kind: 'mosaic', colors: ['#2a9d8f', '#e9c46a', '#e76f51', '#8ecae6', '#ffffff'] },
    high: { kind: 'bunting', colors: ['#f2c230', '#e63946', '#f2c230', '#e63946'] },
    coin: 'tile',
  },
  {
    id: 'paris',
    name: 'Paris',
    icon: '🥐',
    sky: ['#5f8fd0', '#a9c8ec', '#f7e3d3'],
    sun: { x: 0.2, y: 0.45, r: 22, color: '#fff5dd' },
    haze: '#e6dcd8',
    skyline(ctx, w, base, shift) {
      water(ctx, w, base, '#7f9fc0', 8);
      // Grey roofs and chimneys
      for (let i = 0; i < 14; i++) {
        const x = ((i * 41) % w) + shift * 0.5;
        ctx.fillStyle = i % 2 ? '#8a93a3' : '#7b8494';
        ctx.fillRect(x, base - 22 - (i % 3) * 4, 30, 14 + (i % 3) * 4);
        ctx.fillStyle = '#c9b48e';
        ctx.fillRect(x + 6, base - 27 - (i % 3) * 4, 3, 6);
      }
      ctx.fillStyle = '#9aa4b4';
      dome(ctx, w * 0.2 + shift, base - 26, 14);
      ctx.fillRect(w * 0.2 - 1 + shift, base - 50, 2, 10);
      latticeTower(ctx, w * 0.66 + shift, base - 8, 150, '#6b6f78');
    },
    ground: '#cbbfa8',
    curb: '#a59a86',
    road: ['#8d8f94', '#85878c'],
    lane: 'rgba(255,255,255,0.4)',
    houses: { walls: ['#efe3c8', '#e8d8b8', '#f2e8d4', '#e6dcc6'], window: '#3a4250', trim: '#5a5f68', roof: '#6b7380', roofStyle: 'mansard', extra: 'balcony', height: [5, 7.5] },
    tree: 'round',
    lamp: '#2f3a36',
    vehicle: { body: '#2f7d6b', stripe: '#f2efe6', roof: '#22594c', window: '#243039' },
    stall: { awning: ['#c8312b', '#ffffff'], body: '#5a3a2a', goods: ['#e9b872', '#c98a3a'] },
    low: { kind: 'bench', colors: ['#3f6f5a', '#2a4a3c'] },
    high: { kind: 'garland', colors: ['#e63946', '#f4a261', '#ffffff'] },
    coin: 'croissant',
  },
  {
    id: 'london',
    name: 'London',
    icon: '☂️',
    sky: ['#6f84a6', '#b5c2d4', '#e9ecf0'],
    sun: { x: 0.8, y: 0.4, r: 18, color: '#f8f6ee' },
    haze: '#d6dbe2',
    skyline(ctx, w, base, shift) {
      water(ctx, w, base, '#6a7f95', 10);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const [cx, cy] of [
        [0.3, 0.3],
        [0.7, 0.45],
        [0.1, 0.55],
      ]) {
        ctx.beginPath();
        ctx.ellipse(w * cx, base * cy, 34, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(w * cx + 18, base * cy - 7, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      wheel(ctx, w * 0.78 + shift, base - 58, 40, '#8a96a8');
      ctx.fillStyle = '#7c7466';
      ctx.fillRect(w * 0.2 + shift, base - 30, 90, 20);
      // A clock tower with a pointed top
      const tx = w * 0.42 + shift;
      ctx.fillRect(tx - 8, base - 96, 16, 86);
      ctx.beginPath();
      ctx.moveTo(tx - 9, base - 96);
      ctx.lineTo(tx, base - 122);
      ctx.lineTo(tx + 9, base - 96);
      ctx.fill();
      ctx.fillStyle = '#f3ead0';
      ctx.beginPath();
      ctx.arc(tx, base - 84, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8f98a6';
      dome(ctx, w * 0.06 + shift, base - 26, 16);
      ctx.fillRect(w * 0.06 - 18 + shift, base - 26, 36, 16);
    },
    ground: '#b9b2a6',
    curb: '#8f897e',
    road: ['#5f6166', '#57595e'],
    lane: 'rgba(255,255,255,0.5)',
    houses: { walls: ['#b38b5d', '#a5784f', '#c29a6b', '#9c7452'], window: '#2a2f3a', trim: '#f4f1ea', roof: '#4a4a52', roofStyle: 'flat', extra: 'bay', height: [4.5, 7] },
    tree: 'round',
    lamp: '#1f2a24',
    vehicle: { body: '#d62828', stripe: '#f4f1ea', roof: '#a61d1d', window: '#2a2f3a' },
    stall: { awning: ['#2b5d3a', '#f4f1ea'], body: '#2b5d3a', goods: ['#f4f1ea', '#e9c46a'] },
    low: { kind: 'barrier', colors: ['#d62828', '#ffffff', '#333333'] },
    high: { kind: 'bunting', colors: ['#d62828', '#ffffff', '#1d3557', '#ffffff'] },
    coin: 'teacup',
  },
  {
    id: 'amsterdam',
    name: 'Amsterdam',
    icon: '🌷',
    sky: ['#5e95d6', '#a8cdee', '#eef5fb'],
    sun: { x: 0.3, y: 0.35, r: 20, color: '#fffbe6' },
    haze: '#d7e6f2',
    skyline(ctx, w, base, shift) {
      water(ctx, w, base, '#4f7f9f', 12);
      // A row of narrow canal houses with gables
      for (let i = 0; i < 20; i++) {
        const x = i * 26 + shift * 0.6 - 10;
        const h = 30 + (i % 4) * 7;
        ctx.fillStyle = ['#6b3a2e', '#3f3a36', '#8a5a3c', '#5a6a5a'][i % 4];
        ctx.fillRect(x, base - 12 - h, 22, h);
        ctx.beginPath();
        ctx.moveTo(x, base - 12 - h);
        ctx.lineTo(x + 11, base - 24 - h);
        ctx.lineTo(x + 22, base - 12 - h);
        ctx.fill();
        ctx.fillStyle = '#f1ece4';
        for (let f = 0; f < 3; f++) ctx.fillRect(x + 5, base - 20 - f * 10, 4, 5), ctx.fillRect(x + 13, base - 20 - f * 10, 4, 5);
      }
      windmill(ctx, w * 0.84 + shift, base - 40, 40, '#4a3a30');
      ctx.fillStyle = '#5a5048';
      spire(ctx, w * 0.3 + shift, base - 40, 10, 50);
    },
    ground: '#b5a594',
    curb: '#8a7b6a',
    road: ['#8b6f5c', '#806654'],
    lane: 'rgba(255,255,255,0.35)',
    houses: { walls: ['#6b3a2e', '#3f3a36', '#8a5a3c', '#4a5a4a', '#7a4a3a'], window: '#e9e3d3', trim: '#ffffff', roof: '#2f2f33', roofStyle: 'step', extra: 'none', height: [5, 7.5] },
    tree: 'round',
    lamp: '#24282c',
    vehicle: { body: '#f2f2f2', stripe: '#2f6fb8', roof: '#d0d4da', window: '#26303a' },
    stall: { awning: ['#f77f00', '#ffffff'], body: '#6b4a2e', goods: ['#e63946', '#f2c230', '#d63384'] },
    low: { kind: 'bikes', colors: ['#222222', '#f77f00', '#555555'] },
    high: { kind: 'bunting', colors: ['#f77f00', '#ffffff', '#f77f00', '#ffffff'] },
    coin: 'tulip',
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    icon: '🗻',
    sky: ['#4f7fd0', '#a6c8f0', '#fbe7ee'],
    sun: { x: 0.15, y: 0.4, r: 22, color: '#fff3f0' },
    haze: '#eadde6',
    skyline(ctx, w, base, shift) {
      volcano(ctx, w * 0.3 + shift * 0.2, base, 260, 90);
      ctx.fillStyle = '#9aa6b8';
      towers(ctx, w * 0.45 + shift, base, [
        [20, 70],
        [14, 48],
        [24, 96],
        [16, 60],
        [22, 82],
        [12, 40],
      ]);
      ctx.fillStyle = '#aab4c4';
      towers(ctx, 0 + shift, base, [
        [18, 40],
        [22, 58],
        [14, 34],
      ]);
      latticeTower(ctx, w * 0.88 + shift, base, 120, '#e8590c');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.88 - 9 + shift, base - 60, 18, 4);
    },
    ground: '#c7c3c3',
    curb: '#9d9898',
    road: ['#6c6e74', '#64666c'],
    lane: 'rgba(255,255,255,0.55)',
    houses: { walls: ['#e8e8ec', '#d0d4da', '#c9cfd6', '#efe9e1', '#d9d2c8'], window: '#3a4a5a', trim: '#e63946', roof: '#55585e', roofStyle: 'flat', extra: 'signs', height: [5, 9] },
    tree: 'cherry',
    lamp: '#3a3f46',
    vehicle: { body: '#f5f5f5', stripe: '#2f9e44', roof: '#cfd4da', window: '#26303a' },
    stall: { awning: ['#c92a2a', '#ffffff'], body: '#5a3a2a', goods: ['#f4f1ea', '#e9c46a'] },
    low: { kind: 'cones', colors: ['#f76707', '#ffffff', '#333333'] },
    high: { kind: 'lanterns', colors: ['#e03131', '#ffffff', '#e03131', '#f2c230'] },
    coin: 'onigiri',
  },
  {
    id: 'newyork',
    name: 'New York',
    icon: '🗽',
    sky: ['#3a6fc4', '#8fb8ea', '#e8f0fa'],
    sun: { x: 0.85, y: 0.35, r: 20, color: '#fffbe6' },
    haze: '#cfdcea',
    skyline(ctx, w, base, shift) {
      water(ctx, w, base, '#4f6f8f', 8);
      ctx.fillStyle = '#7a8aa0';
      towers(ctx, w * 0.25 + shift, base - 8, [
        [16, 80],
        [22, 120],
        [14, 70],
        [26, 100],
        [18, 140],
        [20, 90],
        [14, 64],
        [24, 110],
      ]);
      // A stepped tower with a needle on top
      const tx = w * 0.56 + shift;
      ctx.fillStyle = '#6a7a90';
      ctx.fillRect(tx - 12, base - 130, 24, 122);
      ctx.fillRect(tx - 8, base - 150, 16, 20);
      ctx.fillRect(tx - 4, base - 162, 8, 12);
      ctx.fillRect(tx - 1, base - 186, 2, 24);
      // A suspension bridge on the left
      ctx.strokeStyle = '#5a6678';
      ctx.fillStyle = '#5a6678';
      ctx.lineWidth = 1.5;
      ctx.fillRect(0, base - 14, w * 0.22, 3);
      for (const bx of [w * 0.04, w * 0.16]) ctx.fillRect(bx - 3 + shift * 0.5, base - 52, 6, 40);
      ctx.beginPath();
      ctx.moveTo(-10, base - 14);
      ctx.quadraticCurveTo(w * 0.1 + shift * 0.5, base - 14, w * 0.16 + shift * 0.5, base - 50);
      ctx.moveTo(w * 0.04 + shift * 0.5, base - 50);
      ctx.quadraticCurveTo(w * 0.1 + shift * 0.5, base - 14, w * 0.16 + shift * 0.5, base - 50);
      ctx.stroke();
    },
    ground: '#b3aea6',
    curb: '#8a857c',
    road: ['#55575c', '#4e5055'],
    lane: 'rgba(255,215,0,0.6)',
    houses: { walls: ['#a85a3f', '#8c4a36', '#c9b89a', '#7a6a5c', '#b07a5a'], window: '#26303a', trim: '#2a2a2a', roof: '#3a3a3a', roofStyle: 'flat', extra: 'fire', height: [7, 12] },
    tree: 'round',
    lamp: '#2a2e33',
    vehicle: { body: '#f2c230', stripe: '#1a1a1a', roof: '#d9a91c', window: '#26303a' },
    stall: { awning: ['#1d6fb8', '#f2c230'], body: '#b0b6bd', goods: ['#c0702c', '#e63946'] },
    low: { kind: 'hydrant', colors: ['#d62828', '#9a1b1b', '#444444'] },
    high: { kind: 'flags', colors: ['#1d3557', '#e63946', '#f1faee'] },
    coin: 'apple',
  },
  {
    id: 'cappadocia',
    name: 'Cappadocia',
    icon: '🎈',
    sky: ['#f19a8e', '#fbcfae', '#fff1d6'],
    sun: { x: 0.25, y: 0.75, r: 26, color: '#fff3c8' },
    haze: '#f6dcc4',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#d9b88c', 34, 1.6, 0.3);
      for (let i = 0; i < 9; i++) chimney(ctx, ((i * 67 + 15) % w) + shift * 0.6, base, 30 + (i % 3) * 14);
      const balloons: [number, number, number, string[]][] = [
        [0.15, 0.35, 12, ['#e63946', '#f2c230']],
        [0.42, 0.2, 9, ['#4dabf7', '#ffffff']],
        [0.6, 0.45, 14, ['#40c057', '#f2c230']],
        [0.82, 0.25, 10, ['#d63384', '#ffd8a8']],
        [0.72, 0.6, 7, ['#f76707', '#ffffff']],
        [0.3, 0.55, 6, ['#7048e8', '#f2c230']],
      ];
      for (const [bx, by, r, cols] of balloons) skyBalloon(ctx, w * bx, base * by, r, cols);
    },
    ground: '#d9c3a0',
    curb: '#b39a76',
    road: ['#b9a07c', '#b09774'],
    lane: 'rgba(255,255,255,0.35)',
    houses: { walls: ['#e3c9a3', '#d8b98f', '#ead6b6', '#dcc19a'], window: '#5a4030', trim: '#b08a5e', roof: '#a5825a', roofStyle: 'flat', extra: 'none', height: [3.4, 5.2] },
    tree: 'cypress',
    lamp: '#3a2e24',
    vehicle: { body: '#f6f1e6', stripe: '#c8312b', roof: '#d8d0bf', window: '#26303a' },
    stall: { awning: ['#c8312b', '#f6e7c6'], body: '#7a4e2c', goods: ['#b5652a', '#3f7d9a', '#e9c46a'] },
    low: { kind: 'pottery', colors: ['#b5652a', '#9a5220', '#3f7d9a', '#f6e7c6'] },
    high: { kind: 'flags', colors: ['#a4161a', '#e9c46a', '#1d3557'] },
    coin: 'balloon',
  },
  {
    id: 'brazil',
    name: 'Brazil',
    icon: '🦜',
    sky: ['#3a9be0', '#8fd3f4', '#e6f7ff'],
    sun: { x: 0.82, y: 0.35, r: 24, color: '#fff6cf' },
    haze: '#cfeaf5',
    skyline(ctx, w, base, shift) {
      water(ctx, w, base, '#2b8cbe', 12);
      seaPeak(ctx, w * 0.12 + shift * 0.3, base - 6, 80, 70, '#5f7f5a');
      seaPeak(ctx, w * 0.32 + shift * 0.3, base - 6, 90, 128, '#4f6e4c');
      ctx.fillStyle = 'rgba(120,120,110,0.45)';
      ctx.fillRect(w * 0.29 + shift * 0.3, base - 120, 14, 60);
      // A cable car between the peaks
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w * 0.12 + shift * 0.3, base - 74);
      ctx.lineTo(w * 0.33 + shift * 0.3, base - 132);
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.fillRect(w * 0.22 + shift * 0.3 - 4, base - 104, 8, 7);
      hillHouses(ctx, w, base);
      for (const px of [0.48, 0.52]) {
        ctx.fillStyle = '#3d6b45';
        ctx.fillRect(w * px + shift * 0.6, base - 34, 2, 30);
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(w * px + shift * 0.6 + Math.cos(i * 1.3) * 8, base - 34 + Math.sin(i * 1.3) * 2, 9, 2.5, i * 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    ground: '#e8d5a8',
    curb: '#c9b48a',
    road: ['#5a5d63', '#54575d'],
    lane: 'rgba(255,255,255,0.6)',
    houses: { walls: ['#f4a261', '#2a9d8f', '#e9c46a', '#e76f51', '#8ecae6', '#f7d1e3'], window: '#2b3a42', trim: '#ffffff', roof: '#c8553d', roofStyle: 'flat', extra: 'shutters', height: [3.5, 6.5] },
    tree: 'palm',
    lamp: '#2f3b45',
    vehicle: { body: '#f2c230', stripe: '#2f6b3a', roof: '#d9a91c', window: '#26303a' },
    stall: { awning: ['#2f9e44', '#ffd43b'], body: '#8a5a3b', goods: ['#f08c00', '#e03131', '#fcc419'] },
    low: { kind: 'planter', colors: ['#c8553d', '#2f9e44', '#8a5a3b'] },
    high: { kind: 'bunting', colors: ['#2f9e44', '#ffd43b', '#1c7ed6', '#ffffff'] },
    coin: 'mango',
  },
  {
    id: 'england',
    name: 'England',
    icon: '🐑',
    sky: ['#7fa7d6', '#b9d1ea', '#e8eef5'],
    sun: { x: 0.3, y: 0.5, r: 20, color: '#fffbe6' },
    haze: '#dbe4ec',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#8db876', 48, 1.3, 0.6);
      ctx.strokeStyle = 'rgba(90,80,60,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        ctx.moveTo(i * 110 - 20, base - 18 - (i % 2) * 10);
        ctx.lineTo(i * 110 + 70, base - 26 + (i % 2) * 6);
      }
      ctx.stroke();
      for (let i = 0; i < 9; i++) sheep(ctx, ((i * 53 + 20) % w) + shift * 0.3, base - 12 - ((i * 7) % 20));
      hills(ctx, w, base, '#6a9c58', 22, 2.4, 0.2);
      // The village church with its spire
      const cx = w * 0.62 + shift * 0.6;
      ctx.fillStyle = '#b9a77e';
      ctx.fillRect(cx - 22, base - 26, 30, 26);
      ctx.fillRect(cx + 8, base - 40, 12, 40);
      ctx.fillStyle = '#7a7466';
      spire(ctx, cx + 14, base - 40, 12, 34);
      ctx.beginPath();
      ctx.moveTo(cx - 24, base - 26);
      ctx.lineTo(cx - 7, base - 36);
      ctx.lineTo(cx + 10, base - 26);
      ctx.fill();
    },
    ground: '#a8a89a',
    curb: '#7e7e72',
    road: ['#5b5d61', '#55575b'],
    lane: 'rgba(255,255,255,0.55)',
    houses: { walls: ['#d8c08a', '#cdb37a', '#e3d2a6', '#bfa577'], window: '#2f3a44', trim: '#f2efe6', roof: '#5a5f66', roofStyle: 'gable', extra: 'bay', height: [3.8, 5.6] },
    tree: 'round',
    lamp: '#1f2a24',
    vehicle: { body: '#2b6e44', stripe: '#f2efe6', roof: '#24603a', window: '#26303a' },
    stall: { awning: ['#2b6e44', '#f2efe6'], body: '#7a5a3a', goods: ['#d6336c', '#f8f9fa', '#e9c46a'] },
    low: { kind: 'bench', colors: ['#2b6e44', '#5a3a28', '#333333'] },
    high: { kind: 'bunting', colors: ['#c92a2a', '#ffffff', '#1c3f94'] },
    coin: 'strawberry',
  },
  {
    id: 'japan',
    name: 'Japan',
    icon: '⛩️',
    sky: ['#8ec5e8', '#cfe6f2', '#f7efe2'],
    sun: { x: 0.75, y: 0.45, r: 22, color: '#fff4dc' },
    haze: '#efe4d6',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#8aa67c', 50, 1.4, 1.1);
      hills(ctx, w, base, '#6b8c60', 28, 2.6, 0.4);
      pagoda(ctx, w * 0.3 + shift * 0.6, base, 1.25, '#8c2f2f', '#34363d');
      torii(ctx, w * 0.66 + shift * 0.6, base, 1.2, '#d9381e');
    },
    ground: '#c9bfae',
    curb: '#9e9384',
    road: ['#8f8574', '#887e6e'],
    lane: 'rgba(255,255,255,0.3)',
    houses: { walls: ['#6b4a32', '#7a5638', '#5e412c', '#d9ccb4'], window: '#e8dcc4', trim: '#3b2a1e', roof: '#3d4048', roofStyle: 'pagoda', extra: 'eaves', height: [3.2, 5] },
    tree: 'autumn',
    lamp: '#3b2a1e',
    vehicle: { body: '#2f4a3a', stripe: '#c92a2a', roof: '#263b2f', window: '#26303a' },
    stall: { awning: ['#c92a2a', '#f8f1e4'], body: '#6b4a32', goods: ['#f6c6d0', '#9ccc65', '#f8f1e4'] },
    low: { kind: 'pottery', colors: ['#5c4033', '#8c6a4f', '#2f4a3a', '#e8dcc4'] },
    high: { kind: 'lanterns', colors: ['#e8dcc4', '#c92a2a', '#e8dcc4', '#f2c230'] },
    coin: 'dango',
  },
  {
    id: 'china',
    name: 'China',
    icon: '🐼',
    sky: ['#9fc3d9', '#d4e4ea', '#f2efe4'],
    sun: { x: 0.22, y: 0.45, r: 22, color: '#fff6dc' },
    haze: '#e6e4d8',
    skyline(ctx, w, base, shift) {
      for (let i = 0; i < 7; i++) karst(ctx, ((i * 79 + 10) % (w + 40)) - 20 + shift * 0.2, base, 60, 70 + (i % 3) * 30, '#93ab9c');
      for (let i = 0; i < 6; i++) karst(ctx, ((i * 97 + 50) % (w + 40)) - 20 + shift * 0.35, base, 50, 46 + (i % 2) * 22, '#6f8f7d');
      hills(ctx, w, base, '#5f7d63', 34, 1.8, 0.9);
      greatWall(ctx, w, base, '#b3a587');
      pagoda(ctx, w * 0.8 + shift * 0.6, base, 1.1, '#a8322d', '#2f3a3f');
    },
    ground: '#b8ab96',
    curb: '#8f826e',
    road: ['#6b6660', '#65605a'],
    lane: 'rgba(255,215,0,0.45)',
    houses: { walls: ['#a8322d', '#8f2a26', '#d8c6a2', '#b33a30'], window: '#3a2a20', trim: '#e9b949', roof: '#2f3a3f', roofStyle: 'pagoda', extra: 'eaves', height: [3.2, 5.6] },
    tree: 'round',
    lamp: '#3a2a20',
    vehicle: { body: '#c92a2a', stripe: '#e9b949', roof: '#a51e1e', window: '#26303a' },
    stall: { awning: ['#c92a2a', '#e9b949'], body: '#6b3a24', goods: ['#f8f1e4', '#e9b949', '#c92a2a'] },
    low: { kind: 'crates', colors: ['#8c5a3a', '#6b4428', '#c92a2a'] },
    high: { kind: 'lanterns', colors: ['#c92a2a', '#e9b949', '#c92a2a', '#c92a2a'] },
    coin: 'dumpling',
  },
  {
    id: 'newyear',
    name: 'Chinese New Year',
    icon: '🧧',
    sky: ['#2b1d4f', '#a33b5c', '#f39c6b'],
    sun: { x: 0.85, y: 0.82, r: 18, color: '#ffd8a8' },
    haze: '#d9846a',
    skyline(ctx, w, base, shift) {
      ctx.fillStyle = '#5a3350';
      towers(ctx, -10 + shift * 0.4, base, [
        [22, 50],
        [18, 74],
        [26, 40],
        [14, 92],
        [24, 58],
      ]);
      towers(ctx, w * 0.62 + shift * 0.4, base, [
        [20, 66],
        [26, 44],
        [16, 84],
        [28, 52],
        [22, 70],
      ]);
      pagoda(ctx, w * 0.45 + shift * 0.6, base, 1.3, '#7a2234', '#3a1f2e');
    },
    skyExtra(ctx, w, horizon) {
      firework(ctx, w * 0.18, horizon * 0.3, 26, '#ffd43b');
      firework(ctx, w * 0.42, horizon * 0.16, 20, '#ff6b6b');
      firework(ctx, w * 0.7, horizon * 0.28, 30, '#ffa8a8');
      firework(ctx, w * 0.88, horizon * 0.12, 16, '#8ce99a');
    },
    ground: '#9c8a7a',
    curb: '#7a685a',
    road: ['#5a4a48', '#544442'],
    lane: 'rgba(255,215,0,0.6)',
    houses: { walls: ['#b32020', '#a01c1c', '#c62828', '#e0c080'], window: '#3a1a14', trim: '#f2c230', roof: '#2a2228', roofStyle: 'pagoda', extra: 'lanterns', height: [3.4, 6] },
    tree: 'cherry',
    lamp: '#3a1a14',
    vehicle: { body: '#f2c230', stripe: '#c92a2a', roof: '#d9a91c', window: '#26303a' },
    stall: { awning: ['#c92a2a', '#f2c230'], body: '#7a2a1a', goods: ['#f2c230', '#ff922b', '#c92a2a'] },
    low: { kind: 'pottery', colors: ['#c92a2a', '#f2c230', '#a01c1c', '#ffe066'] },
    high: { kind: 'lanterns', colors: ['#e03131', '#e03131', '#f2c230', '#e03131'] },
    coin: 'envelope',
  },
  {
    id: 'castle',
    name: 'Castle Town',
    icon: '🏰',
    sky: ['#6f9fd8', '#b3cfea', '#efe9dc'],
    sun: { x: 0.18, y: 0.4, r: 22, color: '#fff7dc' },
    haze: '#e2dccd',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#7e9e64', 36, 1.5, 0.2);
      // The castle on its hill
      const cx = w * 0.56 + shift * 0.5;
      const top = base - 50;
      ctx.fillStyle = '#6f8f58';
      ctx.beginPath();
      ctx.moveTo(cx - 130, base);
      ctx.quadraticCurveTo(cx, top - 30, cx + 130, base);
      ctx.fill();
      ctx.fillStyle = '#a8a091';
      ctx.fillRect(cx - 62, top - 22, 124, 30);
      for (let x = cx - 62; x < cx + 62; x += 8) ctx.fillRect(x, top - 28, 5, 6);
      ctx.fillStyle = '#968e7f';
      ctx.fillRect(cx - 20, top - 62, 40, 50);
      for (let x = cx - 20; x < cx + 20; x += 8) ctx.fillRect(x, top - 68, 5, 6);
      for (const [tx, th] of [
        [-66, 58],
        [66, 58],
        [-34, 44],
        [34, 44],
      ]) {
        ctx.fillStyle = '#9d9585';
        ctx.fillRect(cx + tx - 8, top - th, 16, th + 8);
        ctx.fillStyle = '#8c3a2e';
        ctx.beginPath();
        ctx.moveTo(cx + tx - 11, top - th);
        ctx.lineTo(cx + tx, top - th - 22);
        ctx.lineTo(cx + tx + 11, top - th);
        ctx.fill();
        ctx.fillStyle = '#5a5246';
        ctx.fillRect(cx + tx - 2, top - th + 10, 4, 7);
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(cx + tx - 0.5, top - th - 34, 1, 13);
        ctx.fillStyle = tx < 0 ? '#c92a2a' : '#1c5fa8';
        ctx.fillRect(cx + tx + 0.5, top - th - 34, 9, 6);
      }
      ctx.fillStyle = '#5a5246';
      ctx.beginPath();
      ctx.arc(cx, top + 8, 8, Math.PI, 0);
      ctx.fillRect(cx - 8, top + 8, 16, 0);
      ctx.fill();
      ctx.fillRect(cx - 8, top + 8, 16, 0.5);
      hills(ctx, w, base, '#5f8148', 16, 2.8, 1.1);
    },
    ground: '#b5ab96',
    curb: '#8f856f',
    road: ['#8a8070', '#837969'],
    lane: 'rgba(255,255,255,0.25)',
    houses: { walls: ['#e8dcc0', '#d9cba8', '#b8b0a0', '#a39a88'], window: '#3a3028', trim: '#4a3322', roof: '#7a3e2c', roofStyle: 'gable', extra: 'timber', height: [3.6, 6] },
    tree: 'round',
    lamp: '#2e2a24',
    vehicle: { body: '#7a5230', stripe: '#c92a2a', roof: '#5e3e22', window: '#2e2418' },
    stall: { awning: ['#c92a2a', '#e9b949'], body: '#6b4a2c', goods: ['#e9b949', '#c0702c', '#9ccc65'] },
    low: { kind: 'crates', colors: ['#8a5a32', '#6b4428', '#3b2a1e'] },
    high: { kind: 'flags', colors: ['#c92a2a', '#e9b949', '#1c5fa8'] },
    coin: 'goldcoin',
  },
  {
    id: 'moonbase',
    name: 'Moon Base',
    icon: '🚀',
    space: true,
    night: true,
    sky: ['#03030c', '#0b0b24', '#1c1840'],
    sun: { x: 0.74, y: 0.32, r: 34, color: '#3f8fd9' },
    haze: '#2a2848',
    skyline(ctx, w, base, shift) {
      // Grey moon hills dotted with craters, glass domes, antennas and a rocket
      hills(ctx, w, base, '#4c4e5a', 40, 1.3, 0.8);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(((i * 83 + 30) % w) + shift * 0.3, base - 10 - (i % 3) * 7, 9, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      hills(ctx, w, base, '#6b6e7a', 20, 2.2, 0.1);
      glassDome(ctx, w * 0.2 + shift * 0.6, base, 26);
      glassDome(ctx, w * 0.33 + shift * 0.6, base, 14);
      glassDome(ctx, w * 0.62 + shift * 0.6, base, 20);
      rocket(ctx, w * 0.82 + shift * 0.6, base, 70);
      ctx.fillStyle = '#8a8f9c';
      for (const ax of [0.45, 0.52]) {
        const x = w * ax + shift * 0.6;
        ctx.fillRect(x - 1, base - 44, 2, 44);
        ctx.beginPath();
        ctx.ellipse(x, base - 44, 8, 3, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(x - 1.5, base - 52, 3, 3);
        ctx.fillStyle = '#8a8f9c';
      }
    },
    ground: '#7c7e88',
    curb: '#5c5e68',
    road: ['#3b3d47', '#363842'],
    lane: 'rgba(120,230,255,0.7)',
    houses: { walls: ['#d5d9e0', '#c3c8d2', '#b2b8c4', '#e3e6eb'], window: '#1b2433', trim: '#7d8494', roof: '#8a909c', roofStyle: 'flat', extra: 'none', height: [2.4, 3.8] },
    tree: 'crystal',
    lamp: '#5c6370',
    vehicle: { body: '#e9ecef', stripe: '#e8590c', roof: '#adb5bd', window: '#8ff3ff' },
    stall: { awning: ['#7048e8', '#8ff3ff'], body: '#adb5bd', goods: ['#8ff3ff', '#b197fc', '#ffd43b'] },
    low: { kind: 'crates', colors: ['#dee2e6', '#adb5bd', '#e8590c'] },
    high: { kind: 'lanterns', colors: ['#8ff3ff', '#b197fc', '#69db7c'] },
    coin: 'star',
    spaceSky: 'moon',
  },
  {
    id: 'mars',
    name: 'Mars',
    icon: '🔴',
    space: true,
    night: true,
    spaceSky: 'mars',
    sky: ['#2a1a1e', '#7a3f2c', '#d9905a'],
    sun: { x: 0.3, y: 0.62, r: 9, color: '#e8f0ff' },
    haze: '#c47a4a',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#9c4228', 40, 1.5, 0.3);
      mesa(ctx, w * 0.15 + shift * 0.3, base, 90, 46, '#83361f');
      mesa(ctx, w * 0.78 + shift * 0.3, base, 70, 34, '#8f3c22');
      hills(ctx, w, base, '#bf5d38', 18, 2.6, 1.2);
      glassDome(ctx, w * 0.38 + shift * 0.6, base, 22);
      glassDome(ctx, w * 0.5 + shift * 0.6, base, 13);
      ctx.fillStyle = '#c3c8d2';
      ctx.fillRect(w * 0.6 + shift * 0.6, base - 40, 2, 40);
      solarArray(ctx, w * 0.63 + shift * 0.6, base - 16, 28, 10);
    },
    ground: '#b35c3a',
    curb: '#8a4228',
    road: ['#5a3226', '#532e22'],
    lane: 'rgba(255,190,120,0.7)',
    houses: { walls: ['#e9ecef', '#d0d4da', '#c8b8a8', '#dee2e6'], window: '#1b2433', trim: '#868e96', roof: '#adb5bd', roofStyle: 'flat', extra: 'none', height: [2.4, 3.8] },
    tree: 'crystal',
    crystal: ['#ff8787', '#ffa94d', '#e8590c'],
    lamp: '#5c6370',
    vehicle: { body: '#f8f9fa', stripe: '#1c7ed6', roof: '#ced4da', window: '#8ff3ff' },
    stall: { awning: ['#e8590c', '#f8f9fa'], body: '#adb5bd', goods: ['#69db7c', '#ff8787', '#ffd43b'] },
    low: { kind: 'crates', colors: ['#f8f9fa', '#ced4da', '#1c7ed6'] },
    high: { kind: 'lanterns', colors: ['#ffa94d', '#8ff3ff', '#ff8787'] },
    coin: 'gem',
  },
  {
    id: 'icemoon',
    name: 'Ice Moon',
    icon: '❄️',
    space: true,
    night: true,
    spaceSky: 'ice',
    sky: ['#02030c', '#0a1430', '#1c3050'],
    sun: { x: 0.66, y: 0.5, r: 84, color: '#e0b070' },
    haze: '#4a6a8a',
    skyline(ctx, w, base, shift) {
      hills(ctx, w, base, '#9fc0d8', 30, 1.2, 0.5);
      for (let i = 0; i < 8; i++) iceSpike(ctx, ((i * 71 + 25) % w) + shift * 0.4, base, 14 + (i % 3) * 6, 26 + (i % 4) * 14);
      hills(ctx, w, base, '#c5dcef', 14, 2.4, 0.1);
      ctx.strokeStyle = 'rgba(70,120,170,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, base - 4);
      ctx.lineTo(w * 0.3, base - 8);
      ctx.lineTo(w * 0.45, base - 3);
      ctx.moveTo(w * 0.6, base - 6);
      ctx.lineTo(w, base - 9);
      ctx.stroke();
      glassDome(ctx, w * 0.28 + shift * 0.6, base, 18);
    },
    ground: '#cfe3ef',
    curb: '#9dbad0',
    road: ['#5a7088', '#536a82'],
    lane: 'rgba(255,255,255,0.7)',
    houses: { walls: ['#e7f5ff', '#d0ebff', '#c5dcef', '#f1f8fd'], window: '#16324f', trim: '#74a9cf', roof: '#a5c8e4', roofStyle: 'flat', extra: 'none', height: [2.4, 3.8] },
    tree: 'crystal',
    crystal: ['#d0ebff', '#a5d8ff', '#e7f5ff'],
    lamp: '#5c7a94',
    vehicle: { body: '#f1f8fd', stripe: '#1971c2', roof: '#a5c8e4', window: '#8ff3ff' },
    stall: { awning: ['#1971c2', '#e7f5ff'], body: '#a5c8e4', goods: ['#8ff3ff', '#ffffff', '#b197fc'] },
    low: { kind: 'crates', colors: ['#e7f5ff', '#a5c8e4', '#1971c2'] },
    high: { kind: 'lanterns', colors: ['#8ff3ff', '#ffffff', '#b197fc'] },
    coin: 'snowflake',
  },
  {
    id: 'station',
    name: 'Space Station',
    icon: '🛰️',
    space: true,
    night: true,
    spaceSky: 'station',
    sky: ['#02020a', '#060818', '#0b1030'],
    sun: { x: 0.15, y: 0.2, r: 6, color: '#ffffff' },
    haze: '#1c2a4a',
    skyline(ctx, w, base, shift) {
      // Modules, a long truss and solar wings
      ctx.fillStyle = '#8a929e';
      ctx.fillRect(-10, base - 14, w + 20, 5);
      ctx.strokeStyle = '#6b7380';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -10; x < w + 10; x += 12) {
        ctx.moveTo(x, base - 14);
        ctx.lineTo(x + 6, base - 9);
      }
      ctx.stroke();
      for (const [x, y] of [
        [0.05, 54],
        [0.22, 62],
        [0.7, 58],
        [0.86, 50],
      ] as const) {
        ctx.fillStyle = '#c3c8d2';
        ctx.fillRect(w * x + shift * 0.5 + 18, base - y + 10, 2, y - 20);
        solarArray(ctx, w * x + shift * 0.5, base - y, 40, 14);
      }
      ctx.fillStyle = '#d5d9e0';
      ctx.beginPath();
      ctx.roundRect(w * 0.38 + shift * 0.6, base - 34, 90, 22, 10);
      ctx.fill();
      ctx.fillStyle = '#8ff3ff';
      for (let i = 0; i < 6; i++) ctx.fillRect(w * 0.38 + shift * 0.6 + 12 + i * 12, base - 26, 5, 5);
    },
    ground: '#6c7480',
    curb: '#4c5460',
    road: ['#2e3440', '#2a303b'],
    lane: 'rgba(120,230,255,0.8)',
    houses: { walls: ['#d0d6de', '#bcc4ce', '#e3e7ec', '#aab3bf'], window: '#0b1220', trim: '#5c6370', roof: '#7d8494', roofStyle: 'flat', extra: 'none', height: [2.4, 3.4] },
    tree: 'round',
    lamp: '#5c6370',
    vehicle: { body: '#e9ecef', stripe: '#7048e8', roof: '#adb5bd', window: '#8ff3ff' },
    stall: { awning: ['#7048e8', '#e9ecef'], body: '#868e96', goods: ['#8ff3ff', '#69db7c', '#ffd43b'] },
    low: { kind: 'barrier', colors: ['#ffd43b', '#212529', '#868e96'] },
    high: { kind: 'lanterns', colors: ['#8ff3ff', '#69db7c', '#b197fc'] },
    coin: 'gear',
  },
];

export const themeById = (id: string | undefined) => THEMES.find((t) => t.id === id) ?? THEMES[0];

/** Blends a #rrggbb colour towards another; `a` is how much of the second one */
export function mix(hex: string, to: string, a: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(hex);
  const y = p(to);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * a).toString(16).padStart(2, '0')).join('');
}

const NIGHT = '#0b1030';
/** A colour seen at night: darker and bluer */
export const dim = (hex: string, a = 0.55) => (/^#[0-9a-f]{6}$/i.test(hex) ? mix(hex, NIGHT, a) : hex);

/** The night version of a city: dark sky and moon, dim streets; windows, lamps and headlights light up when drawn */
export function nightOf(th: Theme): Theme {
  if (th.space) return th;
  return {
    ...th,
    id: th.id + '-night',
    night: true,
    sky: ['#050816', '#111a3d', dim(th.sky[2], 0.62)],
    sun: { ...th.sun, r: 15, color: '#f4f1de' },
    haze: dim(th.haze, 0.7),
    ground: dim(th.ground),
    curb: dim(th.curb),
    road: [dim(th.road[0], 0.5), dim(th.road[1], 0.5)],
    houses: { ...th.houses, walls: th.houses.walls.map((c) => dim(c)), roof: dim(th.houses.roof), trim: dim(th.houses.trim, 0.45), window: dim(th.houses.window, 0.35) },
    lamp: dim(th.lamp, 0.3),
    vehicle: { body: dim(th.vehicle.body, 0.45), stripe: dim(th.vehicle.stripe, 0.4), roof: dim(th.vehicle.roof, 0.45), window: '#ffd98a' },
    stall: { awning: [dim(th.stall.awning[0], 0.35), dim(th.stall.awning[1], 0.35)], body: dim(th.stall.body, 0.5), goods: th.stall.goods.map((c) => dim(c, 0.3)) },
    low: { ...th.low, colors: th.low.colors.map((c) => dim(c, 0.35)) },
    high: { ...th.high, colors: th.high.colors.map((c) => dim(c, 0.3)) },
  };
}

/** A city by id, in its day or night look */
export const themeFor = (id: string | undefined, night: boolean) => (night ? nightOf(themeById(id)) : themeById(id));
