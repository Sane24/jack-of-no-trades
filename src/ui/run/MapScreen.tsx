import { useEffect, useState } from 'react';
import { sitterDef } from '../../core/content/sitters';
import type { GameState } from '../../core/game';
import { availableNodes, enterNode, isTutorialNode } from '../../core/run/map';
import type { MapNode, NodeKind } from '../../core/run/types';
import { useStore } from '../../state/store';
import { RunBackdrop, RunBar } from './RunBar';

// top-left corners from design/Spread.html (normal cards 96x150, X is 112x172)
const POS: Record<string, [number, number]> = {
  IV: [252, 416],
  'I+II': [492, 416],
  V: [492, 176],
  III: [492, 656],
  VI: [732, 416],
  VII: [992, 666],
  VIII: [992, 486],
  IX: [992, 306],
  X: [984, 114],
};

const KIND_WORD: Record<NodeKind, string> = {
  duel: 'Duel',
  table: 'Table',
  elite: 'Elite',
  cartomancer: 'Cartomancer',
  rest: 'Rest',
  pawnshop: 'Pawnshop',
  event: 'Event',
  boss: 'Solenne',
};

const KIND_GLYPH: Record<NodeKind, string> = {
  duel: '♠',
  table: '♣',
  elite: '♛',
  cartomancer: '☾',
  rest: '❦',
  pawnshop: '¤',
  event: '?',
  boss: 'II',
};

function nodeText(g: GameState, n: MapNode): { what: string; get: string } {
  switch (n.kind) {
    case 'duel':
      return isTutorialNode(g, n)
        ? { what: 'Mrs. Penhallow, one on one. The tutorial.', get: 'A card, maybe her Trade' }
        : { what: 'One sitter, one on one.', get: 'A card, maybe their Trade' };
    case 'table':
      return n.id === 'VII'
        ? { what: 'Two tougher sitters. New masks.', get: 'Coin, card, Trade chance' }
        : { what: 'Two sitters at once. Read both.', get: 'Coin + pick 1 of 3 cards' };
    case 'elite':
      return { what: 'One hard sitter. Fewer tells.', get: 'Keepsake + extra coin' };
    case 'cartomancer':
      return { what: 'A free reading, then a shop.', get: 'Buffs + a boss hint' };
    case 'rest':
      return {
        what: 'A quiet corner. Pick one.',
        get: 'Heal 30%, sharpen a card, or study the boss',
      };
    case 'pawnshop':
      return { what: 'Buy an Arcana, sell a Trade.', get: 'Remove 1 card' };
    case 'event':
      return { what: 'A stranger, a choice, a cost.', get: 'A story page, maybe more' };
    case 'boss':
      return {
        what: 'The High Priestess. 320 Composure, two phases.',
        get: 'Her Trade if you Understand her. Spread II opens',
      };
  }
}

// center of a node, for the connecting lines
function mid(id: string): [number, number] {
  const [x, y] = POS[id];
  return id === 'X' ? [x + 56, y + 86] : [x + 48, y + 75];
}

const LINKS: [string, string][] = [
  ['IV', 'I+II'],
  ['I+II', 'V'],
  ['I+II', 'III'],
  ['V', 'VI'],
  ['III', 'VI'],
  ['VI', 'VII'],
  ['VII', 'VIII'],
  ['VII', 'IX'],
  ['VIII', 'X'],
  ['IX', 'X'],
];

