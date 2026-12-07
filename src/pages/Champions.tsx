import { useMemo, useState } from 'react';
import { href } from '../lib/router';
import { ROLE_LABEL, GAME_LABEL, TAG_LABEL, loadingImg, type GameData } from '../lib/data';
import { Footer, Header, Img } from '../components/ui';

const ROLE_KEY = 'rift-builds:role';

export default function Champions({ d }: { d: GameData }) {
  const [q, setQ] = useState('');
  const [role, setRole] = useState<string>(() => { try { return sessionStorage.getItem(`${ROLE_KEY}:${d.game}`) ?? ''; } catch { return ''; } });
  const latest = d.patches[0];
  const changed = new Set(latest?.champions ?? []);
  const roles = ROLE_LABEL[d.game];

  const pick = (r: string) => {
    setRole(r);
    try { sessionStorage.setItem(`${ROLE_KEY}:${d.game}`, r); } catch { /* sem storage, segue sem lembrar */ }
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return d.champions.filter((c) => {
      const name = c.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (term && !name.includes(term)) return false;
      if (role === 'changed') return changed.has(c.id);
      if (role && !(d.builds[c.id] ?? []).some((b) => b.role === role)) return false;
      return true;
    });
  }, [q, role, d]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Header game={d.game} active="campeoes" />
      <main className={`wrap ${d.game}`}>
        <div className="list-head">
          <div>
            <h1>Campeões do {GAME_LABEL[d.game]}</h1>
            <p className="muted">{d.champions.length} campeões · builds revisadas para o patch {d.buildPatch}</p>
          </div>
          <input className="search" type="search" placeholder="Buscar campeão…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar campeão" />
        </div>
        <div className="chips scroll" role="tablist" aria-label="Filtrar por rota">
          <button className={!role ? 'on' : ''} onClick={() => pick('')}>Todas as rotas</button>
          {Object.entries(roles).map(([k, v]) => <button key={k} className={role === k ? 'on' : ''} onClick={() => pick(k)}>{v}</button>)}
          {latest && <button className={`hot ${role === 'changed' ? 'on' : ''}`} onClick={() => pick('changed')}>Mudaram no {latest.patch} ({changed.size})</button>}
        </div>

        {list.length === 0 ? (
          <p className="empty">Nenhum campeão encontrado para “{q}”.</p>
        ) : (
          <ul className="grid">
            {list.map((c) => {
              const builds = d.builds[c.id] ?? [];
              return (
                <li key={c.id}>
                  <a className="card" href={href(d.game, 'campeao', c.id)}>
                    {c.wrOnly
                      ? <Img src={loadingImg(c.id)} alt={c.name} size={160} className="card-art" />
                      : <img className="card-art" src={loadingImg(c.id)} alt="" loading="lazy" />}
                    {changed.has(c.id) && <span className="badge">Mudou no {latest!.patch}</span>}
                    <div className="card-body">
                      <strong>{c.name}</strong>
                      <span>{builds.map((b) => roles[b.role]).join(' · ') || c.tags.map((t) => TAG_LABEL[t] ?? t).join(' · ')}</span>
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      <Footer d={d} />
    </>
  );
}
