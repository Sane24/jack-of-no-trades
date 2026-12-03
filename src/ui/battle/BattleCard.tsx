import type { CSSProperties, PointerEvent as RPointerEvent } from 'react';
import { CARD_DEFS } from '../../core/content/cards';
import { baseCost } from '../../core/battle/battle';
import { BALANCE } from '../../core/content/balance';
import { rankLabel, cardName, makeCard } from '../../core/cards/playing';
import { sitterDef } from '../../core/content/sitters';
import { SuitGlyph } from '../art/Cards';
import { CardArt, EyeMark } from '../art/Icons';

export interface CardFace {
  def: string;
  rank: number;
  suit: number;
  gift?: string;
  exposed?: boolean;
  upgraded?: boolean;
}

function ink(suit: number): string {
  return suit === 1 || suit === 2 ? '#7A1E2A' : '#1E1714';
}

function cardLabel(c: CardFace): string {
  const def = CARD_DEFS[c.def];
  const gift = c.gift ? `, a gift from ${sitterDef(c.gift).name}` : '';
  const exposed = c.exposed ? ', Exposed: scores half' : '';
  return `${def.name}, ${cardName(makeCard(c.rank, c.suit))}${gift}, costs ${baseCost(c)} Nerve${c.upgraded ? ', upgraded' : ''}: ${def.long}${exposed}`;
}

interface Props {
  card: CardFace;
  style?: CSSProperties;
  className?: string;
  poor?: boolean;
  free?: boolean; // costs 0 right now (Locksmith, Monocle)
  disabled?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  onPointerDown?: (e: RPointerEvent) => void;
  tip?: string;
}

// a dual-use card: playing card corner (rank, suit), ability cost, art and text
export function BattleCard({
  card,
  style,
  className,
  poor,
  free,
  disabled,
  onClick,
  onPointerDown,
  tip,
}: Props) {
  const def = CARD_DEFS[card.def];
  const type = card.gift ? 'gift' : def.type;
  return (
    <button
      type="button"
      className={`bcard ${type} ${poor ? 'poor' : ''} ${className ?? ''}`}
      style={style}
      disabled={disabled}
      onClick={onClick}
      onPointerDown={onPointerDown}
      aria-label={cardLabel(card)}
      data-tip={tip ?? `${def.name}: ${def.long}`}
    >
      <span className="bc-top">
        <span className="bc-rank" style={{ color: ink(card.suit) }}>
          {rankLabel(card.rank)}
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24">
            <SuitGlyph suit={card.suit} color={ink(card.suit)} />
          </svg>
        </span>
        <span className={`bc-cost ${free ? 'free' : ''}`}>{free ? 0 : baseCost(card)}</span>
      </span>
      <span className="bc-art">
        <CardArt icon={def.icon} size={card.gift ? 32 : 38} />
        {card.gift && <span className="bc-flag">HER GIFT</span>}
        {card.exposed && (
          <span className="bc-flag exposed">
            <EyeMark /> EXPOSED
          </span>
        )}
      </span>
      <span className="bc-foot">
        <span className="bc-name">
          {def.name.replace(' Statement', '').replace(' of the Fool', '')}
          {card.upgraded ? '+' : ''}
        </span>
        <span className="bc-text">
          {card.upgraded && card.def === 'needle'
            ? def.text.replace(/\d+/, String(BALANCE.cards.needle + BALANCE.cards.needleUpgrade))
            : def.text}
        </span>
      </span>
    </button>
  );
}
