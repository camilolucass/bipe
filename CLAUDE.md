# Bipe

"Letterboxd dos mercados": app para avaliar supermercados do Brasil. Cada avaliação ("bipe") tem 3 notas de 0,5 a 5 estrelas (Atendimento, Limpeza e estrutura, Qualidade e variedade) e uma resenha opcional. O resto copia o Letterboxd, trocando filme por mercado: visitei, curtir, quero conhecer, diário, listas, seguir, atividade, 4 favoritos e "Seu ano no mercado".

Dono do projeto: Lucas (estudante de Sistemas de Informação, usa IntelliJ no Windows). Fale sempre em português do Brasil, de forma simples, prática e em passos.

## Estrutura

| Pasta | O que é |
| --- | --- |
| `api/` | Spring Boot 3.5, Java 21, Maven, PostgreSQL 16 + PostGIS, Flyway, JWT |
| `mobile/` | Expo SDK 58, React Native 0.88, Expo Router, TypeScript (tem `CLAUDE.md` próprio) |
| `docs/ESPECIFICACAO.md` | Especificação completa do produto |
| `docs/SPEC.md` | Resumo técnico e status |
| `DESIGN.md` | Sistema visual "cupom fiscal" vindo do Claude Design |
| `docker-compose.yml` | Banco `postgis/postgis:16-3.4` (banco, usuário e senha `bipe`) |

## Comandos

```bash
docker compose up -d                 # banco
cd api && mvn spring-boot:run        # API em http://localhost:8080
cd api && mvn test                   # testes (integração usa Testcontainers e precisa do Docker)
cd mobile && npm install             # .npmrc usa legacy-peer-deps
cd mobile && npx expo start          # app no Expo Go (sem .env usa o IP do PC na porta 8080)
cd mobile && npx tsc --noEmit && npx expo lint
```

Primeiro moderador: `UPDATE usuario SET papel = 'MODERADOR' WHERE email = '...';` e entrar de novo. Para importar os mercados da cidade-piloto: `POST /admin/importacoes/piloto` (ou `POST /admin/importacoes/osm?uf=SC&cidades=Orleans` para cidades avulsas; sem `cidades` importa a UF inteira).

## Regras do projeto

- Código sem comentários. Nomes de classes, métodos, variáveis e textos em português, como no resto do código.
- Antes de dizer que terminou: `mvn test` na API; `npx tsc --noEmit` e `npx expo lint` no app.
- Commits em português, no branch `main`, só quando o Lucas pedir.

### API (`br.com.bipe`)

- Pacotes por assunto: `auth`, `usuario`, `mercado`, `avaliacao`, `social`, `lista`, `perfil`, `atividade`, `explorar`, `moderacao`, `importacao`, `common`, `config`.
- Leitura com SQL em classes `*Consultas` (`NamedParameterJdbcTemplate`); escrita em `*Service` (JPA para `Avaliacao`, `Usuario` e `Denuncia`, JDBC para o resto).
- Migrações: `V1__schema_inicial.sql` e `V2__social.sql` já estão no GitHub. Mudança de banco é sempre um arquivo novo (`V3__...`), nunca edição das antigas.
- Erros: lance `NaoEncontradoException`, `RegraNegocioException` (422), `AcessoNegadoException` (403) ou `LimiteExcedidoException` (429). O `ApiExceptionHandler` devolve `ProblemDetail`.
- GETs de mercados, avaliações, listas, membros e `/explorar` são públicos e aceitam token opcional: use `UsuarioAtual.idOuNulo(jwt)` ou `UsuarioAtual.opcional(jwt)`. O resto exige login (`UsuarioAtual.de(jwt)`).
- Paginação: consulte `tamanho + 1` itens e devolva `Pagina.de(itens, pagina, tamanho)`.
- Regras de nota: `NotaCalculadora` (meia estrela, média com 1 casa) e `EstatisticaService` (conta só a avaliação mais recente de cada pessoa; ranking por média bayesiana com `bipe.ranking.peso-confianca` e `media-padrao`).
- Interações com o mercado ficam em `mercado_interacao` via `InteracaoService`: bipar marca visitado (e curtido, se `curtiu`) e tira "quero conhecer"; não dá para desmarcar visitado se há avaliação.

### App (`mobile/`)

Veja `mobile/CLAUDE.md`.

## Estado em 06/12/2026

Feito e enviado ao GitHub (`camilolucass/bipe`):
- API completa do MVP + camada social estilo Letterboxd (curtidas, comentários, listas, seguir, perfil, atividade, explorar, Seu ano).
- App com abas Início, Buscar, Bipar, Atividade e Perfil e todas as telas de detalhe.
- Visual do Claude Design aplicado no app (passo 2): cores ajustadas, fontes Space Grotesk/Inter/JetBrains Mono via `useFonts`, barra de abas com "Bipar" em destaque, picote (`<Picote />` e `<Secao picote>`), Início com saudação e região, "Seu ano" como cupom.
- Cidade-piloto (passo 3): Lauro Müller e Orleans (SC), em `bipe.piloto` no `application.yml`. `GET /piloto` é público e o Início filtra pela UF do piloto (toque na região mostra o Brasil todo).

Verificado no PC do Lucas em 06/12/2026 (Windows, IntelliJ, Docker Desktop com Engine 29):
- `mvn test`: 36 testes, 0 falhas, incluindo os de integração com Testcontainers. O Docker 29 exige Testcontainers 1.21.4 ou mais novo (fixado no `pom.xml`).
- `docker compose up -d` e `mvn spring-boot:run`: API no ar em `http://localhost:8080`.
- Importação do piloto contra o Overpass de verdade: 6 mercados (4 em Orleans, 2 em Lauro Müller), todos com cidade e tipo, nenhum com endereço (o OpenStreetMap não tem `addr:street` para eles).
- Conta de teste com papel MODERADOR no banco local; e-mail e senha em `api/.env` (fora do Git).

**Ainda não foi feito:** abrir o app num celular.

## Próximos passos (nesta ordem)

1. Abrir o app no celular: `cd mobile`, `npm install`, `npx expo start` e ler o QR com o Expo Go (celular e PC na mesma rede; liberar Java e Node no firewall do Windows). Conferir se os 6 mercados do piloto aparecem.
2. Endereço dos mercados do piloto: o OSM não tem. Decidir entre preencher à mão pela moderação, buscar por geocodificação reversa (Nominatim) ou deixar o usuário sugerir. Listar os mercados de Lauro Müller e Orleans que faltam no OSM para o "não achei meu mercado".
3. Revisar o visual no celular contra o canvas do Claude Design e ajustar o que destoar.
4. Antes de lançar: login com Google, exportar e apagar conta (LGPD), "não achei meu mercado" (RF11), peso zero para contas com menos de 24 h, ícone e splash.
5. Colocar no ar: hospedar API + Postgres com PostGIS, build de teste com EAS, 10 a 20 testadores.

## Decisões em aberto

Se o piloto ganha cidades vizinhas (Urussanga, Braço do Norte, São Ludgero, Grão-Pará); se atacarejos, hortifrútis e conveniência entram no catálogo; o que acontece com a avaliação quando a conta é apagada; valor de C na média bayesiana; registro da marca no INPI; monetização.
