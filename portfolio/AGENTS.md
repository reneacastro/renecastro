# Guia do projeto — portfólio do Renê Castro (renecastro.com.br)

Site de portfólio do Renê. Vite sem framework, GSAP, Anton + Caveat + Manrope pelo Fontsource.
Base: o template Kairo, já personalizado (marca, conteúdo, tema claro). **A página se monta na frente de
quem visita:** um enxame de cursores, como colegas num editor multiplayer, desenha cada bloco (caixa azul
com a medida → esboço cinza → conteúdo), copia itens de lista, arrasta peças até encaixar e testa os
componentes. O conteúdo é HTML de verdade desde o início; o enxame só lê os atributos.

## Rodar

    npm ci && npm run dev     # http://localhost:5300
    npm run build             # tem de passar sem erro

`?pronto` abre a página já montada. `?reel` esconde a barra de rolagem para gravar a tela.
`SEM_AGENTES = true` no `<head>` do `index.html` desliga o enxame (abre montado, sem a barra do pé).

## Publicar

O site é a **raiz** do renecastro.com.br, e o repo é o próprio GitHub Pages
(`reneacastro/renecastro` · branch `main` · path `/`). O build sai de `portfolio/` e vai para a raiz
do repo, ao lado de `japao/`, `mostar/`, `rotinas/`, `trem/`, `reveillon/`, `reveillon26-27/` e `shared/`.

    sh portfolio/publica.sh     # build + troca só os caminhos que o dist produz na raiz
    git add -A && git commit    # como Renê Castro <rene.affonso@gmail.com>
    GH_TOKEN="$(gh auth token --hostname github.com --user reneacastro)" git push origin main

O push usa um token com escopo de um comando só: a conta `gh` ativa nesta máquina é a `primetour`,
que leva 403, e trocar a conta global atrapalha as outras sessões. Antes de empurrar, `git fetch` —
`rotinas/` recebe commits automáticos e o clone local atrasa rápido.

O Pages leva ~1 min para publicar (`gh api repos/reneacastro/renecastro/pages/builds/latest`).
**O painel do app oculto congela o rAF**, então conferir a montagem ali não vale: use Chrome headless
por CDP (foi assim que o hero foi medido).

A prévia do link (WhatsApp, LinkedIn) é `public/og.jpg`, 1200×630, gerada por `sh fonte/og.sh` a
partir de `fonte/og.html` — mesma marca do hero, mas sem a foto por cima do nome, para ler em
miniatura. JPG de propósito: alguns previews ainda tropeçam em WebP. Se o hero mudar de texto, regerar.

## O que é do Renê (não é mais a demo)

- **Posicionamento:** sistemas sob medida que tocam a operação inteira, em quatro frentes —
  **comercial, marketing, dados e conteúdo**. É esse o eixo do site: as abas dos cards, as tags do Sobre
  e os números do hero falam de frentes, não de "agentes de IA". **Inbound e social são marketing**, não
  frentes novas: entram como cards 07 e 08 com `data-tipo="marketing"`, e as abas seguem cinco.
- **Editorial é outra natureza.** Matéria, livro e revista são obra publicada — têm veículo, ano e link
  para ler, não tela de produto. Por isso moram na seção `publicado`, em lista, e não na grade de
  Soluções. Decisão do Renê em 04/12/2026.
- **Nunca citar cliente.** As seis soluções são recortes genéricos de sistemas reais; sem nome de
  empresa, sem logo, sem dado de cliente. Se for acrescentar uma solução, siga o mesmo tom.
- **Nada inventado.** Número, nota, prazo, cliente ou cargo que o Renê não informou fica com marcador
  `[entre colchetes]` ou `—`, e entra na lista de pendências do fim da conversa.

### De onde vem o lastro dos cards

O sistema que os oito cards recortam fica em `~/Downloads/GESTOR DE TAREFAS PRIMETOUR` (27 GB; `V11/` é a
versão viva). **Antes de varrer o diretório, leia `V11/FACT_SHEET.md`** — visão executiva, módulos por menu
e valoração por módulo. Há arquivos de segredo no diretório raiz: não abrir.

Medido no código em 04/12/2026: 373 mil linhas de JS · 124 páginas · 173 serviços · 45 componentes ·
209 coleções com regra própria · ~100 Cloud Functions (49 `onCall`, 8 `onRequest`, 27 agendadas). Os
números do hero (**124 módulos**, **100 rotinas**) saem daí.

Em 10/12/2026 dois cards foram trocados porque não tinham lastro: "Agente de atendimento" (não existe
agente comercial de atendimento — existe um agente público de IA, outra coisa) e a caixa de entrada social
de "Operação de redes" (inventada; o trabalho de social real está no calendário de conteúdo e nas artes).
No lugar entraram os dois itens mais fortes do sistema, que estavam de fora:

