import { describe, expect, it } from 'vitest';
import * as S from './sim';
import { drawRun } from './draw';
import { THEMES, themeById } from './themes';

/** A small seeded random number source */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Looks at what's coming and picks a lane, jumps or slides, like a careful player */
function autopilot(r: S.Run): S.Action[] {
  const ahead = (lane: number, from: number, to: number) =>
    r.obstacles.filter((o) => !o.gone && o.lane === lane && o.z + o.len > r.z + from && o.z < r.z + to);
  const look = Math.max(6, r.speed * 0.6);
  const danger = (lane: number) => ahead(lane, -0.6, look).some((o) => o.kind === 'block');
  const out: S.Action[] = [];
  if (danger(r.lane)) {
    // The nearest lane with no vehicle coming
    const options = ([-1, 0, 1] as const).filter((l) => !danger(l)).sort((a, b) => Math.abs(a - r.lane) - Math.abs(b - r.lane));
    const to = options[0];
    if (to !== undefined && to !== r.lane) out.push(to < r.lane ? 'left' : 'right');
    return out;
  }
  const next = ahead(r.lane, 0, r.speed * 0.2 + 1).sort((a, b) => a.z - b.z)[0];
  if (next?.kind === 'low' && r.y === 0) out.push('jump');
  if (next?.kind === 'high' && r.slide < 0.15) out.push('slide');
  return out;
}

describe('Şehir Koşusu', () => {
  it('the same seed lays out the same street', () => {
    const a = S.newRun(seeded(7));
    const b = S.newRun(seeded(7));
    expect(a.obstacles).toEqual(b.obstacles);
    expect(a.coins).toEqual(b.coins);
  });

  it('never closes all three lanes with vehicles', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = S.newRun(seeded(seed));
      for (let i = 0; i < 3000 && !r.over; i++) S.step(r, 1 / 30, autopilot(r));
      const rows = new Map<number, S.Obstacle[]>();
      for (const o of r.obstacles) rows.set(o.z, [...(rows.get(o.z) ?? []), o]);
      for (const row of rows.values()) expect(row.filter((o) => o.kind === 'block').length).toBeLessThan(3);
    }
  });

  it('running into a vehicle ends the run, a shield saves you once', () => {
    const r = S.newRun(seeded(3));
    r.obstacles = [{ lane: 0, z: 3, len: 4, kind: 'block', look: 0 }];
    r.nextRow = 1e9;
    r.shield = 1;
    for (let i = 0; i < 30; i++) S.step(r, 1 / 30);
    expect(r.over).toBe(false);
    expect(r.shield).toBe(0);
    r.obstacles = [{ lane: 0, z: r.z + 3, len: 4, kind: 'block', look: 0 }];
    for (let i = 0; i < 30 && !r.over; i++) S.step(r, 1 / 30);
    expect(r.over).toBe(true);
  });

  it('jumping clears low things and sliding clears high ones', () => {
    const r = S.newRun(seeded(4));
    r.nextRow = 1e9;
    r.obstacles = [
      { lane: 0, z: 6, len: 0.5, kind: 'low', look: 0 },
      { lane: 0, z: 22, len: 0.3, kind: 'high', look: 0 },
    ];
    let t = 0;
    while (r.z < 30 && !r.over && t++ < 400) {
      const acts: S.Action[] = [];
      if (Math.abs(r.z - 4.6) < 0.25) acts.push('jump');
      if (Math.abs(r.z - 20.5) < 0.25) acts.push('slide');
      S.step(r, 1 / 60, acts);
    }
    expect(r.over).toBe(false);
    // Standing still in front of the same things is a crash
    const s = S.newRun(seeded(4));
    s.nextRow = 1e9;
    s.obstacles = [{ lane: 0, z: 6, len: 0.3, kind: 'high', look: 0 }];
    for (let i = 0; i < 120 && !s.over; i++) S.step(s, 1 / 60);
    expect(s.over).toBe(true);
  });

  it("can't step sideways into a vehicle", () => {
    const r = S.newRun(seeded(5));
    r.obstacles = [{ lane: 1, z: r.z - 1, len: 5, kind: 'block', look: 0 }];
    S.act(r, 'right');
    expect(r.lane).toBe(0);
    expect(r.bump).toBeGreaterThan(0);
  });

  it('a careful player gets far, so the street is always passable', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const r = S.newRun(seeded(seed * 31));
      for (let i = 0; i < 30 * 90 && !r.over; i++) S.step(r, 1 / 30, autopilot(r));
      expect(r.z, `seed ${seed * 31}`).toBeGreaterThan(1500);
      expect(r.coinCount).toBeGreaterThan(20);
    }
  });

  it('every city draws a whole street without errors', () => {
    let calls = 0;
    const gradient = { addColorStop: () => {} };
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, key) {
        if (key in target) return target[key as string];
        return () => {
          calls++;
          return key === 'createLinearGradient' || key === 'createRadialGradient' ? gradient : undefined;
        };
      },
      set(target, key, value) {
        target[key as string] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    for (const th of THEMES) {
      const r = S.newRun(seeded(9));
      for (let i = 0; i < 200; i++) S.step(r, 1 / 30, autopilot(r));
      r.magnet = 5;
      r.shield = 1;
      r.powers.push({ lane: 0, z: r.z + 10, kind: 'double' });
      calls = 0;
      expect(() => drawRun(ctx, th, r)).not.toThrow();
      expect(calls).toBeGreaterThan(500);
      r.over = true;
      r.slide = 0.3;
      expect(() => drawRun(ctx, th, r)).not.toThrow();
    }
    expect(THEMES.map((t) => t.id)).toEqual(['istanbul', 'boston', 'munich', 'tubingen', 'italy', 'spain', 'barcelona']);
    expect(themeById('nope').id).toBe('istanbul');
  });
});
