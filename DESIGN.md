---
name: PeladeiroPro
description: Tesouraria de pelada com cara de placar de estádio.
colors:
  camisa-10: "#1B1F4B"
  camisa-10-claro: "#2D3278"
  gramado: "#00C853"
  gramado-escuro: "#00A843"
  gramado-vivo: "#00E676"
  gramado-texto: "#00843A"
  ui-verde: "oklch(0.55 0.2 150)"
  debito: "#FF0039"
  debito-texto: "#D6002F"
  alerta: "#D97706"
  previsto: "#2D3278"
  campo-claro: "oklch(0.985 0.002 247)"
  cartao: "#FFFFFF"
  tinta: "oklch(0.18 0.04 265)"
  tinta-suave: "oklch(0.5 0.02 265)"
  linha: "oklch(0.92 0.005 265)"
  campo-noite: "oklch(0.16 0.02 265)"
  cartao-noite: "oklch(0.2 0.02 265)"
  tinta-noite: "oklch(0.92 0.01 265)"
  linha-noite: "oklch(0.3 0.02 265)"
  placar-fundo: "#0D0F26"
  placar-cartao: "#161A3D"
  placar-cartao-alto: "#262B5C"
  placar-tinta-suave: "#A3A8CC"
  placar-apagado: "#4A4F7A"
  placar-verde: "#3DFF8E"
  placar-vermelho: "#FF5C7A"
  placar-ambar: "#FFB020"
  podio-ouro: "#FFC400"
  podio-prata: "#C0C6D8"
  podio-bronze: "#D08A4E"
typography:
  display:
    fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 1.1
  headline:
    fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1.3
  card-title:
    fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.2
  title:
    fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
  campo:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
  numero:
    fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
  placar:
    fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
rounded:
  sm: "0.45rem"
  md: "0.6rem"
  lg: "0.75rem"
  card: "1rem"
  xl: "1.05rem"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  toque: "44px"
components:
  button-primary:
    backgroundColor: "{colors.gramado}"
    textColor: "{colors.camisa-10}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    padding: "12px 24px"
    height: "{spacing.toque}"
  button-primary-hover:
    backgroundColor: "{colors.gramado-escuro}"
    textColor: "{colors.camisa-10}"
  button-navy:
    backgroundColor: "{colors.camisa-10}"
    textColor: "{colors.cartao}"
    rounded: "{rounded.lg}"
    padding: "12px 20px"
    height: "{spacing.toque}"
  button-navy-hover:
    backgroundColor: "{colors.camisa-10-claro}"
  button-outline:
    backgroundColor: "{colors.cartao}"
    textColor: "{colors.camisa-10}"
    rounded: "{rounded.lg}"
    padding: "12px 20px"
    height: "{spacing.toque}"
  card:
    backgroundColor: "{colors.cartao}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.card}"
    padding: "{spacing.xl}"
  input:
    backgroundColor: "{colors.cartao}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "{spacing.toque}"
  chip-pago:
    backgroundColor: "#E3F8EA"
    textColor: "{colors.gramado-texto}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  chip-aberto:
    backgroundColor: "#FFE5EA"
    textColor: "{colors.debito-texto}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  nav-item-ativo:
    textColor: "{colors.gramado-texto}"
    rounded: "{rounded.xl}"
    padding: "10px 12px"
---

# Design System: PeladeiroPro

## Overview

**Creative North Star: "O Placar da Tesouraria"**

O PeladeiroPro é lido como um placar de estádio: o que importa é o número, grande, claro e na hora. O azul Camisa 10 é a noite do estádio, o fundo de cabeçalhos, heróis e destaques. O Verde Gramado é o que entrou: pagamento confirmado, ação principal, saldo positivo. O vermelho Débito marca o que falta e o que saiu. Todo o resto é neutro, para o placar falar sozinho.

