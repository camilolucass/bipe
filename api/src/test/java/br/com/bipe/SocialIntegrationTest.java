package br.com.bipe;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.ZoneId;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class SocialIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>(
            DockerImageName.parse("postgis/postgis:16-3.4").asCompatibleSubstituteFor("postgres"));

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    ObjectMapper json;

    long mercadoId;
    long vizinhoId;

    @BeforeEach
    void preparar() {
        jdbc.execute("TRUNCATE denuncia, comentario, lista, avaliacao, mercado_estatistica, mercado, usuario RESTART IDENTITY CASCADE");
        mercadoId = jdbc.queryForObject("""
                INSERT INTO mercado (nome, marca, cidade, uf, latitude, longitude, osm_id)
                VALUES ('Bistek Centro', 'Bistek', 'Lauro Müller', 'SC', -28.3912, -49.3871, 'node/1')
                RETURNING id
                """, Long.class);
        vizinhoId = jdbc.queryForObject("""
                INSERT INTO mercado (nome, cidade, uf, latitude, longitude, osm_id)
                VALUES ('Mercado do Zé', 'Lauro Müller', 'SC', -28.3930, -49.3890, 'node/2')
                RETURNING id
                """, Long.class);
    }

    @Test
    void amigosCurtidasComentariosEAtividade() throws Exception {
        String ana = registrar("Ana", "ana@exemplo.com");
        String bruno = registrar("Bruno", "bruno@exemplo.com");
        long anaId = idDe("ana@exemplo.com");
        long brunoId = idDe("bruno@exemplo.com");

        mvc.perform(post("/membros/{id}/seguir", brunoId).header("Authorization", "Bearer " + ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seguidores", is(1)));

        long avaliacaoId = avaliar(bruno, mercadoId, """
                {"notaAtendimento":4.5,"notaLimpeza":4.0,"notaQualidade":5.0,"resenha":"Hortifruti caprichado",
                 "tags":["Hortifruti","Domingo de manhã"],"curtiu":true}
                """);

        mvc.perform(post("/avaliacoes/{id}/curtida", avaliacaoId).header("Authorization", "Bearer " + ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total", is(1)));
        mvc.perform(post("/avaliacoes/{id}/comentarios", avaliacaoId)
                        .header("Authorization", "Bearer " + ana)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"texto\":\"Vou conferir!\"}"))
                .andExpect(status().isCreated());

        mvc.perform(get("/avaliacoes/{id}", avaliacaoId).header("Authorization", "Bearer " + ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avaliacao.tags", containsInAnyOrder("hortifruti", "domingo-de-manhã")))
                .andExpect(jsonPath("$.avaliacao.autorCurtiu", is(true)))
                .andExpect(jsonPath("$.avaliacao.euCurti", is(true)))
                .andExpect(jsonPath("$.avaliacao.qtdComentarios", is(1)))
                .andExpect(jsonPath("$.comentarios[0].podeApagar", is(true)));

        mvc.perform(get("/mercados/{id}", mercadoId).header("Authorization", "Bearer " + ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contadores.visitas", is(1)))
                .andExpect(jsonPath("$.contadores.curtidas", is(1)))
                .andExpect(jsonPath("$.amigos[0].amigo.id", is((int) brunoId)))
                .andExpect(jsonPath("$.amigos[0].nota", is(4.5)))
                .andExpect(jsonPath("$.avaliacoesDeAmigos", hasSize(1)))
                .andExpect(jsonPath("$.minhaInteracao.visitado", is(false)))
                .andExpect(jsonPath("$.parecidos[0].id", is((int) vizinhoId)));

        mvc.perform(get("/atividade").param("escopo", "RECEBIDAS").header("Authorization", "Bearer " + bruno))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itens[*].tipo", containsInAnyOrder("COMENTOU_AVALIACAO", "CURTIU_AVALIACAO", "SEGUIU")));

        mvc.perform(get("/atividade").param("escopo", "AMIGOS").header("Authorization", "Bearer " + ana))
                .andExpect(jsonPath("$.itens[*].tipo", hasItem("AVALIOU")));

        mvc.perform(get("/membros/{id}", anaId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.membro.estatisticas.seguindo", is(1)));
    }

    @Test
    void queroConhecerSaiQuandoAVisitaEntraNoDiario() throws Exception {
        String ana = registrar("Ana", "ana@exemplo.com");

        mvc.perform(put("/mercados/{id}/interacao", mercadoId)
                        .header("Authorization", "Bearer " + ana)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"queroConhecer\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.queroConhecer", is(true)))
                .andExpect(jsonPath("$.visitado", is(false)));

        avaliar(ana, mercadoId, "{\"notaAtendimento\":3.0,\"notaLimpeza\":3.0,\"notaQualidade\":3.0}");
        long segunda = avaliar(ana, mercadoId, "{\"notaAtendimento\":4.0,\"notaLimpeza\":4.0,\"notaQualidade\":4.0}");

        mvc.perform(get("/avaliacoes/{id}", segunda))
                .andExpect(jsonPath("$.avaliacao.revisita", is(true)));

        mvc.perform(get("/mercados/{id}", mercadoId).header("Authorization", "Bearer " + ana))
                .andExpect(jsonPath("$.minhaInteracao.visitado", is(true)))
                .andExpect(jsonPath("$.minhaInteracao.queroConhecer", is(false)))
                .andExpect(jsonPath("$.minhaInteracao.minhasVisitas", is(2)))
                .andExpect(jsonPath("$.minhaInteracao.minhaNota", is(4.0)));

        mvc.perform(put("/mercados/{id}/interacao", mercadoId)
                        .header("Authorization", "Bearer " + ana)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"visitado\":false}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void listasFavoritosESeuAno() throws Exception {
        String ana = registrar("Ana", "ana@exemplo.com");
        String bruno = registrar("Bruno", "bruno@exemplo.com");
        long anaId = idDe("ana@exemplo.com");

        String criada = mvc.perform(post("/listas")
                        .header("Authorization", "Bearer " + ana)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"titulo":"Top Lauro Müller","ranqueada":true,
                                 "itens":[{"mercadoId":%d,"observacao":"O melhor hortifruti"},{"mercadoId":%d}]}
                                """.formatted(mercadoId, vizinhoId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.itens", hasSize(2)))
                .andExpect(jsonPath("$.itens[0].mercado.id", is((int) mercadoId)))
                .andExpect(jsonPath("$.minha", is(true)))
                .andReturn().getResponse().getContentAsString();
        long listaId = json.readTree(criada).get("lista").get("id").asLong();

        mvc.perform(post("/listas/{id}/curtida", listaId).header("Authorization", "Bearer " + bruno))
                .andExpect(jsonPath("$.total", is(1)));
        mvc.perform(post("/listas/{id}/itens", listaId)
                        .header("Authorization", "Bearer " + bruno)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mercadoId\":%d}".formatted(mercadoId)))
                .andExpect(status().isForbidden());

        mvc.perform(get("/mercados/{id}", mercadoId))
                .andExpect(jsonPath("$.contadores.listas", is(1)))
                .andExpect(jsonPath("$.listas[0].titulo", is("Top Lauro Müller")))
                .andExpect(jsonPath("$.listas[0].capa", hasSize(2)));

        mvc.perform(get("/eu/listas").param("mercadoId", String.valueOf(vizinhoId)).header("Authorization", "Bearer " + ana))
                .andExpect(jsonPath("$[0].contemMercado", is(true)));

        mvc.perform(put("/eu/favoritos")
                        .header("Authorization", "Bearer " + ana)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mercadoIds\":[%d,%d]}".formatted(vizinhoId, mercadoId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id", is((int) vizinhoId)));

        avaliar(ana, mercadoId, """
                {"notaAtendimento":5.0,"notaLimpeza":4.5,"notaQualidade":5.0,"resenha":"Impecável","tags":["hortifruti"]}
                """);
        int ano = LocalDate.now(ZoneId.of("America/Sao_Paulo")).getYear();
        mvc.perform(get("/membros/{id}/ano/{ano}", anaId, ano))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visitas", is(1)))
                .andExpect(jsonPath("$.mercadosNovos", is(1)))
                .andExpect(jsonPath("$.porMes", hasSize(12)))
                .andExpect(jsonPath("$.tags[0].nome", is("hortifruti")))
                .andExpect(jsonPath("$.maisVisitados[0].mercado.id", is((int) mercadoId)));

        mvc.perform(get("/membros/{id}", anaId))
                .andExpect(jsonPath("$.favoritos", hasSize(2)))
                .andExpect(jsonPath("$.listasRecentes", hasSize(1)));

        mvc.perform(get("/explorar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.melhoresAvaliados[0].id", is((int) mercadoId)))
                .andExpect(jsonPath("$.listasPopulares", hasSize(1)));

        mvc.perform(get("/mercados").param("ordem", "POPULARES").param("ocultarVisitados", "true")
                        .header("Authorization", "Bearer " + ana))
                .andExpect(jsonPath("$.itens", hasSize(1)))
                .andExpect(jsonPath("$.itens[0].id", is((int) vizinhoId)));
    }

    private long idDe(String email) {
        return jdbc.queryForObject("SELECT id FROM usuario WHERE email = ?", Long.class, email);
    }

    private String registrar(String nome, String email) throws Exception {
        String resposta = mvc.perform(post("/auth/registro")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nomeExibicao":"%s","email":"%s","senha":"senha-segura-123","aceiteTermos":true}
                                """.formatted(nome, email)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(resposta).get("token").asText();
    }

    private long avaliar(String token, long mercado, String corpo) throws Exception {
        String resposta = mvc.perform(post("/mercados/{id}/avaliacoes", mercado)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(resposta).get("id").asLong();
    }
}
