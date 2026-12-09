import { useState } from 'react';
import { href } from '../lib/router';
import {
  ROLE_LABEL, TAG_LABEL, GAME_LABEL, BUILD_STYLE_LABEL, champImg, splashImg, getJson, fmtDate, useAsync,
  type BuildStyle, type Build, type GameData, type PcBuild, type WrBuild, type PatchDoc,
} from '../lib/data';
import { ChampLink, Footer, Header, Img, ItemChip, RuneIcon, Section, SpellChip } from '../components/ui';

export default function Champion({ d, id }: { d: GameData; id: string }) {
  const c = d.byId.get(id);
  const builds = d.builds[id] ?? [];
  const [roleSel, setRole] = useState<string>();
  const [styleSel, setStyle] = useState<BuildStyle>();
  if (!c) {
    return (<><Header game={d.game} /><main className="wrap"><p className="empty">Campeão não encontrado no {GAME_LABEL[d.game]}. <a href={href(d.game)}>Voltar à lista</a></p></main></>);
  }
  const roles = ROLE_LABEL[d.game];
  const roleList = [...new Set(builds.map((x) => x.role))];
  const activeRole = roleSel && roleList.includes(roleSel) ? roleSel : roleList[0];
  const roleBuilds = builds.filter((x) => x.role === activeRole);
  const styleOf = (x: Build): BuildStyle => 'style' in x ? x.style ?? 'default' : 'default';
  const styleOptions = [...new Set(roleBuilds.map(styleOf))];
  const b = roleBuilds.find((x) => styleOf(x) === styleSel) ?? roleBuilds[0];
  const activeStyle = b ? styleOf(b) : 'default';

  return (
    <>
      <Header game={d.game} active="campeoes" />
      <div className={`hero ${d.game}`} style={c.wrOnly ? undefined : { backgroundImage: `url(${splashImg(id)})` }}>
        <div className="hero-in">
          <a className="back" href={href(d.game)}>← Todos os campeões</a>
          <div className="hero-id">
            <Img src={champImg(d, id)} alt={c.name} size={84} />
            <div>
              <h1>{c.name}</h1>
              <p className="title">{c.title}</p>
              <p className="tags">{[...c.tags.map((t) => TAG_LABEL[t] ?? t), ...(c.wrOnly ? ['Exclusivo do Wild Rift'] : [])].join(' · ')}</p>
            </div>
          </div>
          {builds.length > 0 && (
            <div className="role-tabs" role="tablist" aria-label="Rota">
              {roleList.map((role) => (
                <button key={role} role="tab" aria-selected={role === activeRole} className={role === activeRole ? 'on' : ''} onClick={() => { setRole(role); setStyle(undefined); }}>{roles[role]}</button>
              ))}
            </div>
          )}
          {styleOptions.length > 1 && (
            <div className="role-tabs style-tabs" role="tablist" aria-label="Estilo da build">
              <span className="selector-label">Estilo</span>
              {styleOptions.map((style) => (
                <button key={style} role="tab" aria-selected={style === activeStyle} className={style === activeStyle ? 'on' : ''} onClick={() => setStyle(style)}>{BUILD_STYLE_LABEL[style]}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      <main className={`wrap champ ${d.game}`}>
        {!b ? <p className="empty">Ainda não há build cadastrada para {c.name}.</p> : (
          <>
            <div className="cols">
              <Section title={`Build — ${roles[b.role]} · ${BUILD_STYLE_LABEL[activeStyle]}`} aside={<>
                <span className="pill">Patch {d.buildPatch}</span>
                {'source' in b && b.source && <a className="pill link" href={b.source} target="_blank" rel="noreferrer noopener">Fonte da build ↗</a>}
              </>}>
                <h3>Itens, na ordem de compra</h3>
                <div className="items">
                  {b.items.map((it, i) => <ItemChip key={it} d={d} id={it} step={String(i + 1)} />)}
                  {b.boots && <ItemChip d={d} id={b.boots} step="Botas" />}
                </div>
                <p className="hint">Botas: compre o par básico cedo e complete depois do 1º item.</p>
                <div className="row2">
                  <div>
                    <h3>Feitiços</h3>
                    <div className="spells">{b.spells.map((s) => <SpellChip key={s} d={d} name={s} />)}</div>
                  </div>
                  {'skills' in b && Array.isArray(b.skills) && b.skills.length > 0 && (
                    <div>
                      <h3>Maximizar habilidades</h3>
                      <div className="skills">{b.skills.map((s, i) => <span key={s}>{i > 0 && <i>›</i>}<kbd>{s}</kbd></span>)}{d.game === 'pc' && b.levelSkills && <span><i>·</i><kbd className="r">R</kbd> no 6, 11 e 16</span>}</div>
                      {'skillSource' in b && b.skillSource === 'pc' && <p className="hint">Prioridade de maximização adaptada da build PC; no Wild Rift, habilidades e balanceamento podem diferir.</p>}
                    </div>
                  )}
                  {'skills' in b && Array.isArray(b.skills) && b.skills.length === 0 && <div><h3>Maximizar habilidades</h3><p className="muted">Este campeão usa uma regra de evolução diferente; consulte os atributos durante a partida.</p></div>}
                  {b.levelSkills && b.levelSkills.length > 0 ? (
                    <div className="skill-levels">
                      <h3>Evolução por nível</h3>
                      <div className="skill-level-grid" aria-label="Evolução de habilidades por nível">
                        {b.levelSkills.map((skill, i) => <span className={`skill-level${skill === 'R' ? ' ultimate' : ''}`} key={`${i}-${skill}`}><small>{i + 1}</small><kbd>{skill}</kbd></span>)}
                      </div>
                      {d.game === 'wr' && <p className="hint">Sugestão derivada da prioridade PC, ajustada aos níveis de ultimate do Wild Rift (5, 9 e 13); valide conforme a situação da partida.</p>}
                    </div>
                  ) : ('skills' in b && Array.isArray(b.skills) && b.skills.length > 0 ? <p className="hint">Evolução por nível não exibida: o kit tem regras especiais e a sequência não foi inferida automaticamente.</p> : null)}
                  {d.game === 'wr' && !b.levelSkills && (!('skills' in b) || !Array.isArray(b.skills) || b.skills.length === 0) && <div><h3>Evolução por nível</h3><p className="muted">Ainda não há prioridade de habilidades independente validada para este campeão no Wild Rift.</p></div>}
                </div>
                <h3>Runas</h3>
                {d.game === 'pc' ? <PcRunes d={d} b={b as PcBuild} /> : <WrRune d={d} b={b as WrBuild} />}
              </Section>

              <Section title="Matchups">
                <h3 className="good">Forte contra</h3>
                <div className="matchups">{b.strong.map((m) => <ChampLink key={m} d={d} id={m} size={48} />)}</div>
                <h3 className="bad">Fraco contra</h3>
                <div className="matchups">{b.weak.map((m) => <ChampLink key={m} d={d} id={m} size={48} />)}</div>
                <p className="hint">Confrontos na rota {roles[b.role].toLowerCase()}. Clique para ver a build do adversário.</p>
              </Section>
            </div>
            {c.blurb && <p className="lore">{c.blurb}</p>}
          </>
        )}
        <ChampionPatches d={d} id={id} />
      </main>
      <Footer d={d} />
    </>
  );
}

function PcRunes({ d, b }: { d: GameData; b: PcBuild }) {
  const k = d.runes.get(b.runes.keystone);
  const prim = b.runes.primary.map((r) => d.runes.get(r));
  const sec = b.runes.secondary.map((r) => d.runes.get(r));
  return (
    <div className="runes">
      <div className="tree">
        <span className="tree-name"><RuneIcon icon={k?.treeIcon} name={k?.treeName ?? ''} size={22} /> {k?.treeName}</span>
        <div className="keystone" title={k?.short}><RuneIcon icon={k?.icon} name={k?.name ?? ''} size={52} /><strong>{k?.name}</strong></div>
        {prim.map((r) => r && <div key={r.id} className="rune" title={r.short}><RuneIcon icon={r.icon} name={r.name} /> {r.name}</div>)}
      </div>
      <div className="tree">
        <span className="tree-name"><RuneIcon icon={sec[0]?.treeIcon} name={sec[0]?.treeName ?? ''} size={22} /> {sec[0]?.treeName}</span>
        {sec.map((r) => r && <div key={r.id} className="rune" title={r.short}><RuneIcon icon={r.icon} name={r.name} /> {r.name}</div>)}
      </div>
    </div>
  );
}

function WrRune({ d, b }: { d: GameData; b: WrBuild }) {
  const aliases: Record<string, string> = { 'Aery': 'Summon Aery', 'Grasp of Undying': 'Grasp of the Undying' };
  const legacyIcons: Record<string, string> = {
    'Eyeball Collection': 'perk-images/Styles/Domination/EyeballCollection/EyeballCollection.png',
    'Nullifying Orb': 'perk-images/Styles/Sorcery/NullifyingOrb/Pokeshield.png',
    'Phase Rush': 'perk-images/Styles/Sorcery/PhaseRush/PhaseRush.png',
    'Zombie Ward': 'perk-images/Styles/Domination/ZombieWard/ZombieWard.png',
  };
  const resolve = (name: string) => d.runeByNameEn.get(aliases[name] ?? name);
  const keystone = b.runes[0];
  const keyRune = resolve(keystone);
  const fallback = b.runesFallbackFrom ? ROLE_LABEL.wr[b.runesFallbackFrom] ?? b.runesFallbackFrom : null;
  return (
    <div className="runes wr-runes">
      <div className="tree">
        <span className="tree-name">Runa principal</span>
        <div className="keystone" title={keyRune?.short}><RuneIcon icon={keyRune?.icon ?? legacyIcons[keystone]} name={keyRune?.name ?? keystone} size={52} /><strong>{keyRune?.name ?? keystone}</strong></div>
      </div>
      <div className="tree">
        <span className="tree-name">Outras runas</span>
        {b.runes.slice(1).map((name, i) => {
          const rune = resolve(name);
          return <div key={`${name}-${i}`} className="rune" title={rune?.short}><RuneIcon icon={rune?.icon ?? legacyIcons[name]} name={rune?.name ?? name} /> {rune?.name ?? name}</div>;
        })}
      </div>
      {fallback && <p className="hint rune-note">A fonte não publica um conjunto separado para {ROLE_LABEL.wr[b.role]}; referência usada: runas de {fallback}. Esta configuração é apenas uma referência de outra rota.</p>}
      <p className="hint rune-note">Runas do Wild Rift: <a href="https://wr-meta.com/" target="_blank" rel="noreferrer noopener">WR-META</a> · patch {d.buildPatch}.</p>
    </div>
  );
}

/** Mudanças que a Riot fez neste campeão nas últimas notas de atualização capturadas. */
function ChampionPatches({ d, id }: { d: GameData; id: string }) {
  const rows = d.patches.filter((p) => p.champions.includes(id) || p.others?.includes(id)).slice(0, 6);
  const { data } = useAsync(() => Promise.all(rows.map((r) => getJson<PatchDoc>(`patches/${d.game}/${r.file}`))), [d.game, id]);
  return (
    <Section title="Mudanças recentes da Riot" aside={<a className="pill link" href={href(d.game, 'patches')}>Todas as notas →</a>}>
      {rows.length === 0 && (
        <p className="muted">
          {d.patches.length === 1 ? `Nenhuma mudança neste campeão na última nota capturada (${d.patches[0].patch}).` : `Nenhuma mudança neste campeão nas ${d.patches.length} últimas notas capturadas.`}
        </p>
      )}
      {data?.map((doc) => (
        <article key={doc.patch} className="change">
          <h3><a href={href(d.game, 'patches', doc.patch)}>Patch {doc.patch}</a> <span className="muted">{fmtDate(doc.date)}</span></h3>
          {doc.sections.flatMap((s) => s.entries.filter((e) => e.championId === id).map((e, i) => (
            <div key={`${s.title}-${i}`} className="entry">
              {s.kind !== 'champions' && <span className="pill">{s.title}</span>}
              {e.summary && <p>{e.summary}</p>}
              {e.changes.map((ch, j) => (
                <div key={j}>{ch.title && <h4>{ch.title}</h4>}<ul>{ch.lines.map((l, k) => <li key={k}>{l}</li>)}</ul></div>
              ))}
            </div>
          )))}
        </article>
      ))}
    </Section>
  );
}