- **02 Codificador de cotações** — lê tela de terminal GDS, print, confirmação de site e tabela de
  consolidadora. A medição do próprio painel deu **17% no leitor local contra 91% na leitura por IA**, e a
  conferência não depende de ninguém clicar: a tela escreve o mesmo dinheiro três vezes e as contas fecham
  ou não. Fonte: `V11/js/pages/codificadorDashboard.js` e `js/services/pnrParser.js`.
- **08 Conector de IA (MCP)** — o sistema publica ~53 ferramentas para um cliente de IA, cada uma no limite
  da permissão de quem chama, com token de escopo e prazo e tudo registrado. Fonte:
  `V11/functions/lib/mcpGatewayCore.js`.

## Tema: claro, e as duas funções da marca

Os tokens estão em `src/styles/tokens.css`; nenhuma cor solta no CSS das seções.

| token | valor | função |
|---|---|---|
| `--pagina` | `#f7f5f2` | o creme da marca |
| `--texto` / `--texto-2` / `--texto-3` | `#161a17` / `#4f554d` / `#696f66` | 16:1 · 7:1 · 4,7:1 |
| `--marca` | `#36684c` | **superfície**: botão, card, anel cheio, play (branco por cima: 6,5:1) |
| `--marca-forte` | `#2f5e45` | **marca sobre o creme**: números, palavras em destaque, ícones, pontos (7,2:1) |
| `--apricot` | `#eba36d` | só em área grande |
| `--titulo-topo` → `--titulo-pe` | `#c07a3c` → `#ecd3b4` | o PORTFÓLIO, que clareia e some no creme |
| `--card-topo` → `--card-pe` | `#36684c` → `#21432f` | o card do Sobre |

**A regra que não se quebra:** o apricot dá **1,9:1 sobre o creme** — não serve de texto, ícone nem fio.
Ele só aparece em área grande (o PORTFÓLIO do hero) ou como letra sobre o verde (a frase do card, o
"AO VIVO." do replay). Para qualquer marca sobre o creme, use `--marca-forte`.

A **única peça escura** da página é o card inclinado do replay, no contato. Ele fixa a própria cor de
texto (`color: var(--pagina)`), senão herdaria o quase-preto do tema.

## Arquitetura

- **Uma seção por arquivo.** O `index.html` só tem `<!-- @secao nome -->`; o plugin `secoes` do
  `vite.config.js` troca cada marca pelo conteúdo de `src/sections/<nome>.html`, no dev e no build.
  Seções: `icones` (sprite: `#marca`, logos `i-*` da Simple Icons CC0, ícones `u-*`), `nav`, `hero`,
  `projetos` (cards + faixa de ferramentas + bastidor), `publicado`, `sobre`, `trajetoria`, `contato`,
  `barra`. Na página: 01 Soluções · Bastidor · 02 Publicado · 03 Sobre · 04 Trajetória · 05 Contato.
  O CSS de cada uma é importado em `src/main.js`.
- **Duas escalas** (`tokens.css`): `--u` é o hero, 1 px num quadro de 1440×900 que cabe na primeira
  tela; `--su` é o resto, 1 px a partir de 1280 (no celular, 390). Tamanhos saem dos tokens
  (`--s-h2`, `--s-corpo`…), nunca de px soltos.
- **O enxame** (`src/motion/`), guiado só por atributos no HTML:
  `data-camada` (`quadro` · `titulo` · `texto` · `bloco` · `foto`), `data-montagem`, `data-parte`
  (divide o hero no celular), `data-reforco="N"` (agentes novos quando a seção começa),
  `data-duplica` (o primeiro item nasce do zero, os outros saem de cópias arrastadas),
  `data-ajusta="dx,dy"` (nasce deslocado, um agente arrasta até encaixar),
  `data-teste` (o agente testa o componente depois de montado), `data-fecho` / `data-alvo`.
  Módulos: `enxame.js` (fila, vida dos agentes, abertura, duplicar, ajustar, testes, Tour),
  `agentes.js` (cursores e cores), `caixas.js`, `digita.js`, `barra.js`, `interface.js`, `nav.js`.
- **Quantos cursores:** **6 no desktop, 4 no celular, sem reforço** — fica 6 do começo ao fim. Foi escolha
  do Renê: mais que isso polui. Está em `enxame.js` (`celular.matches ? 4 : 6`, duas ocorrências); nenhuma
  seção tem `data-reforco`. Medido com Chrome headless: o hero monta em **10,6 s** com 6 cursores contra
  9,1 s com 10 — a diferença é pequena porque o grosso do tempo é a abertura esperando fontes e foto.
  (O painel do app **oculto congela o rAF**: tempo medido ali não vale nada, use o script headless.)
