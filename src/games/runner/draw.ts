/** Draws a Şehir Koşusu street in perspective, in the look of one city. */
import * as S from './sim';
import { dim, type CoinKind, type Theme } from './themes';
import { CHARACTERS, drawCharacter, type Character } from './characters';

type Ctx = CanvasRenderingContext2D;

export const W = 480;
export const H = 720;
const HORIZON = H * 0.34;
const FOCAL = 660;
const CAM_BACK = 5.5;
const CAM_Y = 3;
const FAR = 100;
const ROAD = 1.55;
const WALK = 2.3;
const SEG = 7;

interface Cam {
  x: number;
  y: number;
  z: number;
}

/** World point → screen point and scale (pixels per unit), or null when behind the camera */
function project(c: Cam, x: number, y: number, z: number) {
  const dz = z - c.z;
  if (dz < 0.3) return null;
  const k = FOCAL / dz;
  return { x: W / 2 + (x - c.x) * k, y: HORIZON + (c.y - y) * k, k, dz };
}
const P = (c: Cam, x: number, y: number, z: number) => project(c, x, y, Math.max(z, c.z + 0.35))!;

type Pt = { x: number; y: number };

/** Many shapes of one colour in a single fill */
function polys(ctx: Ctx, list: Pt[][], fill: string) {
  if (!list.length) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const pts of list) {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }
  ctx.fill();
}

function poly(ctx: Ctx, pts: { x: number; y: number }[], fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fill();
}

