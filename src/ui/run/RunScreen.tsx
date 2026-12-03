import { useStore } from '../../state/store';
import { BattleScreen } from '../battle/BattleScreen';
import { BossIntro } from './BossIntro';
import { MapScreen } from './MapScreen';
import { RestScreen, EventScreen } from './RestEvent';
import { RunEnd } from './RunEnd';
import { CartomancerScreen, PawnshopScreen } from './ShopScreens';
import { StarterScreen } from './StarterScreen';

// one screen per stop of the run
export function RunScreen() {
  const g = useStore((s) => s.game);
  const runKey = useStore((s) => s.runKey);
  if (!g) return null;
  if (g.battle) return <BattleScreen key={`${runKey}-${g.run.map.path.length}`} />;
  switch (g.stop.at) {
    case 'starter':
      return <StarterScreen g={g} />;
    case 'map':
      return <MapScreen g={g} />;
    case 'bossIntro':
      return <BossIntro g={g} />;
    case 'cartomancer':
      return <CartomancerScreen g={g} />;
    case 'rest':
      return <RestScreen g={g} />;
    case 'pawnshop':
      return <PawnshopScreen g={g} />;
    case 'event':
      return <EventScreen g={g} />;
    case 'end':
      return <RunEnd g={g} />;
    default:
      return null;
  }
}
