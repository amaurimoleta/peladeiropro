# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Instalável como PWA (manifest e service worker em `public/`). Uso principal no celular.

## Users

- **Administrador do grupo (tesoureiro/organizador):** lança pagamentos, avulsos e despesas pelo celular, muitas vezes logo depois do jogo ou ao receber um PIX. Faz o fechamento do mês e a prestação de contas também no computador.
- **Administrador de vários grupos:** um mesmo usuário pode administrar mais de um grupo. Ele vê um grupo por vez e troca no topo da tela.
- **Jogadores:** consultam a prestação de contas (e a própria situação) por um link, sem precisar de login.

## Product Purpose

Tesouraria de pelada: controlar mensalidades, avulsos, despesas e caixa de cada grupo de futebol e prestar contas aos jogadores com transparência. Substitui a cobrança pelo WhatsApp e o “caderninho”. Sucesso é o administrador lançar um pagamento em segundos e o grupo confiar nos números.

## Positioning

Foco exclusivo no financeiro da pelada, sem gestão de jogos. O lançamento é feito por um copiloto que entende frases como “fulano pagou a mensalidade de novembro dia 25/12” e pede confirmação antes de gravar.

## Operating Context

- Um grupo tem mensalistas, avulsos (pagam por jogo) e isentos (ex.: goleiro que não paga).
- A mensalidade vence numa data fixa do mês; o mensalista pode ser dispensado num mês com motivo (departamento médico, afastado, viagem, outro).
- Despesas típicas: aluguel de campo ou quadra, goleiro, material (bolas, coletes), bebidas e confraternização.
- A prestação de contas do mês é compartilhada no grupo do WhatsApp (texto, PDF ou link).

## Capabilities and Constraints

- Stack existente: Next.js 16 (App Router), React 19 e Supabase (Postgres com RLS, Auth e Edge Functions).
- Reformulação em andamento (dez/2026): sair de gestão de jogos (partidas, dia de jogo, campeonatos, times, presença, gols, MVP) para foco financeiro. Menu-alvo: Resumo, Cobranças, Caixa, Grupo, com o copiloto ao centro.
- Funções financeiras definidas: histórico de valores de mensalidade e de avulso por grupo, com vigência “a partir do mês X”; dispensa mensal com motivo; tipos de jogador mensalista, avulso e isento; categorias de despesa (fixas e personalizadas) e despesas fixas automáticas; prestação de contas mensal com saldo anterior, entradas, saídas por categoria, médias mensais e adimplência.
- Acesso por grupo: administrador geral e responsáveis por grupo. Cada usuário vê só os grupos a que tem acesso.
- Valores sempre em reais (R$), formato pt-BR.
- Em aberto: valor padrão do avulso por grupo; se o mensalista novo começa a pagar no mês corrente ou no seguinte.

## Brand Commitments

- Nome: PeladeiroPro. Logo oficial em `public/logo.svg` (fundo claro) e `public/logo-white.svg` (fundo escuro); componente `src/components/shared/logo.tsx`.
- Produto aberto, vendido por assinatura (SaaS): qualquer organizador cria conta e grupo, testa grátis por um período e depois assina o plano mensal ou anual por grupo, pago por PIX. Sem assinatura em dia, o grupo fica só para consulta; nada é apagado. Preços, teste e carência são definidos no painel do master.
- Idioma: português do Brasil.
- Tom com os jogadores: resenha leve, linguagem de boleiro e descontraída, mas sempre clara e exata nos números.

## Evidence on Hand

- Dados reais de uso em produção (grupos ativos, mensalidades, despesas). São privados e não devem aparecer em telas públicas, demonstrações ou material de divulgação.
- Não há depoimentos, números de usuários, avaliações ou parcerias confirmadas. Não inventar.

## Product Principles

1. **Números em primeiro lugar:** cada tela responde rápido quanto entrou, quanto saiu, quanto há em caixa e quem está devendo.
2. **Lançar em segundos, confirmar sempre:** o caminho mais curto é o copiloto ou um toque, e nada é gravado sem o administrador ver o que vai ser lançado. Todo lançamento pode ser desfeito.
3. **Transparência com cuidado:** a prestação de contas é aberta ao grupo, mas a exposição de quem está devendo é opção do administrador, não padrão.
4. **Um grupo por vez:** o contexto do grupo está sempre visível, e nenhum dado de um grupo aparece em outro.
5. **Leveza de pelada, rigor de tesouraria:** o tom pode brincar; os valores, datas e saldos não.
