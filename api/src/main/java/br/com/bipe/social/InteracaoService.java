package br.com.bipe.social;

import java.sql.Types;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.common.NaoEncontradoException;
import br.com.bipe.common.RegraNegocioException;

@Service
public class InteracaoService {

    private static final String UPSERT = """
            INSERT INTO mercado_interacao (usuario_id, mercado_id, visitado, curtido, quero_conhecer,
                                           visitado_em, curtido_em, quero_conhecer_em, atualizado_em)
            VALUES (:usuario, :mercado,
                    COALESCE(:visitado, FALSE),
                    COALESCE(:curtido, FALSE),
                    COALESCE(:quero, FALSE) AND NOT COALESCE(:visitado, FALSE),
                    CASE WHEN :visitado IS TRUE THEN now() END,
                    CASE WHEN :curtido IS TRUE THEN now() END,
                    CASE WHEN :quero IS TRUE AND NOT COALESCE(:visitado, FALSE) THEN now() END,
                    now())
            ON CONFLICT (usuario_id, mercado_id) DO UPDATE SET
                visitado = COALESCE(:visitado, mercado_interacao.visitado),
                curtido = COALESCE(:curtido, mercado_interacao.curtido),
                quero_conhecer = CASE
                    WHEN :quero IS TRUE THEN TRUE
                    WHEN COALESCE(:visitado, mercado_interacao.visitado) THEN FALSE
                    ELSE COALESCE(:quero, mercado_interacao.quero_conhecer) END,
                visitado_em = CASE
                    WHEN :visitado IS TRUE AND NOT mercado_interacao.visitado THEN now()
                    WHEN :visitado IS FALSE THEN NULL
                    ELSE mercado_interacao.visitado_em END,
                curtido_em = CASE
                    WHEN :curtido IS TRUE AND NOT mercado_interacao.curtido THEN now()
                    WHEN :curtido IS FALSE THEN NULL
                    ELSE mercado_interacao.curtido_em END,
                quero_conhecer_em = CASE
                    WHEN :quero IS TRUE AND NOT mercado_interacao.quero_conhecer THEN now()
                    WHEN :quero IS TRUE THEN mercado_interacao.quero_conhecer_em
                    WHEN :quero IS FALSE OR COALESCE(:visitado, mercado_interacao.visitado) THEN NULL
                    ELSE mercado_interacao.quero_conhecer_em END,
                atualizado_em = now()
            RETURNING visitado, curtido, quero_conhecer
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public InteracaoService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public Interacao atualizar(Long usuarioId, Long mercadoId, Boolean visitado, Boolean curtido, Boolean queroConhecer) {
        Boolean existe = jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM mercado WHERE id = :id)",
                new MapSqlParameterSource("id", mercadoId), Boolean.class);
        if (!Boolean.TRUE.equals(existe)) {
            throw new NaoEncontradoException("Mercado não encontrado");
        }
        if (Boolean.FALSE.equals(visitado) && temAvaliacao(usuarioId, mercadoId)) {
            throw new RegraNegocioException("Mercados com visita no diário continuam marcados como visitados");
        }
        MapSqlParameterSource parametros = new MapSqlParameterSource()
                .addValue("usuario", usuarioId)
                .addValue("mercado", mercadoId)
                .addValue("visitado", visitado, Types.BOOLEAN)
                .addValue("curtido", curtido, Types.BOOLEAN)
                .addValue("quero", queroConhecer, Types.BOOLEAN);
        return jdbc.queryForObject(UPSERT, parametros, (rs, linha) -> new Interacao(
                rs.getBoolean("visitado"), rs.getBoolean("curtido"), rs.getBoolean("quero_conhecer")));
    }

    @Transactional
    public void registrarVisita(Long usuarioId, Long mercadoId, Boolean curtiu) {
        atualizar(usuarioId, mercadoId, true, Boolean.TRUE.equals(curtiu) ? Boolean.TRUE : null, false);
    }

    private boolean temAvaliacao(Long usuarioId, Long mercadoId) {
        Boolean tem = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM avaliacao WHERE usuario_id = :usuario AND mercado_id = :mercado)",
                new MapSqlParameterSource().addValue("usuario", usuarioId).addValue("mercado", mercadoId), Boolean.class);
        return Boolean.TRUE.equals(tem);
    }

    public record Interacao(boolean visitado, boolean curtido, boolean queroConhecer) {
    }
}
