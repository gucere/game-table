import { describe, expect, it } from 'vitest';
import * as S from './sim';
import { drawRun } from './draw';
import { CHARACTERS, characterById, drawCharacter, isUnlocked } from './characters';
import { dim, mix, nightOf, THEMES, themeById } from './themes';
import { PLACES, RUNNER_IDS } from './places';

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

  it('without tools, no tools appear on the street', () => {
    const r = S.newRun(seeded(11), false);
    let seen = 0;
    for (let i = 0; i < 30 * 60 && !r.over; i++) {
      S.step(r, 1 / 30, autopilot(r));
      seen += r.powers.length;
    }
    expect(r.z).toBeGreaterThan(900);
    expect(seen).toBe(0);
    const t = S.newRun(seeded(11), true);
    let toolsSeen = 0;
    for (let i = 0; i < 30 * 60 && !t.over; i++) {
      S.step(t, 1 / 30, autopilot(t));
      toolsSeen += t.powers.length;
    }
    expect(toolsSeen).toBeGreaterThan(0);
  });

  it('spring shoes reach a tram roof, and you run along it and drop off the end', () => {
    const r = S.newRun(seeded(12));
    r.nextRow = 1e9;
    r.coins = [];
    r.springs = 10;
    r.obstacles = [{ lane: 0, z: 14, len: 9, kind: 'block', look: 0 }];
    let onRoof = false;
    for (let i = 0; i < 240 && !r.over && r.z < 30; i++) {
      S.step(r, 1 / 60, Math.abs(r.z - 7) < 0.15 ? ['jump'] : []);
      if (r.z > 16 && r.z < 22 && r.y === S.BLOCK_H) onRoof = true;
    }
    expect(r.over).toBe(false);
    expect(onRoof).toBe(true);
    expect(r.y).toBe(0);
    // Without the shoes the same jump hits the front of the tram
    const s = S.newRun(seeded(12));
    s.nextRow = 1e9;
    s.obstacles = [{ lane: 0, z: 14, len: 9, kind: 'block', look: 0 }];
    for (let i = 0; i < 240 && !s.over; i++) S.step(s, 1 / 60, Math.abs(s.z - 7) < 0.15 ? ['jump'] : []);
    expect(s.over).toBe(true);
  });

  it('balloons lift you over everything and leave a trail of treats in the sky', () => {
    const r = S.newRun(seeded(13));
    r.powers = [{ lane: 0, z: 3, kind: 'balloons' }];
    for (let i = 0; i < 30 && r.fly === 0; i++) S.step(r, 1 / 30);
    expect(r.fly).toBeGreaterThan(0);
    expect(r.coins.filter((c) => c.y > S.FLY_Y).length).toBeGreaterThan(20);
    // A wall of vehicles under you doesn't matter up there
    r.obstacles.push({ lane: 0, z: r.z + 20, len: 9, kind: 'block', look: 0 });
    const before = r.coinCount;
    for (let i = 0; i < 30 * 4; i++) S.step(r, 1 / 30);
    expect(r.over).toBe(false);
    expect(r.y).toBeGreaterThan(4);
    expect(r.coinCount - before).toBeGreaterThan(10);
  });

  it('a jump pressed just before landing still happens', () => {
    const r = S.newRun(seeded(14));
    r.nextRow = 1e9;
    r.obstacles = [];
    S.step(r, 1 / 60, ['jump']);
    while (r.vy > -9) S.step(r, 1 / 60);
    S.step(r, 1 / 60, ['jump']);
    let jumpedAgain = false;
    for (let i = 0; i < 20; i++) {
      S.step(r, 1 / 60);
      if (r.vy > 5) jumpedAgain = true;
    }
    expect(jumpedAgain).toBe(true);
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
    for (const th of [...THEMES, ...THEMES.map(nightOf)]) {
      const r = S.newRun(seeded(9));
      for (let i = 0; i < 200; i++) S.step(r, 1 / 30, autopilot(r));
      r.magnet = 5;
      r.shield = 1;
      for (const kind of ['double', 'balloons', 'springs', 'magnet', 'shield'] as const) r.powers.push({ lane: 0, z: r.z + 10 + r.powers.length * 3, kind });
      calls = 0;
      expect(() => drawRun(ctx, th, r)).not.toThrow();
      expect(calls).toBeGreaterThan(500);
      // Floating with balloons, then on spring shoes, then crashed while sliding
      r.fly = 3;
      r.y = 4;
      expect(() => drawRun(ctx, th, r)).not.toThrow();
      r.fly = 0;
      r.y = 0;
      r.springs = 5;
      expect(() => drawRun(ctx, th, r)).not.toThrow();
      r.over = true;
      r.slide = 0.3;
      expect(() => drawRun(ctx, th, r)).not.toThrow();
    }
    expect(THEMES.map((t) => t.id)).toEqual(['istanbul', 'boston', 'munich', 'tubingen', 'italy', 'spain', 'barcelona', 'paris', 'london', 'amsterdam', 'tokyo', 'newyork', 'cappadocia', 'brazil', 'england', 'japan', 'china', 'newyear', 'castle', 'moonbase', 'mars', 'icemoon', 'station']);
    expect(themeById('nope').id).toBe('istanbul');
  });

  it('every city has a night version: darker, with its own sky', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(dim('rgba(1,2,3,0.5)')).toBe('rgba(1,2,3,0.5)');
    const lum = (h: string) => [1, 3, 5].reduce((a, i) => a + parseInt(h.slice(i, i + 2), 16), 0);
    for (const th of THEMES) {
      const n = nightOf(th);
      expect(n.night).toBe(true);
      // Space is always dark: its night version is just itself
      if (th.space) {
        expect(n).toBe(th);
        continue;
      }
      expect(n.id).toBe(th.id + '-night');
      expect(lum(n.road[0])).toBeLessThan(lum(th.road[0]));
      expect(n.houses.walls.every((c, i) => lum(c) < lum(th.houses.walls[i]))).toBe(true);
      // The look changes, but nothing that matters for playing
      expect(n.coin).toBe(th.coin);
    }
  });

  it('every runner draws in every pose, some free and the rest unlocking in order', () => {
    let calls = 0;
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, key) {
        if (key in target) return target[key as string];
        return () => {
          calls++;
        };
      },
      set(target, key, value) {
        target[key as string] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    for (const ch of CHARACTERS)
      for (const pose of [
        { swing: 1, tuck: 0, slide: false, time: 0.2, springs: false },
        { swing: 0, tuck: 0.18, slide: false, time: 1, springs: true },
        { swing: 0, tuck: 0, slide: true, time: 2, springs: false },
      ]) {
        calls = 0;
        expect(() => drawCharacter(ctx, ch, pose)).not.toThrow();
        expect(calls).toBeGreaterThan(8);
      }
    expect(CHARACTERS.filter((c) => c.unlock === 0).length).toBe(3);
    const costs = CHARACTERS.map((c) => c.unlock);
    expect([...costs].sort((a, b) => a - b)).toEqual(costs);
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(CHARACTERS.length);
    expect(characterById('nope').id).toBe('courier');
    expect(isUnlocked(characterById('robot'), 999)).toBe(false);
    expect(isUnlocked(characterById('robot'), 1000)).toBe(true);
  });

  it('draws the street with any runner and a best-run ribbon ahead', () => {
    const gradient = { addColorStop: () => {} };
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, key) {
        if (key in target) return target[key as string];
        return () => (key === 'createLinearGradient' || key === 'createRadialGradient' ? gradient : undefined);
      },
      set(target, key, value) {
        target[key as string] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    for (const ch of CHARACTERS) {
      const r = S.newRun(seeded(21));
      for (let i = 0; i < 120; i++) S.step(r, 1 / 30, autopilot(r));
      expect(() => drawRun(ctx, THEMES[0], r, { character: ch, best: r.z + 30, bestLabel: 'Best' })).not.toThrow();
    }
  });

  it('moon dust is only for looks: drawing Moon Base never changes the run', () => {
    const gradient = { addColorStop: () => {} };
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, key) {
        if (key in target) return target[key as string];
        return () => (key === 'createLinearGradient' || key === 'createRadialGradient' ? gradient : undefined);
      },
      set(target, key, value) {
        target[key as string] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    const moon = THEMES.find((t) => t.space)!;
    const drawn = S.newRun(seeded(5));
    const plain = S.newRun(seeded(5));
    for (let i = 0; i < 600; i++) {
      const acts = autopilot(drawn);
      S.step(drawn, 1 / 60, acts);
      S.step(plain, 1 / 60, [...acts]);
      drawRun(ctx, moon, drawn);
    }
    expect(drawn.z).toBe(plain.z);
    expect(S.finalScore(drawn)).toBe(S.finalScore(plain));
  });

  it('the light list of places and runners matches the full ones', () => {
    expect(PLACES.map((p) => [p.id, p.name, p.icon, !!p.space])).toEqual(THEMES.map((t) => [t.id, t.name, t.icon, !!t.space]));
    expect(RUNNER_IDS).toEqual(CHARACTERS.map((c) => c.id));
  });
});
