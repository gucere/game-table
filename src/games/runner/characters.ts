/**
 * The runners you can pick in Şehir Koşusu, drawn from behind. Some are free, the rest unlock
 * once you have collected enough treats over all your runs. Only the look changes.
 */

type Ctx = CanvasRenderingContext2D;

type Head = 'cap' | 'beanie' | 'ponytail' | 'chef' | 'scarf' | 'helmet' | 'cat' | 'gull' | 'robot' | 'alien' | 'blob' | 'kabuto' | 'hood' | 'tricorn' | 'helm' | 'horns' | 'wizard';
type Back = 'backpack' | 'skateboard' | 'satchel' | 'apron' | 'shopping' | 'lifepack' | 'tail' | 'none' | 'panel' | 'swords' | 'katana' | 'parrot' | 'shield' | 'roundshield' | 'staff';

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
}

export const CHARACTERS: Character[] = [
  { id: 'courier', name: 'Courier', unlock: 0, skin: '#f1c27d', hair: '#3b2a20', top: '#ff7a3d', pants: '#2f4a7a', shoes: '#f8f9fa', head: 'cap', headColor: '#1f6fb8', back: 'backpack', backColor: '#3a7d44' },
  { id: 'skater', name: 'Skater', unlock: 0, skin: '#c68642', hair: '#1c1c1c', top: '#2f9e44', pants: '#343a40', shoes: '#e03131', head: 'beanie', headColor: '#f2c230', back: 'skateboard', backColor: '#7048e8' },
  { id: 'student', name: 'Student', unlock: 0, skin: '#ffdbac', hair: '#8d5524', top: '#845ef7', pants: '#495057', shoes: '#ffffff', head: 'ponytail', headColor: '#e64980', back: 'satchel', backColor: '#a0522d' },
  { id: 'alien', name: 'Alien', unlock: 50, skin: '#69db7c', hair: '#69db7c', top: '#c0c6d0', pants: '#a5adba', shoes: '#5c6370', head: 'alien', headColor: '#69db7c', back: 'none', backColor: '#868e96' },
  { id: 'chef', name: 'Chef', unlock: 100, skin: '#e0ac69', hair: '#2b2b2b', top: '#f8f9fa', pants: '#212529', shoes: '#212529', head: 'chef', headColor: '#ffffff', back: 'apron', backColor: '#dee2e6' },
  { id: 'pirate', name: 'Pirate', unlock: 180, skin: '#e0ac69', hair: '#2b1d14', top: '#7a1f1f', pants: '#3b2a1e', shoes: '#1c1c1c', head: 'tricorn', headColor: '#1c1c1c', back: 'parrot', backColor: '#2f9e44' },
  { id: 'auntie', name: 'Auntie', unlock: 250, skin: '#f1c27d', hair: '#5a3a28', top: '#9c36b5', pants: '#5a3a28', shoes: '#343a40', head: 'scarf', headColor: '#e8590c', back: 'shopping', backColor: '#2b8a3e', skirt: '#364fc7' },
  { id: 'blob', name: 'Purple alien', unlock: 350, skin: '#9775fa', hair: '#9775fa', top: '#9775fa', pants: '#845ef7', shoes: '#7048e8', head: 'blob', headColor: '#9775fa', back: 'none', backColor: '#7048e8' },
  { id: 'cat', name: 'Street cat', unlock: 450, skin: '#f08c00', hair: '#f08c00', top: '#f59f00', pants: '#f59f00', shoes: '#fff4e6', head: 'cat', headColor: '#f59f00', back: 'tail', backColor: '#e67700' },
  { id: 'ninja', name: 'Ninja', unlock: 550, skin: '#1f2433', hair: '#1f2433', top: '#252b3b', pants: '#1f2433', shoes: '#151925', head: 'hood', headColor: '#252b3b', back: 'katana', backColor: '#1a1a1a' },
  { id: 'viking', name: 'Viking', unlock: 620, skin: '#f1c27d', hair: '#d9822b', top: '#6b4f2e', pants: '#4a4a3a', shoes: '#5a3a28', head: 'horns', headColor: '#9aa1ab', back: 'roundshield', backColor: '#8a5a32' },
  { id: 'gull', name: 'Seagull', unlock: 700, skin: '#ffffff', hair: '#ffffff', top: '#f8f9fa', pants: '#f76707', shoes: '#f76707', head: 'gull', headColor: '#ffffff', back: 'none', backColor: '#adb5bd' },
  { id: 'samurai', name: 'Samurai', unlock: 850, skin: '#e0ac69', hair: '#1c1c1c', top: '#9b1d20', pants: '#2b2b2b', shoes: '#5a3a28', head: 'kabuto', headColor: '#2b2b2b', back: 'swords', backColor: '#1c1c1c', skirt: '#3b3b4f' },
  { id: 'robot', name: 'Robot', unlock: 1000, skin: '#adb5bd', hair: '#868e96', top: '#adb5bd', pants: '#868e96', shoes: '#495057', head: 'robot', headColor: '#ced4da', back: 'panel', backColor: '#495057' },
  { id: 'knight', name: 'Knight', unlock: 1250, skin: '#adb5bd', hair: '#adb5bd', top: '#ced4da', pants: '#adb5bd', shoes: '#868e96', head: 'helm', headColor: '#ced4da', back: 'shield', backColor: '#1c5fa8' },
  { id: 'astronaut', name: 'Astronaut', unlock: 1500, skin: '#ffffff', hair: '#ffffff', top: '#f1f3f5', pants: '#e9ecef', shoes: '#868e96', head: 'helmet', headColor: '#ffffff', back: 'lifepack', backColor: '#dee2e6' },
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

/**
 * Draws a character with its feet at (0, 0), y going up, one unit per metre. The context should
 * already be flipped so y points up.
 */
export function drawCharacter(ctx: Ctx, ch: Character, p: Pose) {
  const { swing, tuck, time } = p;
  const animal = ch.head === 'cat' || ch.head === 'gull';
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
  const legW = ch.head === 'gull' ? 0.05 : 0.14;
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
  } else {
    rect(ctx, -0.3, 0.75 + swing * 0.1, 0.1, 0.38, ch.top);
    rect(ctx, 0.2, 0.75 - swing * 0.1, 0.1, 0.38, ch.top);
    circle(ctx, -0.25, 0.74 + swing * 0.1, 0.055, ch.skin);
    circle(ctx, 0.25, 0.74 - swing * 0.1, 0.055, ch.skin);
  }
  // Body
  if (animal) {
    ellipse(ctx, 0, 0.88, 0.24, 0.32, ch.top);
    if (ch.head === 'cat') for (const dy of [0.72, 0.86, 1.0]) rect(ctx, -0.16, dy, 0.32, 0.04, '#e67700');
    if (ch.head === 'gull') ellipse(ctx, 0, 0.95, 0.16, 0.22, '#dee2e6');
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
    }
  }
  back(ctx, ch, time, swing);
  head(ctx, ch, 0, 1.32, time);
}
