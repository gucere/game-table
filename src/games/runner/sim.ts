/**
 * Şehir Koşusu: run down a street in three lanes, jumping, sliding and dodging.
 * Pure simulation in world units (one lane is one unit wide), no drawing.
 */

export type Lane = -1 | 0 | 1;
/** low: jump over it · high: slide under it · block: a vehicle or stall, change lanes */
export type ObstacleKind = 'low' | 'high' | 'block';
export type PowerKind = 'magnet' | 'shield' | 'double';
export type Action = 'left' | 'right' | 'jump' | 'slide';

export interface Obstacle {
  lane: Lane;
  /** Distance of its near edge */
  z: number;
  /** How far it reaches back */
  len: number;
  kind: ObstacleKind;
  /** Which look of this kind, so the same street varies */
  look: number;
  /** Knocked aside by a shield */
  gone?: boolean;
}
export interface Coin {
  lane: Lane;
  z: number;
  y: number;
  taken?: boolean;
}
export interface Power {
  lane: Lane;
  z: number;
  kind: PowerKind;
  taken?: boolean;
}

export interface Run {
  /** Distance run */
  z: number;
  speed: number;
  /** Sideways position, sliding towards `lane` */
  x: number;
  lane: Lane;
  /** Height of the feet, and upwards speed */
  y: number;
  vy: number;
  /** Seconds of sliding left */
  slide: number;
  /** Seconds of a "can't go there" wobble left */
  bump: number;
  obstacles: Obstacle[];
  coins: Coin[];
  powers: Power[];
  coinCount: number;
  score: number;
  /** Seconds left on each power, and shield charges */
  magnet: number;
  double: number;
  shield: number;
  /** Seconds since the start, for animations */
  time: number;
  /** Where the next row of obstacles goes */
  nextRow: number;
  nextPower: number;
  over: boolean;
  random: () => number;
}

export const PLAYER_H = 1.5;
export const SLIDE_H = 0.65;
export const LOW_H = 0.65;
export const HIGH_BOTTOM = 0.95;
export const HIGH_TOP = 2.1;
export const BLOCK_H = 2.3;
const GRAVITY = 32;
const JUMP_V = 10;
const SLIDE_TIME = 0.6;
const LANE_SPEED = 11;
export const START_SPEED = 13;
export const MAX_SPEED = 34;
/** How far ahead the street is laid out */
export const AHEAD = 110;
const HALF_DEPTH = 0.35;

export const speedAt = (z: number) => Math.min(MAX_SPEED, START_SPEED + z * 0.011);

export function newRun(random: () => number): Run {
  const r: Run = {
    z: 0,
    speed: START_SPEED,
    x: 0,
    lane: 0,
    y: 0,
    vy: 0,
    slide: 0,
    bump: 0,
    obstacles: [],
    coins: [],
    powers: [],
    coinCount: 0,
    score: 0,
    magnet: 0,
    double: 0,
    shield: 0,
    time: 0,
    nextRow: 30,
    nextPower: 260,
    over: false,
    random,
  };
  // A clear stretch with a few coins to start
  for (let i = 0; i < 8; i++) r.coins.push({ lane: 0, z: 12 + i * 2, y: 0.6 });
  layOut(r);
  return r;
}

const pick = <T>(r: Run, xs: readonly T[]): T => xs[Math.floor(r.random() * xs.length) % xs.length];
const LANES: Lane[] = [-1, 0, 1];

/** A line of coins along a lane, arcing over anything low in the way */
function coinLine(r: Run, lane: Lane, from: number, count: number) {
  for (let i = 0; i < count; i++) {
    const z = from + i * 2;
    const low = r.obstacles.find((o) => o.lane === lane && o.kind === 'low' && Math.abs(o.z - z) < 3.2);
    const y = low ? 0.6 + 1.3 * Math.max(0, 1 - Math.abs(low.z + 0.25 - z) / 3.2) : 0.6;
    if (r.obstacles.some((o) => o.lane === lane && o.kind !== 'low' && z > o.z - 1 && z < o.z + o.len + 1)) continue;
    r.coins.push({ lane, z, y });
  }
}

