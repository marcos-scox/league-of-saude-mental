import { href } from '../lib/router';
import { getJson, loadingImg, fmtDate, useAsync, type PatchRow, type Champion } from '../lib/data';
import { Footer } from '../components/ui';

// Tela inicial: escolha entre LoL PC e Wild Rift.
export default function Home() {
  const { data } = useAsync(async () => {
    const [pc, wr, pcPatches, wrPatches] = await Promise.all([
      getJson<Champion[]>('pc/champions.json'),
      getJson<Champion[]>('wr/champions.json'),
      getJson<PatchRow[]>('patches/pc/index.json').catch(() => []),
      getJson<PatchRow[]>('patches/wr/index.json').catch(() => []),
    ]);
    return { pc: pc.length, wr: wr.length, pcPatch: pcPatches[0], wrPatch: wrPatches[0] };
  }, []);

  const cards = [
    { game: 'pc', name: 'League of Legends', sub: 'PC', art: ['Ahri', 'Jinx', 'Yasuo'], count: data?.pc, patch: data?.pcPatch, lanes: 'Topo · Selva · Meio · Atirador · Suporte' },
    { game: 'wr', name: 'Wild Rift', sub: 'Mobile', art: ['Akali', 'Ezreal', 'Lux'], count: data?.wr, patch: data?.wrPatch, lanes: 'Baron · Selva · Meio · Dragão · Suporte' },
  ] as const;

  return (
    <div className="home">
      <header className="home-head">
        <svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true"><path d="M16 2 29 9v14L16 30 3 23V9z" fill="var(--gold)" /><path d="M16 8 23 12v8l-7 4-7-4v-8z" fill="var(--bg)" /></svg>
        <h1>Rift Builds</h1>
        <p>Builds por rota, quem cada campeão vence e quem o vence, e as notas de atualização da Riot. Escolha o seu jogo.</p>
      </header>
      <div className="game-cards">
        {cards.map((c) => (
          <a key={c.game} className={`game-card ${c.game}`} href={href(c.game)}>
            <div className="art" aria-hidden="true">
              {c.art.map((id) => <img key={id} src={loadingImg(id)} alt="" loading="lazy" />)}
            </div>
            <div className="body">
              <span className="sub">{c.sub}</span>
              <h2>{c.name}</h2>
              <p className="lanes">{c.lanes}</p>
              <p className="stats">
                <strong>{c.count ?? '…'}</strong> campeões
                {c.patch && <> · patch <strong>{c.patch.patch}</strong> <span>({fmtDate(c.patch.date)})</span></>}
              </p>
              <span className="cta">Entrar →</span>
            </div>
          </a>
        ))}
      </div>
      <Footer />
    </div>
  );
}
