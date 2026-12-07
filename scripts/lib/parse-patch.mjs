// Transforma o HTML de uma nota de atualização da Riot (LoL PC ou Wild Rift) em dados estruturados.
// Não depende de classes CSS específicas: percorre títulos (h1–h6), parágrafos, listas e citações
// na ordem do documento, então continua funcionando se a Riot mudar o visual da página.
import * as cheerio from 'cheerio';

const SECTION_RX = {
  champions: /^(campe[õo]es|champions|champion changes|mudan[çc]as (de|nos) campe[õo]es)\b/i,
  items: /^(itens|items|item changes|equipamentos)\b/i,
  runes: /^(runas|runes)\b/i,
  systems: /^(sistemas?|systems?|jogabilidade|gameplay)\b/i,
};
const clean = (s) => s.replace(/ /g, ' ').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

/** Procura a data de publicação nos metadados mais comuns do site da Riot. */
function findDate($, html) {
  const meta = $('meta[property="article:published_time"]').attr('content') || $('time[datetime]').first().attr('datetime');
  if (meta) return meta;
  const m = html.match(/"(?:date|publishedAt|published_at)"\s*:\s*"(\d{4}-\d{2}-\d{2}[^"]*)"/);
  return m ? m[1] : null;
}

/**
 * @param {string} html  HTML completo da página
 * @param {{ champions: {id:string,name:string,nameEn?:string}[] }} ctx  lista de campeões para reconhecer nomes
 */
export function parsePatchHtml(html, ctx) {
  const $ = cheerio.load(html);
  $('script, style, noscript, svg, nav, footer').remove();
  const title = clean($('meta[property="og:title"]').attr('content') || $('h1').first().text() || $('title').text());
  const description = clean($('meta[property="og:description"]').attr('content') || '');
  const date = findDate($, html);

  // Nome do campeão -> id (aceita nome em pt-BR ou inglês, sem acento/pontuação).
  const champByName = new Map();
  for (const c of ctx.champions) {
    champByName.set(norm(c.name), c.id);
    if (c.nameEn) champByName.set(norm(c.nameEn), c.id);
  }
  const champOf = (text) => champByName.get(norm(text.replace(/\(.*?\)/g, ''))) ?? null;

  const root = $('#patch-notes-container').length ? $('#patch-notes-container') : $('article').length ? $('article').first() : $('body');
  const nodes = root.find('h1,h2,h3,h4,h5,h6,p,li,blockquote').toArray();

  const sections = [];
  let section = null, sectionLevel = 0, entryLevel = 0, entry = null, change = null;
  const startSection = (kind, titleText, level) => {
    section = { kind, title: titleText, entries: [] };
    sections.push(section);
    sectionLevel = level; entryLevel = 0; entry = null; change = null;
  };

  for (const el of nodes) {
    const tag = el.tagName.toLowerCase();
    // Evita duplicar texto: <p> dentro de <li>/<blockquote> já entra pelo pai.
    if (tag === 'p' && $(el).parents('li,blockquote').length) continue;
    const text = clean($(el).text());
    if (!text) continue;

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]);
      const kind = Object.entries(SECTION_RX).find(([, rx]) => rx.test(text))?.[0];
      if (kind) { startSection(kind, text, level); continue; }
      const champId = section?.kind === 'items' ? null : champOf(text);
      if (!section) {
        if (!champId) continue;
        startSection('champions', 'Campeões', level - 1); // página sem título de seção: começa no 1º campeão
      } else if (level <= sectionLevel && !champId) {
        section = null; // saiu da seção (ex.: "Correções de bugs", "Skins")
        continue;
      }
      if (!entryLevel) entryLevel = level;
      if (level <= entryLevel || champId) {
        entry = { name: text, championId: champId, summary: '', context: '', changes: [] };
        section.entries.push(entry);
        change = null;
      } else if (entry) {
        change = { title: text, lines: [] };
        entry.changes.push(change);
      }
      continue;
    }

    if (!section || !entry) continue;
    if (tag === 'blockquote') { entry.context = entry.context ? `${entry.context} ${text}` : text; continue; }
    if (tag === 'li') {
      if (!change) { change = { title: '', lines: [] }; entry.changes.push(change); }
      change.lines.push(text);
      continue;
    }
    // Parágrafo: o primeiro vira resumo; os seguintes, contexto (ou linha de mudança se tiver seta).
    if (/⇒|→|->/.test(text)) {
      if (!change) { change = { title: '', lines: [] }; entry.changes.push(change); }
      change.lines.push(text);
    } else if (!entry.summary) entry.summary = text;
    else entry.context = entry.context ? `${entry.context} ${text}` : text;
  }

  for (const s of sections) s.entries = s.entries.filter((e) => e.summary || e.context || e.changes.some((c) => c.lines.length));
  return { title, description, date, sections: sections.filter((s) => s.entries.length) };
}
