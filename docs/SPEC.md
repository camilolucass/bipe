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

## Cidade-piloto

Lauro Müller e Orleans (SC), configuradas em `bipe.piloto`. A importação busca no OpenStreetMap os mercados dentro do limite de cada município (relação `admin_level=8`) e usa o nome da cidade quando o mapa não tem `addr:city`.

## Roadmap

| Fase | Escopo | Situação |
| --- | --- | --- |
| 1 — MVP (P0) | RF01–RF07 | Feito (falta login com Google) |
| 2 — Social (P1) | Diário, seguir + atividade, curtidas e comentários, quero conhecer | Feito, antecipado a pedido (paridade com o Letterboxd) |
| 3 — Escala (P2) | Listas, tags, rankings, Seu ano no mercado | Feito: listas, tags, navegação por ordem/tipo/rede e Seu ano. Falta: fotos, perfil verificado do mercado |

## Status do app mobile (2ª versão)

Abas: Início (explorar), Buscar (mercados com filtros, membros e listas), Bipar, Atividade (Amigos/Você/Recebidas) e Perfil.
Telas: mercado (visitei/curtir/quero ir/lista, sua nota, amigos, histograma, resenhas, listas, por perto), resenhas do mercado, avaliação com curtidas e comentários, bipar com data/tags/curtiu e modo edição, lista (ver, criar, editar, reordenar, adicionar), perfil e seções, editar perfil com 4 favoritos, Seu ano no mercado, perto de mim.
Verificado: `tsc`, `expo lint` e bundle Android. Ícones: `@expo/vector-icons` (Ionicons).
Pendente: mapa, login com Google, ícone e splash da marca, fotos.

## Status da API (2ª entrega)

Migração `V2__social.sql`: interações (visitado/curtido/quero conhecer com datas), tags, revisita, curtidas, comentários, seguidores, favoritos, listas.
Pacotes novos: `social`, `lista`, `perfil`, `atividade`, `explorar`. GETs de mercados, avaliações, listas, membros e explorar são públicos; com token, vêm com o seu estado.
Verificado: todo SQL novo rodado num Postgres 16 + PostGIS com dados de exemplo; Java checado com `javac` contra stubs (sem Maven aqui). Testes de integração novos em `SocialIntegrationTest`.
Pendente: compilar e rodar os testes no IntelliJ, login com Google, importação de CNPJ, LGPD (exportar/apagar conta).
