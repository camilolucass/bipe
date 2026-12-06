# Bipe

O "Letterboxd dos mercados": avalie supermercados do Brasil em 3 tópicos, escreva uma resenha e descubra os melhores mercados perto de você. O nome vem do *bipe* do caixa: cada avaliação é um bipe no mercado.

| Pasta | O que é | Status |
| --- | --- | --- |
| `api/` | API REST em Spring Boot 3 + Java 21 + PostgreSQL/PostGIS | 2ª entrega: camada social estilo Letterboxd |
| `mobile/` | App em React Native (Expo SDK 58 + Expo Router) | 2ª versão: Início, Buscar, Bipar, Atividade e Perfil |

A especificação completa está em [`docs/ESPECIFICACAO.md`](docs/ESPECIFICACAO.md) e o resumo técnico em [`docs/SPEC.md`](docs/SPEC.md). O contexto para o Claude Code está em [`CLAUDE.md`](CLAUDE.md) e o sistema visual em [`DESIGN.md`](DESIGN.md).

## O que dá para fazer (igual ao Letterboxd, trocando filme por mercado)

| No Letterboxd | No Bipe |
| --- | --- |
| Marcar filme como visto (olho) | **Visitei** — entra sozinho quando você bipa |
| Curtir o filme (coração) | **Curtir** o mercado, também direto ao bipar |
| Watchlist | **Quero conhecer** — sai da lista quando você visita |
| Log no diário com data, nota, review, tags, rewatch | **Bipar**: data da visita, 3 notas, resenha, tags, curtiu; a 2ª visita fica marcada como **revisita** |
| Página do filme | Página do mercado: contadores (visitas, curtidas, listas, querem ir), sua nota, amigos que foram, histograma, tags, resenhas de amigos/populares/recentes, listas e mercados por perto |
| Curtir e comentar reviews | Curtir e comentar avaliações |
| Listas (ranqueadas, públicas) | Listas ranqueadas ou não, públicas ou privadas, com curtidas e comentários |
| Perfil com 4 favoritos | Perfil com 4 mercados favoritos, números, histograma, resenhas, listas |
| Seguir e feed de atividade | Seguir + Atividade (Amigos, Você, Recebidas) |
| Home com populares e reviews | Início: populares da semana, novidades dos amigos, resenhas e listas populares, mais bem avaliados |
| Year in Review | **Seu ano no mercado**: idas, mercados novos, revisitas, mês a mês, dia da semana, redes e tags favoritas |

## Como avaliar um mercado

Cada avaliação tem 3 tópicos de **0,5 a 5 estrelas** (meia estrela) e uma resenha opcional:

| Tópico | O que mede |
| --- | --- |
| Atendimento | Caixa, fila, educação, ajuda dos funcionários |
| Limpeza e estrutura | Limpeza, organização, estacionamento, conforto |
| Qualidade e variedade | Frescor do hortifrúti e açougue, mix de produtos |

- **Nota da avaliação** = média dos 3 tópicos, com uma casa decimal.
- **Nota do mercado** = média das avaliações, contando só a mais recente de cada pessoa.
- **Ranking** = média bayesiana `(C × m + soma das notas) / (C + n)`, para que 1 avaliação 5,0 não passe à frente de 200 avaliações 4,6.

## Rodando a API

Pré-requisitos: Java 21, Maven 3.9+ e Docker.

```bash
docker compose up -d
cd api
mvn spring-boot:run
```

A API sobe em `http://localhost:8080`. O Flyway cria as tabelas na primeira execução.

No IntelliJ: **File → Open** na pasta `api/`, aguarde o Maven baixar as dependências e rode `BipeApplication`.

### Variáveis de ambiente

| Variável | Padrão | Uso |
| --- | --- | --- |
| `BIPE_DB_URL` | `jdbc:postgresql://localhost:5432/bipe` | Banco |
| `BIPE_DB_USER` / `BIPE_DB_PASSWORD` | `bipe` / `bipe` | Banco |
| `BIPE_JWT_SECRET` | segredo de desenvolvimento | Assinatura do JWT (mínimo 32 caracteres; troque em produção) |
| `BIPE_OVERPASS_URL` | `https://overpass-api.de/api/interpreter` | Importação do OpenStreetMap |

### Testes

```bash
cd api
mvn test
```

Os testes de integração usam Testcontainers com a imagem `postgis/postgis` e são pulados quando o Docker não está disponível.

## Endpoints

