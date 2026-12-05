package br.com.bipe;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class FluxoAvaliacaoIntegrationTest {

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

    @BeforeEach
    void limparECriarMercado() {
        jdbc.execute("TRUNCATE denuncia, comentario, lista, avaliacao, mercado_estatistica, mercado, usuario RESTART IDENTITY CASCADE");
        mercadoId = jdbc.queryForObject("""
                INSERT INTO mercado (nome, cidade, uf, latitude, longitude, osm_id)
                VALUES ('Mercado São João Teste', 'Lauro Müller', 'SC', -28.3912, -49.3871, 'node/1')
                RETURNING id
                """, Long.class);
    }

    @Test
    void contaSoAUltimaAvaliacaoDeCadaUsuarioNaNotaDoMercado() throws Exception {
        String ana = registrar("Ana", "ana@exemplo.com");
        String bruno = registrar("Bruno", "bruno@exemplo.com");

        avaliar(ana, "2.0", "2.0", "2.0", "2026-11-01");
        avaliar(ana, "4.5", "5.0", "2.5", "2026-12-01");
        avaliar(bruno, "3.0", "3.0", "3.0", "2026-12-02");

        mvc.perform(get("/mercados/{id}", mercadoId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estatisticas.qtdAvaliacoes", is(2)))
                .andExpect(jsonPath("$.estatisticas.notaGeral", is(3.5)))
                .andExpect(jsonPath("$.estatisticas.notaLimpeza", is(4.0)))
                .andExpect(jsonPath("$.estatisticas.poucasAvaliacoes", is(true)))
                .andExpect(jsonPath("$.distribuicaoEstrelas['4.0']", is(1)))
                .andExpect(jsonPath("$.distribuicaoEstrelas['3.0']", is(1)))
                .andExpect(jsonPath("$.avaliacoesRecentes", hasSize(3)));
    }

    @Test
    void recusaNotaQueNaoEhMeiaEstrela() throws Exception {
        String ana = registrar("Ana", "ana@exemplo.com");
        mvc.perform(post("/mercados/{id}/avaliacoes", mercadoId)
                        .header("Authorization", "Bearer " + ana)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo("4.3", "5.0", "3.0", null)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void exigeLoginParaAvaliar() throws Exception {
        mvc.perform(post("/mercados/{id}/avaliacoes", mercadoId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo("4.0", "4.0", "4.0", null)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void soOAutorEditaAAvaliacao() throws Exception {
        String ana = registrar("Ana", "ana@exemplo.com");
        String bruno = registrar("Bruno", "bruno@exemplo.com");
        long avaliacaoId = avaliar(ana, "4.0", "4.0", "4.0", null);

        mvc.perform(put("/avaliacoes/{id}", avaliacaoId)
                        .header("Authorization", "Bearer " + bruno)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo("1.0", "1.0", "1.0", null)))
                .andExpect(status().isForbidden());
    }

    @Test
    void encontraMercadoNoRaioEPelaBuscaSemAcento() throws Exception {
        mvc.perform(get("/mercados/proximos").param("lat", "-28.3950").param("lng", "-49.3900").param("raio", "1000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nome", is("Mercado São João Teste")));

        mvc.perform(get("/mercados/proximos").param("lat", "-27.5954").param("lng", "-48.5480").param("raio", "10000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mvc.perform(get("/mercados").param("q", "sao joao"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itens", hasSize(1)));
    }

    @Test
    void moderadorOcultaAvaliacaoDenunciadaETiraDaMedia() throws Exception {
        String ana = registrar("Ana", "ana@exemplo.com");
        String bruno = registrar("Bruno", "bruno@exemplo.com");
        registrar("Mod", "mod@exemplo.com");
        jdbc.update("UPDATE usuario SET papel = 'MODERADOR' WHERE email = 'mod@exemplo.com'");
        String moderador = entrar("mod@exemplo.com");

        long avaliacaoId = avaliar(ana, "1.0", "1.0", "1.0", null);
        avaliar(bruno, "5.0", "5.0", "5.0", null);

        String denuncia = mvc.perform(post("/avaliacoes/{id}/denuncias", avaliacaoId)
                        .header("Authorization", "Bearer " + bruno)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"OFENSA\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long denunciaId = json.readTree(denuncia).get("id").asLong();

        mvc.perform(get("/moderacao/denuncias").header("Authorization", "Bearer " + bruno))
                .andExpect(status().isForbidden());

        mvc.perform(patch("/moderacao/denuncias/{id}", denunciaId)
                        .header("Authorization", "Bearer " + moderador)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"acao\":\"OCULTAR\"}"))
                .andExpect(status().isNoContent());

        mvc.perform(get("/mercados/{id}", mercadoId))
                .andExpect(jsonPath("$.estatisticas.qtdAvaliacoes", is(1)))
                .andExpect(jsonPath("$.estatisticas.notaGeral", is(5.0)));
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

    private String entrar(String email) throws Exception {
        String resposta = mvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"senha\":\"senha-segura-123\"}".formatted(email)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(resposta).get("token").asText();
    }

    private long avaliar(String token, String atendimento, String limpeza, String qualidade, String data)
            throws Exception {
        String resposta = mvc.perform(post("/mercados/{id}/avaliacoes", mercadoId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo(atendimento, limpeza, qualidade, data)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode avaliacao = json.readTree(resposta);
        return avaliacao.get("id").asLong();
    }

    private static String corpo(String atendimento, String limpeza, String qualidade, String data) {
        String dataVisita = data == null ? "null" : "\"" + data + "\"";
        return """
                {"notaAtendimento":%s,"notaLimpeza":%s,"notaQualidade":%s,"resenha":"Teste","dataVisita":%s}
                """.formatted(atendimento, limpeza, qualidade, dataVisita);
    }
}
