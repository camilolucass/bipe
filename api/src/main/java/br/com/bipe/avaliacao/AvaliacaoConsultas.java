package br.com.bipe.avaliacao;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import br.com.bipe.avaliacao.AvaliacaoDtos.Autor;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;

@Repository
public class AvaliacaoConsultas {

    private static final String SELECT = """
            SELECT a.id, a.mercado_id, m.nome AS mercado_nome, a.usuario_id, u.nome_exibicao,
                   a.nota_atendimento, a.nota_limpeza, a.nota_qualidade, a.nota_media,
                   a.resenha, a.data_visita, a.criado_em, a.atualizado_em
            FROM avaliacao a
            JOIN usuario u ON u.id = a.usuario_id
            JOIN mercado m ON m.id = a.mercado_id
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public AvaliacaoConsultas(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<AvaliacaoResponse> porMercado(Long mercadoId, int limite, int deslocamento) {
        return jdbc.query(SELECT + """
                WHERE a.mercado_id = :mercadoId AND NOT a.oculta
                ORDER BY a.criado_em DESC
                LIMIT :limite OFFSET :deslocamento
                """, new MapSqlParameterSource()
                .addValue("mercadoId", mercadoId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento), (rs, linha) -> mapear(rs));
    }

    public List<AvaliacaoResponse> porUsuario(Long usuarioId, int limite, int deslocamento) {
        return jdbc.query(SELECT + """
                WHERE a.usuario_id = :usuarioId
                ORDER BY a.data_visita DESC, a.criado_em DESC
                LIMIT :limite OFFSET :deslocamento
                """, new MapSqlParameterSource()
                .addValue("usuarioId", usuarioId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento), (rs, linha) -> mapear(rs));
    }

    public Optional<AvaliacaoResponse> porId(Long id) {
        return jdbc.query(SELECT + " WHERE a.id = :id", new MapSqlParameterSource("id", id),
                (rs, linha) -> mapear(rs)).stream().findFirst();
    }

    private AvaliacaoResponse mapear(ResultSet rs) throws SQLException {
        Timestamp criadoEm = rs.getTimestamp("criado_em");
        Timestamp atualizadoEm = rs.getTimestamp("atualizado_em");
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
                criadoEm.toInstant(),
                atualizadoEm.toInstant().isAfter(criadoEm.toInstant().plusSeconds(1)));
    }
}
