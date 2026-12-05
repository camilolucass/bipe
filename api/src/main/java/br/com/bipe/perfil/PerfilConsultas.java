package br.com.bipe.perfil;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import br.com.bipe.common.Contagem;
import br.com.bipe.perfil.PerfilDtos.Membro;
import br.com.bipe.perfil.PerfilDtos.MembroResumo;
import br.com.bipe.perfil.PerfilDtos.PerfilEstatisticas;

@Repository
public class PerfilConsultas {

    private static final String SELECT_RESUMO = """
            SELECT u.id, u.nome_exibicao, u.cidade, u.uf,
                   (SELECT COUNT(*) FROM mercado_interacao mi WHERE mi.usuario_id = u.id AND mi.visitado) AS visitados,
                   (SELECT COUNT(*) FROM avaliacao a
                    WHERE a.usuario_id = u.id AND NOT a.oculta AND a.resenha IS NOT NULL) AS resenhas,
                   (SELECT COUNT(*) FROM seguidor s WHERE s.seguido_id = u.id) AS seguidores,
                   EXISTS (SELECT 1 FROM seguidor s WHERE s.seguidor_id = :viewer AND s.seguido_id = u.id) AS eu_sigo
            FROM usuario u
            """;

    private static final String DO_ANO = """
            FROM avaliacao a
            WHERE a.usuario_id = :membro AND EXTRACT(YEAR FROM a.data_visita) = :ano
              AND (NOT a.oculta OR a.usuario_id = :viewer)
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public PerfilConsultas(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Membro> membro(Long id, Long viewer) {
        MapSqlParameterSource parametros = parametros(viewer).addValue("id", id);
        return jdbc.query("""
                SELECT u.id, u.nome_exibicao, u.bio, u.cidade, u.uf, u.criado_em,
                       (SELECT COUNT(*) FROM mercado_interacao mi WHERE mi.usuario_id = u.id AND mi.visitado) AS visitados,
                       (SELECT COUNT(DISTINCT a.mercado_id) FROM avaliacao a
                        WHERE a.usuario_id = u.id
                          AND EXTRACT(YEAR FROM a.data_visita) = EXTRACT(YEAR FROM CURRENT_DATE)) AS visitados_ano,
                       (SELECT COUNT(*) FROM avaliacao a WHERE a.usuario_id = u.id AND NOT a.oculta) AS avaliacoes,
                       (SELECT COUNT(*) FROM avaliacao a
                        WHERE a.usuario_id = u.id AND NOT a.oculta AND a.resenha IS NOT NULL) AS resenhas,
                       (SELECT COUNT(*) FROM lista l WHERE l.usuario_id = u.id AND (l.publica OR l.usuario_id = :viewer)) AS listas,
                       (SELECT COUNT(*) FROM seguidor s WHERE s.seguido_id = u.id) AS seguidores,
                       (SELECT COUNT(*) FROM seguidor s WHERE s.seguidor_id = u.id) AS seguindo,
                       (SELECT COUNT(*) FROM mercado_interacao mi WHERE mi.usuario_id = u.id AND mi.curtido) AS curtidos,
                       (SELECT COUNT(*) FROM mercado_interacao mi WHERE mi.usuario_id = u.id AND mi.quero_conhecer) AS quero,
                       EXISTS (SELECT 1 FROM seguidor s WHERE s.seguidor_id = :viewer AND s.seguido_id = u.id) AS eu_sigo,
                       EXISTS (SELECT 1 FROM seguidor s WHERE s.seguidor_id = u.id AND s.seguido_id = :viewer) AS me_segue
                FROM usuario u
                WHERE u.id = :id
                """, parametros, (rs, linha) -> new Membro(
                rs.getLong("id"),
                rs.getString("nome_exibicao"),
                rs.getString("bio"),
                rs.getString("cidade"),
                rs.getString("uf"),
                rs.getTimestamp("criado_em").toInstant(),
                new PerfilEstatisticas(
                        rs.getInt("visitados"),
                        rs.getInt("visitados_ano"),
                        rs.getInt("avaliacoes"),
                        rs.getInt("resenhas"),
                        rs.getInt("listas"),
                        rs.getInt("seguidores"),
                        rs.getInt("seguindo"),
                        rs.getInt("curtidos"),
                        rs.getInt("quero")),
                id.equals(viewer),
                rs.getBoolean("eu_sigo"),
                rs.getBoolean("me_segue"))).stream().findFirst();
    }

    public List<Long> favoritos(Long membroId) {
        return jdbc.queryForList("SELECT mercado_id FROM favorito WHERE usuario_id = :id ORDER BY posicao",
                new MapSqlParameterSource("id", membroId), Long.class);
    }

    public Map<String, Integer> distribuicao(Long membroId, Integer ano, Long viewer) {
        Map<String, Integer> distribuicao = distribuicaoVazia();
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("membro", membroId)
                .addValue("ano", ano, Types.INTEGER);
        jdbc.query("""
                SELECT ROUND(nota_media * 2) / 2 AS faixa, COUNT(*) AS qtd
                FROM (
                    SELECT DISTINCT ON (a.mercado_id) a.nota_media
                    FROM avaliacao a
                    WHERE a.usuario_id = :membro
                      AND (NOT a.oculta OR a.usuario_id = :viewer)
                      AND (CAST(:ano AS INTEGER) IS NULL OR EXTRACT(YEAR FROM a.data_visita) = :ano)
                    ORDER BY a.mercado_id, a.data_visita DESC, a.criado_em DESC
                ) ultimas
                GROUP BY faixa
                """, parametros, rs -> {
            String faixa = rs.getBigDecimal("faixa").setScale(1, RoundingMode.HALF_UP).toPlainString();
            int qtd = rs.getInt("qtd");
            distribuicao.computeIfPresent(faixa, (chave, atual) -> atual + qtd);
        });
        return distribuicao;
    }

    public List<MembroResumo> buscar(String texto, Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        String sql;
        if (texto == null || texto.isBlank()) {
            sql = SELECT_RESUMO + " ORDER BY seguidores DESC, resenhas DESC, u.id LIMIT :limite OFFSET :deslocamento";
        } else {
            parametros.addValue("texto", "%" + texto.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%");
            sql = SELECT_RESUMO + " WHERE unaccent(lower(u.nome_exibicao)) LIKE unaccent(lower(:texto))"
                    + " ORDER BY seguidores DESC, u.nome_exibicao LIMIT :limite OFFSET :deslocamento";
        }
        return jdbc.query(sql, parametros, (rs, linha) -> resumo(rs));
    }

    public List<MembroResumo> emDestaque(Long viewer, int limite) {
        MapSqlParameterSource parametros = parametros(viewer).addValue("limite", limite);
        return jdbc.query(SELECT_RESUMO + """
                 WHERE EXISTS (SELECT 1 FROM avaliacao a
                               WHERE a.usuario_id = u.id AND a.criado_em > now() - interval '30 days')
                   AND (CAST(:viewer AS BIGINT) IS NULL OR u.id <> :viewer)
                 ORDER BY (SELECT COUNT(*) FROM avaliacao a
                           WHERE a.usuario_id = u.id AND NOT a.oculta AND a.resenha IS NOT NULL
                             AND a.criado_em > now() - interval '30 days') DESC,
                          seguidores DESC
                 LIMIT :limite
                """, parametros, (rs, linha) -> resumo(rs));
    }

    public List<MembroResumo> seguidores(Long membroId, Long viewer, int limite, int deslocamento) {
        return relacao("JOIN seguidor r ON r.seguidor_id = u.id AND r.seguido_id = :membro", membroId, viewer, limite, deslocamento);
    }

    public List<MembroResumo> seguindo(Long membroId, Long viewer, int limite, int deslocamento) {
        return relacao("JOIN seguidor r ON r.seguido_id = u.id AND r.seguidor_id = :membro", membroId, viewer, limite, deslocamento);
    }

    public boolean existe(Long membroId) {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM usuario WHERE id = :id)",
                new MapSqlParameterSource("id", membroId), Boolean.class));
    }

    public Map<String, Object> resumoDoAno(Long membroId, int ano, Long viewer) {
        return jdbc.queryForMap("""
                SELECT COUNT(*) AS visitas,
                       COUNT(DISTINCT a.mercado_id) AS mercados,
                       COUNT(*) FILTER (WHERE a.revisita) AS revisitas,
                       COUNT(*) FILTER (WHERE a.resenha IS NOT NULL) AS resenhas,
                       COUNT(DISTINCT a.data_visita) AS dias,
                       AVG(a.nota_media) AS media
                """ + DO_ANO, parametrosDoAno(membroId, ano, viewer));
    }

    public int mercadosNovos(Long membroId, int ano) {
        Integer novos = jdbc.queryForObject("""
                SELECT COUNT(*) FROM (
                    SELECT MIN(a.data_visita) AS primeira FROM avaliacao a
                    WHERE a.usuario_id = :membro GROUP BY a.mercado_id
                ) p WHERE EXTRACT(YEAR FROM p.primeira) = :ano
                """, new MapSqlParameterSource().addValue("membro", membroId).addValue("ano", ano), Integer.class);
        return novos == null ? 0 : novos;
    }

    public List<Integer> porMes(Long membroId, int ano, Long viewer) {
        return serie("EXTRACT(MONTH FROM a.data_visita)::int", 12, 1, membroId, ano, viewer);
    }

    public List<Integer> porDiaDaSemana(Long membroId, int ano, Long viewer) {
        return serie("EXTRACT(DOW FROM a.data_visita)::int", 7, 0, membroId, ano, viewer);
    }

    public List<Contagem> maisVisitados(Long membroId, int ano, Long viewer, int limite) {
        return jdbc.query("SELECT a.mercado_id::text AS nome, COUNT(*) AS qtd " + DO_ANO
                        + " GROUP BY a.mercado_id ORDER BY qtd DESC, MAX(a.data_visita) DESC LIMIT :limite",
                parametrosDoAno(membroId, ano, viewer).addValue("limite", limite),
                (rs, linha) -> new Contagem(rs.getString("nome"), rs.getInt("qtd")));
    }

    public List<Contagem> marcas(Long membroId, int ano, Long viewer, int limite) {
        return jdbc.query("SELECT m.marca AS nome, COUNT(*) AS qtd "
                        + DO_ANO.replace("FROM avaliacao a", "FROM avaliacao a JOIN mercado m ON m.id = a.mercado_id")
                        + " AND m.marca IS NOT NULL GROUP BY m.marca ORDER BY qtd DESC, m.marca LIMIT :limite",
                parametrosDoAno(membroId, ano, viewer).addValue("limite", limite),
                (rs, linha) -> new Contagem(rs.getString("nome"), rs.getInt("qtd")));
    }

    public List<Contagem> tags(Long membroId, int ano, Long viewer, int limite) {
        return jdbc.query("SELECT t.tag AS nome, COUNT(*) AS qtd "
                        + DO_ANO.replace("FROM avaliacao a", "FROM avaliacao a JOIN avaliacao_tag t ON t.avaliacao_id = a.id")
                        + " GROUP BY t.tag ORDER BY qtd DESC, t.tag LIMIT :limite",
                parametrosDoAno(membroId, ano, viewer).addValue("limite", limite),
                (rs, linha) -> new Contagem(rs.getString("nome"), rs.getInt("qtd")));
    }

    static Map<String, Integer> distribuicaoVazia() {
        Map<String, Integer> distribuicao = new LinkedHashMap<>();
        for (int meias = 1; meias <= 10; meias++) {
            distribuicao.put(BigDecimal.valueOf(meias).divide(BigDecimal.valueOf(2)).setScale(1).toPlainString(), 0);
        }
        return distribuicao;
    }

    private List<Integer> serie(String expressao, int tamanho, int inicio, Long membroId, int ano, Long viewer) {
        List<Integer> valores = new ArrayList<>(Collections.nCopies(tamanho, 0));
        jdbc.query("SELECT " + expressao + " AS chave, COUNT(*) AS qtd " + DO_ANO + " GROUP BY chave",
                parametrosDoAno(membroId, ano, viewer),
                rs -> {
                    int indice = rs.getInt("chave") - inicio;
                    if (indice >= 0 && indice < tamanho) {
                        valores.set(indice, rs.getInt("qtd"));
                    }
                });
        return valores;
    }

    private List<MembroResumo> relacao(String juncao, Long membroId, Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("membro", membroId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        String sql = SELECT_RESUMO + " " + juncao + " ORDER BY r.criado_em DESC LIMIT :limite OFFSET :deslocamento";
        return jdbc.query(sql, parametros, (rs, linha) -> resumo(rs));
    }

    private static MapSqlParameterSource parametrosDoAno(Long membroId, int ano, Long viewer) {
        return parametros(viewer).addValue("membro", membroId).addValue("ano", ano);
    }

    private static MapSqlParameterSource parametros(Long viewer) {
        return new MapSqlParameterSource().addValue("viewer", viewer, Types.BIGINT);
    }

    private static MembroResumo resumo(ResultSet rs) throws SQLException {
        return new MembroResumo(
                rs.getLong("id"),
                rs.getString("nome_exibicao"),
                rs.getString("cidade"),
                rs.getString("uf"),
                rs.getInt("visitados"),
                rs.getInt("resenhas"),
                rs.getInt("seguidores"),
                rs.getBoolean("eu_sigo"));
    }
}