- **Cores dos cursores** (`agentes.js`): saturadas de tom médio. Pastel some no creme.

### Ritmo da montagem (10/12/2026)

**A medida certa não é "quando a seção fica pronta", é "quanto da montagem acontece na frente de quem
visita".** Em 10/12/2026 o Renê pediu mais agilidade; a primeira tentativa adiantou as seções para
antes de elas aparecerem e ele respondeu: *"agora o efeito praticamente só aparece no header. Perdeu o
sentido"*. Montar antes da hora não é ganho, é o efeito deixando de existir. O alvo é **a pessoa chegar
na seção e vê-la nascer em 2–3 s**. Hoje: 79–100% de cada seção monta com ela à vista, em 0,4–3,5 s
(desktop) e até 4 s (celular). Antes do trabalho eram os mesmos 100%, mas em 8–14 s.

- `RITMO = 1.6` no `enxame.js` é o ritmo de fábrica; o botão da barra (1×, 2×, 4×) multiplica em cima
  dele. **`aplicaVel()` tem de ser chamado no `inicio()`** — antes só rodava quando alguém rolava ou
  clicava, então o ritmo nunca valia no hero, que é justamente onde ninguém rola.
- **Tarefa interrompida volta para a fila** (`devolve`). O agente que perdia o movimento no meio do
  caminho largava a camada, que só entrava quando o teto da seção estourava. Era a causa das paradas
  de três, quatro segundos com tudo quase pronto.
- **O ritmo acompanha o peso da seção** (`carga`): com o número de cursores fixo por escolha do Renê,
  quem se ajusta é a velocidade — quanto mais camadas por agente faltam, mais rápido o enxame trabalha.
  Sem isso o Sobre (54 camadas) levava o dobro do Publicado (29) e virava espera.
- **A seção começa quando desponta na tela** (`rootMargin: '0px 0px -22% 0px'`; era `-38%`). Não
  adiantar mais que isso: foi o erro que matou o efeito.
- **Quem está na tela tem prioridade** (`pega`), senão os agentes vão adiantar a seção de baixo e
  deixam pela metade a que a pessoa está olhando.
- **Rolar acelera** a seção em montagem (1,5×, e 3,4× durante a abertura), e o ritmo volta ao normal
  850 ms depois de a rolagem parar — quem rola quer chegar, quem para quer ver. Não aumentar: acima
  disso a montagem queima enquanto a pessoa desce.
- **Teto de 15 s por seção**: o que faltar entra de uma vez. É rede de segurança, não deve disparar.
- Tempos mortos menores: o vão entre medir a caixa e escrever caiu de 0,3–0,9 s para 0,09–0,26 s; o
  quadro do hero prendia o agente 1 s parado e a foto quase 2 s; a digitação subiu de 22 para 34
  caracteres por segundo no mínimo.
- A abertura não espera mais `document.fonts.ready` (que aguarda os sete alfabetos de Anton, Caveat e
  Manrope), só as quatro fontes que o hero usa.

**Como medir de novo:** o painel do app oculto congela o rAF, então só vale por CDP. Os scripts estão
no scratchpad da sessão: `efeito.mjs` é o que importa (desce o site rolando como gente e diz, por
seção, quanto faltava montar quando a pessoa chegou e em quanto tempo terminou); `secoes.mjs`
cronometra seção a seção e `diag.mjs` mostra o que falta segundo a segundo. Contar camadas por seção exige filtrar `closest('[data-montagem]') === g`: as montagens se
aninham (a faixa de ferramentas mora dentro da seção dos projetos) e contar descendentes mistura as
duas. Medir uma seção mais alta que a tela sem rolar também engana: o que está abaixo da dobra não
monta de propósito.

## Hero: o nome é o título

O gigante atrás da foto é **RENÊ CASTRO**, não "PORTFÓLIO", e por isso o nome **saiu da nav** (ela tem só o
símbolo, os links e o CTA). Duas regras que vieram de erro cometido:

1. **Duas linhas, à esquerda, não uma linha centrada.** Em uma linha centrada a foto cai bem em cima do C e
   o nome vira "RENÊ ASTRO". Com duas linhas num bloco de 530 unidades, a foto encosta na última letra em
   vez de comer o meio. A quebra acontece sozinha no espaço porque as letras do enxame são `inline`.
2. **O pé do degradê não pode sumir.** Com duas linhas o fim do degradê cai na segunda — o antigo `#ecd3b4`
   dava 1,3:1 sobre o creme e apagava "CASTRO". O pé de hoje (`--titulo-pe`) dá 2,1:1.

