/**
 * The runners you can pick in Şehir Koşusu, drawn from behind. Some are free, the rest unlock
 * once you have collected enough treats over all your runs. Only the look changes.
 */

type Ctx = CanvasRenderingContext2D;

type Head = 'cap' | 'beanie' | 'ponytail' | 'chef' | 'scarf' | 'helmet' | 'cat' | 'gull' | 'robot' | 'alien' | 'blob' | 'kabuto' | 'hood' | 'tricorn' | 'helm' | 'horns' | 'wizard' | 'firehat' | 'penguin' | 'fox' | 'bee' | 'spiky' | 'stetson' | 'panda' | 'dino' | 'mask' | 'sheet' | 'crown';
type Back = 'backpack' | 'skateboard' | 'satchel' | 'apron' | 'shopping' | 'lifepack' | 'tail' | 'none' | 'panel' | 'swords' | 'katana' | 'parrot' | 'shield' | 'roundshield' | 'staff' | 'tank' | 'guitar' | 'lasso' | 'cape' | 'wings' | 'dinotail' | 'foxtail' | 'bamboo';

export interface Character {
  id: string;
  name: string;
  /** Treats needed over all runs to unlock it */
  unlock: number;
  skin: string;
  hair: string;
  top: string;
  pants: string;
  shoes: string;
  head: Head;
  headColor: string;
  back: Back;
  backColor: string;
  /** A long skirt over the legs */
  skirt?: string;
  /** Sleeves in another colour than the top */
  arms?: string;
}

export const CHARACTERS: Character[] = [
  { id: 'courier', name: 'Courier', unlock: 0, skin: '#f1c27d', hair: '#3b2a20', top: '#ff7a3d', pants: '#2f4a7a', shoes: '#f8f9fa', head: 'cap', headColor: '#1f6fb8', back: 'backpack', backColor: '#3a7d44' },
  { id: 'skater', name: 'Skater', unlock: 0, skin: '#c68642', hair: '#1c1c1c', top: '#2f9e44', pants: '#343a40', shoes: '#e03131', head: 'beanie', headColor: '#f2c230', back: 'skateboard', backColor: '#7048e8' },
  { id: 'student', name: 'Student', unlock: 0, skin: '#ffdbac', hair: '#8d5524', top: '#845ef7', pants: '#495057', shoes: '#ffffff', head: 'ponytail', headColor: '#e64980', back: 'satchel', backColor: '#a0522d' },
  { id: 'alien', name: 'Alien', unlock: 50, skin: '#69db7c', hair: '#69db7c', top: '#c0c6d0', pants: '#a5adba', shoes: '#5c6370', head: 'alien', headColor: '#69db7c', back: 'none', backColor: '#868e96' },
  { id: 'penguin', name: 'Penguin', unlock: 75, skin: '#212529', hair: '#212529', top: '#212529', pants: '#f08c00', shoes: '#f59f00', head: 'penguin', headColor: '#212529', back: 'none', backColor: '#212529' },
  { id: 'chef', name: 'Chef', unlock: 100, skin: '#e0ac69', hair: '#2b2b2b', top: '#f8f9fa', pants: '#212529', shoes: '#212529', head: 'chef', headColor: '#ffffff', back: 'apron', backColor: '#dee2e6' },
  { id: 'firefighter', name: 'Firefighter', unlock: 140, skin: '#e0ac69', hair: '#3b2a20', top: '#c99a2e', pants: '#8f6d1f', shoes: '#212529', head: 'firehat', headColor: '#e03131', back: 'tank', backColor: '#ced4da' },
  { id: 'pirate', name: 'Pirate', unlock: 180, skin: '#e0ac69', hair: '#2b1d14', top: '#7a1f1f', pants: '#3b2a1e', shoes: '#1c1c1c', head: 'tricorn', headColor: '#1c1c1c', back: 'parrot', backColor: '#2f9e44' },
  { id: 'auntie', name: 'Auntie', unlock: 250, skin: '#f1c27d', hair: '#5a3a28', top: '#9c36b5', pants: '#5a3a28', shoes: '#343a40', head: 'scarf', headColor: '#e8590c', back: 'shopping', backColor: '#2b8a3e', skirt: '#364fc7' },
  { id: 'fox', name: 'Fox', unlock: 300, skin: '#212529', hair: '#e8590c', top: '#e8590c', pants: '#e8590c', shoes: '#212529', head: 'fox', headColor: '#e8590c', back: 'foxtail', backColor: '#e8590c' },
  { id: 'blob', name: 'Purple alien', unlock: 350, skin: '#9775fa', hair: '#9775fa', top: '#9775fa', pants: '#845ef7', shoes: '#7048e8', head: 'blob', headColor: '#9775fa', back: 'none', backColor: '#7048e8' },
  { id: 'bee', name: 'Bee', unlock: 400, skin: '#212529', hair: '#212529', top: '#fcc419', pants: '#212529', shoes: '#212529', head: 'bee', headColor: '#212529', back: 'wings', backColor: '#d0ebff', arms: '#212529' },
  { id: 'cat', name: 'Street cat', unlock: 450, skin: '#f08c00', hair: '#f08c00', top: '#f59f00', pants: '#f59f00', shoes: '#fff4e6', head: 'cat', headColor: '#f59f00', back: 'tail', backColor: '#e67700' },
  { id: 'rocker', name: 'Rocker', unlock: 500, skin: '#f1c27d', hair: '#212529', top: '#2b2b2b', pants: '#364fc7', shoes: '#212529', head: 'spiky', headColor: '#e64980', back: 'guitar', backColor: '#e03131' },
  { id: 'ninja', name: 'Ninja', unlock: 550, skin: '#1f2433', hair: '#1f2433', top: '#252b3b', pants: '#1f2433', shoes: '#151925', head: 'hood', headColor: '#252b3b', back: 'katana', backColor: '#1a1a1a' },
  { id: 'viking', name: 'Viking', unlock: 620, skin: '#f1c27d', hair: '#d9822b', top: '#6b4f2e', pants: '#4a4a3a', shoes: '#5a3a28', head: 'horns', headColor: '#9aa1ab', back: 'roundshield', backColor: '#8a5a32' },
  { id: 'cowboy', name: 'Cowboy', unlock: 660, skin: '#c68642', hair: '#3b2a20', top: '#a0522d', pants: '#3b5bdb', shoes: '#5a3a28', head: 'stetson', headColor: '#b08850', back: 'lasso', backColor: '#d8b26e' },
  { id: 'gull', name: 'Seagull', unlock: 700, skin: '#ffffff', hair: '#ffffff', top: '#f8f9fa', pants: '#f76707', shoes: '#f76707', head: 'gull', headColor: '#ffffff', back: 'none', backColor: '#adb5bd' },
  { id: 'panda', name: 'Panda', unlock: 780, skin: '#212529', hair: '#f8f9fa', top: '#f8f9fa', pants: '#212529', shoes: '#212529', head: 'panda', headColor: '#f8f9fa', back: 'bamboo', backColor: '#5c940d', arms: '#212529' },
  { id: 'samurai', name: 'Samurai', unlock: 850, skin: '#e0ac69', hair: '#1c1c1c', top: '#9b1d20', pants: '#2b2b2b', shoes: '#5a3a28', head: 'kabuto', headColor: '#2b2b2b', back: 'swords', backColor: '#1c1c1c', skirt: '#3b3b4f' },
  { id: 'dino', name: 'Little dino', unlock: 920, skin: '#51cf66', hair: '#51cf66', top: '#40c057', pants: '#40c057', shoes: '#2b8a3e', head: 'dino', headColor: '#40c057', back: 'dinotail', backColor: '#40c057' },
  { id: 'robot', name: 'Robot', unlock: 1000, skin: '#adb5bd', hair: '#868e96', top: '#adb5bd', pants: '#868e96', shoes: '#495057', head: 'robot', headColor: '#ced4da', back: 'panel', backColor: '#495057' },
  { id: 'hero', name: 'Superhero', unlock: 1100, skin: '#f1c27d', hair: '#1c1c1c', top: '#1c7ed6', pants: '#1c7ed6', shoes: '#e03131', head: 'mask', headColor: '#e03131', back: 'cape', backColor: '#e03131' },
  { id: 'knight', name: 'Knight', unlock: 1250, skin: '#adb5bd', hair: '#adb5bd', top: '#ced4da', pants: '#adb5bd', shoes: '#868e96', head: 'helm', headColor: '#ced4da', back: 'shield', backColor: '#1c5fa8' },
  { id: 'ghost', name: 'Ghost', unlock: 1350, skin: '#f8f9fa', hair: '#f8f9fa', top: '#f8f9fa', pants: '#f8f9fa', shoes: '#f8f9fa', head: 'sheet', headColor: '#f8f9fa', back: 'none', backColor: '#a5d8ff' },
  { id: 'astronaut', name: 'Astronaut', unlock: 1500, skin: '#ffffff', hair: '#ffffff', top: '#f1f3f5', pants: '#e9ecef', shoes: '#868e96', head: 'helmet', headColor: '#ffffff', back: 'lifepack', backColor: '#dee2e6' },
  { id: 'queen', name: 'Queen', unlock: 1750, skin: '#f1c27d', hair: '#7a4a2a', top: '#862e9c', pants: '#495057', shoes: '#e9b949', head: 'crown', headColor: '#e9b949', back: 'cape', backColor: '#a61e4d', skirt: '#862e9c' },
  { id: 'wizard', name: 'Wizard', unlock: 2000, skin: '#f1c27d', hair: '#f1f3f5', top: '#4c3a9e', pants: '#3b2d7a', shoes: '#3b2a1e', head: 'wizard', headColor: '#3b5bdb', back: 'staff', backColor: '#8a5a32', skirt: '#4c3a9e' },
];

