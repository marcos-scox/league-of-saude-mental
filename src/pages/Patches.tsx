import { href } from '../lib/router';
import { GAME_LABEL, champImg, getJson, fmtDate, useAsync, type GameData, type PatchDoc } from '../lib/data';
import { Footer, Header, Img, Loading } from '../components/ui';

// Notas de atualização capturadas da página oficial da Riot.
export default function Patches({ d, patch }: { d: GameData; patch?: string }) {
  const row = d.patches.find((p) => p.patch === patch) ?? d.patches[0];
  const { data: doc, error } = useAsync(() => (row ? getJson<PatchDoc>(`patches/${d.game}/${row.file}`) : Promise.resolve(undefined)), [d.game, row?.file]);

  return (
    <>
      <Header game={d.game} active="patches" />
      <main className={`wrap patches ${d.game}`}>
        <h1>Notas de atualização — {GAME_LABEL[d.game]}</h1>
        {!row ? <p className="empty">Nenhuma nota capturada ainda. Rode <code>npm run data:patches</code>.</p> : (
          <>
            <div className="chips scroll" aria-label="Escolher patch">
              {d.patches.map((p) => <a key={p.patch} className={p === row ? 'on' : ''} href={href(d.game, 'patches', p.patch)}>{p.patch}</a>)}
            </div>
            {!doc ? <Loading error={error} /> : (
              <article className="patch">
                <header>
                  <h2>{doc.title}</h2>
                  {doc.description && <p>{doc.description}</p>}
                  <p className="muted">
                    Publicado em {fmtDate(doc.date)} · capturado em {fmtDate(doc.fetchedAt)}
                    {doc.source !== 'riot' && ' (captura inicial)'} · <a href={doc.url} target="_blank" rel="noreferrer">ver no site da Riot ↗</a>
                  </p>
                </header>
                {doc.sections.map((s) => (
                  <section key={s.title}>
                    <h3 className="sec">{s.title}</h3>
                    <div className="entries">
                      {s.entries.map((e, i) => (
                        <div key={i} className="entry">
                          <div className="entry-head">
                            {e.championId && d.byId.has(e.championId)
                              ? <a href={href(d.game, 'campeao', e.championId)}><Img src={champImg(d, e.championId)} alt={e.name} size={40} /><strong>{e.name}</strong></a>
                              : <strong>{e.name}</strong>}
                          </div>
                          {e.summary && <p>{e.summary}</p>}
                          {e.context && <blockquote>{e.context}</blockquote>}
                          {e.changes.map((c, j) => (
                            <div key={j}>{c.title && <h4>{c.title}</h4>}{c.lines.length > 0 && <ul>{c.lines.map((l, k) => <li key={k}>{l}</li>)}</ul>}</div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </article>
            )}
          </>
        )}
      </main>
      <Footer d={d} />
    </>
  );
}
