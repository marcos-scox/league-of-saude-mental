#!/usr/bin/env node
// Compila as builds escritas em data/builds/*.txt para JSON e valida tudo contra os dados oficiais.
// Qualquer item, runa, feitiço ou campeão que não exista no patch atual faz o script falhar
// (assim uma build velha não chega ao site sem alguém perceber).
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { hasDuplicates, isPcBuildStyle } from './lib/build-utils.mjs';
import { buildLevelOrder } from './lib/skill-order.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const P = (...p) => path.join(ROOT, ...p);
const readJson = async (f) => JSON.parse(await readFile(P(f), 'utf8'));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

const PC_ROLES = ['top', 'jungle', 'mid', 'adc', 'support'];
const WR_ROLES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
const SPELL_ALIASES = { flash: 'SummonerFlash', ignite: 'SummonerDot', teleport: 'SummonerTeleport', smite: 'SummonerSmite', heal: 'SummonerHeal', barrier: 'SummonerBarrier', exhaust: 'SummonerExhaust', ghost: 'SummonerHaste', cleanse: 'SummonerBoost' };
// Runas do Wild Rift e sua classificação ficam validadas pelo catálogo data/wr/runes.txt.
const WR_SPELLS = ['Flash', 'Ignite', 'Smite', 'Heal', 'Barrier', 'Exhaust', 'Ghost', 'Cleanse'];
// Nomes do Wild Rift que diferem do PC, para reaproveitar o ícone e o nome em português do item do PC.
const WR_ITEM_ALIASES = { "Lord Dominik's Regard": "Lord Dominik's Regards", 'Navori Quickblades': 'Navori Flickerblade' };
// IDs exatos no Data Dragon 13.10.1: assets oficiais de itens removidos do PC, ainda presentes no WR.
const WR_LEGACY_ITEM_ICONS = { Galeforce: '6671', 'Divine Sunderer': '6632', Goredrinker: '6630', 'Duskblade of Draktharr': '6691', 'Gargoyle Stoneplate': '3193', 'Radiant Virtue': '6667' };
const WR_LEGACY_ITEM_VERSION = '13.10.1';

async function readLines(dir, prefix) {
  const files = (await readdir(P(dir))).filter((f) => f.startsWith(prefix) && f.endsWith('.txt')).sort();
  const out = [];
  for (const f of files) {
    const text = await readFile(P(dir, f), 'utf8');
    text.split('\n').forEach((raw, i) => {
      const line = raw.trim();
      if (line && !line.startsWith('#')) out.push({ line, where: `${f}:${i + 1}` });
    });
  }
  return out;
}
const split = (s, sep = ',') => s.split(sep).map((x) => x.trim()).filter(Boolean);

