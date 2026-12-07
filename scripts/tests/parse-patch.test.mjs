// Teste do parser com HTML no formato das notas da Riot (seção > campeão > habilidade > lista de mudanças).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePatchHtml } from '../lib/parse-patch.mjs';

const champions = [{ id: 'Annie', name: 'Annie' }, { id: 'Velkoz', name: "Vel'Koz", nameEn: "Vel'Koz" }, { id: 'Bard', name: 'Bardo', nameEn: 'Bard' }];

test('formato do LoL PC (classes change-title / ability-title)', () => {
  const html = `<html><head><meta property="og:title" content="Notas da Atualização 26.23"><meta property="article:published_time" content="2026-11-17T18:00:00Z"></head><body>
  <div id="patch-notes-container">
    <header><h2 id="patch-champions">Campeões</h2></header>
    <div class="patch-change-block"><div>
      <h3 class="change-title"><a>Annie</a></h3>
      <p class="summary">Tibbers ganha mais vida.</p>
      <blockquote class="context"><p>Queremos o urso mais forte.</p></blockquote>
      <h4 class="change-detail-title ability-title">R - Invocar: Tibbers</h4>
      <ul><li><strong>Vida:</strong> 1.150 ⇒ 1.275</li><li><strong>Aura:</strong> 8 ⇒ 10</li></ul>
    </div></div>
    <div class="patch-change-block"><div>
      <h3 class="change-title">Vel'Koz</h3>
      <h4>R - Raio</h4><ul><li>Dano total: 925 ⇒ 950</li></ul>
    </div></div>
    <header><h2>Itens</h2></header>
    <h3>Cicloespada Voltaica</h3><ul><li>Dano: 9% ⇒ 8%</li></ul>
    <header><h2>Correções de bugs</h2></header>
    <ul><li>Corrigido um bug qualquer.</li></ul>
  </div></body></html>`;
  const r = parsePatchHtml(html, { champions });
  assert.equal(r.title, 'Notas da Atualização 26.23');
  assert.equal(r.date, '2026-11-17T18:00:00Z');
  assert.deepEqual(r.sections.map((s) => s.kind), ['champions', 'items']);
  const [annie, velkoz] = r.sections[0].entries;
  assert.equal(annie.championId, 'Annie');
  assert.equal(annie.summary, 'Tibbers ganha mais vida.');
  assert.equal(annie.context, 'Queremos o urso mais forte.');
  assert.deepEqual(annie.changes[0], { title: 'R - Invocar: Tibbers', lines: ['Vida: 1.150 ⇒ 1.275', 'Aura: 8 ⇒ 10'] });
  assert.equal(velkoz.championId, 'Velkoz');
  assert.equal(r.sections[1].entries[0].name, 'Cicloespada Voltaica');
  assert.equal(r.sections[1].entries[0].championId, null);
});

test('formato do Wild Rift (nomes em caixa alta, sem título de seção)', () => {
  const html = `<html><body><article>
    <h1>Wild Rift Patch Notes 7.3g</h1>
    <h3>BARD</h3><p>Bard's chimes need help.</p>
    <h4>Cosmic Binding</h4><ul><li>Damage: 80 → 100</li></ul>
    <h3>ANNIE</h3><ul><li>Base AD: 50 → 52</li></ul>
  </article></body></html>`;
  const r = parsePatchHtml(html, { champions });
  const e = r.sections[0].entries;
  assert.deepEqual(e.map((x) => x.championId), ['Bard', 'Annie']);
  assert.equal(e[0].changes[0].title, 'Cosmic Binding');
  assert.deepEqual(e[1].changes[0].lines, ['Base AD: 50 → 52']);
});
