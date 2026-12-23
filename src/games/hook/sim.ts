/**
 * Hazine Kancası: an otter in a mine cart swings a hook over a cave full of treasure. Fire the
 * hook, reel in what it catches before the lamp oil (the clock) runs out, and reach the goal to
 * go deeper. Pure simulation, no drawing.
 */

export const W = 640;
export const H = 560;
/** Where the rope hangs from */
export const PIVOT = { x: W / 2, y: 104 };
/** Top of the diggable ground */
export const GROUND = 128;
export const LEVEL_TIME = 60;
const REST = 34;
const SWING = 1.22;
const OUT_SPEED = 380;
const BACK_SPEED = 520;

export type Kind =
  | 'gold-s'
  | 'gold-m'
  | 'gold-l'
  | 'rock-s'
  | 'rock-l'
  | 'gem'
  | 'geode'
  | 'chest'
  | 'bone'
  | 'beetle'
  | 'egg'
  | 'ice'
  | 'pearl'
  | 'mushroom'
  | 'snail'
  | 'amphora'
  | 'crown'
  | 'meteor'
  | 'hourglass'
  | 'map';

interface KindInfo {
  r: number;
  value: number;
  /** How hard it is to pull up: 1 is light */
  weight: number;
}
export const KINDS: Record<Kind, KindInfo> = {
  'gold-s': { r: 12, value: 50, weight: 1.3 },
  'gold-m': { r: 21, value: 150, weight: 2.3 },
  'gold-l': { r: 36, value: 500, weight: 5 },
  'rock-s': { r: 16, value: 15, weight: 2.6 },
  'rock-l': { r: 29, value: 40, weight: 6.5 },
  gem: { r: 10, value: 600, weight: 1 },
  geode: { r: 16, value: 0, weight: 2.2 },
  chest: { r: 21, value: 0, weight: 4 },
  bone: { r: 17, value: 120, weight: 2 },
  beetle: { r: 11, value: 250, weight: 1 },
  egg: { r: 15, value: 350, weight: 2.4 },
  ice: { r: 22, value: 700, weight: 4.2 },
  pearl: { r: 9, value: 450, weight: 1 },
  mushroom: { r: 12, value: 60, weight: 0.9 },
  snail: { r: 12, value: 400, weight: 1.4 },
  amphora: { r: 18, value: 280, weight: 2.6 },
  crown: { r: 15, value: 1000, weight: 2.2 },
  meteor: { r: 24, value: 850, weight: 5.5 },
  hourglass: { r: 11, value: 0, weight: 1 },
  map: { r: 12, value: 0, weight: 0.8 },
};

/** Things that walk about instead of sitting still */
export const MOVERS: Kind[] = ['beetle', 'snail'];

/** Each level is a different part of the cave; after the tenth they come round again, harder */
export interface Depth {
  id: string;
  name: string;
  /** Extra things buried here: kind and how many */
  extra: [Kind, number][];
  /** A bonus level with lots of gold and few rocks */
  rush?: boolean;
}
export const DEPTHS: Depth[] = [
  { id: 'topsoil', name: 'Topsoil', extra: [] },
  { id: 'clay', name: 'Red clay', extra: [['egg', 2], ['bone', 1]] },
  { id: 'slate', name: 'Slate mine', extra: [['geode', 1], ['rock-l', 1]] },
  { id: 'amethyst', name: 'Amethyst vein', extra: [['geode', 2], ['gem', 1]] },
  { id: 'rush', name: 'Gold rush', extra: [['gold-m', 4], ['gold-s', 4], ['gold-l', 1]], rush: true },
  { id: 'ice', name: 'Ice cave', extra: [['ice', 2], ['pearl', 2]] },
  { id: 'grotto', name: 'Glow grotto', extra: [['mushroom', 5], ['snail', 2], ['pearl', 1]] },
  { id: 'ruins', name: 'Lost ruins', extra: [['amphora', 3], ['crown', 1]] },
  { id: 'lava', name: 'Lava depths', extra: [['meteor', 2], ['rock-l', 2], ['gem', 1]] },
  { id: 'heart', name: 'Crystal heart', extra: [['gem', 3], ['geode', 2]] },
];
export const depthOf = (level: number) => DEPTHS[(level - 1) % DEPTHS.length];

export interface Item {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  r: number;
  value: number;
  /** A chest sometimes holds a pickaxe as well */
  pick?: boolean;
  /** Beetles walk between these */
  vx?: number;
  minX?: number;
  maxX?: number;
  /** Shape seed for drawing */
  seed: number;
}