export const characterById = (id: string | undefined) => CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
export const isUnlocked = (ch: Character, treats: number) => treats >= ch.unlock;

export interface Pose {
  /** -1..1, the legs and arms swinging */
  swing: number;
  /** Legs pulled up in a jump */
  tuck: number;
  slide: boolean;
  time: number;
  springs: boolean;
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function circle(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}
function tri(ctx: Ctx, pts: number[], fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}

/** The head (and whatever is on it) centred at (x, y), seen from behind */
function head(ctx: Ctx, ch: Character, x: number, y: number, t: number) {
  const r = 0.16;
  switch (ch.head) {
    case 'cap':
      circle(ctx, x, y, r, ch.hair);
      ctx.fillStyle = ch.headColor;
      ctx.beginPath();
      ctx.arc(x, y + 0.04, r + 0.005, 0, Math.PI);
      ctx.fill();
      break;
    case 'beanie':
      circle(ctx, x, y, r, ch.hair);
      ctx.fillStyle = ch.headColor;
      ctx.beginPath();
      ctx.arc(x, y + 0.01, r + 0.01, 0, Math.PI);
      ctx.fill();
      rect(ctx, x - r - 0.01, y - 0.02, (r + 0.01) * 2, 0.06, '#e8590c');
      circle(ctx, x, y + r + 0.04, 0.05, '#ffffff');
      break;
    case 'ponytail': {
      const sway = Math.sin(t * 7) * 0.05;
      circle(ctx, x, y, r, ch.hair);
      ellipse(ctx, x + sway, y - 0.2, 0.07, 0.16, ch.hair, sway);
      circle(ctx, x, y - 0.06, 0.035, ch.headColor);
      break;
    }
    case 'chef':
      circle(ctx, x, y, r, ch.hair);
      rect(ctx, x - 0.15, y + 0.05, 0.3, 0.22, ch.headColor);
      circle(ctx, x - 0.1, y + 0.3, 0.09, ch.headColor);
      circle(ctx, x + 0.1, y + 0.3, 0.09, ch.headColor);
      circle(ctx, x, y + 0.34, 0.1, ch.headColor);
      rect(ctx, x - 0.16, y + 0.04, 0.32, 0.04, '#dee2e6');
      break;
    case 'scarf':
      circle(ctx, x, y + 0.01, r + 0.02, ch.headColor);
      tri(ctx, [x - 0.17, y, x + 0.17, y, x, y - 0.3], ch.headColor);
      for (const [dx, dy] of [
        [-0.07, 0.06],
        [0.06, 0.08],
        [0, -0.06],
        [-0.04, -0.16],
        [0.05, -0.04],
      ])
        circle(ctx, x + dx, y + dy, 0.022, '#fff3bf');
      break;
    case 'helmet':
      circle(ctx, x, y + 0.02, 0.22, ch.headColor);
      ctx.strokeStyle = '#adb5bd';
      ctx.lineWidth = 0.03;
      ctx.beginPath();
      ctx.arc(x, y + 0.02, 0.22, 0, Math.PI * 2);
      ctx.stroke();
      rect(ctx, x - 0.2, y - 0.2, 0.4, 0.05, '#adb5bd');
      circle(ctx, x + 0.2, y + 0.06, 0.03, '#4dabf7');
      break;
    case 'cat':
      circle(ctx, x, y, r, ch.headColor);
      tri(ctx, [x - 0.15, y + 0.06, x - 0.05, y + 0.12, x - 0.12, y + 0.26], ch.headColor);
      tri(ctx, [x + 0.15, y + 0.06, x + 0.05, y + 0.12, x + 0.12, y + 0.26], ch.headColor);
      tri(ctx, [x - 0.12, y + 0.1, x - 0.07, y + 0.13, x - 0.11, y + 0.21], '#ffc9c9');
      tri(ctx, [x + 0.12, y + 0.1, x + 0.07, y + 0.13, x + 0.11, y + 0.21], '#ffc9c9');
      for (const dy of [0.08, 0.02, -0.04]) rect(ctx, x - 0.05, y + dy, 0.1, 0.025, '#d9480f');
      break;
    case 'gull':
      circle(ctx, x, y, r, ch.headColor);
      tri(ctx, [x + 0.12, y - 0.03, x + 0.3, y - 0.07, x + 0.12, y - 0.1], '#fab005');
      circle(ctx, x + 0.11, y + 0.02, 0.025, '#212529');
      break;
    case 'alien': {
      // A big egg-shaped head with two bobbing antennas
      const bob = Math.sin(t * 9) * 0.03;
      ctx.strokeStyle = ch.headColor;
      ctx.lineWidth = 0.03;
      ctx.beginPath();
      ctx.moveTo(x - 0.08, y + 0.18);
      ctx.lineTo(x - 0.16, y + 0.36 + bob);
      ctx.moveTo(x + 0.08, y + 0.18);
      ctx.lineTo(x + 0.16, y + 0.36 - bob);
      ctx.stroke();
      circle(ctx, x - 0.16, y + 0.37 + bob, 0.045, '#fcc419');
      circle(ctx, x + 0.16, y + 0.37 - bob, 0.045, '#fcc419');
      ellipse(ctx, x, y + 0.06, 0.2, 0.22, ch.headColor);
      ellipse(ctx, x - 0.06, y + 0.14, 0.05, 0.07, 'rgba(255,255,255,0.25)');
      break;
    }
    case 'blob': {
      // A round head with three eyes on stalks, looking every way
      const wob = Math.sin(t * 6) * 0.04;
      circle(ctx, x, y, 0.18, ch.headColor);
      ctx.strokeStyle = ch.headColor;
      ctx.lineWidth = 0.035;
      for (const [dx, h, k] of [
        [-0.12, 0.3, 1],
        [0, 0.38, -1],
        [0.12, 0.3, 1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x + dx * 0.6, y + 0.12);
        ctx.lineTo(x + dx + wob * k, y + h);
        ctx.stroke();
        circle(ctx, x + dx + wob * k, y + h, 0.06, '#ffffff');
        circle(ctx, x + dx + wob * k, y + h + 0.015, 0.03, '#212529');
      }
      for (const [dx, dy] of [
        [-0.08, -0.05],
        [0.07, 0.02],
      ])
        circle(ctx, x + dx, y + dy, 0.03, '#b197fc');
      break;
    }
    case 'kabuto':
      // A helmet with a flared neck guard and a gold crest
      ctx.strokeStyle = '#e9b949';
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      ctx.moveTo(x - 0.03, y + 0.15);
      ctx.quadraticCurveTo(x - 0.2, y + 0.3, x - 0.16, y + 0.42);
      ctx.moveTo(x + 0.03, y + 0.15);
      ctx.quadraticCurveTo(x + 0.2, y + 0.3, x + 0.16, y + 0.42);
      ctx.stroke();
      circle(ctx, x, y + 0.03, 0.17, ch.headColor);
      for (let i = 0; i < 3; i++) {
        const w = 0.2 + i * 0.045;
        tri(ctx, [x - w, y - 0.08 - i * 0.07, x + w, y - 0.08 - i * 0.07, x + w - 0.02, y - 0.16 - i * 0.07, x - w + 0.02, y - 0.16 - i * 0.07], i % 2 ? '#3b3b4f' : ch.headColor);
      }
      rect(ctx, x - 0.17, y + 0.02, 0.34, 0.03, '#e9b949');
      break;
    case 'hood': {
      // A hood with a red headband, its knot tails flapping in the wind
      const flap = Math.sin(t * 14) * 0.06;
      circle(ctx, x, y, 0.16, ch.headColor);
      rect(ctx, x - 0.165, y + 0.02, 0.33, 0.06, '#c92a2a');
      circle(ctx, x, y + 0.05, 0.035, '#a51e1e');
      ctx.strokeStyle = '#c92a2a';
      ctx.lineWidth = 0.04;
      ctx.beginPath();
      ctx.moveTo(x, y + 0.05);
      ctx.quadraticCurveTo(x + 0.18, y + 0.08 + flap, x + 0.34, y - 0.02 - flap);
      ctx.moveTo(x, y + 0.05);
      ctx.quadraticCurveTo(x + 0.16, y - 0.02 - flap, x + 0.3, y - 0.12 + flap);
      ctx.stroke();
      break;
    }
    case 'tricorn': {
      // Long hair, a red bandana knot and a three-cornered hat with gold trim
      const flap = Math.sin(t * 12) * 0.04;
      ellipse(ctx, x, y - 0.08, 0.15, 0.17, ch.hair);
      ctx.strokeStyle = '#c92a2a';
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      ctx.moveTo(x + 0.05, y);
      ctx.lineTo(x + 0.16, y - 0.12 + flap);
      ctx.moveTo(x + 0.05, y);
      ctx.lineTo(x + 0.2, y - 0.04 - flap);
      ctx.stroke();
      circle(ctx, x, y + 0.02, 0.16, ch.hair);
      tri(ctx, [x - 0.3, y + 0.1, x + 0.3, y + 0.1, x + 0.14, y + 0.2, x - 0.14, y + 0.2], ch.headColor);
      ellipse(ctx, x, y + 0.2, 0.15, 0.12, ch.headColor);
      ctx.strokeStyle = '#e9b949';
      ctx.lineWidth = 0.025;
      ctx.beginPath();
      ctx.moveTo(x - 0.3, y + 0.1);
      ctx.lineTo(x + 0.3, y + 0.1);
      ctx.stroke();
      break;
    }
    case 'helm': {
      // A flat-topped steel helm with a red plume that sways
      const sway = Math.sin(t * 8) * 0.05;
      ctx.fillStyle = '#e03131';
      ctx.beginPath();
      ctx.moveTo(x - 0.02, y + 0.2);
      ctx.quadraticCurveTo(x + 0.05 + sway, y + 0.42, x - 0.18 + sway, y + 0.38);
      ctx.quadraticCurveTo(x - 0.06, y + 0.3, x + 0.02, y + 0.2);
      ctx.fill();
      rect(ctx, x - 0.16, y - 0.16, 0.32, 0.36, ch.headColor);
      rect(ctx, x - 0.16, y + 0.16, 0.32, 0.05, '#868e96');
      rect(ctx, x - 0.012, y - 0.16, 0.024, 0.32, '#868e96');
      for (let i = 0; i < 3; i++) circle(ctx, x - 0.11 + i * 0.11, y - 0.1, 0.015, '#495057');
      break;
    }
    case 'horns':
      // Braided beard sticking out at the sides, a round helmet with horns
      ellipse(ctx, x - 0.15, y - 0.18, 0.05, 0.13, ch.hair, 0.2);
      ellipse(ctx, x + 0.15, y - 0.18, 0.05, 0.13, ch.hair, -0.2);
      circle(ctx, x, y, 0.16, ch.hair);
      ctx.fillStyle = '#f1f3f5';
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + sx * 0.13, y + 0.08);
        ctx.quadraticCurveTo(x + sx * 0.34, y + 0.12, x + sx * 0.3, y + 0.34);
        ctx.quadraticCurveTo(x + sx * 0.24, y + 0.18, x + sx * 0.1, y + 0.16);
        ctx.fill();
      }
      ctx.fillStyle = ch.headColor;
      ctx.beginPath();
      ctx.arc(x, y + 0.04, 0.17, 0, Math.PI);
      ctx.fill();
      rect(ctx, x - 0.17, y + 0.02, 0.34, 0.04, '#6c737d');
      rect(ctx, x - 0.015, y + 0.04, 0.03, 0.17, '#6c737d');
      break;
    case 'wizard': {
      // Long white hair under a tall pointed hat with stars; the tip flops as you run
      const flop = Math.sin(t * 7) * 0.06;
      ellipse(ctx, x, y - 0.12, 0.17, 0.2, ch.hair);
      circle(ctx, x, y, 0.16, ch.hair);
      ellipse(ctx, x, y + 0.08, 0.27, 0.06, ch.headColor);
      ctx.fillStyle = ch.headColor;
      ctx.beginPath();
      ctx.moveTo(x - 0.15, y + 0.09);
      ctx.quadraticCurveTo(x - 0.05, y + 0.4, x + 0.12 + flop, y + 0.56);
      ctx.quadraticCurveTo(x + 0.06, y + 0.35, x + 0.15, y + 0.09);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      for (const [dx, dy] of [
        [-0.06, 0.18],
        [0.05, 0.27],
        [-0.01, 0.38],
      ]) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
          const rr = i % 2 ? 0.012 : 0.03;
          ctx.lineTo(x + dx + Math.cos(a) * rr, y + dy + Math.sin(a) * rr);
        }
        ctx.fill();
      }
      break;
    }
    case 'firehat':
      // A tall helmet with a ridge on top and a long brim over the neck
      circle(ctx, x, y, r, ch.hair);
      ellipse(ctx, x, y - 0.05, 0.25, 0.08, ch.headColor);
      ctx.fillStyle = ch.headColor;
      ctx.beginPath();
      ctx.arc(x, y + 0.02, 0.18, 0, Math.PI);
      ctx.fill();
      rect(ctx, x - 0.025, y + 0.02, 0.05, 0.2, '#a51e1e');
      rect(ctx, x - 0.18, y + 0.03, 0.36, 0.035, '#d8f5a2');
      break;
    case 'penguin':
      circle(ctx, x, y, 0.17, ch.headColor);
      ellipse(ctx, x - 0.15, y - 0.02, 0.035, 0.07, '#fcc419', 0.3);
      ellipse(ctx, x + 0.15, y - 0.02, 0.035, 0.07, '#fcc419', -0.3);
      ellipse(ctx, x - 0.05, y + 0.09, 0.04, 0.025, 'rgba(255,255,255,0.18)');
      break;
    case 'fox':
      // Tall pointed ears with black tips, and white cheek tufts poking out at the sides
      ellipse(ctx, x - 0.15, y - 0.06, 0.06, 0.04, '#f8f9fa', 0.4);
      ellipse(ctx, x + 0.15, y - 0.06, 0.06, 0.04, '#f8f9fa', -0.4);
      circle(ctx, x, y, 0.16, ch.headColor);
      for (const sx of [-1, 1]) {
        tri(ctx, [x + sx * 0.16, y + 0.04, x + sx * 0.02, y + 0.13, x + sx * 0.14, y + 0.34], ch.headColor);
        tri(ctx, [x + sx * 0.155, y + 0.24, x + sx * 0.12, y + 0.26, x + sx * 0.14, y + 0.34], '#212529');
      }
      break;
    case 'bee': {
      // A round head with a fuzzy yellow collar and two bobbing antennas
      const bob = Math.sin(t * 11) * 0.03;
      ctx.strokeStyle = '#212529';
      ctx.lineWidth = 0.025;
      ctx.beginPath();
      ctx.moveTo(x - 0.06, y + 0.14);
      ctx.quadraticCurveTo(x - 0.1, y + 0.28, x - 0.18, y + 0.32 + bob);
      ctx.moveTo(x + 0.06, y + 0.14);
      ctx.quadraticCurveTo(x + 0.1, y + 0.28, x + 0.18, y + 0.32 - bob);
      ctx.stroke();
      circle(ctx, x - 0.18, y + 0.32 + bob, 0.035, '#212529');
      circle(ctx, x + 0.18, y + 0.32 - bob, 0.035, '#212529');
      circle(ctx, x, y, 0.16, ch.headColor);
      ellipse(ctx, x, y - 0.13, 0.17, 0.05, '#fcc419');
      break;
    }
    case 'spiky': {
      // Spiky hair with bright tips that bounce as you run
      const bounce = Math.sin(t * 12) * 0.02;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.08 + (i / 6) * 0.84);
        const bx = x + Math.cos(a) * 0.12;
        const by = y + Math.sin(a) * 0.12;
        const tx = x + Math.cos(a) * (0.3 + (i % 2) * 0.05) + bounce * (i % 2 ? 1 : -1);
        const ty = y + Math.sin(a) * (0.3 + (i % 2) * 0.05);
        const nx = -Math.sin(a) * 0.06;
        const ny = Math.cos(a) * 0.06;
        tri(ctx, [bx + nx, by + ny, bx - nx, by - ny, tx, ty], i % 2 ? ch.headColor : ch.hair);
      }
      circle(ctx, x, y, r, ch.hair);
      break;
    }
    case 'stetson':
      // A wide-brimmed hat with curled edges, a dented crown and a leather band
      circle(ctx, x, y, r, ch.hair);
      ellipse(ctx, x, y + 0.06, 0.32, 0.06, ch.headColor);
      tri(ctx, [x - 0.32, y + 0.06, x - 0.26, y + 0.06, x - 0.33, y + 0.12], ch.headColor);
      tri(ctx, [x + 0.32, y + 0.06, x + 0.26, y + 0.06, x + 0.33, y + 0.12], ch.headColor);
      tri(ctx, [x - 0.15, y + 0.06, x + 0.15, y + 0.06, x + 0.13, y + 0.28, x - 0.13, y + 0.28], ch.headColor);
      ellipse(ctx, x, y + 0.28, 0.13, 0.035, '#8a6a3a');
      rect(ctx, x - 0.15, y + 0.08, 0.3, 0.035, '#5a3a28');
      break;
    case 'panda':
      circle(ctx, x - 0.13, y + 0.13, 0.065, '#212529');
      circle(ctx, x + 0.13, y + 0.13, 0.065, '#212529');
      circle(ctx, x, y, 0.17, ch.headColor);
      break;
    case 'dino':
      // A dino costume hood with orange spikes over the top
      for (let i = 0; i < 4; i++) {
        const a = Math.PI * (0.2 + i * 0.2);
        const bx = x + Math.cos(a) * 0.15;
        const by = y + 0.02 + Math.sin(a) * 0.15;
        tri(ctx, [bx - 0.05, by, bx + 0.05, by, x + Math.cos(a) * 0.27, y + 0.02 + Math.sin(a) * 0.27], '#fd7e14');
      }
      circle(ctx, x, y + 0.02, 0.17, ch.headColor);
      ellipse(ctx, x - 0.05, y + 0.1, 0.05, 0.03, 'rgba(255,255,255,0.2)');
      break;
    case 'mask': {
      // A mask band tied at the back, its ends fluttering
      const flap = Math.sin(t * 14) * 0.05;
      circle(ctx, x, y, r, ch.hair);
      rect(ctx, x - 0.165, y + 0.01, 0.33, 0.055, ch.headColor);
      ctx.strokeStyle = ch.headColor;
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      ctx.moveTo(x, y + 0.04);
      ctx.quadraticCurveTo(x - 0.14, y + 0.02 + flap, x - 0.28, y - 0.06 - flap);
      ctx.moveTo(x, y + 0.04);
      ctx.quadraticCurveTo(x + 0.14, y + 0.02 - flap, x + 0.26, y - 0.1 + flap);
      ctx.stroke();
      break;
    }
    case 'crown':
      // Long hair under a gold crown with jewels
      ellipse(ctx, x, y - 0.13, 0.18, 0.22, ch.hair);
      circle(ctx, x, y, 0.16, ch.hair);
      rect(ctx, x - 0.14, y + 0.1, 0.28, 0.06, ch.headColor);
      for (const dx of [-0.11, 0, 0.11]) tri(ctx, [dx + x - 0.045, y + 0.15, dx + x + 0.045, y + 0.15, dx + x, y + 0.27], ch.headColor);
      circle(ctx, x - 0.07, y + 0.13, 0.018, '#e03131');
      circle(ctx, x + 0.07, y + 0.13, 0.018, '#1c7ed6');
      circle(ctx, x, y + 0.27, 0.02, '#f8f9fa');
      break;
    case 'sheet':
      circle(ctx, x, y, 0.2, ch.headColor);
      break;
    case 'robot':
      rect(ctx, x - 0.16, y - 0.14, 0.32, 0.28, ch.headColor);
      rect(ctx, x - 0.16, y - 0.14, 0.32, 0.05, '#868e96');
      rect(ctx, x - 0.01, y + 0.14, 0.02, 0.12, '#495057');
      circle(ctx, x, y + 0.28, 0.04, Math.floor(t * 3) % 2 ? '#fa5252' : '#ffa8a8');
      rect(ctx, x - 0.2, y - 0.05, 0.04, 0.1, '#868e96');
      rect(ctx, x + 0.16, y - 0.05, 0.04, 0.1, '#868e96');
      break;
  }
}