/** Fills the street with rows of obstacles up to AHEAD past the runner */
function layOut(r: Run) {
  while (r.nextRow < r.z + AHEAD) {
    const z0 = r.nextRow;
    const speed = speedAt(z0);
    const level = Math.min(1, z0 / 2500);
    // How many lanes get something, and how many of those may be vehicles (never all three)
    const busy = r.random() < 0.25 + level * 0.5 ? (r.random() < 0.35 + level * 0.35 ? 3 : 2) : 1;
    const lanes = [...LANES].sort(() => r.random() - 0.5).slice(0, busy);
    let blocks = 0;
    let end = z0;
    for (const lane of lanes) {
      const roll = r.random();
      let kind: ObstacleKind = roll < 0.4 ? 'block' : roll < 0.72 ? 'low' : 'high';
      if (kind === 'block' && blocks >= 2) kind = r.random() < 0.5 ? 'low' : 'high';
      if (kind === 'block') blocks++;
      const len = kind === 'block' ? pick(r, [3, 4.5, 6, 9]) : kind === 'low' ? 0.5 : 0.3;
      r.obstacles.push({ lane, z: z0, len, kind, look: Math.floor(r.random() * 4) });
      end = Math.max(end, z0 + len);
    }
    // Coins in a lane that is free here, or over a low one
    const free = LANES.filter((l) => !lanes.includes(l));
    const coinLane = free.length ? pick(r, free) : (lanes.find((l) => r.obstacles.some((o) => o.z === z0 && o.lane === l && o.kind === 'low')) ?? null);
    // (stopping short of where the next row may go)
    const room = Math.floor((end + 7 - (z0 - 6)) / 2) + 1;
    if (coinLane !== null && r.random() < 0.8) coinLine(r, coinLane, z0 - 6, Math.min(room, 6 + Math.floor(r.random() * 5)));
    // Powers now and then, in a free lane between rows
    if (z0 > r.nextPower && free.length) {
      r.powers.push({ lane: pick(r, free), z: z0 - 8, kind: pick(r, ['magnet', 'shield', 'double'] as const) });
      r.nextPower = z0 + 380 + r.random() * 300;
    }
    // The gap is measured in time, so there is always room to react
    const gap = speed * (0.85 + r.random() * 0.6 - level * 0.2);
    r.nextRow = end + Math.max(9, gap);
  }
}

/** Is a vehicle sitting in this lane right beside the runner? */
const blockedAt = (r: Run, lane: number) =>
  r.obstacles.some((o) => !o.gone && o.kind === 'block' && o.lane === lane && r.z + HALF_DEPTH > o.z && r.z - HALF_DEPTH < o.z + o.len);

export function act(r: Run, a: Action) {
  if (r.over) return;
  if (a === 'left' || a === 'right') {
    const to = r.lane + (a === 'left' ? -1 : 1);
    if (to < -1 || to > 1) return;
    if (blockedAt(r, to)) {
      r.bump = 0.25;
      return;
    }
    r.lane = to as Lane;
  } else if (a === 'jump') {
    if (r.y <= 0.001) {
      r.vy = JUMP_V;
      r.slide = 0;
    }
  } else if (a === 'slide') {
    r.slide = SLIDE_TIME;
    // Sliding in the air drops you down quickly
    if (r.y > 0) r.vy = Math.min(r.vy, -JUMP_V * 1.2);
  }
}

export type RunEvent = 'coin' | 'power' | 'jump' | 'shield' | 'crash';

export function step(r: Run, dt: number, actions: Action[] = []): RunEvent[] {
  const events: RunEvent[] = [];
  if (r.over) return events;
  for (const a of actions) {
    const before = r.vy;
    act(r, a);
    if (a === 'jump' && r.vy > before && r.y <= 0.001) events.push('jump');
  }
  r.time += dt;
  r.speed = speedAt(r.z);
  const dz = r.speed * dt;
  r.z += dz;
  const mult = r.double > 0 ? 2 : 1;
  r.score += dz * mult;
  // Sideways, up and down
  const dx = r.lane - r.x;
  r.x += Math.sign(dx) * Math.min(Math.abs(dx), LANE_SPEED * dt);
  r.vy -= GRAVITY * dt;
  r.y = Math.max(0, r.y + r.vy * dt);
  if (r.y === 0 && r.vy < 0) r.vy = 0;
  r.slide = Math.max(0, r.slide - dt);
  r.bump = Math.max(0, r.bump - dt);
  r.magnet = Math.max(0, r.magnet - dt);
  r.double = Math.max(0, r.double - dt);

  const height = r.slide > 0 ? SLIDE_H : PLAYER_H;
  const near = (lane: number) => Math.abs(r.x - lane) < 0.55;
  for (const o of r.obstacles) {
    if (o.gone || !near(o.lane) || r.z + HALF_DEPTH < o.z || r.z - HALF_DEPTH > o.z + o.len) continue;
    const hit = o.kind === 'block' || (o.kind === 'low' && r.y < LOW_H) || (o.kind === 'high' && r.y + height > HIGH_BOTTOM);
    if (!hit) continue;
    if (r.shield > 0) {
      r.shield--;
      o.gone = true;
      events.push('shield');
    } else {
      r.over = true;
      events.push('crash');
      return events;
    }
  }
  for (const c of r.coins) {
    if (c.taken || Math.abs(c.z - r.z) > 0.7) continue;
    const reach = r.magnet > 0 || (near(c.lane) && Math.abs(r.y + height / 2 - c.y) < 1.1);
    if (!reach) continue;
    c.taken = true;
    r.coinCount++;
    r.score += 10 * mult;
    events.push('coin');
  }
  for (const p of r.powers) {
    if (p.taken || Math.abs(p.z - r.z) > 0.7 || !near(p.lane)) continue;
    p.taken = true;
    if (p.kind === 'magnet') r.magnet = 10;
    else if (p.kind === 'double') r.double = 10;
    else r.shield = 1;
    events.push('power');
  }
  // Forget what's behind, lay out what's ahead
  const behind = r.z - 8;
  r.obstacles = r.obstacles.filter((o) => o.z + o.len > behind);
  r.coins = r.coins.filter((c) => c.z > behind && !c.taken);
  r.powers = r.powers.filter((p) => p.z > behind && !p.taken);
  layOut(r);
  return events;
}

export const finalScore = (r: Run) => Math.floor(r.score);
