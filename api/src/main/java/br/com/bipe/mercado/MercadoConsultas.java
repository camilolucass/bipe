package br.com.bipe.mercado;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import br.com.bipe.avaliacao.AvaliacaoDtos.Autor;
import br.com.bipe.common.Contagem;
import br.com.bipe.config.BipeProperties;
import br.com.bipe.mercado.MercadoDtos.AmigoNoMercado;
import br.com.bipe.mercado.MercadoDtos.ColunaInteracao;
import br.com.bipe.mercado.MercadoDtos.Contadores;
import br.com.bipe.mercado.MercadoDtos.Estatisticas;
import br.com.bipe.mercado.MercadoDtos.FiltroMercados;
import br.com.bipe.mercado.MercadoDtos.MercadoMarcado;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.mercado.MercadoDtos.MinhaInteracao;
import br.com.bipe.mercado.MercadoDtos.OrdemNavegacao;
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

    private static final String ATIVIDADE_SEMANA = """
            , (SELECT COUNT(*) FROM avaliacao a
               WHERE a.mercado_id = m.id AND NOT a.oculta AND a.criado_em > now() - interval '7 days')
              + (SELECT COUNT(*) FROM mercado_interacao mi
                 WHERE mi.mercado_id = m.id AND mi.atualizado_em > now() - interval '7 days') AS atividade
            """;

    private static final String CURTIDAS = """
            , (SELECT COUNT(*) FROM mercado_interacao mi WHERE mi.mercado_id = m.id AND mi.curtido) AS curtidas
            """;

    public List<MercadoResumo> buscar(FiltroMercados filtro, Long viewer, int limite, int deslocamento) {
        OrdemNavegacao ordem = filtro.ordem() == null ? OrdemNavegacao.RANKING : filtro.ordem();
        MapSqlParameterSource parametros = parametrosBase()
                .addValue("viewer", viewer, Types.BIGINT)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        String extra = switch (ordem) {
            case SEMANA -> ATIVIDADE_SEMANA;
            case CURTIDOS -> CURTIDAS;
            default -> "";
        };
        StringBuilder sql = new StringBuilder(SELECT_RESUMO.formatted(extra))
                .append(" WHERE m.status = 'ATIVO'");
        if (preenchido(filtro.texto())) {
            sql.append(" AND (unaccent(lower(m.nome)) LIKE unaccent(lower(:texto))")
                    .append(" OR unaccent(lower(COALESCE(m.marca, ''))) LIKE unaccent(lower(:texto)))");
            parametros.addValue("texto", "%" + escaparLike(filtro.texto().trim()) + "%");
        }
        if (preenchido(filtro.cidade())) {
            sql.append(" AND unaccent(lower(m.cidade)) = unaccent(lower(:cidade))");
            parametros.addValue("cidade", filtro.cidade().trim());
        }
        if (preenchido(filtro.uf())) {
            sql.append(" AND m.uf = :uf");
            parametros.addValue("uf", filtro.uf().trim().toUpperCase());
        }
        if (preenchido(filtro.marca())) {
            sql.append(" AND unaccent(lower(m.marca)) = unaccent(lower(:marca))");
            parametros.addValue("marca", filtro.marca().trim());
        }
        if (filtro.tipo() != null) {
            sql.append(" AND m.tipo = :tipo");
            parametros.addValue("tipo", filtro.tipo().name());
        }
        if (filtro.ocultarVisitados() && viewer != null) {
            sql.append(" AND NOT EXISTS (SELECT 1 FROM mercado_interacao v")
                    .append(" WHERE v.mercado_id = m.id AND v.usuario_id = :viewer AND v.visitado)");
        }
        String ordenacao = switch (ordem) {
            case RANKING -> "ranking DESC, m.nome";
            case NOTA -> "e.media_geral DESC NULLS LAST, qtd DESC, m.nome";
            case POPULARES -> "qtd DESC, ranking DESC, m.nome";
            case SEMANA -> "atividade DESC, ranking DESC, m.nome";
            case CURTIDOS -> "curtidas DESC, ranking DESC, m.nome";
            case NOME -> "m.nome, m.id";
        };
        sql.append(" ORDER BY ").append(ordenacao).append(" LIMIT :limite OFFSET :deslocamento");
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

    public Contadores contadores(Long id) {
        return jdbc.queryForObject("""
                SELECT COUNT(*) FILTER (WHERE mi.visitado) AS visitas,
                       COUNT(*) FILTER (WHERE mi.curtido) AS curtidas,
                       COUNT(*) FILTER (WHERE mi.quero_conhecer) AS querem,
                       (SELECT COUNT(*) FROM lista_item li JOIN lista l ON l.id = li.lista_id
                        WHERE li.mercado_id = :id AND l.publica) AS listas
                FROM mercado_interacao mi
                WHERE mi.mercado_id = :id
                """, new MapSqlParameterSource("id", id), (rs, linha) -> new Contadores(
                rs.getInt("visitas"), rs.getInt("curtidas"), rs.getInt("querem"), rs.getInt("listas")));
    }

    public MinhaInteracao minhaInteracao(Long id, Long viewer) {
        MapSqlParameterSource parametros = new MapSqlParameterSource()
                .addValue("id", id)
                .addValue("viewer", viewer);
        return jdbc.queryForObject("""
                SELECT COALESCE(mi.visitado, FALSE) AS visitado,
                       COALESCE(mi.curtido, FALSE) AS curtido,
                       COALESCE(mi.quero_conhecer, FALSE) AS quero_conhecer,
                       ult.id AS avaliacao_id,
                       ult.nota_media,
                       (SELECT COUNT(*) FROM avaliacao a WHERE a.usuario_id = :viewer AND a.mercado_id = :id) AS visitas
                FROM (SELECT 1) base
                LEFT JOIN mercado_interacao mi ON mi.usuario_id = :viewer AND mi.mercado_id = :id
                LEFT JOIN LATERAL (
                    SELECT a.id, a.nota_media FROM avaliacao a
                    WHERE a.usuario_id = :viewer AND a.mercado_id = :id
                    ORDER BY a.data_visita DESC, a.criado_em DESC LIMIT 1
                ) ult ON TRUE
                """, parametros, (rs, linha) -> new MinhaInteracao(
                rs.getBoolean("visitado"),
                rs.getBoolean("curtido"),
                rs.getBoolean("quero_conhecer"),
                umaCasa(rs.getBigDecimal("nota_media")),
                rs.getObject("avaliacao_id", Long.class),
                rs.getInt("visitas")));
    }

    public List<AmigoNoMercado> amigos(Long id, Long viewer, int limite) {
        MapSqlParameterSource parametros = new MapSqlParameterSource()
                .addValue("id", id)
                .addValue("viewer", viewer)
                .addValue("limite", limite);
        return jdbc.query("""
                SELECT u.id, u.nome_exibicao, mi.curtido, ult.id AS avaliacao_id, ult.nota_media,
                       ult.resenha IS NOT NULL AS tem_resenha
                FROM seguidor s
                JOIN usuario u ON u.id = s.seguido_id
                JOIN mercado_interacao mi ON mi.usuario_id = s.seguido_id AND mi.mercado_id = :id AND mi.visitado
                LEFT JOIN LATERAL (
                    SELECT a.id, a.nota_media, a.resenha FROM avaliacao a
                    WHERE a.usuario_id = s.seguido_id AND a.mercado_id = :id AND NOT a.oculta
                    ORDER BY a.data_visita DESC, a.criado_em DESC LIMIT 1
                ) ult ON TRUE
                WHERE s.seguidor_id = :viewer
                ORDER BY mi.atualizado_em DESC
                LIMIT :limite
                """, parametros, (rs, linha) -> new AmigoNoMercado(
                new Autor(rs.getLong("id"), rs.getString("nome_exibicao")),
                umaCasa(rs.getBigDecimal("nota_media")),
                rs.getBoolean("curtido"),
                rs.getObject("avaliacao_id", Long.class),
                rs.getBoolean("tem_resenha")));
    }

    public List<String> tagsPopulares(Long id, int limite) {
        return jdbc.queryForList("""
                SELECT t.tag FROM avaliacao_tag t
                JOIN avaliacao a ON a.id = t.avaliacao_id
                WHERE a.mercado_id = :id AND NOT a.oculta
                GROUP BY t.tag
                ORDER BY COUNT(*) DESC, t.tag
                LIMIT :limite
                """, new MapSqlParameterSource("id", id).addValue("limite", limite), String.class);
    }

    public List<MercadoResumo> parecidos(MercadoResumo base, String tipo, int limite) {
        MapSqlParameterSource parametros = parametrosBase()
                .addValue("id", base.id())
                .addValue("lat", base.latitude())
                .addValue("lng", base.longitude())
                .addValue("tipo", tipo)
                .addValue("limite", limite);
        String sql = SELECT_RESUMO.formatted(", ST_Distance(m.localizacao, " + PONTO + ") AS distancia")
                + " WHERE m.status = 'ATIVO' AND m.id <> :id AND ST_DWithin(m.localizacao, " + PONTO + ", 5000)"
                + " ORDER BY (m.tipo = :tipo) DESC, ranking DESC, distancia LIMIT :limite";
        return jdbc.query(sql, parametros, (rs, linha) -> resumo(rs, true));
    }

    public Map<Long, MercadoResumo> porIds(Collection<Long> ids) {
        Map<Long, MercadoResumo> resultado = new LinkedHashMap<>();
        if (ids == null || ids.isEmpty()) {
            return resultado;
        }
        MapSqlParameterSource parametros = parametrosBase().addValue("ids", ids);
        jdbc.query(SELECT_RESUMO.formatted("") + " WHERE m.id IN (:ids)", parametros, (rs, linha) -> resumo(rs, false))
                .forEach(mercado -> resultado.put(mercado.id(), mercado));
        return resultado;
    }

    public List<MercadoMarcado> doMembro(Long membroId, ColunaInteracao coluna, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametrosBase()
                .addValue("membro", membroId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        String extra = """
                , mi.curtido AS membro_curtiu, ult.nota_media AS nota_membro,
                  (SELECT COUNT(*) FROM avaliacao a2 WHERE a2.usuario_id = :membro AND a2.mercado_id = m.id) AS visitas_membro
                """;
        String sql = SELECT_RESUMO.formatted(extra) + """
                 JOIN mercado_interacao mi ON mi.mercado_id = m.id AND mi.usuario_id = :membro
                 LEFT JOIN LATERAL (
                     SELECT a.nota_media FROM avaliacao a
                     WHERE a.usuario_id = :membro AND a.mercado_id = m.id AND NOT a.oculta
                     ORDER BY a.data_visita DESC, a.criado_em DESC LIMIT 1
                 ) ult ON TRUE
                 WHERE mi.%s
                 ORDER BY mi.%s DESC NULLS LAST, mi.atualizado_em DESC
                 LIMIT :limite OFFSET :deslocamento
                """.formatted(coluna.coluna(), coluna.data());
        return jdbc.query(sql, parametros, (rs, linha) -> new MercadoMarcado(
                resumo(rs, false),
                umaCasa(rs.getBigDecimal("nota_membro")),
                rs.getBoolean("membro_curtiu"),
                rs.getInt("visitas_membro")));
    }

    public List<Contagem> marcas(String uf, String cidade, int limite) {
        MapSqlParameterSource parametros = new MapSqlParameterSource("limite", limite);
        StringBuilder sql = new StringBuilder("""
                SELECT m.marca AS nome, COUNT(*) AS qtd FROM mercado m
                WHERE m.status = 'ATIVO' AND m.marca IS NOT NULL
                """);
        if (preenchido(uf)) {
            sql.append(" AND m.uf = :uf");
            parametros.addValue("uf", uf.trim().toUpperCase());
        }
        if (preenchido(cidade)) {
            sql.append(" AND unaccent(lower(m.cidade)) = unaccent(lower(:cidade))");
            parametros.addValue("cidade", cidade.trim());
        }
        sql.append(" GROUP BY m.marca ORDER BY qtd DESC, m.marca LIMIT :limite");
        return jdbc.query(sql.toString(), parametros, (rs, linha) -> new Contagem(rs.getString("nome"), rs.getInt("qtd")));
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

    private static boolean preenchido(String valor) {
        return valor != null && !valor.isBlank();
    }

    static BigDecimal umaCasa(BigDecimal valor) {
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
