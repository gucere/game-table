/**
 * Şehir Koşusu: run down a street in three lanes, jumping, sliding and dodging.
 * Pure simulation in world units (one lane is one unit wide), no drawing.
 */

export type Lane = -1 | 0 | 1;
/** low: jump over it · high: slide under it · block: a vehicle or stall, change lanes (or run on its roof) */
export type ObstacleKind = 'low' | 'high' | 'block';
/** Tools: a magnet for treats, a shield for one crash, ×2 points, balloons that lift you up, spring shoes */
export type PowerKind = 'magnet' | 'shield' | 'double' | 'balloons' | 'springs';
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
  /** Whether tools appear on the street */
  tools: boolean;
  /** Distance run */
  z: number;
  speed: number;
  /** Sideways position, easing towards `lane` */
  x: number;
  lane: Lane;
  /** Height of the feet, and upwards speed */
  y: number;
  vy: number;
  /** Seconds of sliding left */
  slide: number;
  /** Seconds of a "can't go there" wobble left */
  bump: number;
  /** A jump pressed just before landing, kept for a moment */
  jumpBuffer: number;
  obstacles: Obstacle[];
  coins: Coin[];
  powers: Power[];
  coinCount: number;
  score: number;
  /** Seconds left on each tool, and shield charges */
  magnet: number;
  double: number;
  shield: number;
  fly: number;
  springs: number;
  /** Seconds of safety after floating back down */
  grace: number;
  /** The tool picked up most recently */
  lastPower: PowerKind | null;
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
export const FLY_Y = 5;
const GRAVITY = 32;
const JUMP_V = 10;
/** Spring shoes jump high enough to land on a tram roof */
const SPRING_V = 14.8;
const SLIDE_TIME = 0.6;
export const START_SPEED = 13;
export const MAX_SPEED = 34;
/** How far ahead the street is laid out */
export const AHEAD = 110;
const HALF_DEPTH = 0.35;
/** Physics runs in small steps so nothing is skipped at top speed */
const SUBSTEP = 1 / 120;
export const TOOL_TIME: Record<PowerKind, number> = { magnet: 10, double: 10, shield: 1, balloons: 6, springs: 10 };
const ROOF_SNAP = 0.15;

export const speedAt = (z: number) => Math.min(MAX_SPEED, START_SPEED + z * 0.011);

export function newRun(random: () => number, tools = true): Run {
  const r: Run = {
    tools,
    z: 0,
    speed: START_SPEED,
    x: 0,
    lane: 0,
    y: 0,
    vy: 0,
    slide: 0,
    bump: 0,
    jumpBuffer: 0,
    obstacles: [],
    coins: [],
    powers: [],
    coinCount: 0,
    score: 0,
    magnet: 0,
    double: 0,
    shield: 0,
    fly: 0,
    springs: 0,
    grace: 0,
    lastPower: null,
    time: 0,
    nextRow: 30,
    nextPower: 220,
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
const TOOL_KINDS: PowerKind[] = ['magnet', 'shield', 'double', 'balloons', 'springs'];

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
    // Coins in a lane that is free here, or over a low one (stopping short of where the next row may go)
    const free = LANES.filter((l) => !lanes.includes(l));
    const coinLane = free.length ? pick(r, free) : (lanes.find((l) => r.obstacles.some((o) => o.z === z0 && o.lane === l && o.kind === 'low')) ?? null);
    const room = Math.floor((end + 7 - (z0 - 6)) / 2) + 1;
    if (coinLane !== null && r.random() < 0.8) coinLine(r, coinLane, z0 - 6, Math.min(room, 6 + Math.floor(r.random() * 5)));
    // Tools now and then, in a free lane between rows
    if (r.tools && z0 > r.nextPower && free.length) {
      r.powers.push({ lane: pick(r, free), z: z0 - 8, kind: pick(r, TOOL_KINDS) });
      r.nextPower = z0 + 300 + r.random() * 260;
    }
    // The gap is measured in time, so there is always room to react
    const gap = speed * (0.85 + r.random() * 0.6 - level * 0.2);
    r.nextRow = end + Math.max(9, gap);
  }
}

const overlaps = (r: Run, o: Obstacle) => r.z + HALF_DEPTH > o.z && r.z - HALF_DEPTH < o.z + o.len;
const near = (r: Run, lane: number) => Math.abs(r.x - lane) < 0.55;

/** A vehicle or stall right under or beside the runner in this lane */
const blockAt = (r: Run, lane: number) => r.obstacles.find((o) => !o.gone && o.kind === 'block' && o.lane === lane && overlaps(r, o));

/** What the runner stands on: the street, or a roof they are already up on */
export function floorAt(r: Run): number {
  if (r.y < BLOCK_H - ROOF_SNAP) return 0;
  const lane = Math.round(r.x);
  return near(r, lane) && blockAt(r, lane) ? BLOCK_H : 0;
}

const onFloor = (r: Run) => r.fly <= 0 && r.y <= floorAt(r) + 0.001 && r.vy <= 0;

