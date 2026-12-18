/** The cities Şehir Koşusu can run through: colours, houses, skyline and street furniture. */

type Ctx = CanvasRenderingContext2D;

export type RoofStyle = 'flat' | 'gable' | 'step' | 'hip';
export type WallExtra = 'none' | 'timber' | 'shutters' | 'balcony' | 'bay' | 'tiles';
export type TreeKind = 'round' | 'cypress' | 'palm' | 'autumn' | 'orange';
export type LowKind = 'cart' | 'crates' | 'bench' | 'bikes' | 'planter' | 'mosaic';
export type HighKind = 'bunting' | 'diamonds' | 'laundry' | 'lanterns' | 'garland' | 'flags';
export type CoinKind = 'simit' | 'leaf' | 'pretzel' | 'book' | 'pizza' | 'orange' | 'tile';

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
];

export const themeById = (id: string | undefined) => THEMES.find((t) => t.id === id) ?? THEMES[0];