export function MapScreen({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const map = g.run.map;
  const avail = availableNodes(g);
  const [sel, setSel] = useState<string>(avail[0]?.id ?? 'X');
  const [dev, setDev] = useState(false);
  const node = map.nodes.find((n) => n.id === sel) ?? map.nodes[0];
  const canEnter = avail.some((n) => n.id === node.id);
  const t = nodeText(g, node);

  // backtick: a small dev strip for testing the map
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '`') setDev((d) => !d);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const state = (n: MapNode) => {
    if (map.path.includes(n.id)) return 'done';
    if (n.step < map.step) return 'skipped';
    if (n.step === map.step) return 'now';
    return 'later';
  };
  const showFoes = (n: MapNode) =>
    n.foes.length > 0 && (n.step <= map.step || n.kind === 'boss') && n.kind !== 'boss';

  return (
    <div className="run-screen">
      <RunBackdrop />
      <div className="run-head">
        <div className="run-kicker">SPREAD I OF III · THE PAST</div>
        <h1 className="run-title" style={{ fontSize: 56 }}>
          Choose your path
        </h1>
        <p className="run-sub" style={{ maxWidth: 520 }}>
          Ten positions, seven stops. At each fork you pick your risk.
        </p>
      </div>
      <RunBar g={g} />

      <svg className="map-lines" width="1600" height="900" aria-hidden="true">
        {LINKS.map(([a, b]) => {
          const [x1, y1] = mid(a);
          const [x2, y2] = mid(b);
          const taken = map.path.includes(a) && map.path.includes(b);
          return (
            <line
              key={a + b}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={taken ? '#63D2BE' : '#6E5426'}
              strokeWidth={taken ? 3 : 1.5}
              strokeDasharray={taken ? undefined : '6 8'}
            />
          );
        })}
      </svg>

      <div className="map-cross" style={{ left: POS['I+II'][0], top: POS['I+II'][1] }} />
      {map.nodes.map((n) => {
        const st = state(n);
        const [x, y] = POS[n.id];
        const bossFace = n.kind === 'boss' && g.run.boss.known;
        return (
          <button
            key={n.id}
            type="button"
            className={`map-node ${st} ${n.kind === 'boss' ? 'boss' : ''} ${sel === n.id ? 'sel' : ''}`}
            style={{ left: x, top: y }}
            onClick={() => setSel(n.id)}
            onDoubleClick={() => st === 'now' && act((x2) => void enterNode(x2, n.id))}
            aria-label={`${n.id} ${n.position}: ${KIND_WORD[n.kind]}. ${st === 'now' ? 'Open now.' : st === 'done' ? 'Done.' : ''}`}
          >
            <span className="face">
              {bossFace && <img src="tarot/m02.jpg" alt="" />}
              {!bossFace && (
                <span className="node-glyph">{st === 'done' ? '✓' : KIND_GLYPH[n.kind]}</span>
              )}
              <span className="node-badge">{KIND_WORD[n.kind]}</span>
            </span>
            <span className={`node-label ${st === 'now' ? 'here' : ''}`}>
              {n.id} · {n.position.toUpperCase()}
            </span>
          </button>
        );
      })}

      <aside className="map-panel" aria-label="Selected position">
        <span className="hud-label">
          {canEnter ? 'OPEN NOW' : state(node) === 'done' ? 'DONE' : 'SELECTED'} · {node.id} ·{' '}
          {node.position.toUpperCase()}
        </span>
        <h3>
          {node.kind === 'boss'
            ? 'The High Priestess'
            : node.kind === 'cartomancer'
              ? 'The Cartomancer'
              : KIND_WORD[node.kind]}
        </h3>
        <p>{t.what}</p>
        {showFoes(node) && (
          <div className="map-sitters">
            <span className="hud-label">WHO SITS THERE</span>
            {node.foes.map((id) => (
              <span key={id} className="map-sitter">
                {sitterDef(id).name} <small>· {sitterDef(id).look}</small>
              </span>
            ))}
          </div>
        )}
        {node.kind === 'boss' && g.run.boss.known && (
          <div className="map-sitters">
            <span className="hud-label">WHAT YOU KNOW</span>
            <span className="map-sitter">Madame Solenne. Reads everyone. Has never been read.</span>
            {g.run.boss.hint && (
              <span className="map-sitter">
                <small>{g.run.boss.hint}</small>
              </span>
            )}
            {g.run.boss.studied.length > 0 && (
              <span className="map-sitter">
                <small>
                  Studied: {g.run.boss.studied.length} of 4 letters of her starting mask.
                </small>
              </span>
            )}
          </div>
        )}
        <div className="map-get">
          <span className="hud-label">YOU GET</span>
          <p>{t.get}</p>
        </div>
        {canEnter ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => act((x) => void enterNode(x, node.id))}
          >
            Turn this card
          </button>
        ) : (
          <p style={{ fontStyle: 'italic', color: 'var(--muted)' }}>
            {state(node) === 'done'
              ? 'You have been here.'
              : state(node) === 'skipped'
                ? 'You took the other path.'
                : 'Not yet. Finish the cards before it.'}
          </p>
        )}
        <div className="map-legend">
          <span className="hud-label">WHAT WAITS</span>
          <span>
            <b>♠ ♣</b> Duel, Table · read them, Break or Understand
          </span>
          <span>
            <b>♛</b> Elite · a hard sitter, a Keepsake
          </span>
          <span>
            <b>☾</b> Cartomancer · reading + shop
          </span>
          <span>
            <b>❦</b> Rest · heal, sharpen, or study the boss
          </span>
          <span>
            <b>¤</b> Pawnshop · sell a Trade for coin
          </span>
          <span>
            <b>?</b> Event · a stranger, a choice
          </span>
          <span>
            <b>II</b> The boss of this Spread
          </span>
        </div>
      </aside>

      <p className="map-hint">
        {avail.length > 1
          ? 'A fork. Pick one card; the other closes.'
          : 'Click a card to see what waits there.'}
      </p>

      {dev && (
        <div className="dev" style={{ left: 60, top: 760, width: 520 }}>
          <div className="dev-head">
            <b>DEV · MAP</b>
          </div>
          <div className="dev-grid">
            <button type="button" onClick={() => act((x) => void (x.run.coin += 50))}>
              +50 coin
            </button>
            <button
              type="button"
              onClick={() => act((x) => void (x.run.map.step = Math.min(6, x.run.map.step + 1)))}
            >
              Skip a step
            </button>
            <button type="button" onClick={() => act((x) => void (x.run.map.step = 6))}>
              To the boss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