A superfície tem corpo. O sistema atual usa degradês na marca, vidro fosco na navegação, sombras suaves nos cartões e um brilho verde nas ações e destaques principais. Esse tratamento é deliberado e fica. Os componentes são robustos e táteis: alvos grandes para o dedo no celular, botões que sobem levemente quando o dedo ou o cursor passa e cartões que se descolam do fundo. A densidade é de app de bolso: uma coluna, cartões empilhados e números grandes no topo.

O tom é de resenha leve, mas os números nunca brincam: valores em R$ no formato brasileiro, com algarismos de largura fixa, alinhados e sem ambiguidade de cor.

**Key Characteristics:**
- Número primeiro: o valor é o maior elemento de cada cartão.
- Três cores com significado fixo: azul Camisa 10 (marca e contexto), Verde Gramado (entrou ou ação), Débito (falta ou saiu).
- Profundidade com degradê de marca, vidro fosco, sombra suave e brilho verde.
- Alvos de toque de 44px ou mais; botões e cartões que reagem ao toque.
- Modo claro e modo escuro.

## Colors

Uma noite de estádio (azul Camisa 10), um gramado aceso (verde) e um vermelho de alerta, sobre neutros frios levemente azulados.

### Primary
- **Azul Camisa 10** (camisa-10): cor-assinatura. Cabeçalho do app, herói da página inicial, fundo do cartão de saldo na prestação de contas e botões secundários fortes. O texto sobre ele é branco.
- **Azul Camisa 10 Claro** (camisa-10-claro): segundo tom do degradê de marca, hover de botões azuis e fundo do seletor de grupo no cabeçalho.

### Secondary
- **Verde Gramado** (gramado): ação principal, botão do copiloto, barras de “recebido”, estado ativo e o brilho verde. É cor de preenchimento, não de texto pequeno.
- **Verde Gramado Escuro** (gramado-escuro): hover e pressionado da ação verde; segunda parada do degradê verde.
- **Verde Gramado Vivo** (gramado-vivo): primeira parada do degradê verde e realces sobre o azul (o “Pro” do logotipo, números positivos sobre fundo escuro).
- **Verde Gramado Texto** (gramado-texto): valores e rótulos positivos em texto sobre fundo claro (“+ R$ 85,00”, chip “Pago”, item de menu ativo).
- **Verde de Interface** (ui-verde): `--primary` dos componentes shadcn (botão padrão, anel de foco, gráfico 1). É mais escuro que o Gramado e por isso aceita texto branco.

### Tertiary
- **Débito** (debito): despesas, débitos, saídas e mensalidades em aberto em barras, gráficos e preenchimentos. Mesma cor das apresentações financeiras.
- **Débito Texto** (debito-texto): o mesmo vermelho em texto pequeno e chips (“Em aberto”, “− R$ 600,00”), escurecido para ficar legível.
- **Alerta** (alerta): avisos que não são dívida, como vencimento próximo ou atenção.
- **Previsto** (previsto): o valor previsto ou orçado nos gráficos de previsto × realizado.

### Neutral
- **Campo Claro** (campo-claro): fundo do app no modo claro.
- **Cartão** (cartao): superfície de cartões, folhas e campos.
- **Tinta** (tinta): texto principal.
- **Tinta Suave** (tinta-suave): legendas, rótulos secundários e datas.
- **Linha** (linha): bordas, divisórias e contorno de campos.
- **Campo Noite / Cartão Noite / Tinta Noite / Linha Noite**: as mesmas funções no modo escuro.

### Named Rules
**The Placar Rule.** Verde é só o que entrou ou a ação; Débito é só o que falta ou saiu. Nenhum dos dois decora.

**The Texto no Gramado Rule.** Nunca texto branco sobre o Verde Gramado (contraste 2,24:1). Sobre o Gramado, o texto é azul Camisa 10 (6,98:1). Se o botão precisa de texto branco, use o Verde de Interface (4,53:1).

