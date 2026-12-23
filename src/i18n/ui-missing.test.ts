import { expect, it } from 'vitest';
import { hasTranslation } from './index';

/** Every page and panel outside the games, so their t('…') strings can be checked too */
const SOURCES = import.meta.glob(['../ui/**/*.tsx', '../santa/**/*.tsx', '../App.tsx', '../account/**/*.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

it('every string on the site pages has Turkish', () => {
  const missing = new Set<string>();
  for (const [file, src] of Object.entries(SOURCES)) {
    for (const m of src.matchAll(/\b(?:t|tr|tx)\(\s*'((?:[^'\\]|\\.)*)'/g)) {
      const k = m[1].replace(/\\'/g, "'");
      if (/[A-Za-z]/.test(k) && !hasTranslation('tr', k)) missing.add(`${file.replace('../', '')}: ${k}`);
    }
  }
  expect([...missing]).toEqual([]);
});
