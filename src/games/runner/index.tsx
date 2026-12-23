import { Suspense, lazy } from 'react';
import type { BoardProps, GameDef, GameResult, Seat } from '../../engine/types';
import { t as tx } from '../../i18n';
import { PLACES, placeById, type RunMove, type RunState } from './places';

// The street art is big: load it only when someone opens the game
const Play = lazy(() => import('./Play'));

function Board(props: BoardProps<RunState, RunMove>) {
  const v = props.view;
  if (v.score !== null)
    return <p className="center">{tx('Score: {score} · {m} m · {coins} collected in {city}', { score: v.score, m: v.distance ?? 0, coins: v.coins, city: tx(placeById(v.city).name) })}</p>;
  if (!props.canMove) return null;
  return (
    <Suspense fallback={<p className="center muted">{tx('Loading…')}</p>}>
      <Play {...props} />
    </Suspense>
  );
}

export const runner: GameDef<RunState, RunMove, RunState> = {
  id: 'sehir-kosusu',
  name: 'Şehir Koşusu',
  tagline: 'Run through cities around the world: dodge, jump and slide for as long as you can.',
  icon: '🏃',
  minPlayers: 1,
  maxPlayers: 1,
  hiddenInfo: false,
  noTurnTimer: true,
  options: [
    {
      id: 'tools',
      label: 'Mode',
      default: 'on',
      choices: [
        { value: 'on', label: 'With tools' },
        { value: 'off', label: 'Just running' },
      ],
    },
  ],
  rules:
    'You run down a street with three lanes and it keeps getting faster. Swipe or use the arrow keys (or WASD): left and right change lanes, up jumps and down slides. Jump over low things like carts and benches, slide under banners and lines of washing, and step around trams and stalls. Running earns points and every treat you pick up is worth 10 more. Before you start, choose to play with tools or just run. With tools you will now and then find a bunch of balloons that lifts you above the street for a few seconds, spring shoes that jump high enough to land on tram roofs (and run along them), a magnet that pulls treats to you, a shield that saves you from one crash, or ×2 points for a while. Each mode has its own leaderboard. Pick a city above the street: Istanbul, Boston, Munich, Tübingen, Italy, Spain, Barcelona, Paris, London, Amsterdam, Tokyo, New York or Cappadocia. The city only changes the look, and so does the Day / Night switch: every city also has a night version with stars, lit windows, glowing street lamps and headlights. Places on Earth also include Brazil, England, Japan, China, Chinese New Year with lanterns and fireworks, and a Castle Town with a castle on the hill. Or leave Earth behind for space: the Moon Base, Mars, an Ice Moon under a giant striped planet, or a Space Station above the Earth. Out there it is always dark, and every step is a little hop, moon dust floats up around your feet and shooting stars cross the sky. Pick your runner too: the courier, skater and student are free, and the other twenty-five unlock as you collect treats over all your runs: the alien, penguin, chef, firefighter, pirate, auntie, fox, purple alien, bee, street cat, rocker, ninja, viking, cowboy, seagull, panda, samurai, little dino, robot, superhero, knight, ghost, astronaut, queen and wizard. A gold ribbon across the street marks where your longest run ended. Reaching 1000 points counts as a win.',
  setup: (ctx) => ({ score: null, tools: ctx.options.tools !== 'off', coins: 0, city: PLACES[0].id }),
  activePlayers: (s) => (s.score === null ? [0] : []),
  view: (s) => s,
  move: (s, _seat: Seat, m) =>
    s.score !== null
      ? 'Game over'
      : m?.type === 'score' && Number.isInteger(m.n) && m.n >= 0
        ? { ...s, score: m.n, coins: Math.max(0, Math.floor(Number(m.coins) || 0)), city: placeById(String(m.city)).id, distance: Math.max(0, Math.floor(Number(m.distance) || 0)) }
        : 'Bad score',
  result: (s): GameResult | null => (s.score === null ? null : { winners: s.score >= 1000 ? [0] : [], message: `Score: ${s.score} 🏃` }),
  leaderboard: { score: (v) => v.score, boardOptions: ['tools'] },
  Board,
};