export type Boost = 'reel' | 'lamp' | 'time' | 'picks' | 'polish';
export const BOOSTS: Boost[] = ['reel', 'lamp', 'time', 'picks', 'polish'];

export interface Float {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export interface Hook {
  /** Radians from straight down; positive swings right */
  angle: number;
  len: number;
  state: 'swing' | 'out' | 'back';
  carry: Item | null;
  /** Swing clock, only runs while swinging */
  t: number;
}

export interface Mine {
  level: number;
  money: number;
  goal: number;
  time: number;
  items: Item[];
  hook: Hook;
  picks: number;
  /** Boosts for this level only (picks are kept for good) */
  boosts: Boost[];
  phase: 'play' | 'shop' | 'over';
  /** Three boosts on offer between levels */
  offer: Boost[];
  floats: Float[];
  sparks: Spark[];
  /** Seconds the "Level n" banner stays up */
  banner: number;
  /** How far the crank has turned, for drawing */
  crank: number;
  /** The treasure map was found: mystery values are shown */
  revealed: boolean;
  /** Everything brought up, by kind */
  haul: Partial<Record<Kind, number>>;
  random: () => number;
}

export interface Input {
  fire: boolean;
  pick: boolean;
}

export type MineEvent = 'fire' | 'grab' | 'miss' | 'cash' | 'big' | 'smash' | 'bonus' | 'time-up' | 'level' | 'over';

/** Money you must have reached by the end of this level */
export function goalFor(level: number): number {
  let g = 0;
  // Steeper at first, then gentler, so a long run stays possible in a minute a level
  for (let i = 1; i <= level; i++) g += 400 + 250 * Math.min(i, 12) + 50 * Math.max(0, i - 12);
  return g;
}

export function tip(h: Hook) {
  return { x: PIVOT.x + Math.sin(h.angle) * h.len, y: PIVOT.y + Math.cos(h.angle) * h.len };
}

/** Fills the cave for a level: more of everything, and the good stuff deeper down */
export function generate(level: number, random: () => number): Item[] {
  const depth = depthOf(level);
  const rocks = depth.rush ? 0.5 : 1;
  const plan: [Kind, number, number][] = [
    // kind, how many, how deep it may start (0 top .. 1 bottom)
    ['gold-l', Math.min(4, 1 + Math.floor(level / 2)), 0.45],
    ['gold-m', 3 + Math.min(3, Math.floor(level / 2)), 0.15],
    ['gold-s', 4, 0],
    ['rock-l', Math.round((1 + Math.min(3, Math.floor(level / 2))) * rocks), 0.1],
    ['rock-s', Math.round((3 + Math.min(4, level - 1)) * rocks), 0],
    ['gem', level >= 2 ? Math.min(3, Math.floor(level / 2)) : 0, 0.7],
    ['geode', 1 + (level >= 3 ? 1 : 0), 0.3],
    ['chest', level >= 2 ? 1 : 0, 0.6],
    ['bone', 1, 0.2],
    ['beetle', level >= 2 ? Math.min(3, level - 1) : 0, 0.35],
  ];
  const deep: Partial<Record<Kind, number>> = { egg: 0.4, ice: 0.5, pearl: 0.55, snail: 0.3, amphora: 0.35, crown: 0.75, meteor: 0.6, mushroom: 0.05 };
  // The rarest things go in first, so a crowded cave squeezes out pebbles rather than crowns
  for (const [kind, n] of depth.extra) plan.unshift([kind, n, deep[kind] ?? plan.find((p) => p[0] === kind)?.[2] ?? 0.2]);
  if (level >= 2 && random() < 0.55) plan.push(['hourglass', 1, 0.3]);
  if (plan.some(([k, n]) => (k === 'geode' || k === 'chest') && n > 0) && random() < 0.4) plan.push(['map', 1, 0.15]);
  const items: Item[] = [];
  let id = 1;
  const top = GROUND + 40;
  const bottom = H - 16;
  for (const [kind, n, depth] of plan) {
    const { r, value } = KINDS[kind];
    for (let k = 0; k < n; k++) {
      for (let tries = 0; tries < 80; tries++) {
        const x = r + 8 + random() * (W - 2 * r - 16);
        const lo = top + depth * (bottom - top - r);
        const y = lo + random() * Math.max(0, bottom - r - lo);
        // Keep a clear column right under the cart, and room between things
        if (Math.abs(x - PIVOT.x) < 30 && y < top + 60) continue;
        if (items.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 10)) continue;
        const it: Item = { id: id++, kind, x, y, r, value, seed: Math.floor(random() * 1e6) };
        if (kind === 'geode') it.value = 50 + Math.round(random() * 13) * 50;
        if (kind === 'chest') {
          it.value = 300 + Math.round(random() * 12) * 50;
          it.pick = random() < 0.4;
        }
        if (MOVERS.includes(kind)) {
          const span = 90 + random() * 120;
          it.minX = Math.max(r + 4, x - span / 2);
          it.maxX = Math.min(W - r - 4, x + span / 2);
          const speed = kind === 'snail' ? 12 + random() * 8 : 40 + random() * 30 + Math.min(level, 15) * 4;
          it.vx = (random() < 0.5 ? -1 : 1) * speed;
        }
        items.push(it);
        break;
      }
    }
  }
  return items;
}

