# Gera a captura inicial das notas de atualização (26.23 do PC e 7.3g do WR), feita em 07/12/2026.
# O workflow update-data.yml substitui estes arquivos pela captura automática da página da Riot.
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def E(name, cid, summary, changes, kind=None):
    return {"name": name, "championId": cid, "summary": summary, "context": "", "changes": [{"title": t, "lines": l} for t, l in changes]}

pc_champs = [
 E("Annie","Annie","Tibbers ganha mais vida, dano de aura e dano de ataque.",[("R – Invocar: Tibbers",["Vida do Tibbers: 1.150 - 3.500 (+ 50% do PdH) ⇒ 1.275 - 4.000 (+ 50% do PdH) (+ 150% da Vida adicional)","Dano por segundo da aura: 8/12/16 (+ 4% do PdH) ⇒ 10/15/20 (+ 4% do PdH)","Dano de Ataque do Tibbers: 30/45/60 (+ 10% do PdH) ⇒ 30/50/70 (+ 10% do PdH)"])]),
 E("Azir","Azir","Mais alcance de ataque e mais dano do W.",[("Atributos base",["Alcance de Ataque: 525 ⇒ 550"]),("W – Surja!",["Multiplicador de Dano de Ataque/ao contato: 50% ⇒ 67%"])]),
 E("Bardo","Bard","Dano base e escalonamento do Q aumentados.",[("Q – Prisão Cósmica",["Dano: 80/120/160/200/240 (+ 80% do PdH) ⇒ 80/125/170/215/260 (+ 100% do PdH)"])]),
 E("Ezreal","Ezreal","Mais escalonamento no W e mais dano no R.",[("W – Fluxo Essencial",["Dano: (+ 100% do DdA adicional) (+ 90% do PdH) ⇒ (+ 115% do DdA adicional) (+ 100% do PdH)"]),("R – Barragem Incendiária",["Dano a Campeões: 350/550/750 (+ 100% do DdA adicional) (+ 110% do PdH) ⇒ 350/600/850 (+ 110% do DdA adicional) (+ 120% do PdH)"])]),
 E("Galio","Galio","Escudo do W mais forte.",[("W – Escudo de Durand",["Quantidade de Escudo: 7,5/9/10,5/12/13,5% da Vida máxima ⇒ 8/11/14/17/20% da Vida máxima"])]),
 E("Gnar","Gnar","Mais escalonamento de DdA no Q.",[("Q – Bumerangue/Pedregulho",["Dano (Mini): (+ 125% do DdA) ⇒ (+ 135% do DdA)","Dano (Mega): (+ 140% do DdA) ⇒ (+ 150% do DdA)"])]),
 E("K'Sante","KSante","W mais barato e com dano base maior; bônus de carregamento reduzido.",[("W – Criador de Caminhos",["Mana: 45/50/55/60/65 ⇒ 45","Dano base: 45/75/105/135/165 ⇒ 45/85/125/165/205","Aumento de dano da Forma Irrestrita com carregamento: 10/27,5/45/62,5/80% ⇒ 10/26,25/42,5/58,75/75%"])]),
 E("LeBlanc","Leblanc","Escalonamento de PdH do Q reduzido.",[("Q – Sigilo de Malícia",["Multiplicador de PdH (inicial e marca): 40% ⇒ 35%"])]),
 E("Master Yi","MasterYi","Enfraquecimento voltado às builds de Acerto Crítico.",[("Q – Ataque Alpha",["Dano: (+ 70% do DdA) ⇒ (+ 60% do DdA)","Dano máximo a alvo único: (+ 122,5% do DdA) ⇒ (+ 105% do DdA)"])]),
 E("Mel","Mel","Fortalecimento moderado do Q e do W.",[("Q – Barragem Radiante",["Dano do raio subsequente: 5/10/15/20/25 (+ 8% do PdH) ⇒ 6/11/16/21/26 (+ 9% do PdH)","Dano máximo: 85/120/165/220/285 (+ 65/73/81/89/97% do PdH) ⇒ 90/126/172/228/294 (+ 70/79/88/97/106% do PdH)"]),("W – Refutação",["Escudo: 50/80/110/140/170 (+ 50% do PdH) ⇒ 50/90/130/170/210 (+ 50% do PdH)","Retaliação: 35/40/45/50/55 (+ 10% do PdH) ⇒ 35/45/55/65/75 (+ 10% do PdH)"])]),
 E("Syndra","Syndra","E mais caro e com recarga maior no início do jogo.",[("E – Dispersar os Fracos",["Custo de Mana: 50 ⇒ 60","Tempo de Recarga: 15 ⇒ 17/16,5/16/15,5/15"])]),
 E("Vel'Koz","Velkoz","Correção do total de dano do R.",[("R – Raio Desintegrador de Formas de Vida",["Total de dano: 450/700/925 ⇒ 450/700/950"])]),
 E("Vi","Vi","Mais dano no E.",[("E – Força Implacável",["Dano: 10/30/50/70/90 (+ 110% do DdA) (+ 100% do PdH) ⇒ 10/35/60/85/110 (+ 110% do DdA) (+ 100% do PdH)"])]),
]
pc_aram = [E(n, c, s, [("Atributos", l)]) for n, c, s, l in [
 ("Brand","Brand","Mais dano sofrido.",["Dano sofrido: 110% ⇒ 105%"]),
 ("Ekko","Ekko","Menos Tenacidade.",["Tenacidade: 20% ⇒ 10%"]),
 ("Gwen","Gwen","Mais dano sofrido.",["Dano sofrido: 100% ⇒ 105%"]),
 ("Jax","Jax","Mais dano sofrido e menos dano causado.",["Dano sofrido: 97% ⇒ 100%","Dano causado: 105% ⇒ 100%"]),
 ("Lux","Lux","Escudo mais forte.",["Modificador de Escudo: 80% ⇒ 100%"]),
 ("Sivir","Sivir","Mais dano causado e menos dano sofrido.",["Dano causado: 93% ⇒ 95%","Dano sofrido: 105% ⇒ 100%"]),
 ("Yasuo","Yasuo","Remoção do aumento de Velocidade de Ataque.",["Aumento de Velocidade de Ataque total: 2,5% ⇒ 0%"]),
 ("Yone","Yone","Mais dano sofrido e menos dano causado.",["Dano sofrido: 97% ⇒ 100%","Dano causado: 105% ⇒ 100%"]),
 ("Zaahen","Zaahen","Mais dano sofrido.",["Dano sofrido: 100% ⇒ 105%"]),
 ("Ziggs","Ziggs","Menos dano sofrido.",["Dano sofrido: 120% ⇒ 110%"]),
]]
pc_classic = [E(n, c, f"Versão Classic ({y}) disponível nesta atualização.", []) for n, c, y in [("Talon","Talon","2011–2016"),("Udyr","Udyr","2009–2022"),("Urgot","Urgot","2010–2017"),("Xerath","Xerath","2011–2014")]]
pc_items = [
 E("Cicloespada Voltaica",None,"Dano do efeito Firmamento reduzido.",[("Único – Firmamento",["Dano adicional: [9% || 7%] ⇒ [8% || 6%] da Vida atual do alvo"])]),
]
pc = {"game":"pc","patch":"26.23","url":"https://www.leagueoflegends.com/pt-br/news/game-updates/league-of-legends-patch-26-23-notes/","fetchedAt":"2026-12-07T19:30:00Z","source":"captura inicial","title":"Notas da Atualização 26.23 do League of Legends","description":"O mapa de inverno está de volta, com várias atualizações de balanceamento e um pouquinho de Desordem Musical.","date":"2026-11-17",
 "sections":[{"kind":"champions","title":"Campeões","entries":pc_champs},{"kind":"items","title":"Itens","entries":pc_items},{"kind":"systems","title":"ARAM: Desordem","entries":pc_aram},{"kind":"systems","title":"League Classic","entries":pc_classic}]}

