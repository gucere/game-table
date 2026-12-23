import { describe, expect, it } from 'vitest';
import * as S from './sim';
import { BOOST_INFO, hook } from './index';
import { hasTranslation } from '../../i18n';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}
const none = (): S.Input => ({ fire: false, pick: false });

/** Swings until the hook points at the item, then drops it */
function aimAt(m: S.Mine, it: S.Item) {
  const want = Math.atan2(it.x - S.PIVOT.x, it.y - S.PIVOT.y);
  for (let i = 0; i < 2000; i++) {
    if (Math.abs(m.hook.angle - want) < 0.01) break;
    S.step(m, 1 / 240, none());
  }
  S.step(m, 1 / 240, { fire: true, pick: false });
}

describe('Hazine Kancası', () => {
  it('fills every level without overlaps, inside the cave', () => {
    for (let level = 1; level <= 8; level++) {
      const items = S.generate(level, seeded(level * 7));
      expect(items.length).toBeGreaterThan(10);
      for (const a of items) {
        expect(a.x - a.r).toBeGreaterThanOrEqual(0);
        expect(a.x + a.r).toBeLessThanOrEqual(S.W);
        expect(a.y - a.r).toBeGreaterThan(S.GROUND);
        expect(a.y + a.r).toBeLessThanOrEqual(S.H);
        for (const b of items) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(a.r + b.r);
      }
      // There is always enough in the cave to make the goal for that level
      const total = items.reduce((n, it) => n + it.value, 0);
      expect(total).toBeGreaterThan(S.goalFor(level) - S.goalFor(level - 1));
    }
  });

  it('grabs what it touches and pays for it when it is up', () => {
    const m = S.newMine(seeded(3));
    const gold = m.items.find((it) => it.kind === 'gold-m')!;
    aimAt(m, gold);
    expect(m.hook.state).toBe('out');
    for (let i = 0; i < 2000 && m.hook.state === 'out'; i++) S.step(m, 1 / 120, none());
    expect(m.hook.carry?.kind).toBeTruthy();
    const caught = m.hook.carry!;
    for (let i = 0; i < 5000 && m.hook.state !== 'swing'; i++) S.step(m, 1 / 120, none());
    expect(m.money).toBe(S.worth(m, caught));
    expect(m.items).not.toContain(caught);
  });

  it('heavy things come up slower than light ones', () => {
    const time = (kind: S.Kind) => {
      const m = S.newMine(seeded(1));
      const it: S.Item = { id: 99, kind, x: S.PIVOT.x, y: 400, r: S.KINDS[kind].r, value: S.KINDS[kind].value, seed: 1 };
      m.items = [it];
      S.step(m, 0, { fire: true, pick: false });
      let t = 0;
      while (m.hook.state !== 'swing' && t < 60) {
        S.step(m, 1 / 120, none());
        t += 1 / 120;
      }
      return t;
    };
    expect(time('rock-l')).toBeGreaterThan(time('gold-m'));
    expect(time('gold-m')).toBeGreaterThan(time('gem'));
  });

  it('a pickaxe smashes the catch and is used up', () => {
    const m = S.newMine(seeded(5));
    m.items = [{ id: 1, kind: 'rock-l', x: S.PIVOT.x, y: 420, r: 29, value: 40, seed: 2 }];
    S.step(m, 0, { fire: true, pick: false });
    for (let i = 0; i < 2000 && !m.hook.carry; i++) S.step(m, 1 / 120, none());
    expect(m.picks).toBe(1);
    const ev = S.step(m, 1 / 120, { fire: false, pick: true });
    expect(ev).toContain('smash');
    expect(m.picks).toBe(0);
    expect(m.items).toHaveLength(0);
    expect(S.step(m, 1 / 120, { fire: false, pick: true })).not.toContain('smash');
  });

  it('time up: the goal takes you deeper with a boost, otherwise it is over', () => {
    const m = S.newMine(seeded(9));
    m.money = m.goal;
    m.time = 0.01;
    expect(S.step(m, 0.02, none())).toContain('level');
    expect(m.phase).toBe('shop');
    expect(new Set(m.offer).size).toBe(3);
    S.nextLevel(m, 'time');
    expect(m.level).toBe(2);
    expect(m.time).toBe(S.LEVEL_TIME + 15);
    expect(m.goal).toBe(S.goalFor(2));
    m.time = 0.01;
    expect(S.step(m, 0.02, none())).toContain('over');
    expect(m.phase).toBe('over');
  });

  it('boosts change what things are worth', () => {
    const m = S.newMine(seeded(2));
    const geode: S.Item = { id: 1, kind: 'geode', x: 0, y: 0, r: 16, value: 300, seed: 1 };
    const gem: S.Item = { id: 2, kind: 'gem', x: 0, y: 0, r: 10, value: 600, seed: 1 };
    expect(S.worth(m, geode)).toBe(300);
    m.boosts = ['lamp', 'polish'];
    expect(S.worth(m, geode)).toBe(600);
    expect(S.worth(m, gem)).toBe(900);
  });

  it('records the score and has Turkish for every boost', () => {
    let s = hook.setup({ numPlayers: 1, random: Math.random, options: {}, now: () => 0 });
    s = hook.move(s, 0, { type: 'score', money: 2400, level: 3 }, { numPlayers: 1, random: Math.random, options: {}, now: () => 0 }) as typeof s;
    expect(hook.result(s)).toEqual({ winners: [0], message: 'Treasure: 2400 💰 · level 3' });
    expect(hook.leaderboard!.score(s, 0)).toBe(2400);
    for (const b of Object.values(BOOST_INFO)) {
      expect(hasTranslation('tr', b.name)).toBe(true);
      expect(hasTranslation('tr', b.about)).toBe(true);
    }
  });
});
