# Rift Builds

**Site publicado:** [Acessar League of Saúde Mental](https://marcos-scox.github.io/league-of-saude-mental/)

**Desenvolvido por:** [Marcos Vinicius Souza Pereira](https://github.com/marcos-scox) · [Repositório no GitHub](https://github.com/marcos-scox/league-of-saude-mental)

Site com **todos os campeões de League of Legends (PC) e de Wild Rift**, cada um com:

- **build por rota**: itens na ordem de compra, botas, runas, feitiços, prioridade de maximização e evolução de habilidades por nível;
- **matchups**: contra quem o campeão é forte e contra quem é fraco, com link para a build do adversário;
- **mudanças recentes da Riot**: o que mudou no campeão nas últimas notas de atualização.

Também tem uma página com as **notas de atualização capturadas da Riot** (LoL PC e Wild Rift), atualizada sozinha pelo GitHub Actions.

Os dados incluídos: **173 campeões no PC (patch 26.23, Data Dragon 16.23.1)** e **144 no Wild Rift (patch 7.3g)**, com 220 builds no PC e 178 no WR.

## Como rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/ (valida as builds antes)
npm test           # testa leitor de notas e regras de dados
```

Precisa de Node 20 ou mais novo.

## Publicar no GitHub Pages

1. Suba a pasta para um repositório no GitHub (branch `main`).
2. Em **Settings → Pages → Build and deployment**, escolha **Source: GitHub Actions**.
3. Pronto: cada push em `main` publica o site (`.github/workflows/deploy.yml`).

O site usa rotas com `#` (ex.: `#/pc/campeao/Ahri`), então funciona em `usuario.github.io/repositorio/` sem configurar nada. Também roda em Vercel, Netlify ou qualquer hospedagem estática: é só publicar a pasta `dist/`.

## Como os dados se atualizam

O workflow `.github/workflows/update-data.yml` roda a cada 6 horas (e pode ser disparado à mão em **Actions → Atualizar dados da Riot → Run workflow**):

| Passo | Script | O que faz |
|---|---|---|
| 1 | `scripts/ddragon.mjs` | Baixa do Data Dragon da Riot a lista de campeões, itens, runas e feitiços (pt-BR e inglês) da versão mais recente. Campeão novo aparece sozinho na lista. |
| 2 | `scripts/patch-notes.mjs` | Lê a página de notas de atualização da Riot (LoL PC e Wild Rift), encontra as notas mais recentes e grava as mudanças de campeões, itens e runas. Guarda as 12 últimas de cada jogo. |
| 3 | `scripts/build-data.mjs` | Valida todas as builds contra o patch atual e gera os JSON que o site lê. |

Se algo mudou, o workflow faz commit em `public/data/` e o deploy publica o site de novo.

**Se uma build ficar velha** (item removido, runa renomeada, campeão que não existe), o passo 3 falha, o workflow fica vermelho e o GitHub te avisa por e-mail. A mensagem diz o arquivo e a linha que precisam de ajuste. Os outros dados (patch notes, campeões) são salvos mesmo assim.

## Editar ou adicionar builds

As builds ficam em texto simples, uma linha por campeão e rota:

- `data/builds/pc-1.txt` e `pc-2.txt` (LoL PC)
- `data/builds/wr.txt` (Wild Rift)

Formato do PC:

```
Campeão | rota | runa principal, 3 runas da árvore, 2 secundárias | feitiços | ordem de maximizar | botas | itens | forte contra | fraco contra
Ahri | mid | Electrocute, Taste of Blood, Grisly Mementos, Ultimate Hunter, Manaflow Band, Transcendence | Flash, Ignite | Q>W>E | Sorcerer's Shoes | Malignance, Stormsurge, Rabadon's Deathcap, Zhonya's Hourglass, Void Staff | Katarina, Lux, Veigar | Fizz, Kassadin, Galio
```

Formato do Wild Rift (a última coluna indica uma rota de referência quando a fonte não publica runas específicas para aquela rota; use `-` nos demais casos):

```
Campeão | rota | runa principal, runas adicionais | feitiços | botas | itens | forte contra | fraco contra | rota de referência
```

- Rotas do PC: `top`, `jungle`, `mid`, `adc`, `support`. Do WR: `baron`, `jungle`, `mid`, `dragon`, `support`.
- Campeões pelo id do Data Dragon (`MonkeyKing` = Wukong, `KSante`, `Chogath`, `Velkoz`, `Leblanc`, `Nunu`...).
- Itens e runas em inglês, como aparecem na fonte; o site usa a tradução do catálogo do PC quando existe.
- `-` em "ordem de maximizar" ou "botas" quando não se aplica (Aphelios, Cassiopeia).
- Os catálogos de itens e runas do WR ficam em `data/wr/items.txt` e `data/wr/runes.txt`; o roster fica em `data/wr/roster.txt`. Quando sair campeão novo no WR, adicione o nome no roster e as builds no `wr.txt`.
- Atualize `data/patch.json` com o patch em que você revisou as builds.

Depois de editar, rode `npm run data`: ele aponta qualquer nome errado.

## Estrutura

```
rift-builds/
├── data/                     # fonte editável
│   ├── builds/               # builds do PC (pc-*.txt) e do WR (wr.txt)
│   ├── wr/                   # roster e catálogo de itens do Wild Rift
│   └── patch.json            # patch em que as builds foram revisadas
├── public/data/              # JSON gerado pelos scripts (o site lê daqui)
│   ├── pc/                   # campeões, itens, runas, feitiços, builds
│   ├── wr/                   # campeões, itens, builds
│   └── patches/{pc,wr}/      # notas de atualização capturadas + index.json
├── scripts/
│   ├── ddragon.mjs           # dados oficiais da Riot (Data Dragon)
│   ├── patch-notes.mjs       # captura das notas de atualização
│   ├── build-data.mjs        # valida e compila as builds
│   ├── lib/parse-patch.mjs   # leitor do HTML das notas
│   ├── tests/                # testes do leitor
│   └── seed/                 # captura inicial (26.23 e 7.3g)
├── src/                      # site (React + TypeScript + Vite)
│   ├── pages/                # Home, Champions, Champion, Patches
│   ├── components/ui.tsx
│   └── lib/                  # dados e rotas
└── .github/workflows/        # atualização automática e deploy
```

## Limites que vale saber

- **Builds são curadoria, não estatística ao vivo.** A Riot não publica builds nem counters; sites como u.gg, op.gg e lolalytics calculam isso com partidas e proíbem raspagem nos termos de uso. As builds daqui foram montadas para o patch 26.23 (PC) e 7.3g (WR) e validadas contra os itens e runas que existem nesses patches. Para builds calculadas com partidas reais, o caminho oficial é a API da Riot (match-v5) com chave de produção, só para o PC.
- **Evolução de habilidades:** no PC, a sequência por nível é gerada da prioridade de maximização da build. No Wild Rift, a prioridade da rota equivalente no PC é usada como referência e a interface informa essa adaptação. Kits especiais e campeões sem prioridade compatível ficam sem sequência inferida.
- **Counters e combos:** esta atualização mantém as três recomendações de matchup já cadastradas por build. Combos específicos por campeão e a expansão para cinco counters ainda não foram incluídos.
- **Leitor das notas de atualização:** foi escrito para a estrutura das páginas da Riot e testado com HTML de exemplo nesse formato (`npm test`). O ambiente onde o projeto foi montado não alcançava o site da Riot, então a primeira execução real é a do GitHub Actions. Se a Riot mudar a página e nada for reconhecido, o script avisa no log e mantém os dados anteriores. As notas 26.23 e 7.3g que vêm no projeto são uma captura inicial feita em 07/12/2026.
- **Wild Rift:** não há API pública. Roster e catálogos são mantidos em `data/wr/`; as runas por rota foram conferidas no [WR-META](https://wr-meta.com/) para o patch 7.3g. Quando a fonte não apresenta uma página para a rota, a interface identifica a rota usada apenas como referência. A Norra, exclusiva do WR, aparece com as iniciais. Para seis itens e quatro runas removidos do catálogo PC, o site usa os assets oficiais históricos do Data Dragon; conteúdos exclusivos sem ícone Riot equivalente continuam identificados por iniciais.
- **Imagens** vêm direto do CDN da Riot (Data Dragon), sem copiar arquivos para o repositório.
- Site de fã: o rodapé traz o aviso exigido pela política da Riot para projetos da comunidade.
