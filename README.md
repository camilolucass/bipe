# Bipe

O "Letterboxd dos mercados": avalie supermercados do Brasil em 3 tópicos, escreva uma resenha e descubra os melhores mercados perto de você. O nome vem do *bipe* do caixa: cada avaliação é um bipe no mercado.

| Pasta | O que é | Status |
| --- | --- | --- |
| `api/` | API REST em Spring Boot 3 + Java 21 + PostgreSQL/PostGIS | 1ª entrega |
| `mobile/` | App em React Native (Expo SDK 58 + Expo Router) | 1ª versão: login, perto de mim, busca, mercado, bipar, diário |

A especificação completa está em [`docs/ESPECIFICACAO.md`](docs/ESPECIFICACAO.md); o resumo técnico para o Claude Code, em [`docs/SPEC.md`](docs/SPEC.md).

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
| `POST /auth/registro` | público | Criar conta (`nomeExibicao`, `email`, `senha`, `aceiteTermos`) |
| `POST /auth/login` | público | Entrar e receber o JWT |
| `GET /mercados?q=&cidade=&uf=` | público | Buscar por nome (ignora acentos), cidade ou UF |
| `GET /mercados/proximos?lat=&lng=&raio=&ordem=` | público | Mercados no raio (1000, 3000, 5000 ou 10000 m), por `DISTANCIA` ou `NOTA` |
| `GET /mercados/{id}` | público | Detalhe, notas por tópico, distribuição de estrelas e avaliações recentes |
| `GET /mercados/{id}/avaliacoes` | público | Avaliações paginadas |
| `POST /mercados/{id}/avaliacoes` | logado | Avaliar |
| `PUT /avaliacoes/{id}` / `DELETE /avaliacoes/{id}` | autor | Editar ou apagar |
| `POST /avaliacoes/{id}/denuncias` | logado | Denunciar |
| `GET /eu/diario` | logado | Diário com as minhas visitas |
| `GET /moderacao/denuncias` / `PATCH /moderacao/denuncias/{id}` | moderador | Fila e decisão (`OCULTAR`, `REJEITAR`, `RESTAURAR`) |
| `POST /admin/importacoes/osm?uf=SC` | moderador | Importar mercados de uma UF do OpenStreetMap |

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
  "dataVisita": "2026-12-05"
}
```

## Primeiro moderador e importação

```sql
UPDATE usuario SET papel = 'MODERADOR' WHERE email = 'seu@email.com';
```

Faça login de novo para o token trazer o papel e chame `POST /admin/importacoes/osm?uf=SC`.

## Dados de terceiros

Os mercados vêm do OpenStreetMap: © OpenStreetMap contributors, licença [ODbL](https://www.openstreetmap.org/copyright). O app deve exibir essa atribuição onde mostrar esses dados.
