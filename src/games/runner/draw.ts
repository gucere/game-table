/** Draws a Şehir Koşusu street in perspective, in the look of one city. */
import * as S from './sim';
import type { CoinKind, Theme } from './themes';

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
  z: number;
}

/** World point → screen point and scale (pixels per unit), or null when behind the camera */
function project(c: Cam, x: number, y: number, z: number) {
  const dz = z - c.z;
  if (dz < 0.3) return null;
  const k = FOCAL / dz;
  return { x: W / 2 + (x - c.x) * k, y: HORIZON + (CAM_Y - y) * k, k, dz };
}
const P = (c: Cam, x: number, y: number, z: number) => project(c, x, y, Math.max(z, c.z + 0.35))!;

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
  if (CAM_Y > y1) poly(ctx, [f[3], f[2], b[2], b[3]], shade(col, 0.18));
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

function sky(ctx: Ctx, th: Theme, c: Cam) {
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
  th.skyline(ctx, W, HORIZON + 1, -c.x * 12);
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
  if (near - c.z < 70) {
    const floors = Math.floor((h - 0.6) / 1.45);
    const cols = 3;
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
        poly(ctx, [P(c, X, bottom, za), P(c, X, top, za), P(c, X, top, zb), P(c, X, bottom, zb)], door ? shade(wall, -0.55) : hs.window);
        if (hs.extra === 'shutters' && !door) {
          poly(ctx, [P(c, X, bottom, za - 0.28), P(c, X, top, za - 0.28), P(c, X, top, za - 0.05), P(c, X, bottom, za - 0.05)], hs.trim);
          poly(ctx, [P(c, X, bottom, zb + 0.05), P(c, X, top, zb + 0.05), P(c, X, top, zb + 0.28), P(c, X, bottom, zb + 0.28)], hs.trim);
        } else if (!door) {
          poly(ctx, [P(c, X, bottom - 0.1, za - 0.08), P(c, X, bottom, za - 0.08), P(c, X, bottom, zb + 0.08), P(c, X, bottom - 0.1, zb + 0.08)], hs.trim);
        }
      }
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
  }
  // Cornice along the top of the wall
  poly(ctx, [P(c, X, h - 0.25, near), P(c, X, h, near), P(c, X, h, z1), P(c, X, h - 0.25, z1)], shade(hs.roof, -0.1));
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
  ctx.globalAlpha = fade(at.dz);
  local(ctx, at, () => {
    const kind = th.tree;
    if (kind === 'palm') {
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 0.18;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0.3, 2, 0.1, 4.2);
      ctx.stroke();
      ctx.fillStyle = '#3f8f4a';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(0.1 + Math.cos(a) * 0.8, 4.1 + Math.sin(a) * 0.3 - 0.2, 1, 0.22, a, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    rect(ctx, -0.1, 0, 0.2, kind === 'cypress' ? 0.6 : 1.6, '#6b4a32');
    if (kind === 'cypress') {
      ctx.fillStyle = '#3d5a2a';
      ctx.beginPath();
      ctx.ellipse(0, 2.6, 0.45, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const leaf = kind === 'autumn' ? ['#d9622b', '#e9a23b', '#b8402a'][seed % 3] : kind === 'orange' ? '#3f7d3a' : '#5a9a48';
    circle(ctx, 0, 2.3, 1.05, leaf);
    circle(ctx, -0.55, 1.9, 0.7, shade(leaf, -0.12));
    circle(ctx, 0.6, 2, 0.7, shade(leaf, 0.08));
    if (kind === 'orange') for (let i = 0; i < 6; i++) circle(ctx, Math.cos(i * 2.1) * 0.7, 2.2 + Math.sin(i * 1.7) * 0.6, 0.12, '#f08a24');
  });
  ctx.globalAlpha = 1;
}

function lamp(ctx: Ctx, th: Theme, c: Cam, x: number, z: number) {
  const at = project(c, x, 0, z);
  if (!at) return;
  ctx.globalAlpha = fade(at.dz);
  local(ctx, at, () => {
    rect(ctx, -0.05, 0, 0.1, 3, th.lamp);
    rect(ctx, -0.16, 2.9, 0.32, 0.35, th.lamp);
    rect(ctx, -0.1, 2.95, 0.2, 0.22, '#ffe9a8');
  });
  ctx.globalAlpha = 1;
}

// --- Obstacles ---

function vehicle(ctx: Ctx, th: Theme, c: Cam, o: S.Obstacle) {
  const v = th.vehicle;
  const x0 = o.lane - 0.44;
  const x1 = o.lane + 0.44;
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
  const at = kind === 'bikes' ? project(c, o.lane, 0, o.z) : box(ctx, c, x0, x1, 0, S.LOW_H, o.z, o.z + o.len, base);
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
  ctx.shadowColor = 'rgba(255,230,120,0.9)';
  ctx.shadowBlur = 8;
  coinShape(ctx, th.coin, 0.22);
  ctx.restore();
  ctx.globalAlpha = 1;
}

export const POWER_COLOR: Record<S.PowerKind, string> = { magnet: '#e63946', shield: '#4dabf7', double: '#f2c230' };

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

function runner(ctx: Ctx, c: Cam, r: S.Run, crashed: boolean) {
  const shake = r.bump > 0 ? Math.sin(r.time * 80) * 0.06 : 0;
  const ground = project(c, r.x + shake, 0, r.z)!;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ground.x, ground.y, ground.k * 0.32 * Math.max(0.5, 1 - r.y / 3), ground.k * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  const at = project(c, r.x + shake, r.y, r.z)!;
  local(ctx, at, () => {
    const t = r.time * 14;
    const swing = r.y > 0 || crashed ? 0 : Math.sin(t);
    const skin = '#f1c27d';
    const hoodie = '#ff7a3d';
    const pants = '#2f4a7a';
    if (crashed) ctx.rotate(0.5);
    if (r.slide > 0 && !crashed) {
      // Sliding: low and leaning back
      rect(ctx, -0.22, 0, 0.18, 0.18, pants);
      rect(ctx, 0.04, 0, 0.18, 0.18, pants);
      ctx.fillStyle = hoodie;
      ctx.beginPath();
      ctx.ellipse(0, 0.32, 0.26, 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      rect(ctx, -0.17, 0.2, 0.34, 0.26, '#3a7d44');
      circle(ctx, 0, 0.55, 0.14, '#3b2a20');
      rect(ctx, -0.15, 0.58, 0.3, 0.06, '#1f6fb8');
      return;
    }
    const tuck = r.y > 0 ? 0.18 : 0;
    // Legs
    rect(ctx, -0.17, tuck + Math.max(0, swing) * 0.15, 0.14, 0.62 - tuck, pants);
    rect(ctx, 0.03, tuck + Math.max(0, -swing) * 0.15, 0.14, 0.62 - tuck, pants);
    rect(ctx, -0.19, tuck + Math.max(0, swing) * 0.15, 0.17, 0.09, '#f8f9fa');
    rect(ctx, 0.02, tuck + Math.max(0, -swing) * 0.15, 0.17, 0.09, '#f8f9fa');
    // Arms
    rect(ctx, -0.3, 0.75 + swing * 0.1, 0.1, 0.38, hoodie);
    rect(ctx, 0.2, 0.75 - swing * 0.1, 0.1, 0.38, hoodie);
    circle(ctx, -0.25, 0.74 + swing * 0.1, 0.055, skin);
    circle(ctx, 0.25, 0.74 - swing * 0.1, 0.055, skin);
    // Body and backpack
    rect(ctx, -0.22, 0.6, 0.44, 0.58, hoodie);
    rect(ctx, -0.17, 0.66, 0.34, 0.42, '#3a7d44');
    rect(ctx, -0.17, 0.98, 0.34, 0.06, '#2c5f34');
    // Head with a cap, from behind
    circle(ctx, 0, 1.32, 0.16, '#3b2a20');
    ctx.fillStyle = '#1f6fb8';
    ctx.beginPath();
    ctx.arc(0, 1.36, 0.165, 0, Math.PI);
    ctx.fill();
    circle(ctx, -0.16, 1.3, 0.04, skin);
    circle(ctx, 0.16, 1.3, 0.04, skin);
  });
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

// --- Everything ---

export function drawRun(ctx: Ctx, th: Theme, r: S.Run) {
  const c: Cam = { x: r.x * 0.6, z: r.z - CAM_BACK };
  sky(ctx, th, c);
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
    if (o.gone || o.z + o.len < c.z + 0.4 || o.z > c.z + FAR) continue;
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
  items.push({ z: r.z - 0.2, draw: () => runner(ctx, c, r, r.over) });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) it.draw();
  if (r.over) {
    ctx.fillStyle = 'rgba(200,30,30,0.25)';
    ctx.fillRect(0, 0, W, H);
  }
}