A coluna da esquerda perdeu o nome e a saudação manuscrita: ancora pelo pé (`bottom`) e tem só cargo,
parágrafo, botão e local. O `h1` é um `.sr-only` no topo do hero, porque o título gigante é animado letra
a letra e fica `aria-hidden`.

## Imagens

`public/img/`, todas WebP:

- `sol-propostas` · `sol-codificador` · `sol-campanhas` · `sol-disparos` · `sol-painel` · `sol-base` ·
  `sol-inbound` · `sol-conector` (1280×800) — as telas dos oito cards. A grade fica 3+3+2; é o que o
  conteúdo real sustenta, e um nono card seria invenção.
- `wire-propostas` — o rascunho do comparador, no mesmo enquadramento de `sol-propostas`.
- `retrato` (900×1141) — foto do Renê, recortada com o Vision do macOS. O violoncelo que aparecia na
  origem foi dissolvido, não cortado (veja `fonte/LEIA.md`). **O rosto tem 178 px na origem**, então sobe
  ~2× e fica mole numa tela retina; trocar assim que houver uma foto de câmera.

As telas são **conceito**, geradas em `fonte/telas/` e não prints de sistema real; veja `fonte/LEIA.md`
para regerar ou trocar por prints de verdade (modo escuro, 16:10 — tela branca estoura quando alguém
grava o site com o celular). O símbolo (triângulo com ondas) sai de `fonte/gerar-simbolo.py`.

## Regras que não quebram

1. **Nada rola para o lado no celular**, em nenhuma altura nem durante a montagem. `main { overflow-x: clip }`
   segura os deslocamentos; trilho lateral de propósito fica em `overflow-x: auto` dentro do contêiner.
2. **Toda peça nova ganha `data-camada`** do tipo certo; lista repetida ganha `data-duplica`. Sem isso o
   bloco aparece antes da montagem.
3. Elemento com `data-ajusta` não pode ser `inline`. Texto dentro de link/botão `flex` com `gap` vai
   dentro de um `<span>`, senão cada letra digitada vira um item.
4. O filtro das abas **tira o card da grade** (`display: none`, igual à busca). Com seis cards em duas
   linhas, apagar sem tirar deixava cinco fantasmas e o resultado abaixo da dobra.
5. `prefers-reduced-motion`: a página abre montada, sem agentes e sem barra.

## Como conferir (antes de dizer que está pronto)

1. `npm run dev`, olhar a 1456×840 e a 390×844.
2. Com `?pronto`: as cinco seções, nada cortado, nada fora de contraste.
3. Sem `?pronto`: a abertura com o símbolo, o hero montado em ~7 s, a foto e os títulos encaixando.
4. **Tour** na barra até o fim: termina em "Montada por N agentes em N s".
5. Filtro (as cinco abas), busca com termo que não existe (estado vazio), faixa de ferramentas,
   comparador, sanfona, formulário, play do replay.
6. Celular: `document.documentElement.scrollWidth === clientWidth` em qualquer altura.
7. Console sem erros e `npm run build` passando.

## Pendências do Renê

Estão marcadas no HTML com `PENDENTE:` ou `[entre colchetes]`:

- uma **foto do hero em resolução maior** (as duas de hoje têm o rosto em menos de 220 px);
- **um vídeo** para dar movimento ao site — ele existe, mas está no Mac Mini, não nesta máquina;
- **o que está em `[colchetes]` no ar** — desde 10/12/2026 isto é público, não mais rascunho:
  `publicado` inteira (24 marcadores), a coluna da esquerda da `trajetoria` (18) e a formação do
  `sobre` (4). Ou preencher, ou tirar as partes do ar; é escolha do Renê. O que falta:
  - **editorial**: livros (título, editora, ano, se é autor/co-autor/organizador), revistas (nome,
    papel, período) e matérias (título, veículo, ano, link), mais a frase de abertura da seção.
    Com link, o item vira `<a class="pub sel" href>` com seta; sem link, segue `<p class="pub">`;
  - **trajetória**: período, cargo, onde e uma frase por etapa;
  - **formação**: curso, instituição, anos e a linha de foco;

- **links de WhatsApp, agenda e LinkedIn** — os três estavam apontando para a home do serviço
  (`wa.me/`, `cal.com/`, `linkedin.com/`), que é link morto, e o LinkedIn ainda mostrava
  "[seu perfil]" na página. Saíram do ar em 10/12/2026 e o HTML ficou comentado em
  `src/sections/contato.html` (canais e rodapé): é só repor o `href` e descomentar.
  No ar hoje só `contato@renecastro.com.br` (confirmar) e `github.com/reneacastro`;
- confirmar e completar a lista de ferramentas (hoje sai do que está nos repositórios dele);
- prints de verdade no lugar das telas-conceito, quando houver.
