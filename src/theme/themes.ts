import { CREATIVE_THEMES, WORLD_THEMES, type ThemeSpec } from './themes-more';

export interface Theme {
  id: string;
  name: string;
  /** Which heading it sits under in Customize (classics when missing) */
  group?: 'classic' | 'creative' | 'world';
  /** CSS custom properties applied to :root */
  vars: Record<string, string>;
}

export const THEME_GROUPS = [
  { id: 'classic', name: 'Classics' },
  { id: 'creative', name: 'Creative' },
  { id: 'world', name: 'Around the world' },
] as const;

const dark = {
  '--text': '#f4f1ea',
  '--muted': 'rgba(244,241,234,0.68)',
  '--surface': 'rgba(10,14,20,0.55)',
  '--surface-2': 'rgba(255,255,255,0.08)',
  '--border': 'rgba(255,255,255,0.16)',
  '--shadow': '0 10px 30px rgba(0,0,0,0.35)',
};

const light = {
  '--text': '#22201c',
  '--muted': 'rgba(34,32,28,0.64)',
  '--surface': 'rgba(255,255,255,0.72)',
  '--surface-2': 'rgba(0,0,0,0.05)',
  '--border': 'rgba(0,0,0,0.12)',
  '--shadow': '0 10px 30px rgba(60,40,20,0.15)',
};

