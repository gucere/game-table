import { Fragment, type ReactNode } from 'react';
import { useT } from '../i18n';
import { updateSettings, useSettings } from '../theme/settings';
import { BOARD_STYLES, CARD_BACKS, FONTS, MAZE_STYLES, PIECE_SETS, PUZZLE_TABLES, THEME_GROUPS, THEMES, TILE_STYLES, type MazeStyle } from '../theme/themes';
import { card } from '../games/cards/cards';
import { PlayingCard } from '../games/cards/CardView';
import { TileView } from '../games/tiles/TileView';

export type LookPart = 'theme' | 'font' | 'pieces' | 'cardBack' | 'cardFace' | 'tiles' | 'board' | 'maze' | 'puzzle';
export const ALL_LOOKS: LookPart[] = ['theme', 'font', 'pieces', 'cardBack', 'cardFace', 'tiles', 'board', 'maze', 'puzzle'];

/** A tiny maze in the colours of a Labirent style */
function MazeMini({ m }: { m: MazeStyle }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <rect width="60" height="60" fill={m.floor} />
      <path
        d="M4 4H56V56H4ZM16 4V28M16 40V56M28 16V44M28 16H44M40 28V56M44 28H56M4 40H16"
        fill="none"
        stroke={m.wall}
        strokeWidth="3.5"
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 2px ${m.glow})` }}
      />
      <path d="M10 10V34H22V50H34" fill="none" stroke={m.trail} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="34" cy="50" r="4.5" fill={m.ball} />
    </svg>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  return (
    <section className="stack-sm">
      <h2 className="section-title">{t(title)}</h2>
      <div className="swatch-grid">{children}</div>
    </section>
  );
}

/** The appearance pickers, shared by the Customize page and the in-game panel */
export function LookSections({ parts = ALL_LOOKS }: { parts?: LookPart[] }) {
  const s = useSettings();
  const t = useT();
  const has = (p: LookPart) => parts.includes(p);
  return (
    <>
      {has('theme') && (
        <Section title="Table background">
          {THEME_GROUPS.map((g) => (
            <Fragment key={g.id}>
              <h3 className="swatch-group">{t(g.name)}</h3>
              {THEMES.filter((th) => (th.group ?? 'classic') === g.id).map((th) => (
                <button key={th.id} className={'swatch' + (s.theme === th.id ? ' on' : '')} aria-pressed={s.theme === th.id} onClick={() => updateSettings({ theme: th.id })}>
                  <span className="swatch-preview" style={{ background: th.vars['--bg'] }}>
                    <span className="swatch-accent" style={{ background: th.vars['--accent'] }} />
                  </span>
                  <span className="small">{t(th.name)}</span>
                </button>
              ))}
            </Fragment>
          ))}
        </Section>
      )}
      {has('font') && (
        <Section title="Lettering">
          {FONTS.map((f) => (
            <button key={f.id} className={'swatch' + (s.font === f.id ? ' on' : '')} aria-pressed={s.font === f.id} onClick={() => updateSettings({ font: f.id })}>
              <span className="swatch-preview font-mini" style={{ fontFamily: f.stack }}>
                Aa <small>123</small>
              </span>
              <span className="small">{t(f.name)}</span>
            </button>
          ))}
        </Section>
      )}
      {has('pieces') && (
        <Section title="Player colors">
          {s.colorblind && <p className="small muted wide-note">{t('Colorblind-friendly colors are on (in Customize), so these are replaced.')}</p>}
          {PIECE_SETS.map((p) => (
            <button key={p.id} className={'swatch' + (s.pieces === p.id ? ' on' : '')} aria-pressed={s.pieces === p.id} onClick={() => updateSettings({ pieces: p.id })}>
              <span className="swatch-preview dots">
                {p.colors.slice(0, 4).map((c) => (
                  <span key={c} className="seat-dot big" style={{ background: c }} />
                ))}
              </span>
              <span className="small">{t(p.name)}</span>
            </button>
          ))}
        </Section>
      )}
      {has('cardBack') && (
        <Section title="Card backs">
          {CARD_BACKS.map((b) => (
            <button key={b.id} className={'swatch' + (s.cardBack === b.id ? ' on' : '')} aria-pressed={s.cardBack === b.id} onClick={() => updateSettings({ cardBack: b.id })}>
              <span className="swatch-preview plain">
                <span className={`pcard pcard-md back back-${b.id}`}>
                  <span className="back-inner" />
                </span>
              </span>
              <span className="small">{t(b.name)}</span>
            </button>
          ))}
        </Section>
      )}
      {has('cardFace') && (
        <Section title="Card faces">
          {(
            [
              ['two', 'Classic red & black'],
              ['four', 'Four colors'],
            ] as const
          ).map(([id, name]) => (
            <button key={id} className={'swatch' + (s.cardFace === id ? ' on' : '')} aria-pressed={s.cardFace === id} onClick={() => updateSettings({ cardFace: id })}>
              <span className="swatch-preview plain">
                {[card(0, 14), card(1, 13), card(2, 12), card(3, 10)].map((c, i) => (
                  <PlayingCard key={c} card={c} size="sm" face={id} style={{ marginLeft: i ? -14 : 0 }} />
                ))}
              </span>
              <span className="small">{t(name)}</span>
            </button>
          ))}
        </Section>
      )}
      {has('tiles') && (
        <Section title="Okey tiles">
          {TILE_STYLES.map((ts) => (
            <button key={ts.id} className={'swatch' + (s.tiles === ts.id ? ' on' : '')} aria-pressed={s.tiles === ts.id} onClick={() => updateSettings({ tiles: ts.id })}>
              <span className={`swatch-preview plain tiles-${ts.id}`}>
                {[0, 14, 28, 42].map((tile) => (
                  <TileView key={tile} tile={tile} size="sm" styleId={ts.id} />
                ))}
              </span>
              <span className="small">{t(ts.name)}</span>
            </button>
          ))}
        </Section>
      )}
      {has('board') && (
        <Section title="Chess and dama boards">
          {BOARD_STYLES.map((b) => (
            <button key={b.id} className={'swatch' + (s.board === b.id ? ' on' : '')} aria-pressed={s.board === b.id} onClick={() => updateSettings({ board: b.id })}>
              <span className="swatch-preview board-mini" style={{ ['--l' as string]: b.light, ['--d' as string]: b.dark, ['--f' as string]: b.frame }} />
              <span className="small">{t(b.name)}</span>
            </button>
          ))}
        </Section>
      )}
      {has('maze') && (
        <Section title="Maze look">
          {MAZE_STYLES.map((m) => (
            <button key={m.id} className={'swatch' + (s.maze === m.id ? ' on' : '')} aria-pressed={s.maze === m.id} onClick={() => updateSettings({ maze: m.id })}>
              <span className="swatch-preview plain" style={{ background: m.bg }}>
                <MazeMini m={m} />
              </span>
              <span className="small">{t(m.name)}</span>
            </button>
          ))}
        </Section>
      )}
      {has('puzzle') && (
        <Section title="Jigsaw table">
          {PUZZLE_TABLES.map((pt) => (
            <button key={pt.id} className={'swatch' + (s.puzzleTable === pt.id ? ' on' : '')} aria-pressed={s.puzzleTable === pt.id} onClick={() => updateSettings({ puzzleTable: pt.id })}>
              <span className="swatch-preview table-mini" style={{ background: pt.bg }}>
                <span style={{ background: pt.board }} />
              </span>
              <span className="small">{t(pt.name)}</span>
            </button>
          ))}
        </Section>
      )}
    </>
  );
}