**The Vermelho Legível Rule.** Débito (#FF0039) vale para barras e preenchimentos. Em texto abaixo de 18px, use Débito Texto (#D6002F, 5,38:1 sobre branco). O vermelho padrão do Tailwind (#EF4444, `red-500`) não marca débito.

**The Previsto × Realizado Rule.** Em gráficos de previsto × realizado, o previsto é sempre azul (Previsto). O realizado é Débito quando fica acima do previsto e Verde Gramado quando fica abaixo. Na parte financeira, ao lado dos totais do período, mostre sempre a média mensal.

## Typography

**Display Font:** Barlow Condensed (com Barlow e system-ui)
**Body Font:** Barlow (com system-ui)

**Character:** Barlow Condensed é estreita e esportiva, a voz do placar e da camisa de time: títulos e números. Barlow é a mesma família em largura normal, legível em tamanho pequeno, a voz das listas e rótulos. Substituíram Plus Jakarta Sans e Inter (dez/2026), que davam cara de produto genérico. Sem aperto de letras (`--tracking-tight: 0`): a Condensed já é estreita.

### Hierarchy
- **Display** (800, 32px no celular e 40px a partir de 640px, 1.1): título da página inicial e de telas de abertura.
- **Número** (800, 32px no celular e 40px no computador, 1.0, algarismos de largura fixa): saldo em caixa, saldo final da prestação, o valor principal de cada tela.
- **Headline** (800, 22px, 1.3): título de página dentro do app.
- **Title** (700, 15 a 17px, 1.4): título de cartão e de seção, título de janela.
- **Body** (400, 15px, 1.45): texto de listas e cartões; é o tamanho mais usado no app.
- **Apoio** (400 a 600, 13px, 1.4): subtítulos, datas, legendas e nome do grupo no topo.
- **Label** (600 a 700, 12px, 1.3): chips de status, rótulos da barra de navegação e do trilho, rótulos em caixa alta. É o menor tamanho permitido.

### Named Rules
**The Algarismo Fixo Rule.** Todo valor em R$ usa algarismos de largura fixa (a classe `tabular-nums` já existe no projeto), formato pt-BR com vírgula decimal e ponto de milhar.

**The Campo 16 Rule.** Campos de formulário usam 16px de texto em telas de toque (regra global em `globals.css`), para o iPhone não dar zoom ao tocar.

## Layout

No celular, uma coluna com margens de 16px e cartões empilhados com 12 a 14px de espaço entre eles. Os números-resumo ficam em grade de duas colunas. No computador, o menu lateral tem 256px, com vidro fosco e borda à direita, e o conteúdo fica ao lado; no celular, o menu vira gaveta. O ritmo de espaçamento segue a escala de 4px do Tailwind: 8px dentro de grupos, 12 a 16px entre itens e 24px de respiro interno dos cartões. A ordem de leitura é sempre do número mais importante (topo) para o detalhe (lista).

## Elevation & Depth

Sistema em camadas. A marca usa degradê azul (Camisa 10 para Camisa 10 Claro) no cabeçalho e no herói. A navegação flutua com vidro fosco. Os cartões ficam sobre o fundo com sombra suave, e o cartão em destaque se eleva no hover. A ação verde tem um brilho verde próprio. No modo escuro, as sombras ficam mais densas e os cartões ganham borda branca translúcida.

### Shadow Vocabulary
- **Cartão em repouso** (`box-shadow: 0 1px 2px 0 rgba(0,0,0,0.05)`): cartões comuns.
- **Cartão elevado** (`box-shadow: 0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -2px rgba(0,0,0,0.05)`): cartões de destaque; no hover vai para `0 10px 15px -3px rgba(0,0,0,0.08), 0 4px 6px -4px rgba(0,0,0,0.05)` e sobe 2px.
- **Botão verde** (`box-shadow: 0 4px 15px rgba(0,200,83,0.3)`): ação principal; no hover, `0 6px 20px rgba(0,200,83,0.4)`.
- **Brilho verde** (`box-shadow: 0 0 20px rgba(0,200,83,0.15), 0 0 60px rgba(0,200,83,0.05)`): destaque de um elemento positivo por tela.

### Named Rules
**The Um Brilho Rule.** O brilho verde aparece em no máximo um elemento por tela, a ação ou o número mais importante. Se tudo brilha, nada é placar.

**The Toque Responde Rule.** Botões e cartões clicáveis reagem ao hover e ao toque: sobem 2px e a sombra cresce; ao pressionar, voltam à posição. Com “reduzir movimento” ativo no aparelho, só a sombra muda.

## Shapes

Cantos generosos e amigáveis, nunca retos: 12px em botões e campos, 16px em cartões, 17px em itens de menu e folhas, e pílula completa em chips de status e no botão central do copiloto, que é um círculo. A borda é fina (1px) e neutra; contorno grosso só no botão de contorno sobre fundo azul (2px branco translúcido).

### Iconography
Ícones lucide com traço encorpado (2,2px; 2,4px dentro de medalhões). O ícone nunca aparece solto e pequeno num título: vai num **medalhão**.
- **Medalhão cheio** (degradê + brilho interno, 56px): título de cada página (Caixa, Cobranças, Grupo, Prestação) e o ícone da navegação ativa no computador.
- **Medalhão suave** (fundo tingido + ícone na cor, 32 a 40px): cabeçalho de cartão, avisos (“despesa fixa a lançar”, “fechar mês”) e cada linha de movimento.
- **Cor = significado**, igual ao resto do sistema: Gramado para o que entrou, Débito para saídas e dívidas, Alerta para o que falta fazer, Camisa 10 para contexto, Previsto para comparações.
- **Cada categoria tem seu ícone**: Quadra (gol), Goleiro (luva), Material (camisa), Bebidas e confraternização (festa), personalizadas (etiqueta).
- **Jogadores** aparecem com as iniciais num círculo tingido pela situação (pago, em aberto, dispensado).
- **Cartão-placar** leva o ícone da tela em marca-d’água (7% de opacidade) no canto.

## Components

### Buttons
- **Shape:** cantos de 12px; altura mínima de 44px.
- **Primary (verde):** degradê do Gramado Vivo para o Gramado, texto azul Camisa 10 em negrito e sombra verde. Hover: degradê do Gramado para o Gramado Escuro, sobe 2px.
- **Navy:** fundo azul Camisa 10 com texto branco, para ações fortes que não são “dinheiro entrando” (+ Adicionar jogador, + Lançar despesa). Hover: Camisa 10 Claro.
- **Outline:** fundo branco, borda da cor Linha e texto azul Camisa 10. Sobre fundo azul, borda de 2px branca translúcida.
- **Focus:** anel de 3px no Verde de Interface a 50% de opacidade.
- **Copiloto:** botão circular verde de 62px no centro da barra inferior, com borda da cor do fundo para parecer recortado.

### Chips
- **Status:** pílulas de 12px em negrito. Pago tem fundo verde claro e texto Verde Gramado Texto. Em aberto tem fundo rosado e texto Débito Texto. Dispensado tem fundo azul claro e texto azul. Isento tem fundo cinza e texto Tinta Suave.
- **Filtro:** pílulas brancas com borda; selecionada fica azul Camisa 10 com texto branco.

### Cards / Containers
- **Corner Style:** 16px.
- **Background:** Cartão (claro) e Cartão Noite (escuro).
- **Shadow Strategy:** em repouso ou elevado, conforme Elevation & Depth.
- **Border:** 1px quase invisível no claro; branca translúcida (8%) no escuro.
- **Internal Padding:** 16 a 24px.

### Inputs / Fields
- **Style:** fundo branco, borda Linha de 1px, cantos de 12px e altura de 44px.
- **Focus:** borda no Verde de Interface com anel de 3px a 50%.
- **Error / Disabled:** borda e anel na cor de destrutivo; desabilitado a 50% de opacidade.

### Navigation
- **Computador:** menu lateral de 256px com vidro fosco. O item ativo tem fundo em degradê verde muito suave e texto verde; os outros itens ficam em Tinta Suave, com fundo cinza no hover.
- **Celular (até 449px):** barra inferior fixa com quatro destinos (Resumo, Cobranças, Caixa, Grupo) e o botão do copiloto no centro. O destino ativo fica em Verde Gramado Texto.
- **De 450px a 1023px (iPhone Duo fechado e aberto, dobráveis, iPad, celular deitado):** trilho vertical fixo na lateral direita, em Azul Camisa 10 e da altura da tela, com 88px ou a largura da faixa segura da direita (no iPhone Duo fechado ele ocupa a faixa dos ícones de status, com os botões logo abaixo deles), com os cinco destinos (inclui Prestação) e o copiloto embaixo, ao alcance do polegar. Em telas com menos de 500px de altura, os rótulos somem e ficam só os ícones.
- **Seletor de grupo:** no topo, sobre o azul Camisa 10, mostra o nome do grupo aberto; um grupo por vez.

### Cartão-Placar (assinatura)
O número principal da tela (saldo em caixa, saldo final) em fonte Número, com legenda curta acima e contexto abaixo. Na prestação de contas aparece sobre o azul Camisa 10, com a conta em linhas: saldo anterior, + entradas em verde vivo, − saídas em vermelho claro e = saldo final.

## Do's and Don'ts

### Do:
- **Do** colocar o número mais importante da tela em fonte Número (32px no celular, 800, largura fixa) no topo.
- **Do** usar Débito (#FF0039) em barras e preenchimentos de despesas e débitos, e Débito Texto (#D6002F) em texto pequeno.
- **Do** escrever em azul Camisa 10 sobre o Verde Gramado.
- **Do** pintar o previsto de azul e o realizado de vermelho (acima) ou verde (abaixo), com a média mensal ao lado dos totais.
- **Do** manter alvos de toque de 44px ou mais, inclusive nos botões padrão do shadcn (hoje com 32px de altura).
- **Do** usar o degradê azul de marca no cabeçalho e no herói, e o vidro fosco na navegação.
- **Do** desligar o movimento de subir e de deslizar quando o aparelho pede para reduzir movimento.

### Don't:
- **Don't** usar texto branco sobre o Verde Gramado (#00C853).
- **Don't** usar o vermelho padrão #EF4444 (`red-500`) para débito; o vermelho do sistema é o Débito.
- **Don't** usar verde para algo negativo nem vermelho para algo positivo.
- **Don't** colocar brilho verde em mais de um elemento por tela.
- **Don't** usar texto menor que 12px.

## Brasões e ícones sólidos

- **Brasão do grupo** (`src/components/fin/crest.tsx`): escudo ou redondo, sigla de até 3 letras, uma das 6 paletas e um desenho (liso, faixa, listras, divisa, meio a meio). Fica em `groups.crest`; sem brasão salvo, o app gera um a partir do nome. Aparece no seletor de grupo, no cartão de saldo, na prestação e no link público. O nome em volta do brasão redondo só aparece a partir de 48 px.
- **Ícones sólidos** (`src/components/fin/icons.tsx`): Phosphor no peso cheio; setas, check e carregamento no peso negrito para não virarem borrão em tamanho pequeno. Telas importam sempre deste arquivo, nunca do pacote direto.

## Tema padrão: "Noite de jogo"

Desde dez/2026 o app inteiro abre no tema escuro "Noite de jogo" (fundo `placar-fundo`, cartões `placar-cartao`, bordas `#232857`, texto secundário `placar-tinta-suave`, com um brilho verde e azul no topo da tela). O tema claro continua disponível no botão de tema e é sempre o usado na impressão e no PDF. Sobre o verde, o texto é sempre escuro (`#0D0F26`).

## Placar e ranking ("Noite de jogo")

O placar do mês (Adimplentes × Inadimplentes) e o ranking dos pagadores usam um painel escuro próprio, igual no tema claro e no escuro: fundo `placar-fundo`, cartões `placar-cartao`, texto secundário `placar-tinta-suave`. Verde e vermelho ficam mais vivos (`placar-verde`, `placar-vermelho`) para ler bem no fundo escuro; âmbar marca o "tempo" do mês e quem pagou com até 10 dias de atraso. O pódio usa ouro, prata e bronze. O número do placar (`placar`, 3.5rem) é o único tamanho acima de `display`, e só aparece uma vez por tela.

