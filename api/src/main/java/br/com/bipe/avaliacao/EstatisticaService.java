package br.com.bipe.avaliacao;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EstatisticaService {

    private static final String RECALCULAR = """
            WITH ultimas AS (
                SELECT DISTINCT ON (usuario_id)
                       nota_atendimento, nota_limpeza, nota_qualidade, nota_media
                FROM avaliacao
                WHERE mercado_id = :mercadoId AND NOT oculta
                ORDER BY usuario_id, data_visita DESC, criado_em DESC
            )
            INSERT INTO mercado_estatistica (
                mercado_id, qtd_avaliacoes, soma_notas, media_geral,
                media_atendimento, media_limpeza, media_qualidade, atualizado_em)
            SELECT :mercadoId,
                   COUNT(*),
                   COALESCE(SUM(nota_media), 0),
                   ROUND(AVG(nota_media), 2),
                   ROUND(AVG(nota_atendimento), 2),
                   ROUND(AVG(nota_limpeza), 2),
                   ROUND(AVG(nota_qualidade), 2),
                   now()
            FROM ultimas
            ON CONFLICT (mercado_id) DO UPDATE SET
                qtd_avaliacoes = EXCLUDED.qtd_avaliacoes,
                soma_notas = EXCLUDED.soma_notas,
                media_geral = EXCLUDED.media_geral,
                media_atendimento = EXCLUDED.media_atendimento,
                media_limpeza = EXCLUDED.media_limpeza,
                media_qualidade = EXCLUDED.media_qualidade,
                atualizado_em = EXCLUDED.atualizado_em
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public EstatisticaService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public void recalcular(Long mercadoId) {
        jdbc.update(RECALCULAR, new MapSqlParameterSource("mercadoId", mercadoId));
    }
}