/** Something carried on the back, drawn over the body */
function back(ctx: Ctx, ch: Character, t: number, swing: number) {
  const c = ch.backColor;
  switch (ch.back) {
    case 'backpack':
      rect(ctx, -0.17, 0.66, 0.34, 0.42, c);
      rect(ctx, -0.17, 0.98, 0.34, 0.06, 'rgba(0,0,0,0.18)');
      break;
    case 'skateboard':
      ctx.save();
      ctx.translate(0, 0.9);
      ctx.rotate(0.25);
      rect(ctx, -0.09, -0.36, 0.18, 0.72, c);
      rect(ctx, -0.09, -0.36, 0.18, 0.06, 'rgba(255,255,255,0.4)');
      for (const wy of [-0.26, 0.26]) {
        circle(ctx, -0.1, wy, 0.04, '#f8f9fa');
        circle(ctx, 0.1, wy, 0.04, '#f8f9fa');
      }
      ctx.restore();
      break;
    case 'satchel':
      ctx.strokeStyle = c;
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.moveTo(-0.2, 1.12);
      ctx.lineTo(0.2, 0.68);
      ctx.stroke();
      rect(ctx, 0.12, 0.5 + swing * 0.03, 0.2, 0.2, c);
      rect(ctx, 0.12, 0.62 + swing * 0.03, 0.2, 0.05, 'rgba(0,0,0,0.2)');
      break;
    case 'apron':
      ctx.strokeStyle = c;
      ctx.lineWidth = 0.04;
      ctx.beginPath();
      ctx.moveTo(-0.22, 0.78);
      ctx.lineTo(0.22, 0.78);
      ctx.moveTo(0, 0.78);
      ctx.lineTo(-0.08 + swing * 0.02, 0.6);
      ctx.moveTo(0, 0.78);
      ctx.lineTo(0.08 + swing * 0.02, 0.6);
      ctx.stroke();
      circle(ctx, 0, 0.78, 0.04, c);
      break;
    case 'shopping': {
      // A net bag of vegetables swinging from one hand
      const by = 0.55 - swing * 0.06;
      ctx.strokeStyle = '#495057';
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      ctx.moveTo(0.27, 0.74 - swing * 0.1);
      ctx.lineTo(0.34, by + 0.12);
      ctx.stroke();
      ellipse(ctx, 0.36, by, 0.12, 0.14, 'rgba(240,240,240,0.9)');
      circle(ctx, 0.32, by + 0.02, 0.05, '#e03131');
      circle(ctx, 0.41, by - 0.02, 0.05, '#f08c00');
      ellipse(ctx, 0.36, by + 0.1, 0.03, 0.08, c);
      break;
    }
    case 'lifepack':
      rect(ctx, -0.2, 0.68, 0.4, 0.46, c);
      rect(ctx, -0.14, 0.76, 0.1, 0.06, '#e03131');
      rect(ctx, 0.04, 0.76, 0.1, 0.06, '#4dabf7');
      rect(ctx, -0.16, 0.9, 0.32, 0.16, '#adb5bd');
      break;
    case 'panel':
      rect(ctx, -0.15, 0.7, 0.3, 0.36, c);
      for (let i = 0; i < 3; i++) circle(ctx, -0.08 + i * 0.08, 0.96, 0.03, ['#51cf66', '#fcc419', '#ff6b6b'][(i + Math.floor(t * 2)) % 3]);
      rect(ctx, -0.1, 0.76, 0.2, 0.08, '#343a40');
      break;
    case 'katana':
      // A sword across the back, handle over the left shoulder
      ctx.save();
      ctx.translate(0, 0.9);
      ctx.rotate(0.55);
      rect(ctx, -0.035, -0.45, 0.07, 0.62, c);
      rect(ctx, -0.07, 0.17, 0.14, 0.035, '#e9b949');
      rect(ctx, -0.03, 0.2, 0.06, 0.26, '#c92a2a');
      for (let i = 0; i < 4; i++) rect(ctx, -0.03, 0.23 + i * 0.06, 0.06, 0.02, '#1a1a1a');
      ctx.restore();
      break;
    case 'swords':
      // Armour lacing, and two swords tucked in the belt on the left
      for (let i = 0; i < 4; i++) rect(ctx, -0.22, 0.68 + i * 0.12, 0.44, 0.025, '#e9b949');
      rect(ctx, -0.22, 0.62, 0.44, 0.05, '#2b2b2b');
      ctx.save();
      ctx.translate(-0.15, 0.66);
      ctx.rotate(-0.35);
      rect(ctx, -0.55, -0.025, 0.6, 0.05, c);
      rect(ctx, 0.05, -0.03, 0.18, 0.06, '#c92a2a');
      rect(ctx, -0.4, 0.04, 0.45, 0.045, c);
      ctx.restore();
      break;
    case 'parrot': {
      // A cutlass at the belt and a green parrot riding on the right shoulder
      rect(ctx, -0.22, 0.62, 0.44, 0.05, '#3b2a1e');
      rect(ctx, -0.04, 0.61, 0.08, 0.07, '#e9b949');
      ctx.save();
      ctx.translate(-0.2, 0.62);
      ctx.rotate(0.5);
      rect(ctx, -0.015, -0.42, 0.04, 0.42, '#ced4da');
      rect(ctx, -0.06, 0, 0.13, 0.03, '#e9b949');
      ctx.restore();
      const bob = Math.abs(Math.sin(t * 7)) * 0.03;
      ellipse(ctx, 0.25, 1.24 + bob, 0.08, 0.12, c);
      tri(ctx, [0.2, 1.16 + bob, 0.3, 1.16 + bob, 0.27, 0.98 + bob, 0.23, 0.98 + bob], '#1c7ed6');
      ellipse(ctx, 0.27, 1.37 + bob, 0.06, 0.06, '#e03131');
      tri(ctx, [0.31, 1.38 + bob, 0.38, 1.35 + bob, 0.32, 1.33 + bob], '#ffd43b');
      break;
    }
    case 'shield':
      // A pointed shield on the back with a gold chevron
      tri(ctx, [-0.19, 1.08, 0.19, 1.08, 0.19, 0.84, 0, 0.6, -0.19, 0.84], c);
      ctx.strokeStyle = '#e9b949';
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      ctx.moveTo(-0.15, 0.82);
      ctx.lineTo(0, 0.98);
      ctx.lineTo(0.15, 0.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.19, 1.08);
      ctx.lineTo(0.19, 1.08);
      ctx.lineTo(0.19, 0.84);
      ctx.lineTo(0, 0.6);
      ctx.lineTo(-0.19, 0.84);
      ctx.closePath();
      ctx.strokeStyle = '#dee2e6';
      ctx.stroke();
      break;
    case 'roundshield':
      // A round wooden shield with a metal rim and boss
      circle(ctx, 0, 0.88, 0.23, '#9aa1ab');
      circle(ctx, 0, 0.88, 0.2, c);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      for (const dx of [-0.1, 0, 0.1]) {
        ctx.moveTo(dx, 0.7);
        ctx.lineTo(dx, 1.06);
      }
      ctx.stroke();
      circle(ctx, 0, 0.88, 0.06, '#ced4da');
      break;
    case 'staff': {
      // A wooden staff with a glowing orb, and a few sparkles drifting off it
      ctx.save();
      ctx.translate(0.28, 0.72 - swing * 0.08);
      ctx.rotate(-0.15);
      rect(ctx, -0.025, -0.65, 0.05, 1.25, c);
      ctx.fillStyle = 'rgba(132,200,255,0.3)';
      ctx.beginPath();
      ctx.arc(0, 0.66, 0.14, 0, Math.PI * 2);
      ctx.fill();
      circle(ctx, 0, 0.66, 0.07, '#a5d8ff');
      circle(ctx, -0.02, 0.68, 0.025, '#ffffff');
      ctx.fillStyle = '#ffe066';
      for (let i = 0; i < 3; i++) {
        const k = (t * 1.5 + i / 3) % 1;
        ctx.globalAlpha = 1 - k;
        ctx.fillRect(-0.1 + Math.sin(i * 2.1 + t * 3) * 0.08, 0.7 - k * 0.5, 0.03, 0.03);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      break;
    }
    case 'tank':
      // An air tank with straps and a valve
      rect(ctx, -0.11, 0.64, 0.22, 0.48, c);
      circle(ctx, 0, 1.12, 0.11, c);
      rect(ctx, -0.03, 1.2, 0.06, 0.06, '#495057');
      rect(ctx, -0.11, 0.66, 0.22, 0.04, 'rgba(0,0,0,0.2)');
      rect(ctx, -0.22, 0.86, 0.44, 0.04, '#343a40');
      break;
    case 'guitar':
      // A guitar slung across the back, the neck over the right shoulder
      ctx.save();
      ctx.translate(0.02, 0.86);
      ctx.rotate(-0.6);
      rect(ctx, -0.025, 0.1, 0.05, 0.6, '#5a3a28');
      rect(ctx, -0.04, 0.66, 0.08, 0.1, '#212529');
      ellipse(ctx, 0, -0.08, 0.17, 0.13, c);
      ellipse(ctx, 0, 0.1, 0.13, 0.1, c);
      circle(ctx, 0, 0.0, 0.035, '#212529');
      rect(ctx, -0.07, -0.16, 0.14, 0.03, '#f8f9fa');
      ctx.restore();
      ctx.strokeStyle = '#212529';
      ctx.lineWidth = 0.025;
      ctx.beginPath();
      ctx.moveTo(-0.2, 1.14);
      ctx.lineTo(0.18, 0.66);
      ctx.stroke();
      break;
    case 'lasso': {
      // A belt with a buckle and a coiled rope swinging at the hip
      rect(ctx, -0.22, 0.62, 0.44, 0.05, '#5a3a28');
      rect(ctx, -0.04, 0.61, 0.08, 0.07, '#ced4da');
      const ly = 0.56 - swing * 0.04;
      ctx.strokeStyle = c;
      ctx.lineWidth = 0.03;
      for (const rr of [0.1, 0.075]) {
        ctx.beginPath();
        ctx.ellipse(0.3, ly, rr, rr * 1.1, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'cape': {
      // A cape from the shoulders, rippling behind
      const w = Math.sin(t * 9) * 0.04;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-0.24, 1.16);
      ctx.lineTo(0.24, 1.16);
      ctx.quadraticCurveTo(0.34 + w, 0.7, 0.34 - w, 0.3);
      ctx.quadraticCurveTo(0.17, 0.36 + w, 0, 0.3);
      ctx.quadraticCurveTo(-0.17, 0.36 - w, -0.34 + w, 0.3);
      ctx.quadraticCurveTo(-0.34 - w, 0.7, -0.24, 1.16);
      ctx.fill();
      rect(ctx, -0.04, 0.4, 0.08, 0.7, 'rgba(0,0,0,0.12)');
      if (ch.head === 'crown') {
        // A white fur collar with black spots
        rect(ctx, -0.25, 1.1, 0.5, 0.08, '#f8f9fa');
        for (let i = 0; i < 4; i++) circle(ctx, -0.17 + i * 0.11, 1.14, 0.012, '#212529');
      } else rect(ctx, -0.24, 1.12, 0.48, 0.05, '#fcc419');
      break;
    }
    case 'wings': {
      // Two see-through wings buzzing fast
      const buzz = 0.75 + Math.abs(Math.sin(t * 40)) * 0.25;
      ctx.globalAlpha = 0.75;
      for (const sx of [-1, 1]) {
        ellipse(ctx, sx * 0.2, 1.08, 0.2 * buzz, 0.1, c, sx * 0.5);
        ellipse(ctx, sx * 0.17, 0.92, 0.13 * buzz, 0.07, c, sx * -0.3);
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'dinotail': {
      // A chunky tail swishing side to side
      const s = Math.sin(t * 6) * 0.1;
      tri(ctx, [-0.13, 0.7, 0.13, 0.7, 0.42 + s, 0.12], c);
      for (let i = 0; i < 3; i++) {
        const k = 0.25 + i * 0.22;
        const px = k * (0.42 + s);
        const py = 0.7 - k * 0.58;
        tri(ctx, [px - 0.05, py + 0.03, px + 0.05, py - 0.03, px + 0.06, py + 0.09], '#fd7e14');
      }
      break;
    }
    case 'foxtail': {
      // A big bushy tail with a white tip, wagging
      const s = Math.sin(t * 6) * 0.15;
      ellipse(ctx, 0.26 + s * 0.5, 0.52, 0.12, 0.26, c, 0.5 + s);
      const tipX = 0.26 + s * 0.5 + Math.sin(0.5 + s) * 0.2;
      const tipY = 0.52 - Math.cos(0.5 + s) * 0.2;
      circle(ctx, tipX, tipY, 0.07, '#f8f9fa');
      break;
    }
    case 'bamboo': {
      // A bamboo stalk over the shoulder with a couple of leaves
      ctx.save();
      ctx.translate(0.05, 0.9 - swing * 0.03);
      ctx.rotate(-0.7);
      rect(ctx, -0.03, -0.45, 0.06, 0.95, c);
      for (const ny of [-0.25, 0.02, 0.28]) rect(ctx, -0.04, ny, 0.08, 0.025, '#2b8a3e');
      ellipse(ctx, 0.08, 0.45, 0.09, 0.03, '#82c91e', 0.6);
      ellipse(ctx, -0.07, 0.4, 0.08, 0.03, '#82c91e', -0.5);
      ctx.restore();
      break;
    }
    case 'tail': {
      const s = Math.sin(t * 6) * 0.12;
      ctx.strokeStyle = c;
      ctx.lineWidth = 0.08;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0.62);
      ctx.quadraticCurveTo(0.35 + s, 0.55, 0.28 + s, 1.0);
      ctx.stroke();
      ctx.lineCap = 'butt';
      break;
    }
    case 'none':
      break;
  }
}

/** A floating sheet ghost: no legs, a wavy hem and little arms waving */
function drawGhost(ctx: Ctx, ch: Character, p: Pose) {
  const t = p.time;
  const low = p.slide ? 0.55 : 1;
  const base = 0.12 + Math.sin(t * 4) * 0.05 + p.tuck * 0.5;
  const top = base + 1.25 * low;
  const w = 0.27;
  ellipse(ctx, 0, 0.02, 0.2, 0.04, 'rgba(0,0,0,0.15)');
  ctx.fillStyle = 'rgba(165,216,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, (base + top) / 2, w + 0.1, (top - base) / 2 + 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  const flap = Math.sin(t * 8) * 0.08;
  ellipse(ctx, -w - 0.02, base + 0.75 * low, 0.07, 0.14, ch.top, 0.6 + flap);
  ellipse(ctx, w + 0.02, base + 0.75 * low, 0.07, 0.14, ch.top, -0.6 - flap);
  ctx.fillStyle = ch.top;
  ctx.beginPath();
  ctx.moveTo(-w, base);
  ctx.lineTo(-w, top - w);
  ctx.arc(0, top - w, w, Math.PI, 0, true);
  ctx.lineTo(w, base);
  // A wavy hem that ripples as it floats
  const n = 4;
  for (let i = 0; i < n; i++) {
    const x0 = w - (i * 2 * w) / n;
    const x1 = w - ((i + 1) * 2 * w) / n;
    const dip = 0.09 + Math.sin(t * 6 + i) * 0.03;
    ctx.quadraticCurveTo((x0 + x1) / 2, base - dip, x1, base);
  }
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, -0.08, top - 0.12, 0.06, 0.09, 'rgba(255,255,255,0.6)');
  rect(ctx, -0.12, base + 0.3 * low, 0.24, 0.02, 'rgba(0,0,0,0.05)');
}

/**
 * Draws a character with its feet at (0, 0), y going up, one unit per metre. The context should
 * already be flipped so y points up.
 */
export function drawCharacter(ctx: Ctx, ch: Character, p: Pose) {
  const { swing, tuck, time } = p;
  if (ch.head === 'sheet') return drawGhost(ctx, ch, p);
  const animal = ['cat', 'gull', 'penguin', 'fox', 'panda', 'bee', 'dino'].includes(ch.head);
  if (p.slide) {
    // Low and leaning back
    rect(ctx, -0.22, 0, 0.18, 0.18, ch.skirt ?? ch.pants);
    rect(ctx, 0.04, 0, 0.18, 0.18, ch.skirt ?? ch.pants);
    ellipse(ctx, 0, 0.32, 0.26, 0.2, ch.top);
    if (ch.back === 'backpack' || ch.back === 'lifepack' || ch.back === 'panel') rect(ctx, -0.17, 0.2, 0.34, 0.26, ch.backColor);
    if (ch.back === 'tail') {
      ctx.strokeStyle = ch.backColor;
      ctx.lineWidth = 0.08;
      ctx.beginPath();
      ctx.moveTo(0, 0.2);
      ctx.quadraticCurveTo(0.4, 0.15, 0.35, 0.45);
      ctx.stroke();
    }
    head(ctx, ch, 0, 0.58, time);
    return;
  }
  // Legs, or a long skirt with just the feet showing
  const lift = (s: number) => tuck + Math.max(0, s) * 0.15;
  const legW = ch.head === 'gull' ? 0.05 : ch.head === 'penguin' || ch.head === 'bee' ? 0.08 : 0.14;
  if (ch.skirt) {
    rect(ctx, -0.17, lift(swing), 0.13, 0.3, ch.pants);
    rect(ctx, 0.04, lift(-swing), 0.13, 0.3, ch.pants);
  } else {
    rect(ctx, -0.1 - legW / 2, lift(swing), legW, 0.62 - tuck, ch.pants);
    rect(ctx, 0.1 - legW / 2, lift(-swing), legW, 0.62 - tuck, ch.pants);
  }
  rect(ctx, -0.19, lift(swing), 0.17, 0.09, ch.shoes);
  rect(ctx, 0.02, lift(-swing), 0.17, 0.09, ch.shoes);
  if (p.springs) {
    ctx.strokeStyle = '#2b8a3e';
    ctx.lineWidth = 0.04;
    for (const [fx, s] of [
      [-0.105, swing],
      [0.105, -swing],
    ]) {
      const base = lift(s);
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) ctx.lineTo(fx + (i % 2 ? 0.06 : -0.06), base - 0.02 - i * 0.05);
      ctx.stroke();
    }
  }
  if (ch.skirt) tri(ctx, [-0.26, 0.22, 0.26, 0.22, 0.2, 0.66, -0.2, 0.66], ch.skirt);
  // Arms (wings for the gull, flapping)
  if (ch.head === 'gull') {
    const flap = Math.sin(time * 16) * 0.25;
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * 0.2, 1.0);
      ctx.rotate(sx * (0.9 + flap));
      ellipse(ctx, 0, -0.28, 0.08, 0.3, ch.backColor);
      ellipse(ctx, 0, -0.5, 0.06, 0.1, '#343a40');
      ctx.restore();
    }
  } else if (ch.head === 'penguin') {
    // Little flippers paddling at the sides
    const flap = Math.sin(time * 12) * 0.2;
    ellipse(ctx, -0.25, 0.86, 0.05, 0.2, ch.top, 0.35 + flap);
    ellipse(ctx, 0.25, 0.86, 0.05, 0.2, ch.top, -0.35 - flap);
  } else {
    rect(ctx, -0.3, 0.75 + swing * 0.1, 0.1, 0.38, ch.arms ?? ch.top);
    rect(ctx, 0.2, 0.75 - swing * 0.1, 0.1, 0.38, ch.arms ?? ch.top);
    circle(ctx, -0.25, 0.74 + swing * 0.1, 0.055, ch.skin);
    circle(ctx, 0.25, 0.74 - swing * 0.1, 0.055, ch.skin);
  }
  // Body
  if (animal) {
    if (ch.head === 'penguin') ellipse(ctx, 0, 0.74, 0.27, 0.52, ch.top);
    else ellipse(ctx, 0, 0.88, 0.24, 0.32, ch.top);
    if (ch.head === 'cat') for (const dy of [0.72, 0.86, 1.0]) rect(ctx, -0.16, dy, 0.32, 0.04, '#e67700');
    if (ch.head === 'gull') ellipse(ctx, 0, 0.95, 0.16, 0.22, '#dee2e6');
    if (ch.head === 'panda') ellipse(ctx, 0, 1.08, 0.25, 0.12, '#212529');
    if (ch.head === 'dino') for (let i = 0; i < 4; i++) tri(ctx, [-0.05, 0.68 + i * 0.13, 0.05, 0.68 + i * 0.13, 0, 0.78 + i * 0.13], '#fd7e14');
    if (ch.head === 'bee') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0.88, 0.24, 0.32, 0, 0, Math.PI * 2);
      ctx.clip();
      for (const dy of [0.64, 0.82, 1.0]) rect(ctx, -0.25, dy, 0.5, 0.08, '#212529');
      ctx.restore();
    }
  } else if (ch.head === 'robot') {
    rect(ctx, -0.24, 0.6, 0.48, 0.58, ch.top);
    rect(ctx, -0.24, 0.6, 0.48, 0.06, '#868e96');
  } else {
    rect(ctx, -0.22, 0.6, 0.44, 0.58, ch.top);
    if (ch.head === 'helm') {
      // Shoulder plates and a belt on the armour
      ellipse(ctx, -0.22, 1.12, 0.1, 0.07, '#adb5bd');
      ellipse(ctx, 0.22, 1.12, 0.1, 0.07, '#adb5bd');
      rect(ctx, -0.22, 0.62, 0.44, 0.05, '#5a3a28');
    } else if (ch.head === 'horns') {
      // A fur collar
      for (let i = 0; i < 6; i++) circle(ctx, -0.2 + i * 0.08, 1.16, 0.06, '#d8c3a0');
      rect(ctx, -0.22, 0.62, 0.44, 0.05, '#3b2a1e');
    } else if (ch.head === 'tricorn') {
      // Coat tails flapping behind
      const f = Math.sin(time * 14) * 0.03;
      tri(ctx, [-0.22, 0.62, -0.02, 0.62, -0.04, 0.36 + f, -0.24, 0.4 - f], ch.top);
      tri(ctx, [0.02, 0.62, 0.22, 0.62, 0.24, 0.4 + f, 0.04, 0.36 - f], ch.top);
    } else if (ch.head === 'wizard') {
      // A rope belt
      rect(ctx, -0.22, 0.66, 0.44, 0.035, '#e9b949');
    } else if (ch.head === 'firehat') {
      // Reflective stripes on the coat
      rect(ctx, -0.22, 0.7, 0.44, 0.045, '#d8f5a2');
      rect(ctx, -0.22, 0.98, 0.44, 0.045, '#d8f5a2');
    } else if (ch.head === 'spiky') {
      // Studs across the shoulders of the jacket
      for (let i = 0; i < 5; i++) circle(ctx, -0.16 + i * 0.08, 1.1, 0.018, '#ced4da');
    } else if (ch.head === 'mask') {
      rect(ctx, -0.22, 0.62, 0.44, 0.05, '#fcc419');
    }
  }
  back(ctx, ch, time, swing);
  head(ctx, ch, 0, 1.32, time);
}
