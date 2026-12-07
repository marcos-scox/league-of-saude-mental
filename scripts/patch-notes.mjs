#!/usr/bin/env node
// Captura as notas de atualização oficiais da Riot (LoL PC e Wild Rift) e grava em public/data/patches.
// Roda no GitHub Actions (ver .github/workflows/update-data.yml). Mantém as últimas MAX notas de cada jogo.
// Uso: node scripts/patch-notes.mjs [--game pc|wr] [--file pagina.html --url https://...]  (--file testa o parser com um HTML salvo)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parsePatchHtml } from './lib/parse-patch.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/data/patches');
const MAX = 12;
const UA = 'Mozilla/5.0 (compatible; rift-builds-bot/1.0; +https://github.com)';

const SOURCES = {
  pc: {
    lists: ['https://www.leagueoflegends.com/pt-br/news/tags/patch-notes/', 'https://www.leagueoflegends.com/en-us/news/tags/patch-notes/'],
    // Ex.: /pt-br/news/game-updates/league-of-legends-patch-26-23-notes/ (ignora as notas do TFT)
    link: /\/[a-z]{2}-[a-z]{2}\/news\/game-updates\/(?:league-of-legends-)?patch-(\d+)-(\d+)-notes\/?/g,
    patch: (m) => `${m[1]}.${m[2]}`,
    order: (p) => p.split('.').map(Number).reduce((a, n) => a * 1000 + n, 0),
    champions: 'public/data/pc/champions.json',
  },
  wr: {
    lists: ['https://wildrift.leagueoflegends.com/pt-br/news/tags/patch-notes/', 'https://wildrift.leagueoflegends.com/en-us/news/tags/patch-notes/'],
    // Ex.: /en-us/news/game-updates/wild-rift-patch-notes-7-3g  ou  .../wild-rift-patch-notes-70
    link: /\/[a-z]{2}-[a-z]{2}\/news\/game-updates\/wild-rift-patch-notes-(\d)-?(\d+)([a-z]?)\/?/g,
    patch: (m) => `${m[1]}.${m[2]}${m[3]}`,
    order: (p) => { const [maj, rest] = p.split('.'); const n = parseInt(rest, 10); const l = rest.replace(/^\d+/, ''); return (+maj * 100 + n) * 100 + (l ? l.charCodeAt(0) - 96 : 0); },
    champions: 'public/data/wr/champions.json',
  },
};

async function getText(url) {
  const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'pt-BR,pt;q=0.9,en;q=0.8' } });
  if (!res.ok) throw new Error(`${res.status} em ${url}`);
  return res.text();
}
const readJson = async (f, fallback) => { try { return JSON.parse(await readFile(path.join(ROOT, f), 'utf8')); } catch { return fallback; } };

async function findLatest(src) {
  for (const list of src.lists) {
    try {
      const html = await getText(list);
      const base = new URL(list).origin;
      const found = new Map();
      for (const m of html.matchAll(src.link)) {
        const patch = src.patch(m);
        if (!found.has(patch)) found.set(patch, base + m[0].replace(/\/?$/, '/'));
      }
      if (found.size) return [...found.entries()].sort((a, b) => src.order(b[0]) - src.order(a[0])).slice(0, 3);
      console.warn(`Nenhum link de patch encontrado em ${list}`);
    } catch (e) {
      console.warn(`Falha ao ler ${list}: ${e.message}`);
    }
  }
  return [];
}

async function capture(game, { file, url } = {}) {
  const src = SOURCES[game];
  const champions = await readJson(src.champions, []);
  const dir = path.join(OUT, game);
  await mkdir(dir, { recursive: true });
  const index = await readJson(`public/data/patches/${game}/index.json`, []);

  const targets = file ? [[url?.match(/(\d+[.-]\d+[a-z]?)/)?.[1]?.replace('-', '.') ?? 'local', url ?? 'local']] : await findLatest(src);
  if (!targets.length) { console.warn(`[${game}] nada capturado; dados anteriores mantidos.`); return 0; }
  let added = 0;
  for (const [patch, link] of targets) {
    const slug = patch.replace('.', '-');
    const existing = index.find((p) => p.patch === patch);
    try {
      const html = file ? await readFile(file, 'utf8') : await getText(link);
      const parsed = parsePatchHtml(html, { champions });
      const nEntries = parsed.sections.reduce((s, x) => s + x.entries.length, 0);
      if (!nEntries) { console.warn(`[${game}] ${patch}: página lida, mas nenhuma mudança reconhecida (estrutura mudou?). Mantendo dados anteriores.`); continue; }
      const doc = { game, patch, url: link, fetchedAt: new Date().toISOString(), source: 'riot', ...parsed };
      await writeFile(path.join(dir, `${slug}.json`), JSON.stringify(doc));
      // champions = mudanças no modo principal; others = só em modos (ARAM, Arena...).
      const ids = (pred) => [...new Set(parsed.sections.filter(pred).flatMap((s) => s.entries.map((e) => e.championId).filter(Boolean)))];
      const champs = ids((s) => s.kind === 'champions');
      const others = ids((s) => s.kind !== 'champions').filter((id) => !champs.includes(id));
      const row = { patch, title: parsed.title, url: link, date: parsed.date ?? existing?.date ?? null, file: `${slug}.json`, champions: champs, others };
      if (existing) Object.assign(existing, row); else { index.push(row); added++; }
      console.log(`[${game}] ${patch}: ${nEntries} mudanças, ${champs.length} campeões (+${others.length} só em modos)`);
    } catch (e) {
      console.warn(`[${game}] ${patch}: ${e.message}`);
    }
  }
  index.sort((a, b) => src.order(b.patch) - src.order(a.patch));
  await writeFile(path.join(dir, 'index.json'), JSON.stringify(index.slice(0, MAX)));
  return added;
}

const args = process.argv.slice(2);
const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const games = opt('--game') ? [opt('--game')] : ['pc', 'wr'];
for (const g of games) await capture(g, { file: opt('--file'), url: opt('--url') });
