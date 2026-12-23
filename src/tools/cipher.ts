/**
 * Ways to scramble and unscramble text for the Secret messages tool. Everything runs in the
 * browser; nothing is sent anywhere. Only the password lock is real protection, the rest are
 * classic puzzle codes for fun.
 */

export type Method = 'password' | 'shift' | 'keyword' | 'mirror' | 'morse' | 'emoji' | 'binary' | 'backwards';
export type Alphabet = 'en' | 'tr';

export const ALPHABETS: Record<Alphabet, { upper: string; lower: string }> = {
  en: { upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz' },
  tr: { upper: 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ', lower: 'abcçdefgğhıijklmnoöprsştuüvyz' },
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Moves every letter `by` places along the alphabet; anything else stays as it is */
function shiftEach(text: string, alphabet: Alphabet, by: (index: number) => number): string {
  const { upper, lower } = ALPHABETS[alphabet];
  const n = upper.length;
  let k = 0;
  let out = '';
  for (const ch of text) {
    let i = upper.indexOf(ch);
    if (i >= 0) {
      out += upper[mod(i + by(k++), n)];
      continue;
    }
    i = lower.indexOf(ch);
    if (i >= 0) {
      out += lower[mod(i + by(k++), n)];
      continue;
    }
    out += ch;
  }
  return out;
}

/** The classic letter shift: with 3, A becomes D */
export function shift(text: string, amount: number, alphabet: Alphabet, decode = false): string {
  const a = decode ? -amount : amount;
  return shiftEach(text, alphabet, () => a);
}

/** The letters of a keyword as shift amounts (A = 0), ignoring anything that is not a letter */
export function keywordShifts(keyword: string, alphabet: Alphabet): number[] {
  const { upper, lower } = ALPHABETS[alphabet];
  const out: number[] = [];
  for (const ch of keyword) {
    const i = Math.max(upper.indexOf(ch), lower.indexOf(ch));
    if (i >= 0) out.push(i);
  }
  return out;
}

/** Each letter is shifted by the next letter of the keyword, round and round */
export function keyword(text: string, key: string, alphabet: Alphabet, decode = false): string {
  const shifts = keywordShifts(key, alphabet);
  if (!shifts.length) return text;
  return shiftEach(text, alphabet, (k) => (decode ? -1 : 1) * shifts[k % shifts.length]);
}

/** A becomes Z, B becomes Y and so on. Doing it twice gives the text back. */
export function mirror(text: string, alphabet: Alphabet): string {
  const { upper, lower } = ALPHABETS[alphabet];
  const n = upper.length;
  let out = '';
  for (const ch of text) {
    const u = upper.indexOf(ch);
    const l = lower.indexOf(ch);
    out += u >= 0 ? upper[n - 1 - u] : l >= 0 ? lower[n - 1 - l] : ch;
  }
  return out;
}

export const MORSE: Record<string, string> = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---',
  k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-',
  u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..',
  ç: '-.-..', ğ: '--.-.', ı: '..-..', ö: '---.', ş: '.--..', ü: '..--',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', "'": '.----.', '"': '.-..-.', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
  '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', _: '..--.-', '@': '.--.-.',
};
const FROM_MORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

/** Lower case that keeps Turkish İ and I apart from English i */
function lowerLetter(ch: string): string {
  if (ch === 'İ') return 'i';
  if (ch === 'I') return 'i';
  return ch.toLowerCase();
}

/** Dots and dashes, letters split by spaces and words by a slash. Letters it has no code for are left out. */
export function toMorse(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((word) =>
      Array.from(word)
        .map((ch) => MORSE[lowerLetter(ch)])
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
    .join(' / ');
}

export function fromMorse(code: string): string {
  return code
    .replace(/[•·∙]/g, '.')
    .replace(/[–—_−]/g, '-')
    .trim()
    .split(/\s*[/|]\s*|\s{3,}/)
    .map((word) =>
      word
        .split(/\s+/)
        .map((c) => (c ? FROM_MORSE[c] ?? '?' : ''))
        .join(''),
    )
    .join(' ');
}

const EMOJI_ORDER = 'abcçdefgğhıijklmnoöpqrsştuüvwxyz0123456789';
const EMOJI_LIST = [
  '🍎', '🐝', '🐱', '🍫', '🐬', '🐘', '🐸', '🦒', '🌰', '🏠', '🧊', '🍦', '🧃', '🔑', '🍋', '🌙', '🦔', '🐙', '🦉',
  '🍕', '👑', '🌈', '🐍', '🎩', '🌮', '🦄', '🍇', '🎻', '🐋', '🎄', '🧶', '🦓',
  '🕛', '🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘',
];
export const EMOJI: Record<string, string> = Object.fromEntries(Array.from(EMOJI_ORDER).map((ch, i) => [ch, EMOJI_LIST[i]]));
const FROM_EMOJI = Object.fromEntries(Object.entries(EMOJI).map(([k, v]) => [v, k]));

/** Each letter and digit becomes a picture; everything else stays */
export function toEmoji(text: string): string {
  return Array.from(text)
    .map((ch) => EMOJI[lowerLetter(ch)] ?? ch)
    .join('');
}

export function fromEmoji(text: string): string {
  return Array.from(text)
    .map((ch) => FROM_EMOJI[ch] ?? ch)
    .join('');
}

/** The text as ones and zeros, eight to a letter (more for letters outside plain English) */
export function toBinary(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((b) => b.toString(2).padStart(8, '0'))
    .join(' ');
}

export function fromBinary(bits: string): string {
  const clean = bits.replace(/[^01]/g, '');
  const bytes = new Uint8Array(Math.floor(clean.length / 8));
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 8, i * 8 + 8), 2);
  return new TextDecoder().decode(bytes);
}

export function backwards(text: string): string {
  return Array.from(text).reverse().join('');
}

// ---- The password lock: AES-GCM with a key stretched from the password ----

const VERSION = 1;
const ITERATIONS = 150_000;

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(text: string): Uint8Array {
  const s = atob(text.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function keyFrom(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

/** Locks the text with a password. The result is different every time, even for the same text. */
export async function lock(text: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(password, salt);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
  const out = new Uint8Array(1 + salt.length + iv.length + sealed.length);
  out[0] = VERSION;
  out.set(salt, 1);
  out.set(iv, 17);
  out.set(sealed, 29);
  return toBase64(out);
}

export class WrongPassword extends Error {}

/** Opens text made by lock(); throws WrongPassword if the password is wrong or the text was changed */
export async function unlock(locked: string, password: string): Promise<string> {
  let bytes: Uint8Array;
  try {
    bytes = fromBase64(locked);
  } catch {
    throw new WrongPassword('not a locked message');
  }
  if (bytes.length < 29 + 16 || bytes[0] !== VERSION) throw new WrongPassword('not a locked message');
  const key = await keyFrom(password, bytes.slice(1, 17));
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(17, 29) }, key, bytes.slice(29));
    return new TextDecoder().decode(plain);
  } catch {
    throw new WrongPassword('wrong password');
  }
}

/** A rough guide to how hard a password is to guess: 0 weak, 1 okay, 2 strong */
export function passwordStrength(pw: string): 0 | 1 | 2 {
  if (!pw) return 0;
  let kinds = 0;
  if (/[a-zçğıöşü]/.test(pw)) kinds++;
  if (/[A-ZÇĞİÖŞÜ]/.test(pw)) kinds++;
  if (/[0-9]/.test(pw)) kinds++;
  if (/[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/.test(pw)) kinds++;
  const words = pw.trim().split(/\s+/).length;
  // Long passphrases of a few words are strong even in plain letters
  if (pw.length >= 16 || (words >= 3 && pw.length >= 12) || (pw.length >= 12 && kinds >= 3)) return 2;
  if (pw.length >= 8 && kinds >= 2) return 1;
  return 0;
}

export interface Settings {
  amount: number;
  key: string;
  password: string;
  alphabet: Alphabet;
}

/** Every method but the password lock, which is async and handled by lock()/unlock() */
export function runSync(method: Exclude<Method, 'password'>, text: string, decode: boolean, s: Settings): string {
  switch (method) {
    case 'shift':
      return shift(text, s.amount, s.alphabet, decode);
    case 'keyword':
      return keyword(text, s.key, s.alphabet, decode);
    case 'mirror':
      return mirror(text, s.alphabet);
    case 'morse':
      return decode ? fromMorse(text) : toMorse(text);
    case 'emoji':
      return decode ? fromEmoji(text) : toEmoji(text);
    case 'binary':
      return decode ? fromBinary(text) : toBinary(text);
    case 'backwards':
      return backwards(text);
  }
}
