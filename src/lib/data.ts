// Camada de dados: lê os JSON gerados pelos scripts em public/data e monta tudo que as telas precisam.
import { useEffect, useState } from 'react';

export type Game = 'pc' | 'wr';
export type BuildStyle = 'default' | 'tank' | 'ap' | 'ad' | 'assassin';

export interface Champion { id: string; name: string; title: string; tags: string[]; nameEn?: string; blurb?: string; wrOnly?: boolean }
export interface PcBuild {
  style?: BuildStyle;
  source?: string;
  role: string;
  runes: { keystone: number; primaryTree: number; primary: number[]; secondaryTree: number; secondary: number[] };
  spells: string[]; skills: string[]; levelSkills?: string[]; boots: string | null; items: string[]; strong: string[]; weak: string[];
}
export interface WrBuild { role: string; runes: string[]; runesFallbackFrom: string | null; spells: string[]; boots: string; items: string[]; strong: string[]; weak: string[]; skills?: string[]; levelSkills?: string[]; skillSource?: 'pc' }
export type Build = PcBuild | WrBuild;
export interface Item { name: string; nameEn: string; gold: number; text: string; tags: string[] }
export interface WrItem { cat: string; pcId: string | null; name: string; iconId?: string; iconVersion?: string }
export interface Rune { id: number; name: string; nameEn: string; icon: string; tree: number; treeName: string; treeIcon: string; row: number; short: string }
export interface Spell { name: string; nameEn: string; text: string }
export interface PatchRow { patch: string; title: string; url: string; date: string | null; file: string; champions: string[]; others?: string[] }
export interface PatchEntry { name: string; championId: string | null; summary: string; context: string; changes: { title: string; lines: string[] }[] }
export interface PatchDoc { game: Game; patch: string; title: string; description?: string; url: string; date: string | null; fetchedAt: string; source: string; sections: { kind: string; title: string; entries: PatchEntry[] }[] }

export interface GameData {
  game: Game;
  version: string;          // versão do Data Dragon (imagens)
  buildPatch: string;       // patch em que as builds foram revisadas
  champions: Champion[];
  byId: Map<string, Champion>;
  builds: Record<string, Build[]>;
  items: Record<string, Item>;
  wrItems: Record<string, WrItem>;
  runes: Map<number, Rune>;
  runeByNameEn: Map<string, Rune>;
  spells: Record<string, Spell>;
  patches: PatchRow[];
}

export const CDN = 'https://ddragon.leagueoflegends.com';
export const ROLE_LABEL: Record<Game, Record<string, string>> = {
  pc: { top: 'Topo', jungle: 'Selva', mid: 'Meio', adc: 'Atirador', support: 'Suporte' },
  wr: { baron: 'Baron', jungle: 'Selva', mid: 'Meio', dragon: 'Dragão', support: 'Suporte' },
};
export const GAME_LABEL: Record<Game, string> = { pc: 'LoL PC', wr: 'Wild Rift' };
export const TAG_LABEL: Record<string, string> = { Fighter: 'Lutador', Tank: 'Tanque', Mage: 'Mago', Assassin: 'Assassino', Marksman: 'Atirador', Support: 'Suporte' };
export const BUILD_STYLE_LABEL: Record<BuildStyle, string> = { default: 'Padrão', tank: 'Tanque', ap: 'AP', ad: 'AD', assassin: 'Assassino' };
// Feitiços do Wild Rift usam os ícones equivalentes do PC.
export const SPELL_KEY: Record<string, string> = { Flash: 'SummonerFlash', Ignite: 'SummonerDot', Smite: 'SummonerSmite', Heal: 'SummonerHeal', Barrier: 'SummonerBarrier', Exhaust: 'SummonerExhaust', Ghost: 'SummonerHaste', Cleanse: 'SummonerBoost', Teleport: 'SummonerTeleport' };

const cache = new Map<string, Promise<unknown>>();
export function getJson<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(path, fetch(`${import.meta.env.BASE_URL}data/${path}`).then((r) => {
      if (!r.ok) throw new Error(`Não consegui carregar ${path} (${r.status})`);
      return r.json();
    }));
  }
  return cache.get(path) as Promise<T>;
}

export async function loadGame(game: Game): Promise<GameData> {
  const [meta, pcChamps, items, runeList, spells, patches] = await Promise.all([
    getJson<{ version: string }>('pc/meta.json'),
    getJson<Champion[]>('pc/champions.json'),
    getJson<Record<string, Item>>('pc/items.json'),
    getJson<Rune[]>('pc/runes.json'),
    getJson<Record<string, Spell>>('pc/spells.json'),
    getJson<PatchRow[]>(`patches/${game}/index.json`).catch(() => [] as PatchRow[]),
  ]);
  const champions = game === 'pc' ? pcChamps : await getJson<Champion[]>('wr/champions.json');
  const b = await getJson<{ patch: string; builds: Record<string, Build[]> }>(`${game}/builds.json`);
  const wrItems = game === 'wr' ? await getJson<Record<string, WrItem>>('wr/items.json') : {};
  const sorted = [...champions].sort((a, c) => a.name.localeCompare(c.name, 'pt-BR'));
  return {
    game, version: meta.version, buildPatch: b.patch, champions: sorted,
    byId: new Map(sorted.map((c) => [c.id, c])),
    builds: b.builds, items, wrItems,
    runes: new Map(runeList.map((r) => [r.id, r])),
    runeByNameEn: new Map(runeList.map((r) => [r.nameEn, r])),
    spells, patches,
  };
}

export const champImg = (d: GameData, id: string) => `${CDN}/cdn/${d.version}/img/champion/${id}.png`;
export const loadingImg = (id: string) => `${CDN}/cdn/img/champion/loading/${id}_0.jpg`;
export const splashImg = (id: string) => `${CDN}/cdn/img/champion/splash/${id}_0.jpg`;
export const itemImg = (d: GameData, id: string, version = d.version) => `${CDN}/cdn/${version}/img/item/${id}.png`;
export const runeImg = (icon: string) => `${CDN}/cdn/img/${icon}`;
export const spellImg = (d: GameData, key: string) => `${CDN}/cdn/${d.version}/img/spell/${key}.png`;

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): { data?: T; error?: string } {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  useEffect(() => {
    let alive = true;
    setState({});
    fn().then((data) => alive && setState({ data }), (e: Error) => alive && setState({ error: e.message }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export const fmtDate = (s: string | null) => {
  if (!s) return '';
  const d = new Date(s.length === 10 ? `${s}T12:00:00` : s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
};
