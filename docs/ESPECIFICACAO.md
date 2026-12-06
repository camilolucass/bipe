# Bipe — Especificação do App de Avaliação de Mercados

05/12/2026 · Lucas Camilo

## Visão geral

**Bipe** é uma rede social para avaliar mercados brasileiros, no modelo do Letterboxd: o usuário registra a visita, dá estrelas em 3 tópicos, escreve uma resenha curta e acompanha o que os amigos acham dos mercados da cidade.

**Nome:** vem do *bipe* do caixa quando o produto passa no leitor. Cada avaliação é um bipe no mercado. A grafia em português evita confusão com o mensageiro BiP, da Turkcell.

**Analogia:** o Letterboxd é o "diário de filmes"; o Bipe é o "diário de compras". O filme vira o mercado, a sessão de cinema vira a visita, e a nota vira a média dos 3 tópicos.

**Problema.** Hoje a opinião sobre um mercado fica espalhada em avaliações genéricas do Google Maps (uma nota só, sem critério) ou em apps de comparação de preço. Ninguém responde de forma organizada perguntas como "qual mercado do bairro tem o melhor hortifrúti?" ou "onde o atendimento é bom?".

**Tamanho do terreno.** O Ranking ABRAS 2026 contou 439.728 lojas de varejo alimentar no Brasil e faturamento de R$ 1,14 trilhão em 2025 ([Agora RN / ABRAS](https://agorarn.com.br/?p=1014505)). Os concorrentes diretos no país focam em **preço** (Meu Mercado, Compara Compra, Achei) ou são **apps das próprias redes**; nenhum encontrado foca em **avaliação social da experiência**.

| Letterboxd | Bipe |
| --- | --- |
| Filme | Mercado (loja física) |
| Log / Diary | Registro de visita com data |
| Nota 1–5 estrelas (meia estrela) | 3 tópicos de 0,5–5 + média |
| Review | Resenha escrita |
| Watchlist | "Quero conhecer" |
| Listas | Listas (ex.: "Melhores padarias de mercado em Floripa") |
| Seguir membros | Seguir pessoas / ver feed |

## Objetivos e não-objetivos do MVP

O MVP prova uma coisa: que pessoas avaliam mercados quando a avaliação é rápida, organizada em critérios e social.

**Objetivos**

1. Qualquer usuário encontra um mercado brasileiro e publica uma avaliação completa em menos de 60 segundos.
2. Cada mercado mostra uma nota geral confiável e a nota de cada tópico, com o número de avaliações.
3. O usuário descobre mercados bem avaliados perto dele (raio e cidade).
4. O usuário segue outras pessoas e vê as avaliações delas num feed.

**Não-objetivos (fora do MVP)**

- **Comparação de preços de produtos** — é outro produto (Meu Mercado, Compara Compra) e exige base de preços.
- **Compra online / delivery** — já é coberto pelos apps das redes.
- **Painel para donos de mercado** — fica para a fase de monetização; antes é preciso ter avaliações.
- **Avaliar produtos ou marcas** — o foco é a loja física.
- **Mercados fora do Brasil** — o catálogo e as regras legais são brasileiros.

## Sistema de avaliação

Cada avaliação tem 3 tópicos obrigatórios de 0,5 a 5 estrelas e uma resenha escrita opcional; a nota da avaliação é a média dos 3, e a nota do mercado é a média das avaliações.

| Tópico | O que o usuário julga | Pergunta na tela |
| --- | --- | --- |
| Atendimento | Caixa, fila, educação, ajuda dos funcionários | "Como você foi atendido?" |
| Limpeza e estrutura | Limpeza, organização das gôndolas, estacionamento, conforto | "O mercado estava limpo e organizado?" |
| Qualidade e variedade | Frescor do hortifrúti/açougue, mix de produtos, falta de itens | "Encontrou o que queria, com qualidade?" |

Preço fica fora dos 3 tópicos: o app avalia a experiência na loja, e comparação de preço é outro produto. Pode voltar como tag opcional ("preço bom").

**Regras da avaliação**

- Estrelas de 0,5 a 5 em passos de 0,5 (meia estrela, como o Letterboxd); os 3 tópicos são obrigatórios.
- Resenha escrita opcional, até 1.000 caracteres.
- Data da visita (padrão: hoje), como o Diary do Letterboxd.
- O usuário pode registrar várias visitas ao mesmo mercado, mas **só a avaliação mais recente dele conta** na nota do mercado.

**Cálculo 1 — nota da avaliação** (uma casa decimal):

```
nota_avaliacao = (atendimento + limpeza + qualidade) / 3
```

Exemplo: Atendimento 4,5, Limpeza 5, Qualidade 2,5 → (4,5 + 5 + 2,5) / 3 = **4,0**.

**Cálculo 2 — nota exibida do mercado:** média simples das notas das avaliações válidas, mais a média de cada tópico separado.

**Cálculo 3 — nota para ranking (média bayesiana):**

```
nota_ranking = (C × m + soma das notas) / (C + n)
```

*n* = número de avaliações do mercado, *m* = média geral de todos os mercados, *C* = peso de confiança (10). Com 1 avaliação 5,0 e m = 3,8: (38 + 5) / 11 = **3,9**. Com 200 avaliações de média 4,6: (38 + 920) / 210 = **4,56**. O segundo fica à frente, como deve.

Mercados com menos de 3 avaliações mostram "Poucas avaliações" em vez de destacar a nota.

## Fonte de dados dos mercados

Catálogo próprio a partir de dados abertos (OpenStreetMap + CNPJ da Receita); Google Places só como apoio para "não achei meu mercado". O Google não deixa guardar os dados dele, e as avaliações precisam ficar ligadas a um cadastro nosso.

| Fonte | O que traz | Pode guardar? | Custo | Ponto fraco |
| --- | --- | --- | --- | --- |
| [Google Places API (New)](https://developers.google.com/maps/billing-and-pricing/pricing) | Nome, endereço, coordenadas, fotos, horário | Só o `place_id` ([políticas](https://developers.google.com/maps/documentation/places/web-service/policies)) | Text Search Pro: 5.000/mês grátis, depois US$ 32 por 1.000. Place Details Essentials: 10.000/mês grátis, depois US$ 5 por 1.000 | Exige logo e atribuição do Google |
| [OpenStreetMap](https://wiki.openstreetmap.org/wiki/Supermarket) (`shop=supermarket`, via Overpass) | Nome, coordenadas, às vezes endereço e marca | Sim, ODbL, com crédito ([guia](https://www.openstreetmap.org/copyright/attribution-guide/)) | Grátis | Cobertura desigual no interior (hipótese a medir) |
| Dados abertos do CNPJ (Receita Federal) | Razão social, nome fantasia, endereço, situação, CNAE | Sim | Grátis | Sem coordenadas: precisa de geocodificação |

**CNAEs:** 4711-3/01 (hipermercados), 4711-3/02 (supermercados) e 4712-1/00 (minimercados, mercearias e armazéns).

**Pipeline do catálogo:**

1. Importar `shop=supermarket|convenience|wholesale` do Brasil via Overpass, por estado.
2. Importar estabelecimentos ativos com os CNAEs acima do arquivo de CNPJ.
3. Cruzar por nome normalizado + distância (menos de 150 m).
4. CNPJ sem par no OSM: geocodificar e marcar "localização aproximada".
5. Mercado faltante: busca no Google, o app guarda só o `place_id` e o cadastro entra em moderação.

## Personas e histórias de usuário

| Persona | Quem é | O que quer |
| --- | --- | --- |
| Comprador de rotina | Faz compra semanal, escolhe entre 2–4 mercados do bairro | Saber qual compensa e registrar a experiência |
| Recém-chegado | Mudou de cidade ou está viajando | Descobrir mercados bons por perto |
| Avaliador engajado | Gosta de opinar, como o usuário ativo do Letterboxd | Ter perfil, diário, listas e seguidores |
| Moderador (equipe) | Opera o app | Tirar conteúdo ofensivo e mercados duplicados |

1. Como comprador de rotina, quero buscar um mercado pelo nome ou pelo mapa para avaliar onde acabei de comprar.
2. Como comprador de rotina, quero dar estrelas para Atendimento, Limpeza e Qualidade e escrever uma resenha em menos de 1 minuto.
3. Como recém-chegado, quero ver os mercados mais bem avaliados num raio de X km.
4. Como recém-chegado, quero ver a nota de cada tópico para escolher pelo que importa para mim (ex.: só limpeza).
5. Como avaliador engajado, quero um diário com todas as minhas visitas e notas.
6. Como avaliador engajado, quero seguir pessoas e ver as avaliações delas num feed.
7. Como comprador, quero adicionar um mercado que não está no catálogo.
8. Como qualquer usuário, quero denunciar uma resenha ofensiva ou falsa.
9. Como moderador, quero uma fila de denúncias e de mercados novos para aprovar, remover ou mesclar.

**Casos de borda:** mercado fechado (CNPJ baixado) aparece como "Fechado" com as avaliações antigas; mercado sem avaliação mostra "Seja o primeiro a avaliar"; sem localização, busca por cidade.

## Paridade com o Letterboxd

O Bipe copia o modelo de interação do Letterboxd, trocando filme por mercado:

| Letterboxd | Bipe | Regra |
| --- | --- | --- |
| Visto (olho) | Visitei | Marcado ao bipar; não dá para desmarcar se há visita no diário |
| Curtir filme | Curtir mercado | Também pelo coração na tela de bipar |
| Watchlist | Quero conhecer | Sai sozinho quando o mercado é visitado |
| Diary entry (data, nota, review, tags, rewatch) | Bipe no diário | Data da visita, 3 notas, resenha, até 10 tags, curtiu; a partir da 2ª visita vira revisita |
| Página do filme | Página do mercado | Contadores, sua nota, amigos que foram, histograma, tags populares, resenhas de amigos/populares/recentes, listas, mercados por perto |
| Reviews com curtidas e comentários | Avaliações com curtidas e comentários | Só avaliações com resenha aparecem como "resenhas" |
| Listas | Listas | Ranqueadas ou não, públicas ou privadas, até 250 mercados, com observação por item |
| 4 favoritos no perfil | 4 mercados favoritos | Ordem escolhida pelo usuário |
| Seguir + Activity | Seguir + Atividade | Amigos, Você e Recebidas (curtidas, comentários, novos seguidores) |
| Home / Popular | Início | Populares da semana, novidades dos amigos, resenhas e listas populares, melhores avaliados |
| Year in Review | Seu ano no mercado | Idas, mercados distintos e novos, revisitas, mês a mês, dia da semana, histograma, redes e tags |

## Requisitos

**P0 — obrigatórios no MVP**

| ID | Requisito | Critérios de aceite |
| --- | --- | --- |
| RF01 | Cadastro e login (e-mail/senha + Google) | E-mail único; senha com BCrypt; sessão via JWT; aceite dos Termos obrigatório |
| RF02 | Buscar mercado | Busca por nome sem acento ("sao joao" acha "São João"); filtro por cidade/UF |
| RF03 | Mercados perto de mim | Raio de 1, 3, 5 ou 10 km, por distância ou por nota de ranking |
| RF04 | Página do mercado | Nota geral, nota por tópico, nº de avaliações, distribuição de estrelas, endereço, mapa e avaliações recentes |
| RF05 | Avaliar mercado | 3 tópicos (0,5–5, passo 0,5), resenha opcional (até 1.000 caracteres), data da visita; nota calculada no servidor; só a mais recente do usuário conta |
| RF06 | Editar e apagar a própria avaliação | Notas do mercado recalculadas na hora |
| RF07 | Denunciar e moderar | Denúncia com motivo; moderador oculta, restaura ou rejeita; resenha oculta sai da média |

**P1 — logo após o lançamento**

| ID | Requisito | Critérios de aceite |
| --- | --- | --- |
| RF08 | Diário do usuário | Lista cronológica das visitas com data, mercado e nota |
| RF09 | Seguir pessoas + feed | Feed com avaliações de quem eu sigo, mais recentes primeiro |
| RF10 | Curtir e comentar resenhas | 1 curtida por usuário por resenha; comentários denunciáveis |
| RF11 | Adicionar mercado faltante | Via Google (só `place_id`) ou pino manual; entra como "pendente" |
| RF12 | Lista "Quero conhecer" | Ao avaliar o mercado, ele sai da lista |

**P2 — futuro:** listas públicas, rankings por cidade/UF/rede, fotos na avaliação, perfil verificado do mercado, tags opcionais (estacionamento, acessibilidade, pet friendly), retrospectiva anual.

**Não funcionais:** busca por raio em menos de 500 ms (índice GiST); LGPD (exportar e apagar conta); limite de 10 avaliações por usuário a cada 24 h; atribuição "© OpenStreetMap contributors" e do Google onde seus dados aparecem.

## Arquitetura e modelo de dados

```
App mobile (React Native/Expo) --HTTPS/JSON--> API Bipe (Spring Boot 3, Java 21, JWT) --JPA/JDBC--> PostgreSQL + PostGIS
                                                    |                                                   ^
                                                    +--> Google Places (só mercado faltante)            |
                                       OpenStreetMap (Overpass) + CNPJ Receita --> Job de importação ---+
```

| Tabela | Campos-chave |
| --- | --- |
| `usuario` | id, nome_exibicao, email, senha_hash, papel (USUARIO/MODERADOR), termos_aceitos_em |
| `mercado` | id, nome, marca, tipo, endereco, bairro, cidade, uf, cep, latitude, longitude, localizacao (geography), cnpj, osm_id, google_place_id, status |
| `avaliacao` | id, usuario_id, mercado_id, nota_atendimento, nota_limpeza, nota_qualidade, nota_media, resenha, data_visita, oculta |
| `mercado_estatistica` | mercado_id, qtd_avaliacoes, soma_notas, media_geral, media_atendimento, media_limpeza, media_qualidade |
| `denuncia` | id, avaliacao_id, usuario_id, motivo, detalhe, status, decidido_por |

Endpoints implementados: ver o `README.md`.

## Moderação e aspectos legais

Em junho de 2025 o STF declarou o artigo 19 do Marco Civil da Internet parcialmente inconstitucional ([STF](https://noticias.stf.jus.br/?p=98258)); a plataforma pode responder por conteúdo ilícito de terceiros quando é notificada e não age ([Conjur](https://www.conjur.com.br/?p=871139)).

- Botão "Denunciar" em toda resenha e comentário, com motivo.
- Fila de moderação com prazo interno (ex.: 48 h) e registro de quem decidiu.
- Filtro antes de publicar: palavrões, telefones, CPFs e nomes de funcionários vão para revisão.
- Termos de Uso proibindo acusações de crime sem prova.
- Logs de acesso (IP, data e hora) por 6 meses.
- LGPD: coletar o mínimo, permitir exportar e apagar a conta.
- Avaliações falsas: limite diário, peso zero para contas com menos de 24 h, detecção de notas extremas do mesmo IP.

Levantamento técnico, não parecer jurídico: os Termos de Uso devem passar por um advogado.

## Métricas de sucesso

| Métrica | Tipo | Meta (sucesso / ideal) | Quando medir |
| --- | --- | --- | --- |
| % de cadastrados que avaliam ao menos 1 mercado | Adiantada | 30% / 45% | 30 e 60 dias |
| Tempo médio para publicar uma avaliação | Adiantada | < 60 s / < 40 s | Semanal |
| Abandono no formulário de avaliação | Adiantada | < 25% / < 15% | Semanal |
| Mercados da cidade-piloto com 3+ avaliações | Atrasada | 20% / 40% | 60 e 90 dias |
| Retenção de 30 dias | Atrasada | 20% / 30% | 30, 60, 90 dias |
| Denúncias procedentes por 100 avaliações | Saúde | < 2 | Mensal |

## Decisões, perguntas em aberto e roadmap

| Decisão (05/12/2026) | Escolha |
| --- | --- |
| Nome | Bipe |
| Os 3 tópicos | Atendimento, Limpeza e estrutura, Qualidade e variedade |
| Escala de estrelas | 0,5 a 5, meia estrela |
| Resenha escrita | Opcional |
| Plataforma | API Spring Boot + app React Native (Expo) |

**Em aberto**

- [x] Cidade-piloto: Lauro Müller e Orleans (SC). Pode crescer para as cidades vizinhas.
- [ ] Atacarejos, hortifrútis e conveniência entram no catálogo?
- [ ] Conta apagada: a avaliação some ou fica anônima?
- [ ] Registrar a marca Bipe no INPI e garantir domínio e perfis.
- [ ] Valor de C na média bayesiana.
- [ ] Monetização: perfil verificado, anúncios ou dados agregados?

| Fase | Duração estimada | Escopo | Critério para avançar |
| --- | --- | --- | --- |
| 0 — Descoberta | 1–2 semanas | Validar tópicos, medir cobertura OSM, protótipo das telas | Tópicos fechados |
| 1 — MVP (P0) | 6–8 semanas | RF01–RF07, catálogo importado, 1 cidade-piloto | 100 avaliações reais |
| 2 — Social (P1) | 4–6 semanas | Diário, feed, seguir, adicionar mercado, quero conhecer (feito, exceto adicionar mercado) | 30% dos usuários avaliam |
| 3 — Escala (P2) | Contínuo | Listas, rankings, perfil do mercado, Brasil inteiro | — |

## Fontes

- [Ranking ABRAS 2026 — Agora RN](https://agorarn.com.br/?p=1014505)
- [Google Maps Platform — preços](https://developers.google.com/maps/billing-and-pricing/pricing)
- [Places API — políticas](https://developers.google.com/maps/documentation/places/web-service/policies)
- [OpenStreetMap — shop=supermarket](https://wiki.openstreetmap.org/wiki/Supermarket) e [atribuição](https://www.openstreetmap.org/copyright/attribution-guide/)
- [Overpass API](https://www.openstreetmap.org/wiki/Overpass_API)
- [STF — artigo 19 do Marco Civil](https://noticias.stf.jus.br/?p=98258) e [Conjur — acórdão](https://www.conjur.com.br/?p=871139)
