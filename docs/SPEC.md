# Bipe — especificação técnica

Fonte completa: documento "Bipe — Especificação do App de Avaliação de Mercados" (Claude Docs). Este arquivo resume o que o código precisa seguir.

## Decisões (05/12/2026)

| Tema | Decisão |
| --- | --- |
| Tópicos | Atendimento, Limpeza e estrutura, Qualidade e variedade |
| Escala | 0,5 a 5 estrelas, passo de 0,5 |
| Resenha | Opcional, até 1.000 caracteres |
| Plataforma | API Spring Boot 3 / Java 21 / PostgreSQL + PostGIS; app React Native (Expo) |
| Nome | Bipe (o som do caixa); na loja, "Bipe" |
| Cidade-piloto | Em aberto |

## Regras de nota

1. Nota da avaliação = (atendimento + limpeza + qualidade) / 3, uma casa decimal, calculada no servidor.
2. Só a avaliação mais recente de cada usuário (por `data_visita`, depois `criado_em`) entra na nota do mercado.
3. Avaliações ocultadas pela moderação saem da nota.
4. Ranking = (C × m + soma) / (C + n), com C = `bipe.ranking.peso-confianca` (10) e m = média global.
5. Mercados com menos de 3 avaliações retornam `poucasAvaliacoes = true`.
6. Limite de 10 avaliações por usuário a cada 24 horas.

## Catálogo de mercados

- Fonte principal: OpenStreetMap (`shop=supermarket|convenience|wholesale`) via Overpass, por UF, upsert por `osm_id`.
- Próximo: CNPJ da Receita (CNAEs 4711-3/01, 4711-3/02, 4712-1/00) para completar e marcar mercados fechados.
- Google Places: só para "não achei meu mercado"; guardar apenas o `place_id`.

## Roadmap

| Fase | Escopo | Critério para avançar |
| --- | --- | --- |
| 1 — MVP (P0) | RF01–RF07: conta, busca, perto de mim, página do mercado, avaliar, editar/apagar, denúncia/moderação | 100 avaliações reais |
| 2 — Social (P1) | Diário, seguir + feed, curtidas, adicionar mercado, "quero conhecer" | 30% dos usuários avaliam |
| 3 — Escala (P2) | Listas, rankings por cidade/rede, fotos, perfil do mercado, tags | — |

## Status do app mobile

Feito: login/registro, perto de mim (raio e ordem), busca, página do mercado com distribuição e denúncia, avaliação com meia estrela, diário e sair. TypeScript e bundle Android verificados.
Pendente: editar/apagar a própria avaliação pelo app, escolher data da visita, mapa, login com Google, ícone e splash da marca.

## Status da API (1ª entrega)

Feito: RF01 (e-mail e senha), RF02, RF03, RF04, RF05, RF06, RF07, diário básico e importação OSM.
Resposta de avaliação inclui `mercadoNome` (usado no diário).
Pendente: login com Google, importação de CNPJ, peso zero para contas com menos de 24 h, logs de acesso de 6 meses, exportar/apagar conta (LGPD).