| Método e rota | Acesso | Função |
| --- | --- | --- |
| `POST /auth/registro` · `POST /auth/login` | público | Criar conta e entrar (JWT) |
| `GET /explorar?uf=&cidade=` | público | Início: populares da semana, resenhas e listas populares, novidades dos amigos, melhores e membros em destaque |
| `GET /mercados?q=&cidade=&uf=&marca=&tipo=&ordem=&ocultarVisitados=` | público | Navegar e buscar; `ordem` = `RANKING`, `NOTA`, `POPULARES`, `SEMANA`, `CURTIDOS` ou `NOME` |
| `GET /mercados/marcas` | público | Redes com mais lojas |
| `GET /mercados/proximos?lat=&lng=&raio=&ordem=` | público | Raio de 1, 3, 5 ou 10 km |
| `GET /mercados/{id}` | público | Página completa do mercado (com o seu estado quando logado) |
| `GET /mercados/{id}/avaliacoes?ordem=POPULARES\|RECENTES\|AMIGOS` | público | Resenhas paginadas |
| `GET /mercados/{id}/listas` | público | Listas públicas com o mercado |
| `PUT /mercados/{id}/interacao` | logado | `{visitado, curtido, queroConhecer}` (envie só o que muda) |
| `POST /mercados/{id}/avaliacoes` | logado | Bipar |
| `GET /avaliacoes/{id}` | público | Avaliação com comentários |
| `PUT` / `DELETE /avaliacoes/{id}` | autor | Editar ou apagar |
| `POST` / `DELETE /avaliacoes/{id}/curtida` | logado | Curtir ou descurtir |
| `POST /avaliacoes/{id}/comentarios` · `DELETE /comentarios/{id}` | logado | Comentar e apagar (autor, dono do alvo ou moderador) |
| `POST /avaliacoes/{id}/denuncias` | logado | Denunciar |
| `GET /listas?q=` · `POST /listas` | público · logado | Buscar ou criar lista |
| `GET` / `PUT` / `DELETE /listas/{id}` | público · dono | Ver, editar (itens na ordem enviada) ou apagar |
| `POST /listas/{id}/itens` · `DELETE /listas/{id}/itens/{mercadoId}` | dono | Pôr ou tirar mercado |
| `POST` / `DELETE /listas/{id}/curtida` · `POST /listas/{id}/comentarios` | logado | Curtir e comentar lista |
| `GET /eu` · `PUT /eu` · `PUT /eu/favoritos` · `GET /eu/listas?mercadoId=` · `GET /eu/diario` | logado | Meu perfil, favoritos, minhas listas e diário |
| `GET /membros?q=` · `GET /membros/{id}` | público | Buscar pessoas e ver perfil |
| `GET /membros/{id}/diario`, `/resenhas`, `/mercados`, `/quero-conhecer`, `/listas`, `/curtidas/mercados`, `/curtidas/resenhas`, `/curtidas/listas`, `/seguidores`, `/seguindo`, `/atividade` | público | Seções do perfil |
| `GET /membros/{id}/ano/{ano}` | público | Seu ano no mercado |
| `POST` / `DELETE /membros/{id}/seguir` | logado | Seguir |
| `GET /atividade?escopo=AMIGOS\|EU\|RECEBIDAS` | logado | Feed de atividade |
| `GET /moderacao/denuncias` / `PATCH /moderacao/denuncias/{id}` | moderador | Fila e decisão (`OCULTAR`, `REJEITAR`, `RESTAURAR`) |
| `POST /admin/importacoes/osm?uf=SC&cidades=` | moderador | Importar mercados do OpenStreetMap: a UF inteira ou só as cidades informadas |
| `POST /admin/importacoes/piloto` · `GET /piloto` | moderador · público | Importar e consultar a região piloto (Lauro Müller e Orleans, SC) |

Envie o token assim: `Authorization: Bearer <token>`.

### Exemplo de avaliação

```http
POST /mercados/42/avaliacoes
Authorization: Bearer eyJ...
Content-Type: application/json

{
  "notaAtendimento": 4.5,
  "notaLimpeza": 5.0,
  "notaQualidade": 2.5,
  "resenha": "Atendimento rápido, mas o hortifrúti estava fraco.",
  "dataVisita": "2026-12-05",
  "tags": ["hortifruti", "domingo"],
  "curtiu": false
}
```

## Primeiro moderador e importação

```sql
UPDATE usuario SET papel = 'MODERADOR' WHERE email = 'seu@email.com';
```

Faça login de novo para o token trazer o papel e chame `POST /admin/importacoes/piloto`. A região piloto fica em `bipe.piloto` no `application.yml`.

## Dados de terceiros

Os mercados vêm do OpenStreetMap: © OpenStreetMap contributors, licença [ODbL](https://www.openstreetmap.org/copyright). O app deve exibir essa atribuição onde mostrar esses dados.