async function pc() {
  const [meta, champions, items, runes, spells] = await Promise.all(
    ['meta', 'champions', 'items', 'runes', 'spells'].map((f) => readJson(`public/data/pc/${f}.json`)),
  );
  const champIds = new Set(champions.map((c) => c.id));
  const itemByName = new Map();
  for (const [id, it] of Object.entries(items)) {
    if (!(it.final || it.tags.includes('Boots'))) continue;
    itemByName.set(norm(it.nameEn), id);
    // "Jak'Sho, The Protean" tem vírgula no nome: nas listas basta escrever "Jak'Sho".
    if (it.nameEn.includes(',')) itemByName.set(norm(it.nameEn.split(',')[0]), id);
  }
  const runeByName = new Map(runes.map((r) => [norm(r.nameEn), r]));

  const builds = {};
  for (const { line, where } of await readLines('data/builds', 'pc')) {
    const f = split(line, '|');
    if (f.length < 9 || f.length > 11) { fail(where, `esperava de 9 a 11 campos, achei ${f.length}`); continue; }
    const [champ, role, runeTxt, spellTxt, skills, bootsTxt, itemTxt, strongTxt, weakTxt, styleTxt = 'default', sourceTxt] = f;
    const style = isPcBuildStyle(styleTxt) ? styleTxt : 'default';
    const source = sourceTxt || null;
    if (!isPcBuildStyle(styleTxt)) fail(where, `estilo inválido "${styleTxt}" (use tank, ap, ad ou assassin)`);
    if (style !== 'default' && !source) fail(where, `a variante ${style} precisa de uma URL de fonte no 11º campo`);
    if (source && !/^https:\/\/\S+$/.test(source)) fail(where, `URL de fonte inválida "${source}"`);
    if (!champIds.has(champ)) fail(where, `campeão desconhecido "${champ}"`);
    if (!PC_ROLES.includes(role)) fail(where, `rota inválida "${role}"`);

    const rs = split(runeTxt).map((n) => runeByName.get(norm(n)) ?? (fail(where, `runa desconhecida "${n}"`), null));
    if (rs.length !== 6) fail(where, 'são 6 runas: principal + 3 da árvore + 2 secundárias');
    if (rs.every(Boolean) && rs.length === 6) {
      const [k, p1, p2, p3, s1, s2] = rs;
      if (hasDuplicates(rs.map((r) => r.id))) fail(where, 'runa repetida na configuração');
      if (k.row !== 0) fail(where, `${k.nameEn} não é runa principal`);
      [p1, p2, p3].forEach((r, i) => (r.tree !== k.tree || r.row !== i + 1) && fail(where, `${r.nameEn} fora da linha ${i + 1} da árvore principal`));
      if (s1.tree !== s2.tree || s1.tree === k.tree || s1.row === s2.row || !s1.row || !s2.row) fail(where, `secundárias inválidas (${s1.nameEn}, ${s2.nameEn})`);
    }
    const sp = split(spellTxt).map((n) => SPELL_ALIASES[norm(n)] ?? (fail(where, `feitiço desconhecido "${n}"`), null));
    // "-" = não se aplica (Aphelios não maximiza Q/W/E; Cassiopeia não compra botas).
    if (skills !== '-' && (!/^[QWER]>[QWER]>[QWER]$/.test(skills) || new Set(skills.split('>')).size !== 3)) fail(where, `ordem de habilidades inválida "${skills}"`);
    const boots = bootsTxt === '-' ? null : itemByName.get(norm(bootsTxt));
    if (bootsTxt !== '-' && (!boots || !items[boots].tags.includes('Boots'))) fail(where, `botas desconhecidas "${bootsTxt}"`);
    const its = split(itemTxt).map((n) => itemByName.get(norm(n)) ?? (fail(where, `item desconhecido "${n}"`), null));
    if (its.length < 4 || its.length > 6) fail(where, 'liste de 4 a 6 itens');
    if (new Set(its).size !== its.length) fail(where, 'item repetido');
    const strong = split(strongTxt), weak = split(weakTxt);
    [...strong, ...weak].forEach((c) => !champIds.has(c) && fail(where, `matchup com campeão desconhecido "${c}"`));
    if (strong.includes(champ) || weak.includes(champ)) fail(where, 'campeão listado contra ele mesmo');

    const k = rs[0];
    const levelSkills = skills === '-' ? null : buildLevelOrder(skills.split('>'), 'pc', champ);
    builds[champ] ??= [];
    if (builds[champ].some((b) => b.role === role && (b.style ?? 'default') === style)) fail(where, `rota ${role} com estilo ${style} repetida para ${champ}`);
    builds[champ].push({
      ...(style !== 'default' ? { style } : {}),
      ...(source ? { source } : {}),
      role,
      runes: { keystone: k?.id, primaryTree: k?.tree, primary: rs.slice(1, 4).map((r) => r?.id), secondaryTree: rs[4]?.tree, secondary: rs.slice(4).map((r) => r?.id) },
      spells: sp, skills: skills === '-' ? [] : skills.split('>'),
      ...(levelSkills ? { levelSkills } : {}),
      boots, items: its, strong, weak,
    });
  }
  const missing = champions.filter((c) => !builds[c.id]).map((c) => c.id);
  if (missing.length) fail('pc', `campeões sem build: ${missing.join(', ')}`);
  return { meta, builds, count: Object.keys(builds).length };
}

