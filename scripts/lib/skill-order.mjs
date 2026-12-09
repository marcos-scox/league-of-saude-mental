const CONFIG = {
  pc: { maxLevel: 18, basicMaxRank: 5, ultimateLevels: [6, 11, 16] },
  wr: { maxLevel: 15, basicMaxRank: 4, ultimateLevels: [5, 9, 13] },
};

// Estes campeões já têm a habilidade R disponível desde o nível 1 e não gastam
// pontos nela. Sem uma sequência explícita para cada campeão, é mais seguro não
// fabricar uma tabela por nível a partir do padrão de ultimates convencionais.
const AUTO_ULTIMATE = new Set(['Elise', 'Jayce', 'Nidalee']);

/**
 * Expande a prioridade de maximização Q/W/E em uma ordem de investimento por nível.
 * Retorna null para campeões cujo kit/curadoria não pode ser representado pelo
 * padrão de quatro habilidades, em vez de inventar uma sequência.
 */
export function buildLevelOrder(priority, game, championId) {
  const config = CONFIG[game];
  if (!config || !Array.isArray(priority) || priority.length !== 3) return null;
  if (new Set(priority).size !== 3 || priority.some((skill) => !['Q', 'W', 'E'].includes(skill))) return null;
  if (AUTO_ULTIMATE.has(championId)) return null;

  const ranks = { Q: 0, W: 0, E: 0, R: 0 };
  const result = [];
  for (let level = 1; level <= config.maxLevel; level += 1) {
    if (config.ultimateLevels.includes(level)) {
      result.push('R');
      ranks.R += 1;
      continue;
    }
    const next = level <= 3 && level !== config.ultimateLevels[0]
      ? priority[level - 1]
      : priority.find((skill) => ranks[skill] < config.basicMaxRank);
    if (!next) return null;
    result.push(next);
    ranks[next] += 1;
  }
  return result;
}
