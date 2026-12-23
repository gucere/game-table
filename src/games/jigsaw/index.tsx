import { Suspense, lazy } from 'react';
import type { BoardProps, GameDef } from '../../engine/types';
import { t as tx } from '../../i18n';
import { PLACES } from '../runner/places';
import * as L from './logic';

// The pictures are painted with City Run's street art, which is big: load it only when needed
const JigsawBoard = lazy(() => import('./JigsawBoard'));

function Board(props: BoardProps<L.JigView, L.JigMove>) {
  return (
    <Suspense fallback={<p className="center muted">{tx('Loading…')}</p>}>
      <JigsawBoard {...props} />
    </Suspense>
  );
}

export const jigsaw: GameDef<L.JigState, L.JigMove, L.JigView> = {
  id: 'yapboz',
  name: 'Jigsaw',
  tagline: 'Piece together a city street, by day or by night.',
  icon: '🧩',
  minPlayers: 1,
  maxPlayers: 1,
  hiddenInfo: false,
  noTurnTimer: true,
  options: [
    {
      id: 'pieces',
      label: 'Pieces',
      default: '24',
      choices: [
        { value: '12', label: '12 pieces' },
        { value: '24', label: '24 pieces' },
        { value: '54', label: '54 pieces' },
        { value: '96', label: '96 pieces' },
      ],
    },
    {
      id: 'picture',
      label: 'Picture',
      default: 'any',
      choices: [{ value: 'any', label: 'Surprise me' }, ...PLACES.map((t) => ({ value: t.id, label: t.name }))],
    },
    {
      id: 'light',
      label: 'Time of day',
      default: 'any',
      choices: [
        { value: 'any', label: 'Surprise me' },
        { value: 'day', label: 'Day' },
        { value: 'night', label: 'Night' },
      ],
    },
  ],
  rules:
    'The picture is a street from City Run, cut into pieces that start scattered around the board. Drag a piece to where it belongs: when it is close to its own spot it clicks into place and stays. Edge pieces have a straight side, which makes them a good place to start. Stuck? Show the picture faintly on the board. Finish every piece to complete the puzzle; the clock shows how long it took.',
  setup: L.setup,
  activePlayers: L.activePlayers,
  view: (s) => L.view(s),
  move: (s, seat, m, ctx) => L.move(s, seat, m, ctx),
  result: L.result,
  Board,
};