/** Lighten (amt > 0) or darken a #rrggbb colour */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Deterministic noise for a whole number */
const hash = (i: number, salt = 0) => {
  let h = (i * 374761393 + salt * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Fades far-away things in instead of popping them */
const fade = (dz: number) => Math.max(0, Math.min(1, (FAR - dz) / 22));

/**
 * A box from x0..x1, y0..y1, z0..z1: its visible side, top and front. Returns the front face's
 * screen origin (bottom middle) and scale for drawing details in world units, or null if the
 * front is behind the camera.
 */
function box(ctx: Ctx, c: Cam, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: string) {
  const near = Math.max(z0, c.z + 0.35);
  if (z1 <= near) return null;
  const f = [P(c, x0, y0, near), P(c, x1, y0, near), P(c, x1, y1, near), P(c, x0, y1, near)];
  const b = [P(c, x0, y0, z1), P(c, x1, y0, z1), P(c, x1, y1, z1), P(c, x0, y1, z1)];
  if (c.x < x0) poly(ctx, [f[0], f[3], b[3], b[0]], shade(col, -0.28));
  if (c.x > x1) poly(ctx, [f[1], f[2], b[2], b[1]], shade(col, -0.28));
  if (c.y > y1) poly(ctx, [f[3], f[2], b[2], b[3]], shade(col, 0.18));
  poly(ctx, f, col);
  if (near > z0) return null;
  const o = project(c, (x0 + x1) / 2, y0, z0)!;
  return o;
}

/** Draw details in world units on a camera-facing plane: (0,0) is the base centre, y goes up */
function local(ctx: Ctx, at: { x: number; y: number; k: number }, fn: () => void) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(at.k, -at.k);
  fn();
  ctx.restore();
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function circle(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// --- Sky and street ---

const SKY_PAD = 24;
const skyCache = new Map<string, HTMLCanvasElement>();

/** The sky and skyline only change with the city, so they are painted once and reused */
function sky(ctx: Ctx, th: Theme, c: Cam) {
  const shift = -c.x * 12;
  if (typeof document === 'undefined') return paintSky(ctx, th, shift);
  let img = skyCache.get(th.id);
  if (!img) {
    img = document.createElement('canvas');
    img.width = W + SKY_PAD * 2;
    img.height = Math.ceil(HORIZON) + 2;
    const g = img.getContext('2d');
    if (!g) return paintSky(ctx, th, shift);
    g.translate(SKY_PAD, 0);
    paintSky(g, th, 0);
    // Stretch the edge colours into the padding
    g.drawImage(img, SKY_PAD, 0, 1, img.height, -SKY_PAD, 0, SKY_PAD, img.height);
    g.drawImage(img, SKY_PAD + W - 1, 0, 1, img.height, W, 0, SKY_PAD, img.height);
    skyCache.set(th.id, img);
  }
  ctx.drawImage(img, -SKY_PAD + Math.max(-SKY_PAD, Math.min(SKY_PAD, shift)), 0);
}

function paintSky(ctx: Ctx, th: Theme, shift: number) {
  if (th.space) return paintSpaceSky(ctx, th, shift);
  if (th.night) return paintNightSky(ctx, th, shift);
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, th.sky[0]);
  g.addColorStop(0.65, th.sky[1]);
  g.addColorStop(1, th.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 1);
  const sun = ctx.createRadialGradient(th.sun.x * W, th.sun.y * HORIZON, 0, th.sun.x * W, th.sun.y * HORIZON, th.sun.r * 3);
  sun.addColorStop(0, th.sun.color);
  sun.addColorStop(0.33, th.sun.color);
  sun.addColorStop(0.36, 'rgba(255,255,255,0.25)');
  sun.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, HORIZON);
  th.skyline(ctx, W, HORIZON + 1, shift);
  th.skyExtra?.(ctx, W, HORIZON);
}

/** A planet seen from far away, lit from one side */
function planet(ctx: Ctx, x: number, y: number, r: number, body: string, paint: () => void, glow = 'rgba(77,171,247,0.15)') {
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = body;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  paint();
  ctx.fillStyle = 'rgba(3,3,20,0.55)';
  ctx.beginPath();
  ctx.arc(x + r * 0.55, y + r * 0.2, r * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function blobs(ctx: Ctx, x: number, y: number, r: number, color: string, list: number[][]) {
  ctx.fillStyle = color;
  for (const [dx, dy, rx, ry] of list) {
    ctx.beginPath();
    ctx.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Space skies: stars, and planets and moons that depend on where you are */
function paintSpaceSky(ctx: Ctx, th: Theme, shift: number) {
  const kind = th.spaceSky ?? 'moon';
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, th.sky[0]);
  g.addColorStop(0.6, th.sky[1]);
  g.addColorStop(1, th.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 1);
  if (kind !== 'mars') {
    // A faint band of the galaxy
    ctx.save();
    ctx.translate(W / 2, HORIZON * 0.45);
    ctx.rotate(-0.35);
    const band = ctx.createLinearGradient(0, -40, 0, 40);
    band.addColorStop(0, 'rgba(150,130,255,0)');
    band.addColorStop(0.5, 'rgba(150,130,255,0.12)');
    band.addColorStop(1, 'rgba(150,130,255,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-W, -40, W * 2, 80);
    ctx.restore();
  }
  // Mars has a thin dusty sky, so only a few stars show high up
  const stars = kind === 'mars' ? 45 : 160;
  for (let i = 0; i < stars; i++) {
    const a = hash(i, 201);
    ctx.fillStyle = hash(i, 205) < 0.15 ? 'rgba(180,200,255,0.9)' : `rgba(255,255,240,${0.35 + hash(i, 202) * 0.65})`;
    const size = hash(i, 203) < 0.12 ? 2.2 : 1.2;
    ctx.fillRect(hash(i, 204) * W, a * HORIZON * (kind === 'mars' ? 0.45 : 0.92), size, size);
  }
  const px = th.sun.x * W;
  const py = th.sun.y * HORIZON;
  const pr = th.sun.r;
  if (kind === 'moon') {
    planet(ctx, px, py, pr, th.sun.color, () => {
      blobs(ctx, px, py, pr, '#4caf6a', [
        [-0.35, -0.3, 0.35, 0.22],
        [0.25, 0.1, 0.3, 0.4],
        [-0.2, 0.45, 0.25, 0.15],
      ]);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(px - pr, py - pr * 0.05, pr * 2, pr * 0.1);
      ctx.fillRect(px - pr, py - pr * 0.65, pr * 2, pr * 0.07);
    });
    // A small ringed planet on the other side
    const rx = W * 0.2;
    const ry = HORIZON * 0.22;
    ctx.strokeStyle = 'rgba(240,200,150,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 26, 7, -0.3, Math.PI, Math.PI * 2);
    ctx.stroke();
    circle(ctx, rx, ry, 13, '#e0a96d');
    ctx.fillStyle = 'rgba(160,90,40,0.5)';
    ctx.fillRect(rx - 13, ry - 2, 26, 3);
    ctx.beginPath();
    ctx.ellipse(rx, ry, 26, 7, -0.3, 0, Math.PI);
    ctx.stroke();
  } else if (kind === 'mars') {
    // A small pale sun with a blue glow, and two little lumpy moons
    const sun = ctx.createRadialGradient(px, py, 0, px, py, pr * 6);
    sun.addColorStop(0, 'rgba(200,225,255,0.55)');
    sun.addColorStop(1, 'rgba(200,225,255,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(px - pr * 6, py - pr * 6, pr * 12, pr * 12);
    circle(ctx, px, py, pr, th.sun.color);
    ctx.fillStyle = '#b8a89a';
    ctx.beginPath();
    ctx.ellipse(W * 0.72, HORIZON * 0.18, 9, 6.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(W * 0.86, HORIZON * 0.36, 4.5, 3.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(W * 0.72 + 3, HORIZON * 0.18 + 1, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'ice') {
    // A huge striped giant planet with a ring fills half the sky
    ctx.strokeStyle = 'rgba(230,210,170,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.7, pr * 0.35, -0.25, Math.PI, Math.PI * 2);
    ctx.stroke();
    planet(
      ctx,
      px,
      py,
      pr,
      th.sun.color,
      () => {
        const bands = ['#c98a4a', '#f0d2a0', '#b0703a', '#e8c48a', '#d49a5a', '#f5e0b8'];
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle = bands[i % bands.length];
          ctx.fillRect(px - pr, py - pr + i * (pr / 6) + Math.sin(i) * 3, pr * 2, pr / 9 + (i % 3) * 3);
        }
        ctx.fillStyle = '#b5532a';
        ctx.beginPath();
        ctx.ellipse(px - pr * 0.3, py + pr * 0.35, pr * 0.16, pr * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
      },
      'rgba(240,200,140,0.12)',
    );
    ctx.strokeStyle = 'rgba(230,210,170,0.7)';
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.7, pr * 0.35, -0.25, 0, Math.PI);
    ctx.stroke();
    circle(ctx, W * 0.14, HORIZON * 0.2, 3, '#fffbe6');
  } else {
    // Seen from orbit: the curve of a huge blue planet below, and a bright far-off sun
    const ex = W * 0.5;
    const er = W * 1.1;
    const ey = HORIZON + er - 175;
    ctx.fillStyle = 'rgba(120,190,255,0.25)';
    ctx.beginPath();
    ctx.arc(ex, ey, er + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#2f7fd0';
    ctx.fillRect(0, ey - er, W, er);
    blobs(ctx, ex, ey - er, 60, '#4f9a55', [
      [-2.6, 0.9, 1.2, 0.5],
      [-0.6, 0.7, 0.9, 0.35],
      [1.6, 1.1, 1.4, 0.6],
    ]);
    blobs(ctx, ex, ey - er, 60, 'rgba(255,255,255,0.7)', [
      [-1.8, 0.45, 1.1, 0.12],
      [0.4, 0.4, 0.8, 0.1],
      [2.4, 0.6, 1, 0.14],
      [-0.2, 1.2, 1.3, 0.12],
    ]);
    ctx.restore();
    const sun = ctx.createRadialGradient(px, py, 0, px, py, 40);
    sun.addColorStop(0, 'rgba(255,255,255,0.9)');
    sun.addColorStop(0.15, 'rgba(255,250,220,0.5)');
    sun.addColorStop(1, 'rgba(255,250,220,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(px - 40, py - 40, 80, 80);
  }
  th.skyline(ctx, W, HORIZON + 1, shift);
}

/** Stars, a moon, and the skyline as dark shapes dotted with lit windows */
function paintNightSky(ctx: Ctx, th: Theme, shift: number) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, th.sky[0]);
  g.addColorStop(0.6, th.sky[1]);
  g.addColorStop(1, th.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 1);
  for (let i = 0; i < 70; i++) {
    const a = hash(i, 101);
    ctx.fillStyle = `rgba(255,255,240,${0.35 + hash(i, 102) * 0.6})`;
    const size = hash(i, 103) < 0.15 ? 2 : 1.2;
    ctx.fillRect(hash(i, 104) * W, a * a * HORIZON * 0.85, size, size);
  }
  const mx = th.sun.x * W;
  const my = Math.min(th.sun.y, 0.45) * HORIZON;
  ctx.fillStyle = 'rgba(244,241,222,0.12)';
  ctx.beginPath();
  ctx.arc(mx, my, th.sun.r * 2.2, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, mx, my, th.sun.r, th.sun.color);
  circle(ctx, mx - th.sun.r * 0.3, my - th.sun.r * 0.2, th.sun.r * 0.18, 'rgba(180,175,150,0.5)');
  circle(ctx, mx + th.sun.r * 0.35, my + th.sun.r * 0.3, th.sun.r * 0.12, 'rgba(180,175,150,0.5)');
  if (typeof document === 'undefined') {
    th.skyline(ctx, W, HORIZON + 1, shift);
    ctx.fillStyle = 'rgba(8,12,36,0.6)';
    ctx.fillRect(0, HORIZON - 200, W, 201);
    return;
  }
  // The skyline is drawn on its own layer so only its shapes get darkened and lit
  const layer = document.createElement('canvas');
  layer.width = W;
  layer.height = Math.ceil(HORIZON) + 2;
  const l = layer.getContext('2d');
  if (!l) return;
  th.skyline(l, W, HORIZON + 1, shift);
  l.globalCompositeOperation = 'source-atop';
  l.fillStyle = 'rgba(9,13,38,0.72)';
  l.fillRect(0, 0, layer.width, layer.height);
  for (let i = 0; i < 260; i++) {
    if (hash(i, 105) < 0.45) continue;
    l.fillStyle = hash(i, 106) < 0.8 ? 'rgba(255,214,130,0.95)' : 'rgba(200,230,255,0.9)';
    l.fillRect(hash(i, 107) * W, HORIZON - hash(i, 108) * 150, 2, 2);
  }
  ctx.drawImage(layer, 0, 0);
  th.skyExtra?.(ctx, W, HORIZON);
}

function street(ctx: Ctx, th: Theme, c: Cam, z: number) {
  ctx.fillStyle = th.ground;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  const near = c.z + 0.4;
  const far = c.z + FAR;
  poly(ctx, [P(c, -ROAD, 0, near), P(c, ROAD, 0, near), P(c, ROAD, 0, far), P(c, -ROAD, 0, far)], th.road[0]);
  // Cross bands that rush past, for a sense of speed
  const step = 2;
  for (let bz = Math.ceil(near / step) * step; bz < far; bz += step) {
    if (Math.round(bz / step) % 2) continue;
    const a = P(c, -ROAD, 0, bz);
    const b = P(c, ROAD, 0, bz + step);
    ctx.fillStyle = th.road[1];
    ctx.fillRect(a.x, b.y, b.x - a.x, a.y - b.y);
  }
  // Curbs
  for (const s of [-1, 1]) {
    poly(ctx, [P(c, s * ROAD, 0, near), P(c, s * (ROAD + 0.12), 0, near), P(c, s * (ROAD + 0.12), 0, far), P(c, s * ROAD, 0, far)], th.curb);
  }
  // Dashed lane lines
  ctx.fillStyle = th.lane;
  const dash = 4;
  for (const lx of [-0.5, 0.5]) {
    for (let dzz = Math.ceil(near / dash) * dash - (z % dash); dzz < far; dzz += dash) {
      const z0 = Math.max(dzz, near);
      const z1 = dzz + dash * 0.5;
      if (z1 <= near) continue;
      poly(ctx, [P(c, lx - 0.03, 0, z0), P(c, lx + 0.03, 0, z0), P(c, lx + 0.03, 0, z1), P(c, lx - 0.03, 0, z1)], th.lane);
    }
  }
  // Haze where the street meets the sky
  const g = ctx.createLinearGradient(0, HORIZON, 0, HORIZON + 40);
  g.addColorStop(0, th.haze);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, 40);
}

// --- Things along the street; each is drawn far to near ---

interface Item {
  z: number;
  draw: () => void;
}

function building(ctx: Ctx, th: Theme, c: Cam, side: number, i: number) {
  const hs = th.houses;
  const z0 = i * SEG;
  const z1 = z0 + SEG;
  if (z1 < c.z + 0.4) return;
  const h = hs.height[0] + hash(i, side) * (hs.height[1] - hs.height[0]);
  const wall = hs.walls[Math.floor(hash(i, side + 7) * hs.walls.length)];
  const X = side * WALK;
  const depth = 5;
  const near = Math.max(z0, c.z + 0.4);
  ctx.globalAlpha = fade(near - c.z);
  // The wall facing the street
  const q = [P(c, X, 0, near), P(c, X, h, near), P(c, X, h, z1), P(c, X, 0, z1)];
  poly(ctx, q, shade(wall, -0.12));
  // Front face, seen when this house sticks out past the one before it
  if (z0 >= c.z + 0.4) {
    const f = [P(c, X, 0, z0), P(c, X + side * depth, 0, z0), P(c, X + side * depth, h, z0), P(c, X, h, z0)];
    poly(ctx, f, wall);
    roofFront(ctx, th, c, X, side * depth, h, z0);
  }
  // Floors of windows
  if (near - c.z < 58) {
    const floors = Math.floor((h - 0.6) / 1.45);
    const cols = 3;
    // Windows and trims are gathered and filled once per colour: far fewer draw calls
    const panes: Pt[][] = [];
    const lit: Pt[][] = [];
    const trims: Pt[][] = [];
    for (let fl = 0; fl < floors; fl++) {
      const y0 = 0.9 + fl * 1.45;
      for (let col = 0; col < cols; col++) {
        const zc = z0 + (col + 0.5) * (SEG / cols);
        const za = zc - 0.45;
        const zb = zc + 0.45;
        if (za < c.z + 0.5) continue;
        const door = fl === 0 && col === 1 && hash(i, side + 3) < 0.5;
        const top = door ? 1.9 : y0 + 0.85;
        const bottom = door ? 0 : y0;
        const pane = [P(c, X, bottom, za), P(c, X, top, za), P(c, X, top, zb), P(c, X, bottom, zb)];
        if (door) poly(ctx, pane, shade(wall, -0.55));
        else if (th.night && hash(i * 31 + fl * 7 + col, side + 40) < 0.5) lit.push(pane);
        else panes.push(pane);
        if (hs.extra === 'shutters' && !door && za - c.z < 30) {
          trims.push([P(c, X, bottom, za - 0.28), P(c, X, top, za - 0.28), P(c, X, top, za - 0.05), P(c, X, bottom, za - 0.05)]);
          trims.push([P(c, X, bottom, zb + 0.05), P(c, X, top, zb + 0.05), P(c, X, top, zb + 0.28), P(c, X, bottom, zb + 0.28)]);
        } else if (!door && za - c.z < 35) {
          trims.push([P(c, X, bottom - 0.1, za - 0.08), P(c, X, bottom, za - 0.08), P(c, X, bottom, zb + 0.08), P(c, X, bottom - 0.1, zb + 0.08)]);
        }
      }
    }
    polys(ctx, panes, hs.window);
    polys(ctx, lit, th.space ? '#8ff3ff' : '#ffd27a');
    polys(ctx, trims, hs.trim);
    // Balconies and tile bands go in front of the windows
    for (let fl = 0; fl < floors; fl++) {
      const y0 = 0.9 + fl * 1.45;
      if (hs.extra === 'balcony' && fl > 0) {
        const yb = y0 - 0.05;
        const xo = X - side * 0.25;
        poly(ctx, [P(c, xo, yb, z0 + 0.6), P(c, xo, yb + 0.45, z0 + 0.6), P(c, xo, yb + 0.45, z1 - 0.6), P(c, xo, yb, z1 - 0.6)], 'rgba(40,40,40,0.55)');
        for (let fz = z0 + 0.9; fz < z1 - 0.6; fz += 1.6) {
          const p = project(c, xo, yb + 0.5, fz);
          if (p) circle(ctx, p.x, p.y, Math.max(1, p.k * 0.12), ['#e63946', '#f4a261', '#d63384'][Math.floor(fz) % 3]);
        }
      }
      if (hs.extra === 'tiles') {
        for (let tz = z0 + 0.4; tz < z1; tz += 0.7) {
          const p = project(c, X, y0 + 1.15, tz);
          if (p) rect(ctx, p.x - p.k * 0.08, p.y - p.k * 0.08, p.k * 0.16, p.k * 0.16, ['#2a9d8f', '#e9c46a', '#e76f51', '#8ecae6'][Math.floor(tz * 3 + fl) % 4]);
        }
      }
    }
    if (hs.extra === 'timber') {
      ctx.strokeStyle = hs.trim;
      ctx.lineWidth = Math.max(1, (FOCAL / Math.max(near - c.z, 1)) * 0.07);
      ctx.beginPath();
      for (let fl = 0; fl <= floors; fl++) {
        const y = 0.75 + fl * 1.45;
        const a = P(c, X, y, near);
        const b = P(c, X, y, z1);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      for (let tz = z0; tz <= z1 + 0.01; tz += SEG / 6) {
        if (tz < near) continue;
        const a = P(c, X, 0.75, tz);
        const b = P(c, X, Math.min(h, 0.75 + floors * 1.45), tz);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      // Cross braces between the windows
      for (let fl = 0; fl < floors; fl++) {
        const ya = 0.75 + fl * 1.45;
        for (const tz of [z0 + SEG / 3, z0 + (2 * SEG) / 3]) {
          if (tz - 0.4 < near) continue;
          const a = P(c, X, ya, tz - 0.4);
          const b = P(c, X, ya + 1.45, tz + 0.4);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
      }
      ctx.stroke();
    }
    if (hs.extra === 'bay' && h > 4.5) {
      // A box window sticking out on the first floor
      const xo = X - side * 0.4;
      const zc = z0 + SEG / 2;
      if (zc - 1 > c.z + 0.5) {
        poly(ctx, [P(c, xo, 2.2, zc - 1), P(c, xo, 3.6, zc - 1), P(c, xo, 3.6, zc + 1), P(c, xo, 2.2, zc + 1)], shade(wall, 0.08));
        poly(ctx, [P(c, xo, 2.45, zc - 0.8), P(c, xo, 3.35, zc - 0.8), P(c, xo, 3.35, zc + 0.8), P(c, xo, 2.45, zc + 0.8)], hs.window);
      }
    }
    if (hs.extra === 'signs') {
      // Tall signboards sticking out from the wall, facing the street
      const colors = ['#e03131', '#1971c2', '#f2c230', '#2f9e44', '#d63384', '#212529'];
      for (let n = 0; n < 2; n++) {
        const zs = z0 + 1.6 + n * 3.6;
        if (zs < c.z + 0.6 || hash(i, side * 5 + n) < 0.3) continue;
        const col = colors[Math.floor(hash(i, side * 9 + n) * colors.length)];
        const top = Math.min(h - 0.3, 4.6);
        const xa = X - side * 0.1;
        const xb = X - side * 0.62;
        poly(ctx, [P(c, xa, 2.2, zs), P(c, xb, 2.2, zs), P(c, xb, top, zs), P(c, xa, top, zs)], col);
        for (let k = 0; k < 3; k++) {
          const y = 2.5 + k * ((top - 2.6) / 3);
          const a = P(c, xa - side * 0.13, y, zs);
          const b = P(c, xb + side * 0.13, y + 0.4, zs);
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        }
      }
    }
    if (hs.extra === 'fire' && floors > 1) {
      // Black iron fire escapes: a landing on each floor and ladders between them
      const xo = X - side * 0.35;
      const za = z0 + 1.2;
      const zb = z0 + 4.4;
      if (za > c.z + 0.6) {
        ctx.strokeStyle = '#1f1f1f';
        ctx.lineWidth = Math.max(1, (FOCAL / (za - c.z)) * 0.04);
        ctx.beginPath();
        for (let fl = 1; fl < floors; fl++) {
          const y = 0.8 + fl * 1.45;
          for (const yy of [y, y + 0.45]) {
            const a = P(c, xo, yy, za);
            const b = P(c, xo, yy, zb);
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
          const l0 = P(c, xo, y, fl % 2 ? zb - 0.3 : za + 0.3);
          const l1 = P(c, xo, y + 1.45, fl % 2 ? za + 0.3 : zb - 0.3);
          if (fl < floors - 1) {
            ctx.moveTo(l0.x, l0.y);
            ctx.lineTo(l1.x, l1.y);
          }
        }
        ctx.stroke();
      }
    }
  }
  // Cornice along the top of the wall
  poly(ctx, [P(c, X, h - 0.25, near), P(c, X, h, near), P(c, X, h, z1), P(c, X, h - 0.25, z1)], shade(hs.roof, -0.1));
  if (hs.extra === 'eaves' || hs.extra === 'lanterns') {
    // Tiled eaves leaning out over the street: one at the top, a small one over the ground floor
    const out = X - side * 0.9;
    poly(ctx, [P(c, X, h + 0.1, near), P(c, out, h - 0.45, near), P(c, out, h - 0.45, z1), P(c, X, h + 0.1, z1)], hs.roof);
    poly(ctx, [P(c, out, h - 0.6, near), P(c, out, h - 0.45, near), P(c, out, h - 0.45, z1), P(c, out, h - 0.6, z1)], shade(hs.roof, -0.3));
    const low = X - side * 0.55;
    poly(ctx, [P(c, X, 2.55, near), P(c, low, 2.2, near), P(c, low, 2.2, z1), P(c, X, 2.55, z1)], shade(hs.roof, 0.06));
    if (hs.extra === 'lanterns' && near - c.z < 45) {
      for (let lz = z0 + 1.2; lz < z1; lz += 2.4) {
        if (lz < c.z + 0.8) continue;
        const p = project(c, X - side * 0.75, h - 1.05, lz);
        if (!p) continue;
        if (th.night) {
          ctx.fillStyle = 'rgba(255,120,80,0.25)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.k * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = th.night ? '#ff5a3c' : '#e03131';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.k * 0.22, p.k * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2c230';
        ctx.fillRect(p.x - p.k * 0.12, p.y - p.k * 0.32, p.k * 0.24, p.k * 0.06);
        ctx.fillRect(p.x - p.k * 0.02, p.y + p.k * 0.26, p.k * 0.04, p.k * 0.16);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function roofFront(ctx: Ctx, th: Theme, c: Cam, X: number, d: number, h: number, z: number) {
  const s = th.houses.roofStyle;
  const roof = th.houses.roof;
  if (s === 'flat') {
    poly(ctx, [P(c, X, h, z), P(c, X + d, h, z), P(c, X + d, h + 0.25, z), P(c, X, h + 0.25, z)], shade(roof, -0.1));
  } else if (s === 'gable' || s === 'hip') {
    poly(ctx, [P(c, X, h, z), P(c, X + d, h, z), P(c, X + d / 2, h + (s === 'gable' ? 2.2 : 1.6), z)], s === 'gable' ? th.houses.walls[0] : roof);
    if (s === 'gable') {
      ctx.strokeStyle = th.houses.trim;
      ctx.lineWidth = 2;
      const a = P(c, X, h, z);
      const b = P(c, X + d / 2, h + 2.2, z);
      const e = P(c, X + d, h, z);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
    }
  } else if (s === 'pagoda') {
    poly(ctx, [P(c, X - d * 0.2, h - 0.35, z), P(c, X + d * 0.08, h + 0.25, z), P(c, X + d * 0.5, h + 1.5, z), P(c, X + d * 0.92, h + 0.25, z), P(c, X + d * 1.2, h - 0.35, z), P(c, X + d, h, z), P(c, X, h, z)], roof);
    poly(ctx, [P(c, X + d * 0.35, h + 1.35, z), P(c, X + d * 0.65, h + 1.35, z), P(c, X + d * 0.65, h + 1.6, z), P(c, X + d * 0.35, h + 1.6, z)], shade(roof, -0.25));
  } else if (s === 'mansard') {
    poly(ctx, [P(c, X, h, z), P(c, X + d, h, z), P(c, X + d * 0.85, h + 1.5, z), P(c, X + d * 0.15, h + 1.5, z)], roof);
    poly(ctx, [P(c, X + d * 0.4, h + 0.3, z), P(c, X + d * 0.6, h + 0.3, z), P(c, X + d * 0.6, h + 1.1, z), P(c, X + d * 0.4, h + 1.1, z)], th.houses.walls[0]);
    poly(ctx, [P(c, X + d * 0.44, h + 0.38, z), P(c, X + d * 0.56, h + 0.38, z), P(c, X + d * 0.56, h + 0.95, z), P(c, X + d * 0.44, h + 0.95, z)], th.houses.window);
  } else {
    // Stepped gable
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const inset = (d / 2) * (i / steps);
      poly(ctx, [P(c, X + inset, h + i * 0.5, z), P(c, X + d - inset, h + i * 0.5, z), P(c, X + d - inset, h + (i + 1) * 0.5, z), P(c, X + inset, h + (i + 1) * 0.5, z)], th.houses.walls[i % th.houses.walls.length]);
    }
  }
}

function tree(ctx: Ctx, th: Theme, c: Cam, x: number, z: number, seed: number) {
  const at = project(c, x, 0, z);
  if (!at) return;
  const n = (col: string) => (th.night ? dim(col, 0.6) : col);
  ctx.globalAlpha = fade(at.dz);
  local(ctx, at, () => {
    const kind = th.tree;
    if (kind === 'crystal') {
      // A cluster of glowing crystals
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.ellipse(0, 0.8, 0.9, 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      const cols = th.crystal ?? ['#8ff3ff', '#b197fc', '#63e6be'];
      for (const [dx, h, w, tilt] of [
        [-0.35, 1.2, 0.22, -0.3],
        [0.3, 1.0, 0.2, 0.35],
        [0, 1.8, 0.28, 0],
      ]) {
        ctx.save();
        ctx.translate(dx, 0);
        ctx.rotate(-tilt);
        ctx.fillStyle = cols[(seed + Math.round(h * 10)) % 3];
        ctx.beginPath();
        ctx.moveTo(-w, 0);
        ctx.lineTo(-w, h * 0.75);
        ctx.lineTo(0, h);
        ctx.lineTo(w, h * 0.75);
        ctx.lineTo(w, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(-w * 0.6, h * 0.1, w * 0.35, h * 0.6);
        ctx.restore();
      }
      return;
    }
    if (kind === 'palm') {
      ctx.strokeStyle = n('#8a6a44');
      ctx.lineWidth = 0.18;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0.3, 2, 0.1, 4.2);
      ctx.stroke();
      ctx.fillStyle = n('#3f8f4a');
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(0.1 + Math.cos(a) * 0.8, 4.1 + Math.sin(a) * 0.3 - 0.2, 1, 0.22, a, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    rect(ctx, -0.1, 0, 0.2, kind === 'cypress' ? 0.6 : 1.6, n('#6b4a32'));
    if (kind === 'cypress') {
      ctx.fillStyle = n('#3d5a2a');
      ctx.beginPath();
      ctx.ellipse(0, 2.6, 0.45, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const leaf = n(kind === 'autumn' ? ['#d9622b', '#e9a23b', '#b8402a'][seed % 3] : kind === 'orange' ? '#3f7d3a' : kind === 'cherry' ? '#f7b6cf' : '#5a9a48');
    circle(ctx, 0, 2.3, 1.05, leaf);
    circle(ctx, -0.55, 1.9, 0.7, shade(leaf, -0.12));
    circle(ctx, 0.6, 2, 0.7, shade(leaf, 0.08));
    if (kind === 'cherry') for (let i = 0; i < 8; i++) circle(ctx, Math.cos(i * 2.4) * 0.8, 2.1 + Math.sin(i * 1.9) * 0.6, 0.1, n('#fde4ee'));
    if (kind === 'orange') for (let i = 0; i < 6; i++) circle(ctx, Math.cos(i * 2.1) * 0.7, 2.2 + Math.sin(i * 1.7) * 0.6, 0.12, n('#f08a24'));
  });
  ctx.globalAlpha = 1;
}

function lamp(ctx: Ctx, th: Theme, c: Cam, x: number, z: number) {
  const at = project(c, x, 0, z);
  if (!at) return;
  ctx.globalAlpha = fade(at.dz);
  if (th.night) {
    // A pool of warm light on the street under the lamp
    const pool = project(c, x * 0.8, 0, z);
    if (pool) {
      ctx.fillStyle = 'rgba(255,205,120,0.16)';
      ctx.beginPath();
      ctx.ellipse(pool.x, pool.y, pool.k * 1.1, pool.k * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  local(ctx, at, () => {
    rect(ctx, -0.05, 0, 0.1, 3, th.lamp);
    rect(ctx, -0.16, 2.9, 0.32, 0.35, th.lamp);
    if (th.night) {
      circle(ctx, 0, 3.06, 0.7, 'rgba(255,214,140,0.12)');
      circle(ctx, 0, 3.06, 0.38, 'rgba(255,220,150,0.25)');
    }
    rect(ctx, -0.1, 2.95, 0.2, 0.22, th.night ? '#fff1c4' : '#ffe9a8');
  });
  ctx.globalAlpha = 1;
}

// --- Obstacles ---

function vehicle(ctx: Ctx, th: Theme, c: Cam, o: S.Obstacle) {
  const v = th.vehicle;
  const x0 = o.lane - 0.44;
  const x1 = o.lane + 0.44;
  if (th.night && o.z - 3 > c.z + 0.4) {
    // Headlight beams on the street in front of it
    const g = [P(c, o.lane - 0.36, 0, o.z), P(c, o.lane + 0.36, 0, o.z), P(c, o.lane + 0.62, 0, o.z - 3), P(c, o.lane - 0.62, 0, o.z - 3)];
    poly(ctx, g, 'rgba(255,238,180,0.16)');
  }
  const at = box(ctx, c, x0, x1, 0.15, S.BLOCK_H, o.z, o.z + o.len, v.body);
  // Windows along the side that faces the camera
  const sx = c.x < x0 ? x0 : c.x > x1 ? x1 : null;
  if (sx !== null) {
    for (let wz = o.z + 0.8; wz < o.z + o.len - 0.4; wz += 1.3) {
      if (wz < c.z + 0.5) continue;
      poly(ctx, [P(c, sx, 1.25, wz), P(c, sx, 1.95, wz), P(c, sx, 1.95, wz + 0.9), P(c, sx, 1.25, wz + 0.9)], v.window);
    }
    poly(ctx, [P(c, sx, 0.75, Math.max(o.z, c.z + 0.4)), P(c, sx, 0.95, Math.max(o.z, c.z + 0.4)), P(c, sx, 0.95, o.z + o.len), P(c, sx, 0.75, o.z + o.len)], v.stripe);
  }
  if (!at) return;
  local(ctx, at, () => {
    rect(ctx, -0.44, 2.05, 0.88, 0.25, v.roof);
    rect(ctx, -0.36, 1.15, 0.72, 0.8, v.window);
    rect(ctx, -0.36, 1.68, 0.72, 0.06, 'rgba(255,255,255,0.25)');
    rect(ctx, -0.44, 0.75, 0.88, 0.2, v.stripe);
    if (th.night) {
      // A glow around each light
      circle(ctx, -0.3, 0.5, 0.2, 'rgba(255,244,200,0.35)');
      circle(ctx, 0.3, 0.5, 0.2, 'rgba(255,244,200,0.35)');
    }
    circle(ctx, -0.3, 0.5, 0.08, '#fff6c8');
    circle(ctx, 0.3, 0.5, 0.08, '#fff6c8');
    rect(ctx, -0.18, 2.1, 0.36, 0.14, '#1a1a1a');
    rect(ctx, -0.12, 2.13, 0.24, 0.08, '#ffd166');
    rect(ctx, -0.4, 0.1, 0.18, 0.12, '#222');
    rect(ctx, 0.22, 0.1, 0.18, 0.12, '#222');
  });
}

function stall(ctx: Ctx, th: Theme, c: Cam, o: S.Obstacle) {
  const st = th.stall;
  const len = Math.min(o.len, 3);
  const at = box(ctx, c, o.lane - 0.45, o.lane + 0.45, 0, 1.1, o.z, o.z + len, st.body);
  // Posts and a striped roof
  box(ctx, c, o.lane - 0.5, o.lane + 0.5, 2, S.BLOCK_H, o.z, o.z + len, st.awning[0]);
  if (!at) return;
  local(ctx, at, () => {
    for (let i = 0; i < 6; i++) rect(ctx, -0.5 + i * (1 / 6), 2, 1 / 6, 0.3, st.awning[i % 2]);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = st.awning[i % 2];
      ctx.beginPath();
      ctx.arc(-0.5 + (i + 0.5) / 6, 2, 1 / 12, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    rect(ctx, -0.46, 1.1, 0.06, 0.9, '#5a4030');
    rect(ctx, 0.4, 1.1, 0.06, 0.9, '#5a4030');
    for (let i = 0; i < 7; i++) circle(ctx, -0.36 + i * 0.12, 1.18 + (i % 2) * 0.08, 0.08, st.goods[i % st.goods.length]);
    rect(ctx, -0.45, 0.6, 0.9, 0.05, 'rgba(0,0,0,0.2)');
  });
}

function low(ctx: Ctx, th: Theme, c: Cam, o: S.Obstacle) {
  const { kind, colors } = th.low;
  const x0 = o.lane - 0.42;
  const x1 = o.lane + 0.42;
  const base = kind === 'bench' ? colors[0] : kind === 'mosaic' ? '#f1ece4' : kind === 'planter' ? colors[0] : kind === 'bikes' ? '#999' : colors[0];
  const sprite = kind === 'bikes' || kind === 'barrier' || kind === 'cones' || kind === 'hydrant' || kind === 'pottery';
  const at = sprite ? project(c, o.lane, 0, o.z) : box(ctx, c, x0, x1, 0, S.LOW_H, o.z, o.z + o.len, base);
  if (!at) return;
  local(ctx, at, () => {
    const h = S.LOW_H;
    if (kind === 'cart') {
      rect(ctx, -0.42, 0.15, 0.84, h - 0.15, colors[0]);
      rect(ctx, -0.36, 0.3, 0.72, 0.3, colors[1]);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = colors[2];
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.arc(-0.22 + i * 0.22, 0.45, 0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
      circle(ctx, -0.3, 0.1, 0.1, '#222');
      circle(ctx, 0.3, 0.1, 0.1, '#222');
    } else if (kind === 'crates') {
      for (let i = 0; i < 2; i++) {
        rect(ctx, -0.42 + i * 0.43, 0, 0.41, h, colors[0]);
        for (let s = 0; s < 3; s++) rect(ctx, -0.42 + i * 0.43, 0.08 + s * 0.2, 0.41, 0.05, colors[2]);
        for (let f = 0; f < 3; f++) circle(ctx, -0.32 + i * 0.43 + f * 0.11, h + 0.04, 0.06, colors[1]);
      }
    } else if (kind === 'bench') {
      rect(ctx, -0.42, h - 0.12, 0.84, 0.12, colors[0]);
      rect(ctx, -0.42, 0.3, 0.84, 0.08, colors[1]);
      rect(ctx, -0.36, 0, 0.07, h - 0.12, colors[1]);
      rect(ctx, 0.29, 0, 0.07, h - 0.12, colors[1]);
      rect(ctx, -0.2, h, 0.08, 0.16, '#f4d35e');
      rect(ctx, 0.12, h, 0.08, 0.16, '#f4d35e');
    } else if (kind === 'bikes') {
      ctx.strokeStyle = '#777';
      ctx.lineWidth = 0.04;
      ctx.strokeRect(-0.42, 0.05, 0.84, 0.45);
      for (let i = 0; i < 2; i++) {
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 0.05;
        const bx = -0.2 + i * 0.4;
        ctx.beginPath();
        ctx.arc(bx, 0.22, 0.2, 0, Math.PI * 2);
        ctx.moveTo(bx, 0.22);
        ctx.lineTo(bx, 0.62);
        ctx.moveTo(bx - 0.12, 0.62);
        ctx.lineTo(bx + 0.12, 0.62);
        ctx.stroke();
      }
    } else if (kind === 'planter') {
      rect(ctx, -0.42, 0, 0.84, h * 0.7, colors[0]);
      for (let i = 0; i < 6; i++) rect(ctx, -0.4 + i * 0.14, 0.05 + (i % 2) * 0.2, 0.1, 0.1, colors[1]);
      for (let i = 0; i < 7; i++) {
        circle(ctx, -0.36 + i * 0.12, h * 0.7 + 0.08, 0.1, colors[3]);
        circle(ctx, -0.36 + i * 0.12, h * 0.7 + 0.16, 0.06, colors[2]);
      }
    } else if (kind === 'barrier') {
      // A striped roadworks board on two legs
      rect(ctx, -0.4, 0, 0.06, h, colors[2]);
      rect(ctx, 0.34, 0, 0.06, h, colors[2]);
      rect(ctx, -0.45, h - 0.3, 0.9, 0.24, colors[1]);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = colors[0];
        ctx.beginPath();
        ctx.moveTo(-0.45 + i * 0.2, h - 0.3);
        ctx.lineTo(-0.35 + i * 0.2, h - 0.3);
        ctx.lineTo(-0.25 + i * 0.2, h - 0.06);
        ctx.lineTo(-0.35 + i * 0.2, h - 0.06);
        ctx.fill();
      }
      circle(ctx, -0.37, h + 0.03, 0.05, '#ffd43b');
      circle(ctx, 0.37, h + 0.03, 0.05, '#ffd43b');
    } else if (kind === 'cones') {
      for (let i = 0; i < 3; i++) {
        const cx = -0.3 + i * 0.3;
        rect(ctx, cx - 0.13, 0, 0.26, 0.05, colors[2]);
        ctx.fillStyle = colors[0];
        ctx.beginPath();
        ctx.moveTo(cx - 0.1, 0.05);
        ctx.lineTo(cx - 0.02, h);
        ctx.lineTo(cx + 0.02, h);
        ctx.lineTo(cx + 0.1, 0.05);
        ctx.fill();
        rect(ctx, cx - 0.065, 0.28, 0.13, 0.08, colors[1]);
        rect(ctx, cx - 0.045, 0.45, 0.09, 0.06, colors[1]);
      }
    } else if (kind === 'hydrant') {
      // Two fire hydrants with a chain between them
      for (const hx of [-0.28, 0.28]) {
        rect(ctx, hx - 0.12, 0, 0.24, 0.06, colors[2]);
        rect(ctx, hx - 0.09, 0.06, 0.18, h - 0.2, colors[0]);
        ctx.fillStyle = colors[1];
        ctx.beginPath();
        ctx.arc(hx, h - 0.14, 0.09, 0, Math.PI);
        ctx.fill();
        rect(ctx, hx - 0.15, h * 0.5, 0.3, 0.07, colors[1]);
      }
      ctx.strokeStyle = colors[2];
      ctx.lineWidth = 0.03;
      ctx.beginPath();
      ctx.moveTo(-0.2, h * 0.6);
      ctx.quadraticCurveTo(0, h * 0.35, 0.2, h * 0.6);
      ctx.stroke();
    } else if (kind === 'pottery') {
      // Clay jars of different sizes
      const jars: [number, number, number, string][] = [
        [-0.28, 0.14, h, colors[0]],
        [0.02, 0.17, h * 0.8, colors[2]],
        [0.3, 0.12, h * 0.95, colors[1]],
      ];
      for (const [jx, r, jh, col] of jars) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(jx - r * 0.5, 0);
        ctx.quadraticCurveTo(jx - r * 1.5, jh * 0.45, jx - r * 0.45, jh * 0.88);
        ctx.lineTo(jx - r * 0.55, jh);
        ctx.lineTo(jx + r * 0.55, jh);
        ctx.lineTo(jx + r * 0.45, jh * 0.88);
        ctx.quadraticCurveTo(jx + r * 1.5, jh * 0.45, jx + r * 0.5, 0);
        ctx.fill();
        rect(ctx, jx - r * 0.9, jh * 0.45, r * 1.8, 0.04, colors[3]);
      }
    } else {
      // Mosaic bench
      ctx.fillStyle = colors[4];
      ctx.beginPath();
      ctx.moveTo(-0.42, 0);
      ctx.lineTo(-0.42, h * 0.8);
      ctx.quadraticCurveTo(0, h * 1.15, 0.42, h * 0.8);
      ctx.lineTo(0.42, 0);
      ctx.fill();
      for (let i = 0; i < 18; i++) rect(ctx, -0.38 + (i % 6) * 0.13, 0.06 + Math.floor(i / 6) * 0.15, 0.1, 0.1, colors[i % 4]);
    }
  });
}

function high(ctx: Ctx, th: Theme, c: Cam, o: S.Obstacle) {
  const at = project(c, o.lane, 0, o.z);
  if (!at) return;
  const { kind, colors } = th.high;
  local(ctx, at, () => {
    rect(ctx, -0.5, 0, 0.07, S.HIGH_TOP + 0.15, '#4a4a4a');
    rect(ctx, 0.43, 0, 0.07, S.HIGH_TOP + 0.15, '#4a4a4a');
    const bot = S.HIGH_BOTTOM;
    const top = S.HIGH_TOP;
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(-0.47, top);
    ctx.lineTo(0.47, top);
    ctx.stroke();
    if (kind === 'diamonds') {
      rect(ctx, -0.43, bot + 0.1, 0.86, top - bot - 0.1, colors[1]);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++) {
          if ((i + j) % 2) continue;
          const cx = -0.36 + i * 0.145;
          const cy = bot + 0.25 + j * 0.33;
          ctx.fillStyle = colors[0];
          ctx.beginPath();
          ctx.moveTo(cx, cy - 0.16);
          ctx.lineTo(cx + 0.07, cy);
          ctx.lineTo(cx, cy + 0.16);
          ctx.lineTo(cx - 0.07, cy);
          ctx.fill();
        }
    } else if (kind === 'laundry') {
      for (const [ly, n] of [
        [top, 4],
        [top - 0.5, 3],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(-0.47, ly);
        ctx.lineTo(0.47, ly);
        ctx.stroke();
        for (let i = 0; i < n; i++) {
          const w = 0.8 / n - 0.04;
          rect(ctx, -0.4 + i * (0.8 / n), ly - 0.42, w, 0.42, colors[(i + n) % colors.length]);
        }
      }
    } else if (kind === 'lanterns') {
      ctx.beginPath();
      ctx.moveTo(-0.47, top);
      ctx.quadraticCurveTo(0, top - 0.3, 0.47, top);
      ctx.stroke();
      rect(ctx, -0.43, bot + 0.1, 0.86, 0.5, 'rgba(255,255,255,0.18)');
      for (let i = 0; i < 4; i++) {
        const lx = -0.33 + i * 0.22;
        const ly = top - 0.2 - Math.sin(((i + 0.5) / 4) * Math.PI) * 0.15;
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.ellipse(lx, ly - 0.3, 0.09, 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        rect(ctx, lx - 0.04, ly - 0.55, 0.08, 0.04, '#333');
      }
      for (let i = 0; i < 5; i++) rect(ctx, -0.42 + i * 0.2, bot + 0.1, 0.12, 0.5, colors[(i + 1) % colors.length]);
    } else if (kind === 'garland') {
      rect(ctx, -0.43, bot + 0.1, 0.86, 0.35, '#3f6f3a');
      for (let i = 0; i < 10; i++) circle(ctx, -0.4 + i * 0.09, bot + 0.27 + (i % 2) * 0.06, 0.06, colors[i % colors.length]);
      rect(ctx, -0.43, bot + 0.45, 0.86, top - bot - 0.45, '#f6efe0');
      rect(ctx, -0.35, bot + 0.6, 0.7, 0.06, '#7a5634');
      rect(ctx, -0.25, bot + 0.75, 0.5, 0.06, '#7a5634');
    } else if (kind === 'flags') {
      for (let i = 0; i < 3; i++) {
        rect(ctx, -0.43 + i * 0.29, bot + 0.1, 0.27, top - bot - 0.1, colors[i % colors.length]);
        rect(ctx, -0.43 + i * 0.29, bot + 0.1, 0.27, 0.1, 'rgba(0,0,0,0.15)');
      }
    } else {
      // Bunting: two rows of little triangle flags in front of a banner
      rect(ctx, -0.43, bot + 0.1, 0.86, top - bot - 0.55, colors[0]);
      rect(ctx, -0.43, bot + 0.25, 0.86, 0.08, colors[1]);
      for (const ry of [top, top - 0.25]) {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = colors[i % colors.length];
          const fx = -0.43 + i * 0.145;
          ctx.beginPath();
          ctx.moveTo(fx, ry);
          ctx.lineTo(fx + 0.14, ry);
          ctx.lineTo(fx + 0.07, ry - 0.22);
          ctx.fill();
        }
      }
    }
    // A warning stripe along the bottom edge
    for (let i = 0; i < 6; i++) rect(ctx, -0.43 + i * 0.145, bot, 0.145, 0.1, i % 2 ? '#222' : '#ffd166');
  });
}

// --- Things to collect ---

export function coinShape(ctx: Ctx, kind: CoinKind, r: number) {
  ctx.lineCap = 'round';
  if (kind === 'simit') {
    ctx.strokeStyle = '#b5652a';
    ctx.lineWidth = r * 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f6e7c6';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.fillRect(Math.cos(a) * r * 0.7 - r * 0.05, Math.sin(a) * r * 0.7 - r * 0.05, r * 0.1, r * 0.1);
    }
  } else if (kind === 'leaf') {
    ctx.fillStyle = '#e9762b';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9a3a14';
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.2);
    ctx.lineTo(0, r * 1.1);
    ctx.stroke();
  } else if (kind === 'pretzel') {
    ctx.strokeStyle = '#9c5a24';
    ctx.lineWidth = r * 0.3;
    ctx.beginPath();
    ctx.arc(-r * 0.4, -r * 0.1, r * 0.45, Math.PI * 0.2, Math.PI * 1.9);
    ctx.moveTo(r * 0.85, -r * 0.1);
    ctx.arc(r * 0.4, -r * 0.1, r * 0.45, 0, Math.PI * 1.7, false);
    ctx.moveTo(-r * 0.3, r * 0.3);
    ctx.lineTo(r * 0.3, -r * 0.6);
    ctx.moveTo(r * 0.3, r * 0.3);
    ctx.lineTo(-r * 0.3, -r * 0.6);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const [x, y] of [
      [-0.6, -0.3],
      [0.5, -0.4],
      [0, 0.2],
    ])
      ctx.fillRect(x * r, y * r, r * 0.12, r * 0.12);
  } else if (kind === 'book') {
    ctx.fillStyle = '#2f5f8a';
    ctx.fillRect(-r * 0.75, -r * 0.9, r * 1.5, r * 1.8);
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(-r * 0.55, -r * 0.75, r * 1.2, r * 1.5);
    ctx.fillStyle = '#e3b23c';
    ctx.fillRect(-r * 0.35, -r * 0.4, r * 0.7, r * 0.15);
    ctx.fillRect(-r * 0.35, -r * 0.1, r * 0.7, r * 0.1);
  } else if (kind === 'pizza') {
    ctx.fillStyle = '#f2c46a';
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.lineTo(-r * 0.85, -r * 0.7);
    ctx.quadraticCurveTo(0, -r * 1.05, r * 0.85, -r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8452c';
    for (const [x, y] of [
      [-0.3, -0.35],
      [0.3, -0.4],
      [0, 0.15],
    ]) {
      ctx.beginPath();
      ctx.arc(x * r, y * r, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c98a3a';
    ctx.fillRect(-r * 0.85, -r * 0.85, r * 1.7, r * 0.18);
  } else if (kind === 'orange') {
    ctx.fillStyle = '#f08a24';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6b24a';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.25, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f8f3f';
    ctx.beginPath();
    ctx.ellipse(r * 0.25, -r * 0.9, r * 0.3, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'croissant') {
    // A crescent with darker folds across it
    ctx.fillStyle = '#e0a95a';
    ctx.beginPath();
    ctx.arc(0, r * 0.55, r * 1.05, Math.PI * 1.08, Math.PI * 1.92);
    ctx.arc(0, r * 0.95, r * 0.55, Math.PI * 1.85, Math.PI * 1.15, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a8662a';
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    for (const a of [1.3, 1.5, 1.7]) {
      ctx.moveTo(Math.cos(Math.PI * a) * r * 0.6, r * 0.95 + Math.sin(Math.PI * a) * r * 0.55);
      ctx.lineTo(Math.cos(Math.PI * a) * r * 1.0, r * 0.55 + Math.sin(Math.PI * a) * r * 1.0);
    }
    ctx.stroke();
  } else if (kind === 'teacup') {
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(-r * 0.9, r * 0.55, r * 1.8, r * 0.2);
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.5);
    ctx.lineTo(r * 0.6, -r * 0.5);
    ctx.quadraticCurveTo(r * 0.55, r * 0.5, 0, r * 0.55);
    ctx.quadraticCurveTo(-r * 0.55, r * 0.5, -r * 0.6, -r * 0.5);
    ctx.fill();
    ctx.strokeStyle = '#f8f9fa';
    ctx.lineWidth = r * 0.15;
    ctx.beginPath();
    ctx.arc(r * 0.62, -r * 0.05, r * 0.25, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = '#8a4a1a';
    ctx.fillRect(-r * 0.5, -r * 0.5, r, r * 0.14);
    ctx.fillStyle = '#4dabf7';
    ctx.fillRect(-r * 0.45, -r * 0.1, r * 0.9, r * 0.1);
  } else if (kind === 'tulip') {
    ctx.strokeStyle = '#2f9e44';
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, r);
    ctx.stroke();
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.ellipse(r * 0.25, r * 0.6, r * 0.12, r * 0.35, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e03131';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.8);
    ctx.lineTo(-r * 0.25, -r * 0.45);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(r * 0.25, -r * 0.45);
    ctx.lineTo(r * 0.55, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.6, r * 0.1, 0, r * 0.1);
    ctx.quadraticCurveTo(-r * 0.6, r * 0.1, -r * 0.55, -r * 0.8);
    ctx.fill();
  } else if (kind === 'onigiri') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.quadraticCurveTo(r * 1.05, r * 0.7, r * 0.6, r * 0.8);
    ctx.lineTo(-r * 0.6, r * 0.8);
    ctx.quadraticCurveTo(-r * 1.05, r * 0.7, 0, -r * 0.95);
    ctx.fill();
    ctx.fillStyle = '#1f2a22';
    ctx.fillRect(-r * 0.35, r * 0.15, r * 0.7, r * 0.65);
  } else if (kind === 'apple') {
    ctx.fillStyle = '#e03131';
    ctx.beginPath();
    ctx.arc(-r * 0.3, r * 0.05, r * 0.6, 0, Math.PI * 2);
    ctx.arc(r * 0.3, r * 0.05, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-r * 0.4, -r * 0.15, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4a32';
    ctx.lineWidth = r * 0.12;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.4);
    ctx.lineTo(r * 0.1, -r * 0.85);
    ctx.stroke();
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.ellipse(r * 0.35, -r * 0.75, r * 0.25, r * 0.12, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'mango') {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.75, r * 0.95, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(230,57,70,0.55)';
    ctx.beginPath();
    ctx.ellipse(r * 0.25, -r * 0.25, r * 0.4, r * 0.45, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.ellipse(r * 0.45, -r * 0.95, r * 0.35, r * 0.15, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'strawberry') {
    ctx.fillStyle = '#e03131';
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.bezierCurveTo(-r * 1.1, r * 0.2, -r * 0.9, -r * 0.7, 0, -r * 0.55);
    ctx.bezierCurveTo(r * 0.9, -r * 0.7, r * 1.1, r * 0.2, 0, r);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 9; i++) ctx.fillRect(Math.cos(i * 2.3) * r * 0.45 - r * 0.04, Math.sin(i * 1.7) * r * 0.35 + r * 0.05, r * 0.08, r * 0.1);
    ctx.fillStyle = '#2f9e44';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * r * 0.18, -r * 0.65, r * 0.22, r * 0.09, i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'dango') {
    ctx.strokeStyle = '#a0784a';
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.9);
    ctx.lineTo(r * 0.9, -r * 0.9);
    ctx.stroke();
    for (const [k, col] of [
      [-0.45, '#8fcf6a'],
      [0, '#fff8ec'],
      [0.45, '#f7a8c0'],
    ] as const) {
      circle(ctx, k * r, -k * r, r * 0.36, col);
    }
  } else if (kind === 'dumpling') {
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.35);
    ctx.quadraticCurveTo(0, -r * 1.2, r, r * 0.35);
    ctx.quadraticCurveTo(0, r * 0.75, -r, r * 0.35);
    ctx.fill();
    ctx.strokeStyle = '#d9c7a8';
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(i * r * 0.25, -r * 0.35 + Math.abs(i) * r * 0.08);
      ctx.lineTo(i * r * 0.3, r * 0.05);
    }
    ctx.stroke();
  } else if (kind === 'envelope') {
    ctx.fillStyle = '#e03131';
    ctx.fillRect(-r * 0.65, -r * 0.9, r * 1.3, r * 1.8);
    ctx.fillStyle = '#c92a2a';
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 0.9);
    ctx.lineTo(0, -r * 0.3);
    ctx.lineTo(r * 0.65, -r * 0.9);
    ctx.fill();
    circle(ctx, 0, -r * 0.25, r * 0.28, '#f2c230');
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(-r * 0.08, -r * 0.37, r * 0.16, r * 0.24);
  } else if (kind === 'gem') {
    ctx.fillStyle = '#e8590c';
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.lineTo(-r * 0.85, -r * 0.2);
    ctx.lineTo(-r * 0.45, -r * 0.75);
    ctx.lineTo(r * 0.45, -r * 0.75);
    ctx.lineTo(r * 0.85, -r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8787';
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.lineTo(-r * 0.3, -r * 0.2);
    ctx.lineTo(r * 0.3, -r * 0.2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.75);
    ctx.lineTo(-r * 0.15, -r * 0.2);
    ctx.lineTo(-r * 0.85, -r * 0.2);
    ctx.fill();
  } else if (kind === 'snowflake') {
    ctx.strokeStyle = '#e7f5ff';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cx = Math.cos(a);
      const sy = Math.sin(a);
      ctx.moveTo(0, 0);
      ctx.lineTo(cx * r, sy * r);
      for (const side of [-1, 1]) {
        const b = a + side * 0.6;
        ctx.moveTo(cx * r * 0.55, sy * r * 0.55);
        ctx.lineTo(cx * r * 0.55 + Math.cos(b) * r * 0.32, sy * r * 0.55 + Math.sin(b) * r * 0.32);
      }
    }
    ctx.stroke();
    circle(ctx, 0, 0, r * 0.16, '#a5d8ff');
  } else if (kind === 'gear') {
    ctx.fillStyle = '#ced4da';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2;
      const rr = i % 2 ? r * 0.72 : r;
      ctx.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr);
      ctx.lineTo(Math.cos(a0 + Math.PI / 16) * rr, Math.sin(a0 + Math.PI / 16) * rr);
    }
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, 0, r * 0.32, '#495057');
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, Math.PI, Math.PI * 1.5);
    ctx.lineTo(0, 0);
    ctx.fill();
  } else if (kind === 'goldcoin') {
    circle(ctx, 0, 0, r, '#c99a1e');
    circle(ctx, 0, 0, r * 0.84, '#f2c230');
    ctx.strokeStyle = '#c99a1e';
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    // A little crown stamped on it
    ctx.moveTo(-r * 0.42, r * 0.22);
    ctx.lineTo(-r * 0.42, -r * 0.28);
    ctx.lineTo(-r * 0.2, -r * 0.02);
    ctx.lineTo(0, -r * 0.38);
    ctx.lineTo(r * 0.2, -r * 0.02);
    ctx.lineTo(r * 0.42, -r * 0.28);
    ctx.lineTo(r * 0.42, r * 0.22);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.45, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'star') {
    ctx.fillStyle = 'rgba(255,224,102,0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const rr = i % 2 ? r * 0.42 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3bf';
    ctx.beginPath();
    ctx.arc(-r * 0.15, -r * 0.15, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'balloon') {
    ctx.fillStyle = '#e03131';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.25, r * 0.65, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.25, r * 0.25, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5634';
    ctx.fillRect(-r * 0.2, r * 0.75, r * 0.4, r * 0.25);
    ctx.strokeStyle = '#7a5634';
    ctx.lineWidth = r * 0.06;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.3);
    ctx.lineTo(-r * 0.18, r * 0.75);
    ctx.moveTo(r * 0.45, r * 0.3);
    ctx.lineTo(r * 0.18, r * 0.75);
    ctx.stroke();
  } else {
    // A mosaic tile
    const cols = ['#2a9d8f', '#e9c46a', '#e76f51', '#8ecae6'];
    ctx.save();
    ctx.rotate(Math.PI / 4);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i];
      ctx.fillRect((i % 2 ? 0.04 : -0.7) * r, (i < 2 ? -0.7 : 0.04) * r, r * 0.66, r * 0.66);
    }
    ctx.restore();
  }
}

function coin(ctx: Ctx, th: Theme, c: Cam, cn: S.Coin, r: S.Run) {
  // With a magnet, coins drift towards the runner as they get close
  let x: number = cn.lane;
  let y = cn.y;
  if (r.magnet > 0) {
    const t = Math.max(0, Math.min(1, 1 - (cn.z - r.z) / 10));
    x += (r.x - x) * t;
    y += (r.y + 0.8 - y) * t;
  }
  const at = project(c, x, y, cn.z);
  if (!at) return;
  ctx.globalAlpha = fade(at.dz);
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(Math.max(0.25, Math.abs(Math.cos(r.time * 4 + cn.z))) * at.k, at.k);
  ctx.fillStyle = 'rgba(255,236,150,0.35)';
  ctx.beginPath();
  ctx.arc(0, 0, 0.32, 0, Math.PI * 2);
  ctx.fill();
  coinShape(ctx, th.coin, 0.22);
  ctx.restore();
  ctx.globalAlpha = 1;
}

export const POWER_COLOR: Record<S.PowerKind, string> = { magnet: '#e63946', shield: '#4dabf7', double: '#f2c230', balloons: '#d63384', springs: '#40c057' };

const BALLOONS = ['#e63946', '#f2c230', '#4dabf7', '#40c057', '#d63384'];

export function powerShape(ctx: Ctx, kind: S.PowerKind, r: number) {
  if (kind === 'magnet') {
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = r * 0.45;
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.55, Math.PI, 0, true);
    ctx.stroke();
    ctx.fillStyle = '#dee2e6';
    ctx.fillRect(-r * 0.78, -r * 0.2, r * 0.45, r * 0.3);
    ctx.fillRect(r * 0.33, -r * 0.2, r * 0.45, r * 0.3);
  } else if (kind === 'shield') {
    ctx.fillStyle = '#4dabf7';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.8, -r * 0.6);
    ctx.quadraticCurveTo(r * 0.7, r * 0.5, 0, r);
    ctx.quadraticCurveTo(-r * 0.7, r * 0.5, -r * 0.8, -r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d0ebff';
    ctx.fillRect(-r * 0.1, -r * 0.6, r * 0.2, r * 1.1);
  } else if (kind === 'balloons') {
    ctx.strokeStyle = '#666';
    ctx.lineWidth = r * 0.06;
    ctx.beginPath();
    for (const [bx, by] of [
      [-0.4, -0.35],
      [0.4, -0.35],
      [0, -0.55],
    ]) {
      ctx.moveTo(0, r * 0.9);
      ctx.lineTo(bx * r, by * r);
    }
    ctx.stroke();
    [
      [-0.4, -0.35],
      [0.4, -0.35],
      [0, -0.55],
    ].forEach(([bx, by], i) => {
      ctx.fillStyle = BALLOONS[i];
      ctx.beginPath();
      ctx.ellipse(bx * r, by * r, r * 0.36, r * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (kind === 'springs') {
    ctx.strokeStyle = '#2b8a3e';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) ctx.lineTo((i % 2 ? 0.45 : -0.45) * r, (0.75 - i * 0.18) * r);
    ctx.stroke();
    ctx.fillStyle = '#40c057';
    ctx.beginPath();
    ctx.ellipse(0, -0.55 * r, r * 0.75, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.5, -r * 0.62, r, r * 0.1);
  } else {
    ctx.fillStyle = '#f2c230';
    ctx.font = `bold ${r * 1.3}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×2', 0, 0);
  }
}

function power(ctx: Ctx, c: Cam, p: S.Power, t: number) {
  const at = project(c, p.lane, 0.9 + Math.sin(t * 3) * 0.1, p.z);
  if (!at) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(at.k, at.k);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = POWER_COLOR[p.kind];
  ctx.lineWidth = 0.05;
  ctx.stroke();
  // Power icons are drawn at 1/100 scale so text sizes stay valid
  ctx.scale(0.01, 0.01);
  powerShape(ctx, p.kind, 22);
  ctx.restore();
}

// --- The runner, seen from behind ---

function runner(ctx: Ctx, c: Cam, r: S.Run, crashed: boolean, ch: Character, hop = 0) {
  const shake = r.bump > 0 ? Math.sin(r.time * 80) * 0.06 : 0;
  const ground = project(c, r.x + shake, S.floorAt(r), r.z)!;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ground.x, ground.y, ground.k * 0.32 * Math.max(0.5, 1 - r.y / 3), ground.k * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  const at = project(c, r.x + shake, r.y + hop, r.z)!;
  // Blinking for a moment after floating back down
  if (r.grace > 0 && Math.floor(r.time * 12) % 2) ctx.globalAlpha = 0.45;
  if (r.fly > 0 || (r.fly === 0 && r.grace > 1.2)) {
    // A bunch of balloons on strings above the runner
    local(ctx, at, () => {
      ctx.strokeStyle = 'rgba(60,60,60,0.8)';
      ctx.lineWidth = 0.02;
      const tops = [
        [-0.45, 2.6],
        [0, 2.9],
        [0.45, 2.6],
        [-0.22, 3.15],
        [0.25, 3.2],
      ];
      ctx.beginPath();
      for (const [bx, by] of tops) {
        ctx.moveTo(0.22, 1.05);
        ctx.lineTo(bx, by - 0.3);
      }
      ctx.stroke();
      tops.forEach(([bx, by], i) => {
        const sway = Math.sin(r.time * 2 + i) * 0.04;
        ctx.fillStyle = BALLOONS[i];
        ctx.beginPath();
        ctx.ellipse(bx + sway, by, 0.26, 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(bx + sway - 0.08, by + 0.1, 0.06, 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }
  local(ctx, at, () => {
    if (crashed) ctx.rotate(0.5);
    drawCharacter(ctx, ch, {
      swing: r.y > S.floorAt(r) + 0.01 || crashed || r.fly > 0 ? 0 : Math.sin(r.time * 14),
      tuck: r.y > S.floorAt(r) + 0.01 ? 0.18 : 0,
      slide: r.slide > 0 && !crashed,
      time: r.time,
      springs: r.springs > 0,
    });
  });
  ctx.globalAlpha = 1;
  if (r.shield > 0) {
    const mid = project(c, r.x, r.y + 0.75, r.z)!;
    ctx.strokeStyle = 'rgba(77,171,247,0.8)';
    ctx.fillStyle = 'rgba(77,171,247,0.15)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(mid.x, mid.y, mid.k * 0.5, mid.k * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/** A gold ribbon across the street where your best run ended */
function bestRibbon(ctx: Ctx, c: Cam, z: number, label: string) {
  const l = project(c, -ROAD, 0, z);
  const rr = project(c, ROAD, 0, z);
  if (!l || !rr) return;
  ctx.globalAlpha = fade(l.dz);
  // A checked line on the road
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = P(c, -ROAD + (i * 2 * ROAD) / n, 0, z);
    const b = P(c, -ROAD + ((i + 1) * 2 * ROAD) / n, 0, z + 0.4);
    ctx.fillStyle = i % 2 ? '#ffffff' : '#212529';
    ctx.fillRect(a.x, b.y, b.x - a.x, a.y - b.y);
  }
  local(ctx, project(c, 0, 0, z)!, () => {
    rect(ctx, -ROAD, 0, 0.06, 3.4, '#f1f3f5');
    rect(ctx, ROAD - 0.06, 0, 0.06, 3.4, '#f1f3f5');
    rect(ctx, -ROAD, 2.9, ROAD * 2, 0.42, '#f2c230');
    rect(ctx, -ROAD, 2.9, ROAD * 2, 0.05, '#e67700');
  });
  ctx.fillStyle = '#5c3d00';
  ctx.font = `bold ${Math.max(6, l.k * 0.3)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const mid = project(c, 0, 3.11, z)!;
  ctx.fillText(label, mid.x, mid.y);
  ctx.globalAlpha = 1;
}

const cameraFor = (r: S.Run): Cam => ({ x: r.x * 0.6, y: CAM_Y + Math.max(0, r.y - 0.4) * 0.8, z: r.z - CAM_BACK });

/** Where the runner's middle is on screen, for things like "+10" pops */
export function runnerScreen(r: S.Run) {
  return project(cameraFor(r), r.x, r.y + 1, r.z)!;
}

export interface Extras {
  character?: Character;
  /** Distance of your best run, and the word to write on its ribbon */
  best?: number;
  bestLabel?: string;
}

// --- Moon dust and shooting stars, only out in space ---

interface Mote {
  x: number;
  y: number;
  /** Distance from the runner, so the dust floats along and slowly falls behind */
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
}

interface Dust {
  time: number;
  steps: number;
  air: boolean;
  motes: Mote[];
}

/** Dust kept per run between frames; it is only for looks and never touches the game */
const dustOf = new WeakMap<S.Run, Dust>();

const onFloor = (r: S.Run) => r.y <= S.floorAt(r) + 0.02 && r.fly <= 0;

function puff(d: Dust, r: S.Run, n: number, spread: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const a = hash(seed + i, 301) * Math.PI * 2;
    const sp = (0.3 + hash(seed + i, 302) * 0.7) * spread;
    d.motes.push({
      x: r.x + (hash(seed + i, 303) - 0.5) * 0.3,
      y: S.floorAt(r) + 0.05,
      z: -0.1 + Math.sin(a) * 0.15,
      vx: Math.cos(a) * sp,
      vy: 0.35 + hash(seed + i, 304) * 0.6 * spread,
      vz: -(0.6 + hash(seed + i, 307) * 1.2),
      age: 0,
      life: 1.1 + hash(seed + i, 305) * 0.9,
      size: 0.035 + hash(seed + i, 306) * 0.05,
    });
  }
}

/** Moves the dust along to the run's current time, adding puffs for steps, landings and slides */
function updateDust(r: S.Run): Dust {
  let d = dustOf.get(r);
  const dt = d ? r.time - d.time : 0;
  if (!d || dt < 0 || dt > 0.25) {
    d = { time: r.time, steps: Math.floor((r.time * 14) / Math.PI), air: !onFloor(r), motes: [] };
    dustOf.set(r, d);
    return d;
  }
  d.time = r.time;
  if (dt === 0) return d;
  const ground = onFloor(r) && !r.over;
  const steps = Math.floor((r.time * 14) / Math.PI);
  const seed = Math.floor(r.time * 1000);
  if (ground && d.air) puff(d, r, 14, 1.4, seed);
  else if (ground && r.slide > 0) puff(d, r, 2, 0.8, seed);
  else if (ground && steps !== d.steps) puff(d, r, 3, 0.6, seed);
  d.steps = steps;
  d.air = !onFloor(r);
  for (const m of d.motes) {
    m.age += dt;
    m.x += m.vx * dt;
    m.y = Math.max(0, m.y + m.vy * dt);
    m.z += m.vz * dt;
    // Very weak gravity, so the dust hangs in the air for a long time
    m.vy -= 0.35 * dt;
    m.vx *= 1 - dt * 0.6;
  }
  d.motes = d.motes.filter((m) => m.age < m.life).slice(-120);
  return d;
}

function drawMote(ctx: Ctx, c: Cam, r: S.Run, m: Mote) {
  const at = project(c, m.x, m.y, r.z + m.z);
  if (!at) return;
  const f = m.age / m.life;
  // Fades out as it drifts back towards the camera
  const near = Math.min(1, Math.max(0, (m.z + 2.5) / 1.5));
  ctx.fillStyle = `rgba(205,208,218,${(1 - f) * 0.5 * near})`;
  ctx.beginPath();
  ctx.arc(at.x, at.y, Math.max(0.5, at.k * m.size * (1 + f)), 0, Math.PI * 2);
  ctx.fill();
}

/** Now and then a shooting star streaks across the sky */
function shootingStar(ctx: Ctx, time: number) {
  const every = 6;
  const k = Math.floor(time / every);
  const t = time - k * every - hash(k, 310) * 3;
  if (t < 0 || t > 0.7) return;
  const f = t / 0.7;
  const x0 = W * (0.1 + hash(k, 311) * 0.6);
  const y0 = HORIZON * (0.08 + hash(k, 312) * 0.3);
  const dir = hash(k, 313) < 0.5 ? 1 : -1;
  const hx = x0 + dir * f * 180;
  const hy = y0 + f * 70;
  const g = ctx.createLinearGradient(hx, hy, hx - dir * 60, hy - 24);
  g.addColorStop(0, `rgba(255,255,255,${1 - f})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx - dir * 60, hy - 24);
  ctx.stroke();
}

// --- Everything ---

export function drawRun(ctx: Ctx, th: Theme, r: S.Run, extras: Extras = {}) {
  const c = cameraFor(r);
  const ch = extras.character ?? CHARACTERS[0];
  sky(ctx, th, c);
  if (th.space) shootingStar(ctx, r.time);
  street(ctx, th, c, r.z);
  const items: Item[] = [];
  const first = Math.floor(c.z / SEG);
  const last = Math.floor((c.z + FAR) / SEG);
  for (let i = first; i <= last; i++) {
    for (const side of [-1, 1]) {
      const gap = hash(i, side + 11) < 0.16;
      if (gap) {
        const z = i * SEG + SEG / 2;
        items.push({ z, draw: () => tree(ctx, th, c, side * (WALK + 1.2), z, i) });
        continue;
      }
      // Sorted by the far end: anything on the street at the same depth is in front of the wall
      items.push({ z: (i + 1) * SEG, draw: () => building(ctx, th, c, side, i) });
    }
    // Street lamps and trees along the curb
    for (const side of [-1, 1]) {
      const z = i * SEG + (side > 0 ? 1 : 4.5);
      if (z < c.z + 0.5) continue;
      if (hash(i, side + 20) < 0.5) items.push({ z, draw: () => lamp(ctx, th, c, side * (ROAD + 0.35), z) });
      else if (hash(i, side + 30) < 0.5) items.push({ z, draw: () => tree(ctx, th, c, side * (ROAD + 0.4), z, i + side) });
    }
  }
  for (const o of r.obstacles) {
    // Anything already behind the runner is left out, so it never hides them
    if (o.gone || o.z + o.len < r.z - 0.3 || o.z > c.z + FAR) continue;
    const z = o.kind === 'block' ? Math.max(o.z, c.z + 0.4) : o.z;
    items.push({
      z,
      draw: () => {
        ctx.globalAlpha = fade(o.z - c.z);
        if (o.kind === 'block') (o.look % 3 === 2 ? stall : vehicle)(ctx, th, c, o);
        else if (o.kind === 'low') low(ctx, th, c, o);
        else high(ctx, th, c, o);
        ctx.globalAlpha = 1;
      },
    });
  }
  for (const cn of r.coins) if (!cn.taken && cn.z < c.z + FAR) items.push({ z: cn.z - 0.01, draw: () => coin(ctx, th, c, cn, r) });
  for (const p of r.powers) if (!p.taken && p.z < c.z + FAR) items.push({ z: p.z - 0.01, draw: () => power(ctx, c, p, r.time) });
  // Up on a roof or in the air, the runner is above everything around them
  // On the moon every step is a little hop
  const hop = th.space && onFloor(r) && r.slide <= 0 && !r.over ? Math.abs(Math.sin(r.time * 14)) * 0.14 : 0;
  items.push({ z: r.y > S.BLOCK_H - 0.5 ? c.z : r.z - 0.2, draw: () => runner(ctx, c, r, r.over, ch, hop) });
  if (th.space) for (const m of updateDust(r).motes) if (m.z > -2.5) items.push({ z: r.z + m.z, draw: () => drawMote(ctx, c, r, m) });
  const best = extras.best ?? 0;
  if (best > 50 && best > r.z - 0.5 && best < c.z + FAR) items.push({ z: best, draw: () => bestRibbon(ctx, c, best, extras.bestLabel ?? '') });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) it.draw();
  if (r.over) {
    ctx.fillStyle = 'rgba(200,30,30,0.25)';
    ctx.fillRect(0, 0, W, H);
  }
}
