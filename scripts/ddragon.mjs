#!/usr/bin/env node
// Baixa os dados oficiais da Riot (Data Dragon) e grava versões enxutas em public/data/pc.
// Uso:
//   node scripts/ddragon.mjs                 -> busca a versão mais recente em ddragon.leagueoflegends.com
//   node scripts/ddragon.mjs --local <pasta> -> lê de um espelho local do Data Dragon (ex.: <pasta>/data/pt_BR/champion.json)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/data/pc');
const CDN = 'https://ddragon.leagueoflegends.com';
const LANGS = ['pt_BR', 'en_US'];

const args = process.argv.slice(2);
const localDir = args.includes('--local') ? args[args.indexOf('--local') + 1] : null;

async function getJson(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'rift-builds-data-bot' } });
  if (!res.ok) throw new Error(`${res.status} ao baixar ${url}`);
  return res.json();
}

async function load(version, lang, file) {
  if (localDir) return JSON.parse(await readFile(path.join(localDir, 'data', lang, file), 'utf8'));
  return getJson(`${CDN}/cdn/${version}/data/${lang}/${file}`);
}

const strip = (html = '') => html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

async function main() {
  let version;
  if (localDir) {
    version = JSON.parse(await readFile(path.join(localDir, 'manifest.json'), 'utf8')).v;
  } else {
    version = (await getJson(`${CDN}/api/versions.json`))[0];
  }
  console.log(`Data Dragon ${version}${localDir ? ' (espelho local)' : ''}`);

  const [champPt, champEn] = await Promise.all(LANGS.map((l) => load(version, l, 'champion.json')));
  const [itemPt, itemEn] = await Promise.all(LANGS.map((l) => load(version, l, 'item.json')));
  const [runePt, runeEn] = await Promise.all(LANGS.map((l) => load(version, l, 'runesReforged.json')));
  const [spellPt, spellEn] = await Promise.all(LANGS.map((l) => load(version, l, 'summoner.json')));

  const champions = Object.values(champPt.data)
    .map((c) => ({
      id: c.id,
      key: c.key,
      name: c.name,
      nameEn: champEn.data[c.id]?.name ?? c.name,
      title: c.title,
      tags: c.tags,
      blurb: c.blurb,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  // Só itens do Summoner's Rift (mapa 11) que podem ser comprados; ids acima de 10000 são variações de outros modos.
  const items = {};
  for (const [id, it] of Object.entries(itemPt.data)) {
    if (Number(id) >= 10000 || !it.maps?.['11'] || !it.gold?.purchasable) continue;
    if (it.requiredChampion || it.requiredAlly) continue;
    items[id] = {
      name: it.name,
      nameEn: itemEn.data[id]?.name ?? it.name,
      gold: it.gold.total,
      text: strip(it.plaintext) || strip(it.description).slice(0, 180),
      tags: it.tags ?? [],
      final: !it.into?.length,
    };
  }

  const runes = [];
  runePt.forEach((tree, ti) => {
    const treeEn = runeEn[ti];
    tree.slots.forEach((slot, si) =>
      slot.runes.forEach((r, ri) =>
        runes.push({
          id: r.id,
          name: r.name,
          nameEn: treeEn.slots[si].runes[ri].name,
          icon: r.icon,
          tree: tree.id,
          treeName: tree.name,
          treeIcon: tree.icon,
          row: si,
          short: strip(r.shortDesc),
        }),
      ),
    );
  });

  const spells = {};
  for (const [id, s] of Object.entries(spellPt.data)) {
    if (!s.modes?.includes('CLASSIC')) continue;
    spells[id] = { name: s.name, nameEn: spellEn.data[id]?.name ?? s.name, text: strip(s.description) };
  }

  await mkdir(OUT, { recursive: true });
  const write = (f, d) => writeFile(path.join(OUT, f), JSON.stringify(d));
  await Promise.all([
    write('meta.json', { version, updatedAt: new Date().toISOString(), cdn: CDN }),
    write('champions.json', champions),
    write('items.json', items),
    write('runes.json', runes),
    write('spells.json', spells),
  ]);
  console.log(`${champions.length} campeões, ${Object.keys(items).length} itens, ${runes.length} runas, ${Object.keys(spells).length} feitiços`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