export function newMine(random: () => number = Math.random): Mine {
  return {
    level: 1,
    money: 0,
    goal: goalFor(1),
    time: LEVEL_TIME,
    items: generate(1, random),
    hook: { angle: 0, len: REST, state: 'swing', carry: null, t: 0 },
    picks: 1,
    boosts: [],
    phase: 'play',
    offer: [],
    floats: [],
    sparks: [],
    banner: 1.6,
    crank: 0,
    revealed: false,
    haul: {},
    random,
  };
}

/** What an item is worth with this level's boosts */
export function worth(m: Mine, it: Item): number {
  let v = it.value;
  if ((it.kind === 'geode' || it.kind === 'chest') && m.boosts.includes('lamp')) v *= 2;
  if (it.kind === 'gem' && m.boosts.includes('polish')) v = Math.round(v * 1.5);
  return v;
}

function burst(m: Mine, x: number, y: number, color: string, n: number) {
  for (let i = 0; i < n; i++) {
    const a = m.random() * Math.PI * 2;
    const sp = 60 + m.random() * 160;
    m.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.5 + m.random() * 0.5, color });
  }
}

const ITEM_COLOR: Record<Kind, string> = {
  'gold-s': '#ffd43b',
  'gold-m': '#ffd43b',
  'gold-l': '#ffd43b',
  'rock-s': '#adb5bd',
  'rock-l': '#adb5bd',
  gem: '#66d9e8',
  geode: '#b197fc',
  chest: '#e9b949',
  bone: '#f1f3f5',
  beetle: '#c0eb75',
  egg: '#f1e3c6',
  ice: '#a5d8ff',
  pearl: '#fff0f6',
  mushroom: '#63e6be',
  snail: '#d0bfff',
  amphora: '#d9480f',
  crown: '#ffd43b',
  meteor: '#ff922b',
  hourglass: '#e9b949',
  map: '#f3e3b8',
};

/** Three different boosts to pick from, never offering more picks to someone who has plenty */
function makeOffer(m: Mine): Boost[] {
  const pool = BOOSTS.filter((b) => !(b === 'picks' && m.picks >= 4));
  const out: Boost[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(m.random() * pool.length), 1)[0]);
  return out;
}

