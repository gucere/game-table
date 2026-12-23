import { describe, expect, it } from 'vitest';
import { hasTranslation } from '../i18n';
import * as C from './cipher';
import pageSource from '../ui/CipherPage.tsx?raw';

const S = (o: Partial<C.Settings> = {}): C.Settings => ({ amount: 3, key: 'lemon', password: '', alphabet: 'en', ...o });
const SAMPLES = ['Hello, World!', 'Meet me at 5pm by the old oak tree.', 'Çiğ köfte ışığında ÖĞLE yemeği? İyi!', '', '   spaced   out  '];

describe('Secret messages', () => {
  it('shifts letters and keeps everything else', () => {
    expect(C.shift('Hello, World!', 3, 'en')).toBe('Khoor, Zruog!');
    expect(C.shift('xyz XYZ', 3, 'en')).toBe('abc ABC');
    expect(C.shift('ABC', 3, 'tr')).toBe('ÇDE');
    expect(C.shift('Zz', 1, 'tr')).toBe('Aa');
    expect(C.shift('Khoor', 3, 'en', true)).toBe('Hello');
  });

  it('uses the keyword shifts, skipping non-letters in text and key', () => {
    expect(C.keyword('ATTACK AT DAWN', 'LEMON', 'en')).toBe('LXFOPV EF RNHR');
    expect(C.keyword('LXFOPV EF RNHR', 'le-mon!', 'en', true)).toBe('ATTACK AT DAWN');
    expect(C.keyword('same', '', 'en')).toBe('same');
  });

  it('mirrors letters in both alphabets', () => {
    expect(C.mirror('abc XYZ', 'en')).toBe('zyx CBA');
    expect(C.mirror('a', 'tr')).toBe('z');
    expect(C.mirror('ç', 'tr')).toBe('ü');
  });

  it('writes and reads Morse code', () => {
    expect(C.toMorse('SOS')).toBe('... --- ...');
    expect(C.toMorse('hi there')).toBe('.... .. / - .... . .-. .');
    expect(C.fromMorse('.... .. / - .... . .-. .')).toBe('hi there');
    expect(C.fromMorse('•••  –––  •••')).toBe('sos');
    expect(C.fromMorse('...---')).toBe('?');
    expect(new Set(Object.values(C.MORSE)).size).toBe(Object.keys(C.MORSE).length);
  });

  it('has one single-character emoji per letter and number', () => {
    const list = Object.values(C.EMOJI);
    expect(list.length).toBe(42);
    expect(new Set(list).size).toBe(list.length);
    for (const e of list) expect(Array.from(e).length).toBe(1);
    expect(C.toEmoji('Hi 2')).toBe('🏠🍦 🕑');
  });

  it('turns text into bytes of ones and zeros', () => {
    expect(C.toBinary('Hi')).toBe('01001000 01101001');
    expect(C.fromBinary('01001000 01101001')).toBe('Hi');
  });

  it('every quick code reads back what it wrote', () => {
    const methods: Exclude<C.Method, 'password'>[] = ['shift', 'keyword', 'mirror', 'binary', 'backwards'];
    for (const alphabet of ['en', 'tr'] as const)
      for (const m of methods)
        for (const text of SAMPLES) {
          const s = S({ alphabet, amount: 7, key: 'Gizli Söz' });
          const scrambled = C.runSync(m, text, false, s);
          expect(C.runSync(m, scrambled, true, s), `${m} ${alphabet} ${text}`).toBe(text);
        }
    // Emoji has no capitals, so it reads back in lower case
    for (const text of SAMPLES) expect(C.fromEmoji(C.toEmoji(text))).toBe(text.replace(/[Iİ]/g, 'i').toLowerCase());
    // Morse has no case and squeezes spaces, so it reads back in lower case
    for (const text of ['Meet me at 5pm', 'Çiğ köfte ışık', 'SOS!']) {
      const back = C.fromMorse(C.toMorse(text));
      expect(back).toBe(text.replace('I', 'i').toLowerCase());
    }
  });

  it('locks with a password and only that password opens it', async () => {
    const msg = 'Buluşma yeri: köprünün altı 🌉 at 7';
    const a = await C.lock(msg, 'correct horse');
    const b = await C.lock(msg, 'correct horse');
    expect(a).not.toBe(b);
    expect(a).not.toContain('köprü');
    expect(await C.unlock(a, 'correct horse')).toBe(msg);
    expect(await C.unlock(` ${a.slice(0, 20)}\n${a.slice(20)} `, 'correct horse')).toBe(msg);
    await expect(C.unlock(a, 'wrong horse')).rejects.toBeInstanceOf(C.WrongPassword);
    const tampered = a.slice(0, -6) + (a[a.length - 6] === 'A' ? 'B' : 'A') + a.slice(-5);
    await expect(C.unlock(tampered, 'correct horse')).rejects.toBeInstanceOf(C.WrongPassword);
    await expect(C.unlock('not a message', 'x')).rejects.toBeInstanceOf(C.WrongPassword);
    await expect(C.unlock('', 'x')).rejects.toBeInstanceOf(C.WrongPassword);
  });

  it('every string on the page has Turkish', () => {
    const keys = new Set<string>();
    for (const m of (pageSource as string).matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1]);
    for (const m of (pageSource as string).matchAll(/(?:name|about): '((?:[^'\\]|\\.)*)'/g)) keys.add(m[1]);
    expect(keys.size).toBeGreaterThan(40);
    expect([...keys].filter((k) => !hasTranslation('tr', k))).toEqual([]);
  });

  it('rates passwords roughly', () => {
    expect(C.passwordStrength('')).toBe(0);
    expect(C.passwordStrength('cat')).toBe(0);
    expect(C.passwordStrength('password')).toBe(0);
    expect(C.passwordStrength('Otter123')).toBe(1);
    expect(C.passwordStrength('blue otter eats figs')).toBe(2);
    expect(C.passwordStrength('Kırmızı-Elma7!')).toBe(2);
  });
});