export function act(r: Run, a: Action) {
  if (r.over) return;
  if (a === 'left' || a === 'right') {
    const to = r.lane + (a === 'left' ? -1 : 1);
    if (to < -1 || to > 1) return;
    // Up on a roof or in the air above one, the side is open
    if (r.y < BLOCK_H - ROOF_SNAP && blockAt(r, to)) {
      r.bump = 0.25;
      return;
    }
    r.lane = to as Lane;
  } else if (a === 'jump') {
    if (r.fly > 0) return;
    if (onFloor(r)) {
      r.vy = r.springs > 0 ? SPRING_V : JUMP_V;
      r.slide = 0;
      r.jumpBuffer = 0;
    } else r.jumpBuffer = 0.15;
  } else if (a === 'slide') {
    if (r.fly > 0) return;
    r.slide = SLIDE_TIME;
    r.jumpBuffer = 0;
    // Sliding in the air drops you down quickly
    if (r.y > floorAt(r)) r.vy = Math.min(r.vy, -JUMP_V * 1.2);
  }
}

export type RunEvent = 'coin' | 'power' | 'jump' | 'shield' | 'crash' | 'land';

/** Lays a trail of treats up in the sky for a balloon ride */
function skyTrail(r: Run) {
  const from = r.z + 14;
  const to = r.z + speedAt(r.z) * TOOL_TIME.balloons - 4;
  let lane: Lane = r.lane;
  for (let z = from, i = 0; z < to; z += 2.2, i++) {
    if (i % 8 === 7) lane = pick(r, LANES.filter((l) => Math.abs(l - lane) === 1));
    r.coins.push({ lane, z, y: FLY_Y + 0.6 });
  }
}

function tick(r: Run, h: number, events: RunEvent[]) {
  r.time += h;
  r.speed = speedAt(r.z);
  const dz = r.speed * h;
  r.z += dz;
  const mult = r.double > 0 ? 2 : 1;
  r.score += dz * mult;
  // Sideways: ease into the new lane
  r.x += (r.lane - r.x) * (1 - Math.exp(-h * 18));
  if (Math.abs(r.lane - r.x) < 0.005) r.x = r.lane;
  // Up and down
  if (r.fly > 0) {
    r.fly = Math.max(0, r.fly - h);
    r.y += (FLY_Y - r.y) * (1 - Math.exp(-h * 3));
    r.vy = 0;
    if (r.fly === 0) r.grace = 1.4;
  } else {
    const wasUp = r.y > 0.001;
    const floor = floorAt(r);
    r.vy -= GRAVITY * h;
    r.y += r.vy * h;
    if (r.y <= floor) {
      r.y = floor;
      if (r.vy < 0) {
        if (wasUp && r.vy < -4) events.push('land');
        r.vy = 0;
      }
      if (r.jumpBuffer > 0) {
        r.vy = r.springs > 0 ? SPRING_V : JUMP_V;
        r.jumpBuffer = 0;
        r.slide = 0;
      }
    }
  }
  r.slide = Math.max(0, r.slide - h);
  r.bump = Math.max(0, r.bump - h);
  r.jumpBuffer = Math.max(0, r.jumpBuffer - h);
  r.magnet = Math.max(0, r.magnet - h);
  r.double = Math.max(0, r.double - h);
  r.springs = Math.max(0, r.springs - h);
  r.grace = Math.max(0, r.grace - h);

  const height = r.slide > 0 ? SLIDE_H : PLAYER_H;
  if (r.fly <= 0 && r.grace <= 0) {
    for (const o of r.obstacles) {
      if (o.gone || !near(r, o.lane) || !overlaps(r, o)) continue;
      const hit =
        (o.kind === 'block' && r.y < BLOCK_H - ROOF_SNAP) ||
        (o.kind === 'low' && r.y < LOW_H) ||
        (o.kind === 'high' && r.y < HIGH_TOP && r.y + height > HIGH_BOTTOM);
      if (!hit) continue;
      if (r.shield > 0) {
        r.shield--;
        o.gone = true;
        events.push('shield');
      } else {
        r.over = true;
        events.push('crash');
        return;
      }
    }
  }
  for (const c of r.coins) {
    if (c.taken || Math.abs(c.z - r.z) > 0.7) continue;
    const reach = (r.magnet > 0 && Math.abs(c.y - r.y) < 3) || (near(r, c.lane) && Math.abs(r.y + height / 2 - c.y) < 1.1);
    if (!reach) continue;
    c.taken = true;
    r.coinCount++;
    r.score += 10 * mult;
    events.push('coin');
  }
  for (const p of r.powers) {
    if (p.taken || Math.abs(p.z - r.z) > 0.7 || !near(r, p.lane) || r.y > 3) continue;
    p.taken = true;
    r.lastPower = p.kind;
    if (p.kind === 'shield') r.shield = 1;
    else if (p.kind === 'balloons') {
      r.fly = TOOL_TIME.balloons;
      r.slide = 0;
      skyTrail(r);
    } else r[p.kind] = TOOL_TIME[p.kind];
    events.push('power');
  }
}

export function step(r: Run, dt: number, actions: Action[] = []): RunEvent[] {
  const events: RunEvent[] = [];
  if (r.over) return events;
  for (const a of actions) {
    const before = r.vy;
    act(r, a);
    if (a === 'jump' && r.vy > before) events.push('jump');
  }
  const n = Math.max(1, Math.ceil(dt / SUBSTEP - 1e-9));
  for (let i = 0; i < n && !r.over; i++) tick(r, dt / n, events);
  // Forget what's behind, lay out what's ahead
  const behind = r.z - 8;
  r.obstacles = r.obstacles.filter((o) => o.z + o.len > behind);
  r.coins = r.coins.filter((c) => c.z > behind && !c.taken);
  r.powers = r.powers.filter((p) => p.z > behind && !p.taken);
  layOut(r);
  return events;
}

export const finalScore = (r: Run) => Math.floor(r.score);
