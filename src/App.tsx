import { useRoute } from './lib/router';
import { loadGame, useAsync, type Game } from './lib/data';
import { Header, Loading } from './components/ui';
import Home from './pages/Home';
import Champions from './pages/Champions';
import Champion from './pages/Champion';
import Patches from './pages/Patches';

// Rotas: #/  ·  #/pc  ·  #/pc/campeao/Ahri  ·  #/pc/patches/26.23  (o mesmo para #/wr)
export default function App() {
  const [g, page, arg] = useRoute();
  const game = g === 'pc' || g === 'wr' ? (g as Game) : null;
  const { data, error } = useAsync(() => (game ? loadGame(game) : Promise.resolve(null)), [game]);

  if (!game) return <Home />;
  if (!data || data.game !== game) return <><Header game={game} /><Loading error={error} /></>;
  if (page === 'campeao' && arg) return <Champion key={arg} d={data} id={arg} />;
  if (page === 'patches') return <Patches d={data} patch={arg} />;
  return <Champions d={data} />;
}
