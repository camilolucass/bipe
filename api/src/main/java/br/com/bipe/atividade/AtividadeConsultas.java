package br.com.bipe.atividade;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import br.com.bipe.atividade.AtividadeDtos.Escopo;
import br.com.bipe.atividade.AtividadeDtos.Evento;
import br.com.bipe.atividade.AtividadeDtos.TipoEvento;
import br.com.bipe.avaliacao.AvaliacaoDtos.Autor;
import br.com.bipe.mercado.MercadoDtos.MercadoMini;

@Repository
public class AtividadeConsultas {

    private static final String EVENTOS = """
            WITH eventos AS (
                SELECT 'AVALIOU' AS tipo, a.criado_em AS quando, a.usuario_id AS ator_id, a.mercado_id,
                       a.id AS avaliacao_id, a.nota_media AS nota, CAST(NULL AS BIGINT) AS lista_id,
                       CAST(NULL AS BIGINT) AS alvo_id, LEFT(a.resenha, 160) AS texto, a.revisita
                FROM avaliacao a
                WHERE NOT a.oculta
                UNION ALL
                SELECT 'VISITOU', mi.visitado_em, mi.usuario_id, mi.mercado_id, NULL, NULL, NULL, NULL, NULL, FALSE
                FROM mercado_interacao mi
                WHERE mi.visitado AND mi.visitado_em IS NOT NULL
                  AND NOT EXISTS (SELECT 1 FROM avaliacao a WHERE a.usuario_id = mi.usuario_id AND a.mercado_id = mi.mercado_id)
                UNION ALL
                SELECT 'CURTIU_MERCADO', mi.curtido_em, mi.usuario_id, mi.mercado_id, NULL, NULL, NULL, NULL, NULL, FALSE
                FROM mercado_interacao mi
                WHERE mi.curtido AND mi.curtido_em IS NOT NULL
                UNION ALL
                SELECT 'QUER_CONHECER', mi.quero_conhecer_em, mi.usuario_id, mi.mercado_id, NULL, NULL, NULL, NULL, NULL, FALSE
                FROM mercado_interacao mi
                WHERE mi.quero_conhecer AND mi.quero_conhecer_em IS NOT NULL
                UNION ALL
                SELECT 'CURTIU_AVALIACAO', c.criado_em, c.usuario_id, a.mercado_id, a.id, a.nota_media, NULL, a.usuario_id, NULL, FALSE
                FROM avaliacao_curtida c
                JOIN avaliacao a ON a.id = c.avaliacao_id
                WHERE NOT a.oculta
                UNION ALL
                SELECT 'COMENTOU_AVALIACAO', co.criado_em, co.usuario_id, a.mercado_id, a.id, NULL, NULL, a.usuario_id,
                       LEFT(co.texto, 160), FALSE
                FROM comentario co
                JOIN avaliacao a ON a.id = co.avaliacao_id
                WHERE NOT co.oculto AND NOT a.oculta
                UNION ALL
                SELECT 'CRIOU_LISTA', l.criado_em, l.usuario_id, NULL, NULL, NULL, l.id, NULL, NULL, FALSE
                FROM lista l
                WHERE l.publica
                UNION ALL
                SELECT 'CURTIU_LISTA', lc.criado_em, lc.usuario_id, NULL, NULL, NULL, l.id, l.usuario_id, NULL, FALSE
                FROM lista_curtida lc
                JOIN lista l ON l.id = lc.lista_id
                WHERE l.publica
                UNION ALL
                SELECT 'COMENTOU_LISTA', co.criado_em, co.usuario_id, NULL, NULL, NULL, l.id, l.usuario_id,
                       LEFT(co.texto, 160), FALSE
                FROM comentario co
                JOIN lista l ON l.id = co.lista_id
                WHERE NOT co.oculto AND l.publica
                UNION ALL
                SELECT 'SEGUIU', s.criado_em, s.seguidor_id, NULL, NULL, NULL, NULL, s.seguido_id, NULL, FALSE
                FROM seguidor s
            )
            SELECT e.tipo, e.quando, e.ator_id, ator.nome_exibicao AS ator_nome,
                   e.mercado_id, m.nome AS mercado_nome, m.marca AS mercado_marca,
                   e.avaliacao_id, e.nota, e.lista_id, l.titulo AS lista_titulo,
                   e.alvo_id, alvo.nome_exibicao AS alvo_nome, e.texto, e.revisita
            FROM eventos e
            JOIN usuario ator ON ator.id = e.ator_id
            LEFT JOIN mercado m ON m.id = e.mercado_id
            LEFT JOIN lista l ON l.id = e.lista_id
            LEFT JOIN usuario alvo ON alvo.id = e.alvo_id
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public AtividadeConsultas(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Evento> listar(Escopo escopo, Long usuarioId, int limite, int deslocamento) {
        String filtro = switch (escopo) {
            case AMIGOS -> "e.ator_id IN (SELECT s.seguido_id FROM seguidor s WHERE s.seguidor_id = :usuario)";
            case EU -> "e.ator_id = :usuario";
            case RECEBIDAS -> "e.alvo_id = :usuario AND e.ator_id <> :usuario";
        };
        MapSqlParameterSource parametros = new MapSqlParameterSource()
                .addValue("usuario", usuarioId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        return jdbc.query(EVENTOS + " WHERE " + filtro + " ORDER BY e.quando DESC LIMIT :limite OFFSET :deslocamento",
                parametros, (rs, linha) -> mapear(rs));
    }

    private static Evento mapear(ResultSet rs) throws SQLException {
        Long mercadoId = rs.getObject("mercado_id", Long.class);
        Long alvoId = rs.getObject("alvo_id", Long.class);
        return new Evento(
                TipoEvento.valueOf(rs.getString("tipo")),
                rs.getTimestamp("quando").toInstant(),
                new Autor(rs.getLong("ator_id"), rs.getString("ator_nome")),
                mercadoId == null ? null : new MercadoMini(mercadoId, rs.getString("mercado_nome"), rs.getString("mercado_marca")),
                rs.getObject("avaliacao_id", Long.class),
                rs.getBigDecimal("nota"),
                rs.getObject("lista_id", Long.class),
                rs.getString("lista_titulo"),
                alvoId == null ? null : new Autor(alvoId, rs.getString("alvo_nome")),
                rs.getString("texto"),
                rs.getBoolean("revisita"));
    }
}
