# DESIGN.md — Bipe

Aplicado no app em 06/12/2026 (`src/theme.ts`, fontes carregadas em `src/app/_layout.tsx`). Sistema visual desenhado no Claude Design: https://claude.ai/artifact/4go8DhhnUKhas76AmzejZZ (canvas "Bipe — visual do aplicativo", com 9 telas e o quadro "Sistema visual").

**Direção: "cupom fiscal".** Papel creme, tinta quase preta e o vermelho do laser do caixa. Números e datas em fonte mono, como num cupom. Linhas tracejadas de picote separam as seções. Cada mercado tem uma "capa" colorida com as iniciais, no papel do pôster do Letterboxd.

## Cores

| Token (`src/theme.ts`) | Hex | Uso | Mudança |
| --- | --- | --- | --- |
| `fundo` | `#FBF8F1` | Fundo de todas as telas | — |
| `cartao` | `#FFFFFF` | Cartões, campos, barra de abas | — |
| `tinta` | `#1D1B16` | Texto, ícones, filtro ativo | — |
| `suave` | `#6E6A60` | Texto secundário (5,1:1 no fundo) | — |
| `linha` | `#E7E1D4` | Bordas, divisórias, picote | — |
| `laser` / `curtido` | `#C2341F` | Ação principal, curtir, links (5,2:1) | era `#E0442F` (4,0:1, reprovava) |
| `laserSuave` | `#F8E1DC` | Fundo de convites e alertas leves | era `#FBE3DF` |
| `estrela` | `#F2A93B` | Só estrelas e barras de nota (sempre com o número ao lado) | — |
| `estrelaVazia` | `#DDD6C6` | Estrela apagada | — |
| `visitado` / `sucesso` | `#24744A` | Olho de visitado (5,4:1) | era `#2F8F5B` |
| `quero` | `#2A64B8` | Relógio de "quero ir" e tags (5,5:1) | era `#3B7DD8` |
| `erro` | `#C0392B` | Mensagens de erro | — |

Capas dos mercados (`cores.capas`), todas com texto branco acima de 4,5:1: `#C2341F`, `#24744A`, `#2A64B8`, `#1D1B16`, `#7A4FBF`, `#00796B`, `#8A5A12`, `#B0306A`. A cor sai de um hash do **nome** do mercado (`indiceDe(nome)`), e a sigla, de `iniciais(nome)`.

## Tipografia

| Papel | Fonte | Tamanho | Peso |
| --- | --- | --- | --- |
| Número grande (nota geral, total do ano) | Space Grotesk | 44 (`texto.numero`) | 700 |
| Título da tela | Space Grotesk | 26 (`texto.titulo`) | 700 |
| Título de seção | Space Grotesk | 18 (`texto.subtitulo`) | 700 |
| Corpo e resenhas | Inter | 15 (`texto.corpo`), entrelinha 1,45 | 400; nomes em 700 |
| Texto secundário | Inter | 13 (`texto.pequeno`) | 400–600 |
| Metadados e números (datas, contagens, distâncias, "128 NOTAS") | JetBrains Mono | 12, maiúsculas nos rótulos | 500 |
| Rótulo da aba e nome na capa | Inter | 11 (`texto.mini`) | 600 |

No app: `useFonts` do `expo-font` com `@expo-google-fonts/space-grotesk`, `inter` e `jetbrains-mono` (importados por peso, ex. `@expo-google-fonts/inter/400Regular`). No tema, `fonte.titulo`, `corpo`, `medio`, `seminegrito`, `negrito`, `mono` e `monoNegrito`. Com fonte própria o peso vem da família, então os estilos usam `fontFamily` e não `fontWeight`.

## Espaço, forma e toque

- Base 4: `espaco` = 4, 8, 12, 16, 24, 32. Margem lateral das telas: 20 no desenho (o código usa 16; escolha um e use em todas).
- Seções: 28 acima do título, 12 abaixo.
- Raios: capas 8, cartões 14, campos e botões 12, filtros 999.
- Alvo de toque mínimo 44; botões principais 48 de altura.
- Seções separadas por picote: borda superior tracejada de 2 px em `linha`. Linhas de lista: borda de 1 px.

