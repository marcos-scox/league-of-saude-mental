import { useState, type ReactNode } from 'react';
import { href } from '../lib/router';
import { GAME_LABEL, champImg, loadingImg, itemImg, runeImg, spellImg, SPELL_KEY, type Game, type GameData } from '../lib/data';

/** Imagem com plano B: se o CDN não tiver a imagem (ex.: Norra, exclusiva do Wild Rift), mostra as iniciais. */
export function Img({ src, alt, size = 40, round = false, className = '' }: { src: string; alt: string; size?: number; round?: boolean; className?: string }) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size, borderRadius: round ? '50%' : 6 };
  if (broken) return <span className={`img-fallback ${className}`} style={style} aria-label={alt}>{alt.slice(0, 2)}</span>;
  return <img src={src} alt={alt} width={size} height={size} loading="lazy" style={style} className={className} onError={() => setBroken(true)} />;
}

export function ChampLink({ d, id, size = 40, label = true }: { d: GameData; id: string; size?: number; label?: boolean }) {
  const c = d.byId.get(id);
  if (!c) return null;
  return (
    <a className="champ-link" href={href(d.game, 'campeao', id)} title={c.name}>
      <Img src={champImg(d, id)} alt={c.name} size={size} />
      {label && <span>{c.name}</span>}
    </a>
  );
}

/** Tenta a arte oficial de carregamento e, se faltar, usa o retrato oficial do Data Dragon. */
export function ChampionCardArt({ d, id, name }: { d: GameData; id: string; name: string }) {
  const [source, setSource] = useState(0);
  const sources = [loadingImg(id), champImg(d, id)];
  if (source >= sources.length) return <span className="img-fallback card-art" aria-label={name}>{name.slice(0, 2)}</span>;
  return <img className="card-art" src={sources[source]} alt={name} loading="lazy" onError={() => setSource((n) => n + 1)} />;
}

export function ItemChip({ d, id, step }: { d: GameData; id: string; step?: string }) {
  // No PC o id é o número do item; no Wild Rift é o nome do item no catálogo (com ícone do PC quando existe).
  const pc = d.game === 'pc' ? d.items[id] : null;
  const wr = d.game === 'wr' ? d.wrItems[id] : null;
  const name = pc?.name ?? wr?.name ?? id;
  const iconId = d.game === 'pc' ? id : wr?.pcId ?? wr?.iconId;
  const iconVersion = d.game === 'wr' && !wr?.pcId ? wr?.iconVersion : undefined;
  return (
    <figure className="item" title={pc?.text ?? name}>
      {step && <span className="step">{step}</span>}
      {iconId ? <Img src={itemImg(d, iconId, iconVersion)} alt={name} size={48} /> : <span className="img-fallback" style={{ width: 48, height: 48, borderRadius: 6 }}>{name.slice(0, 2)}</span>}
      <figcaption>{name}{pc ? <small>{pc.gold.toLocaleString('pt-BR')} de ouro</small> : null}</figcaption>
    </figure>
  );
}

export function SpellChip({ d, name }: { d: GameData; name: string }) {
  const key = d.spells[name] ? name : SPELL_KEY[name];
  const s = d.spells[key];
  return (
    <span className="spell" title={s?.text}>
      <Img src={spellImg(d, key)} alt={s?.name ?? name} size={36} />
      <span>{s?.name ?? name}</span>
    </span>
  );
}

export function RuneIcon({ icon, name, size = 32 }: { icon?: string; name: string; size?: number }) {
  return icon ? <Img src={runeImg(icon)} alt={name} size={size} round /> : <span className="img-fallback" style={{ width: size, height: size, borderRadius: '50%' }}>{name.slice(0, 2)}</span>;
}

export function Header({ game, active }: { game?: Game; active?: 'campeoes' | 'patches' }) {
  return (
    <header className={`top ${game ?? ''}`}>
      <a className="brand" href={href()}>
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M16 2 29 9v14L16 30 3 23V9z" fill="var(--gold)" /><path d="M16 8 23 12v8l-7 4-7-4v-8z" fill="var(--bg)" /></svg>
        Rift Builds
      </a>
      {game && (
        <nav className="scroll">
          <a className={active === 'campeoes' ? 'on' : ''} href={href(game)}>Campeões</a>
          <a className={active === 'patches' ? 'on' : ''} href={href(game, 'patches')}>Notas de atualização</a>
        </nav>
      )}
      <div className="switch" role="group" aria-label="Escolher jogo">
        {(['pc', 'wr'] as Game[]).map((g) => (
          <a key={g} className={g === game ? 'on' : ''} href={href(g, ...(active === 'patches' ? ['patches'] : []))}>{GAME_LABEL[g]}</a>
        ))}
      </div>
    </header>
  );
}

export function Footer({ d }: { d?: GameData }) {
  return (
    <footer className="foot">
      <p>
        Rift Builds não é endossado pela Riot Games e não reflete as opiniões da Riot Games nem de ninguém envolvido oficialmente na produção ou gestão
        de League of Legends. League of Legends, Wild Rift e todas as propriedades associadas são marcas registradas da Riot Games, Inc.
      </p>
      <p>Desenvolvido por <a href="https://github.com/marcos-scox" target="_blank" rel="noreferrer noopener">Marcos Vinicius Souza Pereira</a> · <a href="https://github.com/marcos-scox/league-of-saude-mental" target="_blank" rel="noreferrer noopener">repositório no GitHub</a>.</p>
      {d && <p>Imagens e dados de campeões, itens e runas: Data Dragon {d.version}. Builds revisadas para o patch {d.buildPatch}.</p>}
    </footer>
  );
}

export function Loading({ error }: { error?: string }) {
  return <div className="loading">{error ? `Erro: ${error}` : <><span className="spinner" /> Carregando…</>}</div>;
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="panel">
      <div className="panel-head"><h2>{title}</h2>{aside}</div>
      {children}
    </section>
  );
}
