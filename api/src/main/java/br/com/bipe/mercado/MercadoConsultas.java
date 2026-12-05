package br.com.bipe.mercado;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import br.com.bipe.config.BipeProperties;
import br.com.bipe.mercado.MercadoDtos.Estatisticas;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.mercado.MercadoDtos.OrdemProximos;

@Repository
public class MercadoConsultas {

    private static final String SELECT_RESUMO = """
            SELECT m.id, m.nome, m.marca, m.bairro, m.cidade, m.uf, m.latitude, m.longitude,
                   COALESCE(e.qtd_avaliacoes, 0) AS qtd,
                   e.media_geral,
                   (:peso * g.media + COALESCE(e.soma_notas, 0)) / (:peso + COALESCE(e.qtd_avaliacoes, 0)) AS ranking
                   %s
            FROM mercado m
            LEFT JOIN mercado_estatistica e ON e.mercado_id = m.id
            CROSS JOIN (
                SELECT COALESCE(SUM(soma_notas) / NULLIF(SUM(qtd_avaliacoes), 0), :mediaPadrao) AS media
                FROM mercado_estatistica
            ) g
            """;

    private static final String PONTO = "ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography";

    private final NamedParameterJdbcTemplate jdbc;
    private final BipeProperties propriedades;

    public MercadoConsultas(NamedParameterJdbcTemplate jdbc, BipeProperties propriedades) {
        this.jdbc = jdbc;
        this.propriedades = propriedades;
    }

    public List<MercadoResumo> buscar(String texto, String cidade, String uf, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametrosBase()
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        StringBuilder sql = new StringBuilder(SELECT_RESUMO.formatted(""))
                .append(" WHERE m.status = 'ATIVO'");
        if (texto != null && !texto.isBlank()) {
            sql.append(" AND unaccent(lower(m.nome)) LIKE unaccent(lower(:texto))");
            parametros.addValue("texto", "%" + escaparLike(texto.trim()) + "%");
        }
        if (cidade != null && !cidade.isBlank()) {
            sql.append(" AND unaccent(lower(m.cidade)) = unaccent(lower(:cidade))");
            parametros.addValue("cidade", cidade.trim());
        }
        if (uf != null && !uf.isBlank()) {
            sql.append(" AND m.uf = :uf");
            parametros.addValue("uf", uf.trim().toUpperCase());
        }
        sql.append(" ORDER BY ranking DESC, m.nome LIMIT :limite OFFSET :deslocamento");
        return jdbc.query(sql.toString(), parametros, (rs, linha) -> resumo(rs, false));
    }

    public List<MercadoResumo> proximos(double lat, double lng, int raioMetros, OrdemProximos ordem, int limite) {
        MapSqlParameterSource parametros = parametrosBase()
                .addValue("lat", lat)
                .addValue("lng", lng)
                .addValue("raio", raioMetros)
                .addValue("limite", limite);
        String ordenacao = ordem == OrdemProximos.NOTA ? "ranking DESC, distancia" : "distancia";
        String sql = SELECT_RESUMO.formatted(", ST_Distance(m.localizacao, " + PONTO + ") AS distancia")
                + " WHERE m.status = 'ATIVO' AND ST_DWithin(m.localizacao, " + PONTO + ", :raio)"
                + " ORDER BY " + ordenacao + " LIMIT :limite";
        return jdbc.query(sql, parametros, (rs, linha) -> resumo(rs, true));
    }

    public Optional<MercadoResumo> resumoPorId(Long id) {
        MapSqlParameterSource parametros = parametrosBase().addValue("id", id);
        String sql = SELECT_RESUMO.formatted("") + " WHERE m.id = :id";
        return jdbc.query(sql, parametros, (rs, linha) -> resumo(rs, false)).stream().findFirst();
    }

    public Estatisticas estatisticas(MercadoResumo resumo) {
        MapSqlParameterSource parametros = new MapSqlParameterSource("id", resumo.id());
        List<BigDecimal[]> linhas = jdbc.query("""
                SELECT media_atendimento, media_limpeza, media_qualidade
                FROM mercado_estatistica WHERE mercado_id = :id
                """, parametros, (rs, linha) -> new BigDecimal[] {
                umaCasa(rs.getBigDecimal("media_atendimento")),
                umaCasa(rs.getBigDecimal("media_limpeza")),
                umaCasa(rs.getBigDecimal("media_qualidade"))
        });
        BigDecimal[] topicos = linhas.isEmpty() ? new BigDecimal[3] : linhas.get(0);
        return new Estatisticas(resumo.qtdAvaliacoes(), resumo.notaGeral(), topicos[0], topicos[1], topicos[2],
                resumo.notaRanking(), resumo.poucasAvaliacoes());
    }

    public Map<String, Integer> distribuicaoEstrelas(Long mercadoId) {
        Map<String, Integer> distribuicao = new LinkedHashMap<>();
        for (int meias = 1; meias <= 10; meias++) {
            distribuicao.put(BigDecimal.valueOf(meias).divide(BigDecimal.valueOf(2)).setScale(1).toPlainString(), 0);
        }
        jdbc.query("""
                SELECT ROUND(nota_media * 2) / 2 AS faixa, COUNT(*) AS qtd
                FROM (
                    SELECT DISTINCT ON (usuario_id) nota_media
                    FROM avaliacao
                    WHERE mercado_id = :id AND NOT oculta
                    ORDER BY usuario_id, data_visita DESC, criado_em DESC
                ) ultimas
                GROUP BY faixa
                """, new MapSqlParameterSource("id", mercadoId), rs -> {
            String faixa = rs.getBigDecimal("faixa").setScale(1, RoundingMode.HALF_UP).toPlainString();
            int qtd = rs.getInt("qtd");
            distribuicao.computeIfPresent(faixa, (chave, atual) -> atual + qtd);
        });
        return distribuicao;
    }

    private MapSqlParameterSource parametrosBase() {
        return new MapSqlParameterSource()
                .addValue("peso", propriedades.ranking().pesoConfianca())
                .addValue("mediaPadrao", propriedades.ranking().mediaPadrao());
    }

    private MercadoResumo resumo(ResultSet rs, boolean comDistancia) throws SQLException {
        int qtd = rs.getInt("qtd");
        Integer distancia = comDistancia ? (int) Math.round(rs.getDouble("distancia")) : null;
        return new MercadoResumo(
                rs.getLong("id"),
                rs.getString("nome"),
                rs.getString("marca"),
                rs.getString("bairro"),
                rs.getString("cidade"),
                rs.getString("uf"),
                rs.getDouble("latitude"),
                rs.getDouble("longitude"),
                distancia,
                umaCasa(rs.getBigDecimal("media_geral")),
                qtd,
                duasCasas(rs.getBigDecimal("ranking")),
                qtd < propriedades.avaliacao().minimoParaDestaque());
    }

    private static BigDecimal umaCasa(BigDecimal valor) {
        return valor == null ? null : valor.setScale(1, RoundingMode.HALF_UP);
    }

    private static BigDecimal duasCasas(BigDecimal valor) {
        return valor == null ? null : valor.setScale(2, RoundingMode.HALF_UP);
    }

    static String escaparLike(String texto) {
        List<String> partes = new ArrayList<>();
        for (char c : texto.toCharArray()) {
            partes.add(c == '%' || c == '_' || c == '\\' ? "\\" + c : String.valueOf(c));
        }
        return String.join("", partes);
    }
}