## Componentes

- **Botão principal:** fundo `laser`, texto branco 700, ícone opcional à esquerda. **Secundário:** fundo `cartao`, borda `linha`, texto `tinta`.
- **Filtro (chip):** só quando é clicável. Ativo: fundo `tinta`, texto branco. Inativo: fundo branco, borda `linha`.
- **Ações no mercado:** quatro botões em coluna (ícone de 28 + rótulo de 12): Visitei (olho, `visitado`), Curtir (coração cheio quando ativo, `laser`), Quero ir (relógio, `quero`) e Lista (+). Inativos em `suave`. Abaixo, "SUA NOTA · 2 VISITAS" e as estrelas.
- **Capa do mercado:** retângulo 1:1,4, cor da capa, sigla grande em Space Grotesk e nome em 11 px no rodapé. Tamanhos 104 (linhas horizontais), 76 (favoritos), 52 (listas), 48 (cabeçalhos).
- **Estrelas:** 5 estrelas com preenchimento parcial (meia estrela), sempre acompanhadas do número.
- **Avatar:** círculo com iniciais na cor do hash do nome.
- **Cartão de avaliação:** avatar, título (autor ou mercado), estrelas + coração do autor + ícone de revisita + data em mono, resenha, tags em texto azul e contadores de curtidas e comentários.
- **Cartão de lista:** pilha de até 5 capas sobrepostas, título, autor e quantidade.
- **Barra de abas:** Início, Buscar, **Bipar** (botão laser em pílula no centro), Atividade e Perfil.

## Regras

- A cor nunca aparece sozinha: todo estado tem ícone e rótulo.
- Tags e datas são texto, sem pílulas decorativas.
- Sem gradientes, vidro fosco, emojis ou ilustrações genéricas. Estado vazio é texto + ação.
- Campos sempre com rótulo de verdade (pode ser escondido visualmente).

## Telas do canvas

| Tela | Destaques |
| --- | --- |
| Início | Bloco escuro "Olá, Lucas. Onde foi a compra hoje?" com "Bipar um mercado" e "Perto"; populares da semana; novidades dos amigos; listas populares; ranking com número sobre a capa; quem está bipando |
| Buscar | Campo de busca, abas Mercados/Membros/Listas sublinhadas em `laser`, filtros de ordem e tipo, "Esconder os que já visitei", atalho "Perto de mim", ranking numerado |
| Bipar | Mercado escolhido com "Trocar", data (Hoje, Ontem, dd/mm/aaaa), 3 cartões de estrelas grandes (52 px), "Você curtiu este mercado", resenha com contador, tags com sugestões, rodapé com "SUA NOTA 4,5" + Bipar |
| Atividade | Abas Amigos/Você/Recebidas, eventos agrupados por dia (HOJE, ONTEM) com ícone colorido do tipo e hora em mono |
| Perfil | Avatar grande, bio, "Editar perfil", 5 números entre picotes, 4 favoritos, atividade recente, histograma, resenhas, listas, menu "Mais" |
| Mercado | Faixa colorida no topo com a capa sobreposta, contadores, cartão de ações, notas com histograma e barras por tópico, tags, amigos que foram, resenhas, listas, "Por perto", endereço e atribuição do OSM, rodapé "Bipar de novo" |
| Avaliação | Mercado, autor, estrelas grandes, 3 tópicos em blocos, resenha em 17 px, curtir/comentar entre picotes, comentários e campo de envio |
| Lista | Autor, título em 28, metadados em mono, curtir e comentar, itens com posição em `laser` e observação em itálico |
| Seu ano | Cupom impresso branco com linhas pontilhadas ("IDAS AO MERCADO ........ 41"), "TOTAL DE BIPES", código de barras, gráficos mês a mês e dia da semana, mais visitados, redes, tags e melhores visitas |