const CLASSIC_THEMES: Theme[] = [
  {
    id: 'felt',
    name: 'Card table',
    vars: {
      ...dark,
      '--bg': 'radial-gradient(ellipse at 50% 30%, #2f7d4f 0%, #1c5636 55%, #0f3321 100%)',
      '--accent': '#f2c14e',
      '--accent-text': '#2a1f00',
      '--board': '#174a2e',
      '--board-line': 'rgba(255,255,255,0.18)',
    },
  },
  {
    id: 'wood',
    name: 'Coffeehouse wood',
    vars: {
      ...dark,
      '--bg':
        'repeating-linear-gradient(92deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 9px), linear-gradient(160deg, #7a4a2a 0%, #5a3219 50%, #3d220f 100%)',
      '--accent': '#ffb35c',
      '--accent-text': '#2b1500',
      '--board': '#4a2a14',
      '--board-line': 'rgba(255,220,180,0.22)',
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    vars: {
      ...dark,
      '--bg': 'radial-gradient(ellipse at 20% 0%, #283a6b 0%, #141c3a 50%, #090d1d 100%)',
      '--accent': '#8ab4ff',
      '--accent-text': '#0a1430',
      '--board': '#18234a',
      '--board-line': 'rgba(160,190,255,0.22)',
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    vars: {
      ...dark,
      '--bg': 'linear-gradient(165deg, #3b1d5e 0%, #8a2f6a 45%, #e0644a 85%, #f3a54b 100%)',
      '--accent': '#ffd27a',
      '--accent-text': '#3a1a00',
      '--board': 'rgba(40,12,50,0.55)',
      '--board-line': 'rgba(255,220,200,0.25)',
    },
  },
  {
    id: 'bosphorus',
    name: 'Bosphorus',
    vars: {
      ...dark,
      '--bg': 'linear-gradient(180deg, #0e4d64 0%, #0b6e7f 45%, #13a0a8 100%)',
      '--accent': '#ffe08a',
      '--accent-text': '#2b2000',
      '--board': '#0b3f52',
      '--board-line': 'rgba(200,250,255,0.22)',
    },
  },
  {
    id: 'forest',
    name: 'Pine forest',
    vars: {
      ...dark,
      '--bg': 'radial-gradient(ellipse at 30% 0%, #2f6b4f 0%, #1b4434 50%, #0c2219 100%)',
      '--accent': '#c7e46b',
      '--accent-text': '#1d2600',
      '--board': '#163a2b',
      '--board-line': 'rgba(220,255,200,0.2)',
    },
  },
  {
    id: 'ocean',
    name: 'Deep sea',
    vars: {
      ...dark,
      '--bg': 'radial-gradient(ellipse at 50% 0%, #1d5f8a 0%, #0c3456 45%, #041a2e 100%)',
      '--accent': '#6fe3d8',
      '--accent-text': '#002825',
      '--board': '#0a2c48',
      '--board-line': 'rgba(170,230,255,0.22)',
    },
  },
  {
    id: 'slate',
    name: 'Slate',
    vars: {
      ...dark,
      '--bg': 'linear-gradient(160deg, #3a3f47 0%, #262a30 55%, #17191d 100%)',
      '--accent': '#f4a259',
      '--accent-text': '#2a1400',
      '--board': '#22262c',
      '--board-line': 'rgba(255,255,255,0.16)',
    },
  },
  {
    id: 'ruby',
    name: 'Velvet',
    vars: {
      ...dark,
      '--bg': 'radial-gradient(ellipse at 50% 20%, #8c2340 0%, #5a1428 50%, #2c0913 100%)',
      '--accent': '#ffc8a2',
      '--accent-text': '#3a1200',
      '--board': '#4a1022',
      '--board-line': 'rgba(255,210,220,0.22)',
    },
  },
  {
    id: 'autumn',
    name: 'Autumn',
    vars: {
      ...dark,
      '--bg': 'linear-gradient(160deg, #a4471f 0%, #7a2f17 45%, #3e1a0d 100%)',
      '--accent': '#ffd166',
      '--accent-text': '#2e1f00',
      '--board': '#5e2410',
      '--board-line': 'rgba(255,225,190,0.22)',
    },
  },
  {
    id: 'arcade',
    name: 'Neon arcade',
    vars: {
      ...dark,
      '--bg':
        'linear-gradient(rgba(255,60,200,0.08) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, rgba(0,240,255,0.08) 1px, transparent 1px) 0 0 / 28px 28px, radial-gradient(ellipse at 50% 100%, #3a0d5c 0%, #12051f 70%)',
      '--accent': '#39ff9f',
      '--accent-text': '#002612',
      '--board': '#1c0a30',
      '--board-line': 'rgba(0,240,255,0.25)',
    },
  },
  {
    id: 'space',
    name: 'Starry sky',
    vars: {
      ...dark,
      '--bg':
        'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.8) 0 1px, transparent 1.5px) 0 0 / 97px 83px, radial-gradient(circle at 70% 60%, rgba(255,240,200,0.7) 0 1px, transparent 1.5px) 0 0 / 131px 113px, radial-gradient(ellipse at 70% 10%, #3b2a6b 0%, #161033 45%, #06040f 100%)',
      '--accent': '#c3a6ff',
      '--accent-text': '#1a0b3a',
      '--board': '#140f30',
      '--board-line': 'rgba(200,180,255,0.22)',
    },
  },
  {
    id: 'paper',
    name: 'Paper',
    vars: {
      ...light,
      '--bg': 'radial-gradient(ellipse at 50% 0%, #fbf6ea 0%, #efe5cf 100%)',
      '--accent': '#b5452b',
      '--accent-text': '#ffffff',
      '--board': '#e6d8b8',
      '--board-line': 'rgba(80,50,20,0.25)',
    },
  },
  {
    id: 'candy',
    name: 'Candy',
    vars: {
      ...light,
      '--bg': 'linear-gradient(135deg, #ffd6e8 0%, #e3d5ff 50%, #c9f0ff 100%)',
      '--accent': '#7a3ff2',
      '--accent-text': '#ffffff',
      '--board': 'rgba(255,255,255,0.6)',
      '--board-line': 'rgba(90,40,140,0.2)',
    },
  },
  {
    id: 'mint',
    name: 'Mint',
    vars: {
      ...light,
      '--bg': 'linear-gradient(160deg, #e6fff4 0%, #c8f1df 55%, #a8e3cb 100%)',
      '--accent': '#127a5a',
      '--accent-text': '#ffffff',
      '--board': '#bfe8d6',
      '--board-line': 'rgba(10,80,60,0.22)',
    },
  },
  {
    id: 'snow',
    name: 'Snow day',
    vars: {
      ...light,
      '--bg': 'radial-gradient(circle at 30% 20%, #fff 0 2px, transparent 2.5px) 0 0 / 60px 70px, linear-gradient(180deg, #f4f9ff 0%, #dbe9f7 100%)',
      '--accent': '#2b6cb0',
      '--accent-text': '#ffffff',
      '--board': '#d3e3f3',
      '--board-line': 'rgba(30,70,120,0.2)',
    },
  },
  {
    id: 'sand',
    name: 'Desert sand',
    vars: {
      ...light,
      '--bg': 'linear-gradient(170deg, #fbe7c6 0%, #f2cf98 55%, #e3b26f 100%)',
      '--accent': '#a2461b',
      '--accent-text': '#ffffff',
      '--board': '#efd2a2',
      '--board-line': 'rgba(110,60,20,0.25)',
    },
  },
  {
    id: 'lavender',
    name: 'Lavender',
    vars: {
      ...light,
      '--bg': 'linear-gradient(160deg, #f3edff 0%, #ddd0fb 55%, #c6b3f1 100%)',
      '--accent': '#5b2bb5',
      '--accent-text': '#ffffff',
      '--board': '#e2d7fa',
      '--board-line': 'rgba(70,30,140,0.2)',
    },
  },
  {
    id: 'blossom',
    name: 'Cherry blossom',
    vars: {
      ...light,
      '--bg': 'radial-gradient(circle at 50% 50%, rgba(255,170,200,0.55) 0 3px, transparent 3.5px) 0 0 / 46px 52px, linear-gradient(170deg, #fff5f8 0%, #ffdbe6 100%)',
      '--accent': '#c2185b',
      '--accent-text': '#ffffff',
      '--board': '#ffe3ec',
      '--board-line': 'rgba(150,30,80,0.18)',
    },
  },
];

const fromSpec = (t: ThemeSpec): Theme => ({
  id: t.id,
  name: t.name,
  group: t.group,
  vars: {
    ...(t.mode === 'dark' ? dark : light),
    '--bg': t.bg,
    '--accent': t.accent,
    '--accent-text': t.accentText,
    '--board': t.board,
    '--board-line': t.line,
  },
});

export const THEMES: Theme[] = [...CLASSIC_THEMES, ...CREATIVE_THEMES.map(fromSpec), ...WORLD_THEMES.map(fromSpec)];

/** Player colors, per seat. Chosen to stay distinct on every background. */
export const PIECE_SETS: { id: string; name: string; colors: string[] }[] = [
  { id: 'classic', name: 'Classic', colors: ['#e63946', '#ffd23f', '#3a86ff', '#2ec4b6', '#ff7f11', '#b388eb', '#f15bb5', '#9ef01a'] },
  { id: 'bold', name: 'Bold', colors: ['#ff006e', '#00f5d4', '#fee440', '#9b5de5', '#f15bb5', '#00bbf9', '#fb5607', '#80ed99'] },
  { id: 'earth', name: 'Earth', colors: ['#c0392b', '#e9c46a', '#2a9d8f', '#f4a261', '#8d6e63', '#6a994e', '#bc6c25', '#577590'] },
  { id: 'pastel', name: 'Pastel', colors: ['#ff8fa3', '#ffd6a5', '#9bf6ff', '#bdb2ff', '#caffbf', '#ffc6ff', '#a0c4ff', '#fdffb6'] },
  { id: 'neon', name: 'Neon', colors: ['#ff2079', '#00f0ff', '#faff00', '#39ff14', '#ff6b00', '#bf00ff', '#00ff9f', '#ff00e6'] },
  { id: 'jewel', name: 'Jewels', colors: ['#c1121f', '#0f7173', '#e0a800', '#4f3cc9', '#e85d04', '#2d6a4f', '#d6336c', '#1d6fa5'] },
  { id: 'rainbow', name: 'Rainbow', colors: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff924c', '#c5ca30', '#52a675'] },
];

/** Card back patterns, drawn in CSS (.back-<id>) */
export const CARD_BACKS = [
  { id: 'red', name: 'Classic red' },
  { id: 'navy', name: 'Navy' },
  { id: 'tulip', name: 'Tulip tile' },
  { id: 'kilim', name: 'Kilim' },
  { id: 'green', name: 'Emerald' },
  { id: 'night', name: 'Starry night' },
  { id: 'waves', name: 'Ocean waves' },
  { id: 'lattice', name: 'Gold lattice' },
  { id: 'dots', name: 'Polka dots' },
  { id: 'checker', name: 'Checkerboard' },
  { id: 'sunburst', name: 'Sunburst' },
  { id: 'plum', name: 'Plum diamonds' },
  { id: 'mosaic', name: 'Mosaic' },
  { id: 'leaves', name: 'Leaves' },
];

export const TILE_STYLES = [
  { id: 'ivory', name: 'Ivory' },
  { id: 'white', name: 'White' },
  { id: 'dark', name: 'Dark' },
  { id: 'mint', name: 'Mint' },
  { id: 'rose', name: 'Rose' },
  { id: 'sky', name: 'Sky blue' },
  { id: 'wood', name: 'Wood' },
  { id: 'marble', name: 'Marble' },
];

/** Square colours for the chess and dama boards */
export const BOARD_STYLES = [
  { id: 'wood', name: 'Classic wood', light: '#f0d9b5', dark: '#b58863', frame: '#5a3b22' },
  { id: 'green', name: 'Tournament green', light: '#eeeed2', dark: '#769656', frame: '#3e5530' },
  { id: 'blue', name: 'Ice blue', light: '#dee3e6', dark: '#8ca2ad', frame: '#3d5566' },
  { id: 'marble', name: 'Marble', light: '#ececec', dark: '#9c9c9c', frame: '#4a4a4a' },
  { id: 'walnut', name: 'Dark walnut', light: '#c8a27a', dark: '#6e4a2e', frame: '#3a2414' },
  { id: 'coral', name: 'Coral', light: '#fde2c8', dark: '#e07a5f', frame: '#8c3b2a' },
  { id: 'candy', name: 'Candy pink', light: '#ffe4ec', dark: '#f29bb5', frame: '#b85c7a' },
  { id: 'night', name: 'Night', light: '#9db4d8', dark: '#3d4f7a', frame: '#1d2540' },
];

/** Interface lettering, all from fonts already on the device (nothing to download) */
export const FONTS = [
  { id: 'system', name: 'Clean', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" },
  { id: 'rounded', name: 'Rounded', stack: "ui-rounded, 'SF Pro Rounded', 'Nunito', 'Varela Round', 'Arial Rounded MT Bold', system-ui, sans-serif" },
  { id: 'classic', name: 'Bookish', stack: "Georgia, 'Iowan Old Style', 'Palatino Linotype', Cambria, 'Times New Roman', ui-serif, serif" },
  { id: 'mono', name: 'Typewriter', stack: "ui-monospace, 'Cascadia Mono', Menlo, Consolas, 'Courier New', monospace" },
  { id: 'hand', name: 'Handwritten', stack: "'Segoe Print', 'Bradley Hand', 'Chalkboard SE', 'Comic Neue', 'Comic Sans MS', cursive" },
  { id: 'chunky', name: 'Chunky', stack: "'Arial Black', 'Segoe UI Black', 'Helvetica Neue', system-ui, sans-serif" },
];

/** Labirent colours */
export interface MazeStyle {
  id: string;
  name: string;
  bg: string;
  floor: string;
  wall: string;
  glow: string;
  ball: string;
  trail: string;
  hint: string;
  fog: string;
}
export const MAZE_STYLES: MazeStyle[] = [
  { id: 'neon', name: 'Neon', bg: '#070b16', floor: '#0d1426', wall: '#8fb8ff', glow: 'rgba(120,170,255,0.6)', ball: '#ffcf5c', trail: 'rgba(255,207,92,0.38)', hint: '#7ee0a1', fog: '#03050c' },
  { id: 'hedge', name: 'Hedge garden', bg: '#1f4424', floor: '#d9c798', wall: '#2f6b2f', glow: 'rgba(0,40,0,0.35)', ball: '#e63946', trail: 'rgba(230,57,70,0.35)', hint: '#1d6fa5', fog: '#08140a' },
  { id: 'sand', name: 'Desert ruins', bg: '#b97a43', floor: '#f3dcab', wall: '#9a4a24', glow: 'rgba(80,30,5,0.3)', ball: '#1f8a7e', trail: 'rgba(31,138,126,0.4)', hint: '#4f3cc9', fog: '#1d1208' },
  { id: 'paper', name: 'Pencil & paper', bg: '#e9e2d0', floor: '#fbf8f0', wall: '#2b2b2b', glow: 'rgba(0,0,0,0)', ball: '#3a86ff', trail: 'rgba(58,134,255,0.3)', hint: '#e85d04', fog: '#2b2b33' },
  { id: 'candy', name: 'Candy', bg: '#ffc4dc', floor: '#fff0f6', wall: '#ff5c98', glow: 'rgba(255,92,152,0.45)', ball: '#7a3ff2', trail: 'rgba(122,63,242,0.3)', hint: '#0f9d76', fog: '#2a1030' },
  { id: 'lava', name: 'Lava cave', bg: '#0d0503', floor: '#1d0f0a', wall: '#ff7b29', glow: 'rgba(255,90,20,0.75)', ball: '#ffe066', trail: 'rgba(255,224,102,0.35)', hint: '#6fe3d8', fog: '#050201' },
  { id: 'ice', name: 'Ice palace', bg: '#bcdcf0', floor: '#eef8ff', wall: '#4f9bc9', glow: 'rgba(79,155,201,0.5)', ball: '#ff5d5d', trail: 'rgba(255,93,93,0.3)', hint: '#5b2bb5', fog: '#0c1a26' },
];

/** The table under a Yapboz */
export const PUZZLE_TABLES = [
  { id: 'slate', name: 'Slate', bg: 'radial-gradient(circle at 50% 30%, #2c3448, #171c29)', board: '#101726' },
  { id: 'wood', name: 'Wooden table', bg: 'repeating-linear-gradient(92deg, rgba(0,0,0,0.07) 0 2px, transparent 2px 10px), linear-gradient(160deg, #8a5a33, #5a3219)', board: '#3d220f' },
  { id: 'felt', name: 'Green felt', bg: 'radial-gradient(ellipse at 50% 30%, #2f7d4f, #123d26)', board: '#0f3321' },
  { id: 'cork', name: 'Corkboard', bg: 'radial-gradient(circle, rgba(90,50,20,0.25) 0 1px, transparent 1.5px) 0 0 / 7px 7px, linear-gradient(160deg, #d6a86b, #b9864c)', board: '#6b4a2b' },
  { id: 'linen', name: 'Linen', bg: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.035) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,0.035) 0 1px, transparent 1px 3px), #efe8da', board: '#d6cab2' },
  { id: 'navy', name: 'Midnight', bg: 'radial-gradient(ellipse at 50% 20%, #283a6b, #0b1230)', board: '#0a0f24' },
];

/**
 * Player colors that stay apart for the common kinds of color blindness
 * (a well-known research palette: blue, orange, sky, vermilion, yellow, purple, green, grey).
 */
export const COLORBLIND_COLORS = ['#0072b2', '#e69f00', '#56b4e9', '#d55e00', '#f0e442', '#cc79a7', '#009e73', '#bbbbbb'];

export function applyTheme(themeId: string, piecesId: string, colorblind = false, boardId = 'wood', fontId = 'system') {
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  const pieces = PIECE_SETS.find((p) => p.id === piecesId) ?? PIECE_SETS[0];
  const board = BOARD_STYLES.find((b) => b.id === boardId) ?? BOARD_STYLES[0];
  const font = FONTS.find((f) => f.id === fontId) ?? FONTS[0];
  const root = document.documentElement;
  for (const [k, v] of Object.entries(theme.vars)) root.style.setProperty(k, v);
  root.style.setProperty('--sq-light', board.light);
  root.style.setProperty('--sq-dark', board.dark);
  root.style.setProperty('--sq-frame', board.frame);
  root.style.fontFamily = font.stack;
  (colorblind ? COLORBLIND_COLORS : pieces.colors).forEach((c, i) => root.style.setProperty(`--p${i}`, c));
  if (colorblind) root.dataset.cb = '1';
  else delete root.dataset.cb;
  const light = theme.vars['--text'].startsWith('#2');
  root.style.colorScheme = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#efe5cf' : '#0f1720');
}
