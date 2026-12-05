package br.com.bipe.avaliacao;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.sql.Types;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import br.com.bipe.avaliacao.AvaliacaoDtos.Autor;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.avaliacao.AvaliacaoDtos.ComentarioResponse;
import br.com.bipe.avaliacao.AvaliacaoDtos.OrdemAvaliacoes;

@Repository
public class AvaliacaoConsultas {

    private static final String SELECT = """
            SELECT a.id, a.mercado_id, m.nome AS mercado_nome, a.usuario_id, u.nome_exibicao,
                   a.nota_atendimento, a.nota_limpeza, a.nota_qualidade, a.nota_media,
                   a.resenha, a.data_visita, a.revisita, a.criado_em, a.atualizado_em,
                   (SELECT string_agg(t.tag, ',' ORDER BY t.tag) FROM avaliacao_tag t WHERE t.avaliacao_id = a.id) AS tags,
                   (SELECT COUNT(*) FROM avaliacao_curtida c WHERE c.avaliacao_id = a.id) AS qtd_curtidas,
                   (SELECT COUNT(*) FROM comentario co WHERE co.avaliacao_id = a.id AND NOT co.oculto) AS qtd_comentarios,
                   EXISTS (SELECT 1 FROM avaliacao_curtida c WHERE c.avaliacao_id = a.id AND c.usuario_id = :viewer) AS eu_curti,
                   COALESCE(mi.curtido, FALSE) AS autor_curtiu
            FROM avaliacao a
            JOIN usuario u ON u.id = a.usuario_id
            JOIN mercado m ON m.id = a.mercado_id
            LEFT JOIN mercado_interacao mi ON mi.usuario_id = a.usuario_id AND mi.mercado_id = a.mercado_id
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public AvaliacaoConsultas(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<AvaliacaoResponse> porMercado(Long mercadoId, OrdemAvaliacoes ordem, Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("mercadoId", mercadoId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        String filtroAmigos = ordem == OrdemAvaliacoes.AMIGOS
                ? " AND a.usuario_id IN (SELECT s.seguido_id FROM seguidor s WHERE s.seguidor_id = :viewer)"
                : "";
        String ordenacao = ordem == OrdemAvaliacoes.POPULARES
                ? "qtd_curtidas DESC, criado_em DESC"
                : "criado_em DESC";
        return jdbc.query(SELECT + " WHERE a.mercado_id = :mercadoId AND NOT a.oculta AND a.resenha IS NOT NULL" + filtroAmigos
                + " ORDER BY " + ordenacao + " LIMIT :limite OFFSET :deslocamento", parametros, (rs, linha) -> mapear(rs));
    }

    public List<AvaliacaoResponse> porUsuario(Long usuarioId, boolean apenasComResenha, Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("usuarioId", usuarioId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        String filtroResenha = apenasComResenha ? " AND a.resenha IS NOT NULL" : "";
        String filtroOcultas = usuarioId.equals(viewer) ? "" : " AND NOT a.oculta";
        return jdbc.query(SELECT + " WHERE a.usuario_id = :usuarioId" + filtroResenha + filtroOcultas
                + " ORDER BY a.data_visita DESC, a.criado_em DESC LIMIT :limite OFFSET :deslocamento",
                parametros, (rs, linha) -> mapear(rs));
    }

    public List<AvaliacaoResponse> popularesDoUsuario(Long usuarioId, Long viewer, int limite) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("usuarioId", usuarioId)
                .addValue("limite", limite);
        return jdbc.query(SELECT + """
                 WHERE a.usuario_id = :usuarioId AND NOT a.oculta AND a.resenha IS NOT NULL
                 ORDER BY qtd_curtidas DESC, qtd_comentarios DESC, a.criado_em DESC LIMIT :limite
                """, parametros, (rs, linha) -> mapear(rs));
    }

    public List<AvaliacaoResponse> curtidasPor(Long usuarioId, Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("usuarioId", usuarioId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        return jdbc.query(SELECT + """
                 JOIN avaliacao_curtida cu ON cu.avaliacao_id = a.id AND cu.usuario_id = :usuarioId
                 WHERE NOT a.oculta
                 ORDER BY cu.criado_em DESC LIMIT :limite OFFSET :deslocamento
                """, parametros, (rs, linha) -> mapear(rs));
    }

    public List<AvaliacaoResponse> deQuemSigo(Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        return jdbc.query(SELECT + """
                 WHERE NOT a.oculta
                   AND a.usuario_id IN (SELECT s.seguido_id FROM seguidor s WHERE s.seguidor_id = :viewer)
                 ORDER BY a.criado_em DESC LIMIT :limite OFFSET :deslocamento
                """, parametros, (rs, linha) -> mapear(rs));
    }

    public List<AvaliacaoResponse> populares(int dias, String uf, String cidade, Long viewer, int limite) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("dias", dias)
                .addValue("limite", limite);
        StringBuilder filtros = new StringBuilder(
                " WHERE NOT a.oculta AND a.resenha IS NOT NULL AND a.criado_em > now() - make_interval(days => :dias)");
        if (uf != null && !uf.isBlank()) {
            filtros.append(" AND m.uf = :uf");
            parametros.addValue("uf", uf.trim().toUpperCase());
        }
        if (cidade != null && !cidade.isBlank()) {
            filtros.append(" AND unaccent(lower(m.cidade)) = unaccent(lower(:cidade))");
            parametros.addValue("cidade", cidade.trim());
        }
        return jdbc.query(SELECT + filtros + " ORDER BY qtd_curtidas DESC, qtd_comentarios DESC, criado_em DESC LIMIT :limite",
                parametros, (rs, linha) -> mapear(rs));
    }

    public List<AvaliacaoResponse> melhoresDoAno(Long usuarioId, int ano, Long viewer, int limite) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("usuarioId", usuarioId)
                .addValue("ano", ano)
                .addValue("limite", limite);
        return jdbc.query(SELECT + """
                 WHERE a.usuario_id = :usuarioId AND EXTRACT(YEAR FROM a.data_visita) = :ano
                   AND (NOT a.oculta OR a.usuario_id = :viewer)
                 ORDER BY a.nota_media DESC, a.data_visita DESC LIMIT :limite
                """, parametros, (rs, linha) -> mapear(rs));
    }

    public Optional<AvaliacaoResponse> porId(Long id, Long viewer) {
        return jdbc.query(SELECT + " WHERE a.id = :id AND (NOT a.oculta OR a.usuario_id = :viewer)", parametros(viewer).addValue("id", id),
                (rs, linha) -> mapear(rs)).stream().findFirst();
    }

    public List<ComentarioResponse> comentariosDaAvaliacao(Long avaliacaoId, Long viewer, boolean moderador) {
        return comentarios("co.avaliacao_id = :alvo", "av.usuario_id", avaliacaoId, viewer, moderador);
    }

    public List<ComentarioResponse> comentariosDaLista(Long listaId, Long viewer, boolean moderador) {
        return comentarios("co.lista_id = :alvo", "l.usuario_id", listaId, viewer, moderador);
    }

    private List<ComentarioResponse> comentarios(String filtro, String donoDoAlvo, Long alvoId, Long viewer, boolean moderador) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("alvo", alvoId)
                .addValue("moderador", moderador);
        return jdbc.query("""
                SELECT co.id, co.texto, co.criado_em, u.id AS autor_id, u.nome_exibicao,
                       (co.usuario_id = :viewer OR %s = :viewer OR :moderador) AS pode_apagar
                FROM comentario co
                JOIN usuario u ON u.id = co.usuario_id
                LEFT JOIN avaliacao av ON av.id = co.avaliacao_id
                LEFT JOIN lista l ON l.id = co.lista_id
                WHERE %s AND NOT co.oculto
                ORDER BY co.criado_em
                """.formatted(donoDoAlvo, filtro), parametros, (rs, linha) -> new ComentarioResponse(
                rs.getLong("id"),
                new Autor(rs.getLong("autor_id"), rs.getString("nome_exibicao")),
                rs.getString("texto"),
                rs.getTimestamp("criado_em").toInstant(),
                rs.getBoolean("pode_apagar")));
    }

    static MapSqlParameterSource parametros(Long viewer) {
        return new MapSqlParameterSource().addValue("viewer", viewer, Types.BIGINT);
    }

    static AvaliacaoResponse mapear(ResultSet rs) throws SQLException {
        Timestamp criadoEm = rs.getTimestamp("criado_em");
        Timestamp atualizadoEm = rs.getTimestamp("atualizado_em");
        String tags = rs.getString("tags");
        return new AvaliacaoResponse(
                rs.getLong("id"),
                rs.getLong("mercado_id"),
                rs.getString("mercado_nome"),
                new Autor(rs.getLong("usuario_id"), rs.getString("nome_exibicao")),
                rs.getBigDecimal("nota_atendimento"),
                rs.getBigDecimal("nota_limpeza"),
                rs.getBigDecimal("nota_qualidade"),
                rs.getBigDecimal("nota_media"),
                rs.getString("resenha"),
                rs.getDate("data_visita").toLocalDate(),
                rs.getBoolean("revisita"),
                tags == null ? List.of() : Arrays.asList(tags.split(",")),
                rs.getBoolean("autor_curtiu"),
                rs.getInt("qtd_curtidas"),
                rs.getInt("qtd_comentarios"),
                rs.getBoolean("eu_curti"),
                criadoEm.toInstant(),
                atualizadoEm.toInstant().isAfter(criadoEm.toInstant().plusSeconds(1)));
    }
}