wr_champs = [
 E("Vayne","Vayne","Mais dano sustentado e mais dano durante o ultimate.",[("Silver Bolts",["Dano da passiva: 6%/7%/8%/9% → 5,5%/7%/8,5%/10%"]),("Final Hour",["Dano de Ataque adicional: 30/40/50 → 40/50/60"])]),
 E("Irelia","Irelia","Recupera força na rota e sustentação.",[("Atributos base",["Dano de Ataque base: 58 → 62"]),("Bladesurge",["Recarga: 9/8/7/6s → 8/7/6/5s","Cura: 9%/11%/13%/15% → 11%/13%/15%/17%"])]),
 E("Garen","Garen","Escala melhor com itens de Dano de Ataque; dano base do giro menor.",[("Judgement",["Dano por giro: 13/17/21/25 + 25%/30%/35%/40% DdA → 10/13/16/19 + 30%/36%/42%/48% DdA","Redução de Armadura: 10% → 15%"])]),
 E("Aurora","Aurora","Largura dos projéteis do Twofold Hex ajustada ao visual.",[("Twofold Hex",["Largura do projétil reduzida no lançamento inicial","Largura do projétil aumentada no retorno"])]),
 E("Smolder","Smolder","Acúmulos mais lentos e menos sobrevivência no início do jogo.",[("Achooo!",["Recarga: 12/11/10/9s → 13/12/11/10s"]),("Flap, Flap, Flap",["Recarga: 18/16/14/12s → 22/19/16/13s"])]),
 E("Sylas","Sylas","Limpa ondas e se cura melhor.",[("Chain Lash",["Dano da explosão em tropas: 30% → 35%"]),("Kingslayer",["Cura por Vida adicional: 5% → 6,5%"])]),
]
wr_items = [
 E("Immortal Shieldbow",None,"Escudo do Life Line maior.",[("Life Line",["Escudo (corpo a corpo): 350 - 650 → 380 - 700","Escudo (à distância): 300 - 550 → 320 - 550"])]),
 E("Berserker's Greaves",None,"Menos velocidade de ataque e cura por acerto.",[("Atributos",["Velocidade de Ataque: 35% → 30%","Cura por acerto (Blessed Blade): 10 → 5"])]),
 E("Gunmetal Greaves",None,"Menos velocidade de ataque e cura por acerto.",[("Atributos",["Velocidade de Ataque: 50% → 45%","Cura por acerto (Blessed Blade): 12 → 5"])]),
 E("Ardent Censer",None,"Velocidade de ataque concedida menor.",[("Censer",["Velocidade de Ataque concedida: 30% → 25%"])]),
 E("Harmonic Echo",None,"Menos Poder de Habilidade.",[("Atributos",["Poder de Habilidade: 40 → 25"])]),
 E("Guinsoo's Rageblade",None,"Menos velocidade de ataque.",[("Atributos",["Velocidade de Ataque: 30% → 25%"])]),
]
wr_runes = [E("Absolute Focus",None,"Mais difícil de ativar e menos forte para magos.",[("Absolute Focus",["Vida mínima para ativar: 65% → 70%","Dano de Ataque: 2 - 20 → 2 - 18 (por nível)","Poder de Habilidade: 4 - 40 → 3,3 - 30 (por nível)"])])]
wr_aaa = [E(n, c, s, [("AAA ARAM", l)]) for n, c, s, l in [
 ("Akali","Akali","Recargas menores e mais dano sofrido.",["Dano sofrido: 70% → 80%","Recarga das habilidades: 100% → 90%"]),
 ("Blitzcrank","Blitzcrank","Mais dano causado e menos dano sofrido.",["Dano causado: 100% → 110%","Dano sofrido: 95% → 90%"]),
 ("Mordekaiser","Mordekaiser","Mais dano sofrido.",["Dano sofrido: 90% → 100%"]),
 ("Yasuo","Yasuo","Menos dano causado.",["Dano causado: 85% → 80%"]),
 ("Miss Fortune","MissFortune","Mais dano causado e menos dano sofrido.",["Dano causado: 100% → 105%","Dano sofrido: 100% → 95%"]),
 ("Sett","Sett","Mais dano sofrido.",["Dano sofrido: 95% → 100%"]),
 ("Ezreal","Ezreal","Mais dano causado e menos dano sofrido.",["Dano causado: 100% → 105%","Dano sofrido: 100% → 95%"]),
 ("Vi","Vi","Menos dano sofrido.",["Dano sofrido: 90% → 80%"]),
 ("Sylas","Sylas","Menos dano sofrido (vale também para o ARAM).",["Dano sofrido: 90% → 80%"]),
]]
wr = {"game":"wr","patch":"7.3g","url":"https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3g","fetchedAt":"2026-12-07T19:30:00Z","source":"captura inicial","title":"Wild Rift Patch Notes 7.3g","description":"Ajustes de balanceamento em campeões, itens, runas e no AAA ARAM.","date":"2026-11-25",
 "sections":[{"kind":"champions","title":"Campeões","entries":wr_champs},{"kind":"items","title":"Itens","entries":wr_items},{"kind":"runes","title":"Runas","entries":wr_runes},{"kind":"systems","title":"AAA ARAM","entries":wr_aaa}]}

for doc in (pc, wr):
    d = os.path.join(ROOT, "public/data/patches", doc["game"]); os.makedirs(d, exist_ok=True)
    slug = doc["patch"].replace(".", "-")
    json.dump(doc, open(os.path.join(d, slug + ".json"), "w"), ensure_ascii=False, separators=(",", ":"))
    champs = sorted({e["championId"] for s in doc["sections"] if s["kind"] == "champions" for e in s["entries"] if e["championId"]})
    others = sorted({e["championId"] for s in doc["sections"] if s["kind"] != "champions" for e in s["entries"] if e["championId"]} - set(champs))
    json.dump([{"patch": doc["patch"], "title": doc["title"], "url": doc["url"], "date": doc["date"], "file": slug + ".json", "champions": champs, "others": others}], open(os.path.join(d, "index.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(doc["game"], doc["patch"], len(champs), "campeões citados")