async function wr(pcItems, pcChampions, pcBuilds) {
  const rosterLines = (await readFile(P('data/wr/roster.txt'), 'utf8')).split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
  const pcByName = new Map(pcChampions.map((c) => [norm(c.nameEn), c]));
  const roster = rosterLines.map((name) => {
    const pc = pcByName.get(norm(name)) ?? pcByName.get(norm(name.replace('&', 'and')));
    if (!pc && name !== 'Norra') fail('roster.txt', `não achei "${name}" no PC`);
    return { id: pc?.id ?? norm(name).replace(/^./, (c) => c.toUpperCase()), name: pc?.name ?? name, title: pc?.title ?? '', tags: pc?.tags ?? [], pcOnly: false, wrOnly: !pc };
  });
  const ids = new Set(roster.map((c) => c.id));

  const wrRuneCatalog = new Map();
  for (const raw of (await readFile(P('data/wr/runes.txt'), 'utf8')).split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [name, kind] = split(line, '|');
    if (!name || !['keystone', 'minor', 'both'].includes(kind)) fail('runes.txt', `tipo de runa inválido em "${line}"`);
    else wrRuneCatalog.set(norm(name), kind);
  }

  const pcItemByName = new Map(Object.entries(pcItems).map(([id, it]) => [norm(it.nameEn), id]));
  const items = {};
  for (const raw of (await readFile(P('data/wr/items.txt'), 'utf8')).split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [name, cat] = split(line, '|');
    const pcId = pcItemByName.get(norm(WR_ITEM_ALIASES[name] ?? name)) ?? null;
    const legacyIconId = pcId ? null : WR_LEGACY_ITEM_ICONS[name] ?? null;
    items[name] = { cat, pcId, name: pcId ? pcItems[pcId].name : name, ...(legacyIconId ? { iconId: legacyIconId, iconVersion: WR_LEGACY_ITEM_VERSION } : {}) };
  }
  const itemKey = new Map(Object.keys(items).map((n) => [norm(n), n]));

  const builds = {};
  for (const { line, where } of await readLines('data/builds', 'wr')) {
    const f = split(line, '|');
    if (f.length !== 9) { fail(where, `esperava 9 campos, achei ${f.length}`); continue; }
    const [champ, role, runeTxt, spellTxt, bootsTxt, itemTxt, strongTxt, weakTxt, fallbackRole] = f;
    if (!ids.has(champ)) fail(where, `campeão fora do roster do WR "${champ}"`);
    if (!WR_ROLES.includes(role)) fail(where, `rota inválida "${role}"`);
    const runes = split(runeTxt);
    if (runes.length < 4 || runes.length > 5) fail(where, `esperava 4 ou 5 runas do WR, achei ${runes.length}`);
    runes.forEach((name, i) => {
      const kind = wrRuneCatalog.get(norm(name));
      if (!kind) fail(where, `runa desconhecida no WR "${name}"`);
      else if (i === 0 && !['keystone', 'both'].includes(kind)) fail(where, `"${name}" não está catalogada como runa principal`);
      else if (i > 0 && !['minor', 'both'].includes(kind)) fail(where, `"${name}" não está catalogada como runa secundária`);
    });
    if (fallbackRole !== '-' && (!WR_ROLES.includes(fallbackRole) || fallbackRole === role)) fail(where, `rota de referência das runas inválida "${fallbackRole}"`);
    const sp = split(spellTxt);
    sp.forEach((s) => !WR_SPELLS.includes(s) && fail(where, `feitiço desconhecido no WR "${s}"`));
    const resolve = (n) => itemKey.get(norm(n)) ?? (fail(where, `item desconhecido no WR "${n}"`), null);
    const boots = resolve(bootsTxt);
    if (boots && items[boots].cat !== 'boots') fail(where, `"${bootsTxt}" não é bota`);
    const its = split(itemTxt).map(resolve);
    if (new Set(its).size !== its.length) fail(where, 'item repetido');
    const strong = split(strongTxt), weak = split(weakTxt);
    [...strong, ...weak].forEach((c) => !ids.has(c) && fail(where, `matchup com campeão fora do WR "${c}"`));
    const pcRole = { baron: 'top', dragon: 'adc', jungle: 'jungle', mid: 'mid', support: 'support' }[role];
    const pcBuild = (pcBuilds[champ] ?? []).find((b) => b.role === pcRole) ?? (pcBuilds[champ] ?? [])[0];
    const pcPriority = pcBuild?.skills ?? [];
    const levelSkills = buildLevelOrder(pcPriority, 'wr', champ);
    builds[champ] ??= [];
    if (builds[champ].some((b) => b.role === role)) fail(where, `rota ${role} repetida para ${champ}`);
    builds[champ].push({
      role, runes, runesFallbackFrom: fallbackRole === '-' ? null : fallbackRole, spells: sp, boots, items: its, strong, weak,
      ...(levelSkills && pcPriority.length ? { skills: pcPriority, skillSource: 'pc' } : {}),
      ...(levelSkills ? { levelSkills } : {}),
    });
  }
  const missing = roster.filter((c) => !builds[c.id]).map((c) => c.id);
  if (missing.length) fail('wr', `campeões sem build: ${missing.join(', ')}`);
  return { roster, items, builds };
}

async function main() {
  const meta = await readJson('data/patch.json');
  const p = await pc();
  const pcItems = await readJson('public/data/pc/items.json');
  const pcChampions = await readJson('public/data/pc/champions.json');
  const w = await wr(pcItems, pcChampions, p.builds);
  if (errors.length) {
    console.error(`\n${errors.length} problema(s) nas builds:\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  await mkdir(P('public/data/wr'), { recursive: true });
  await writeFile(P('public/data/pc/builds.json'), JSON.stringify({ patch: meta.pc, ddragon: p.meta.version, builds: p.builds }));
  await writeFile(P('public/data/wr/champions.json'), JSON.stringify(w.roster));
  await writeFile(P('public/data/wr/items.json'), JSON.stringify(w.items));
  await writeFile(P('public/data/wr/builds.json'), JSON.stringify({ patch: meta.wr, builds: w.builds }));
  const n = (b) => Object.values(b).reduce((s, x) => s + x.length, 0);
  console.log(`PC: ${p.count} campeões, ${n(p.builds)} builds | WR: ${w.roster.length} campeões, ${n(w.builds)} builds, ${Object.keys(w.items).length} itens`);
}
main();
