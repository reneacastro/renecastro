# fonte/ — o que não entra no site

O Vite não olha esta pasta. É o material de origem das imagens e do símbolo.

## telas/
As telas das soluções nos cards (e o rascunho do comparador) são **telas-conceito**, não prints de
sistema real: feitas em HTML aqui, na paleta do site, e capturadas em 1600×1000 com o Chrome headless.

- `telas/telas.html` — as seis telas (`?t=propostas|agente|campanhas|disparos|painel|base`).
  `&w=1` liga o modo wireframe, que troca todo texto por barras cinza: é assim que sai o
  `wire-propostas.webp` do comparador, no mesmo enquadramento da tela final.
- `telas/gerar.sh` — captura as sete e grava em `public/img/` como WebP 1280×800.

Quando o Renê mandar prints de verdade (modo escuro, 16:10, 1600×1000), é só salvar por cima dos
`public/img/sol-*.webp` e trocar o `alt` em `src/sections/projetos.html`. O gerador fica aqui como
rede de segurança e para quando faltar uma tela nova.

## gerar-simbolo.py
Traça o símbolo (triângulo com as quatro ondas) a partir de `Rene Castro Inovação.jpeg`, na raiz do
repositório, e imprime o `<path>` com `fill-rule="evenodd"`:

    python3 fonte/gerar-simbolo.py 1.5 4   # espessura das ondas × , folga lateral  → símbolo do sprite
    python3 fonte/gerar-simbolo.py 2.2 3   # mais grosso e mais cheio               → favicon

O de 1,5× mora em `src/sections/icones.html` (`<symbol id="marca">`), usado pela nav e pela abertura
do enxame. O de 2,2× está embutido em `public/favicon.svg`. Abaixo de ~34 px as ondas somem: por isso
a espessura traçada é multiplicada.

## O retrato do hero

Foto de origem: `rene2-original.jpeg` (720×1280), o Renê sentado com um violoncelo, num evento com gente
no fundo. O resultado é `public/img/retrato.webp`, 900×1141.

**1. Tirar o fundo.** `recorta.swift` usa o Vision do macOS 14+, de graça, mas junta todas as pessoas numa
instância só. Para foto com mais gente existe `recorta-instancia.swift`, que lista as instâncias e recorta
só a escolhida:

    swift fonte/recorta-instancia.swift fonte/rene2-original.jpeg fonte/_x.png lista
    swift fonte/recorta-instancia.swift fonte/rene2-original.jpeg fonte/rene2-recorte.png 1

Nesta foto o Vision achou uma instância só (77% do quadro) e, por sorte, ela já era o Renê + o violoncelo:
as pessoas do fundo saíram sozinhas.

**2. Tirar o violoncelo.** Ele encosta no rosto (o braço do instrumento fica em x 423..497 e o rosto acaba
em x≈370), então não dá para cortar com um retângulo: fica um degrau duro no ombro, bem visível sobre o
apricot do PORTFÓLIO. O que funciona é **dissolver**: um limite que acompanha o corpo (x 404 até y 500,
descendo para 366 até y 620) com uma rampa de 46 px multiplicada no alfa. O ombro some no fundo em vez de
ser cortado — é a mesma linguagem das máscaras do hero.

**3. Limpar a borda.** O recorte sai contaminado pelo fundo da foto. Encolher o alfa ~2 px (MinFilter 5),
suavizar 0,7 px e puxar a cor das bordas de dentro do sujeito antes de subir de escala.

**4. Enquadrar.** O slot pede 0,789 de proporção: recorte x 0..470, y 100..696, depois 900×1141 com Lanczos
e unsharp leve. A cabeça fica a 8% do topo, que é o que põe o cabelo na linha de cima do PORTFÓLIO.

**5. Dissolução no hero.** `--dissolve-ini` e `--dissolve-fim` no `style` do `.hero__retrato`
(`src/sections/hero.html`) dizem onde o retrato começa e termina de sumir no fundo. Esta foto usa
**66% → 95%**, porque o corpo só entra na metade de baixo; um retrato de rosto e ombros pede 56% → 90%.

**Limite de hoje:** o rosto tem 178 px na origem e o site mostra 198 px (396 em tela retina), ou seja, sobe
~2×. Fica bem numa tela comum e mole numa retina. A outra foto (`rene-original.jpg`, 640×640) tem o rosto
maior na origem — 213 px — mas o enquadramento é mais fechado; os arquivos dela estão aqui como `rene-*`.
Com uma foto de câmera, refaça do passo 1 mantendo o mesmo enquadramento.

Os originais do Renê ficam aqui: `rene-original.jpg` (como veio), `rene-recorte.png` (sem fundo) e
`rene-hero.png` (enquadrado e em 900×1140). A foto da demo foi removida do projeto.