export function step(m: Mine, dt: number, input: Input): MineEvent[] {
  const ev: MineEvent[] = [];
  for (const s of m.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 420 * dt;
    s.life -= dt;
  }
  m.sparks = m.sparks.filter((s) => s.life > 0);
  for (const f of m.floats) {
    f.y -= 40 * dt;
    f.life -= dt;
  }
  m.floats = m.floats.filter((f) => f.life > 0);
  if (m.phase !== 'play') {
    input.fire = input.pick = false;
    return ev;
  }
  if (m.banner > 0) m.banner -= dt;

  // Beetles scurry back and forth
  for (const it of m.items) {
    if (!MOVERS.includes(it.kind) || it === m.hook.carry) continue;
    it.x += it.vx! * dt;
    if (it.x < it.minX!) (it.x = it.minX!), (it.vx = Math.abs(it.vx!));
    if (it.x > it.maxX!) (it.x = it.maxX!), (it.vx = -Math.abs(it.vx!));
  }

  const h = m.hook;
  if (h.state === 'swing') {
    h.t += dt;
    h.angle = Math.sin(h.t * 1.9) * SWING;
    if (input.fire) {
      h.state = 'out';
      ev.push('fire');
    }
  } else if (h.state === 'out') {
    h.len += OUT_SPEED * dt;
    const p = tip(h);
    const hit = m.items.find((it) => Math.hypot(it.x - p.x, it.y - p.y) < it.r + 7);
    if (hit) {
      h.carry = hit;
      h.state = 'back';
      ev.push('grab');
      burst(m, p.x, p.y, 'rgba(210,180,140,0.9)', 6);
    } else if (p.x < 0 || p.x > W || p.y > H) {
      h.state = 'back';
      ev.push('miss');
    }
  } else {
    const reel = m.boosts.includes('reel') ? 1.4 : 1;
    const weight = h.carry ? KINDS[h.carry.kind].weight : 0.6;
    const speed = (BACK_SPEED * reel) / weight;
    h.len = Math.max(REST, h.len - speed * dt);
    m.crank += speed * dt * 0.05;
    if (input.pick && h.carry && m.picks > 0) {
      // Smash whatever is on the hook and reel in fast
      m.picks--;
      const c = h.carry;
      burst(m, c.x, c.y, ITEM_COLOR[c.kind], 18);
      m.items = m.items.filter((it) => it !== c);
      h.carry = null;
      ev.push('smash');
    }
    if (h.carry) {
      const p = tip(h);
      h.carry.x = p.x + Math.sin(h.angle) * h.carry.r * 0.7;
      h.carry.y = p.y + Math.cos(h.angle) * h.carry.r * 0.7;
    }
    if (h.len <= REST) {
      if (h.carry) {
        const c = h.carry;
        const v = worth(m, c);
        m.money += v;
        m.items = m.items.filter((it) => it !== c);
        m.haul[c.kind] = (m.haul[c.kind] ?? 0) + 1;
        const fy = PIVOT.y - 10;
        if (c.kind === 'hourglass') {
          m.time += 10;
          m.floats.push({ x: PIVOT.x, y: fy, text: '+10 s', life: 1.6, color: '#74c0fc' });
          ev.push('bonus');
        } else if (c.kind === 'map') {
          m.revealed = true;
          m.floats.push({ x: PIVOT.x, y: fy, text: '🗺️ ✓', life: 1.6, color: '#fff' });
          ev.push('bonus');
        } else m.floats.push({ x: PIVOT.x, y: fy, text: `+${v}`, life: 1.4, color: v >= 300 ? '#ffd43b' : v >= 100 ? '#fff3bf' : '#ced4da' });
        if (c.pick) {
          m.picks++;
          m.floats.push({ x: PIVOT.x + 60, y: fy + 10, text: '+⛏', life: 1.4, color: '#fff' });
        }
        burst(m, PIVOT.x, PIVOT.y + 10, ITEM_COLOR[c.kind], v >= 300 ? 16 : 6);
        if (c.kind !== 'hourglass' && c.kind !== 'map') ev.push(v >= 300 ? 'big' : 'cash');
        h.carry = null;
      }
      h.state = 'swing';
    }
  }
  input.fire = input.pick = false;

  m.time -= dt;
  if (m.time <= 0) {
    m.time = 0;
    h.state = 'swing';
    h.len = REST;
    h.carry = null;
    if (m.money >= m.goal) {
      m.phase = 'shop';
      m.offer = makeOffer(m);
      ev.push('level');
    } else {
      m.phase = 'over';
      ev.push('over');
    }
  }
  return ev;
}

/** Goes down to the next level with the picked boost */
export function nextLevel(m: Mine, boost: Boost | null) {
  if (m.phase !== 'shop') return;
  m.level++;
  m.goal = goalFor(m.level);
  m.items = generate(m.level, m.random);
  m.boosts = [];
  m.revealed = false;
  m.time = LEVEL_TIME;
  if (boost === 'picks') m.picks += 2;
  else if (boost === 'time') m.time += 15;
  else if (boost) m.boosts.push(boost);
  m.hook = { angle: 0, len: REST, state: 'swing', carry: null, t: 0 };
  m.phase = 'play';
  m.offer = [];
  m.banner = 1.6;
}

/** Ends the level early once the goal is reached (nothing left worth the time) */
export function finishEarly(m: Mine): boolean {
  if (m.phase !== 'play' || m.money < m.goal || m.hook.state !== 'swing') return false;
  m.time = 0;
  m.phase = 'shop';
  m.offer = makeOffer(m);
  return true;
}
