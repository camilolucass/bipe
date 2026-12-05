package br.com.bipe.lista;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import br.com.bipe.avaliacao.AvaliacaoDtos.Autor;
import br.com.bipe.lista.ListaDtos.ItemLista;
import br.com.bipe.lista.ListaDtos.ListaResumo;
import br.com.bipe.lista.ListaDtos.MinhaLista;
import br.com.bipe.mercado.MercadoConsultas;
import br.com.bipe.mercado.MercadoDtos.MercadoMini;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;

@Repository
public class ListaConsultas {

    private static final String SEPARADOR_ITEM = String.valueOf((char) 30);
    private static final String SEPARADOR_CAMPO = String.valueOf((char) 31);

    private static final String SELECT = """
            SELECT l.id, l.titulo, l.descricao, l.ranqueada, l.publica, l.criado_em, l.atualizado_em,
                   u.id AS autor_id, u.nome_exibicao,
                   (SELECT COUNT(*) FROM lista_item li WHERE li.lista_id = l.id) AS qtd_itens,
                   (SELECT COUNT(*) FROM lista_curtida lc WHERE lc.lista_id = l.id) AS qtd_curtidas,
                   (SELECT COUNT(*) FROM comentario co WHERE co.lista_id = l.id AND NOT co.oculto) AS qtd_comentarios,
                   EXISTS (SELECT 1 FROM lista_curtida lc WHERE lc.lista_id = l.id AND lc.usuario_id = :viewer) AS eu_curti,
                   (SELECT string_agg(x.id || chr(31) || x.nome || chr(31) || COALESCE(x.marca, ''), chr(30) ORDER BY x.posicao)
                    FROM (SELECT m.id, m.nome, m.marca, li.posicao
                          FROM lista_item li JOIN mercado m ON m.id = li.mercado_id
                          WHERE li.lista_id = l.id ORDER BY li.posicao LIMIT 5) x) AS capa
            FROM lista l
            JOIN usuario u ON u.id = l.usuario_id
            """;

    private static final String VISIVEL = "(l.publica OR l.usuario_id = :viewer)";

    private final NamedParameterJdbcTemplate jdbc;
    private final MercadoConsultas mercados;

    public ListaConsultas(NamedParameterJdbcTemplate jdbc, MercadoConsultas mercados) {
        this.jdbc = jdbc;
        this.mercados = mercados;
    }

    public Optional<ListaResumo> porId(Long id, Long viewer) {
        return jdbc.query(SELECT + " WHERE l.id = :id AND " + VISIVEL, parametros(viewer).addValue("id", id),
                (rs, linha) -> mapear(rs)).stream().findFirst();
    }

    public List<ListaResumo> doUsuario(Long usuarioId, Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("usuario", usuarioId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        return jdbc.query(SELECT + " WHERE l.usuario_id = :usuario AND " + VISIVEL
                + " ORDER BY l.atualizado_em DESC LIMIT :limite OFFSET :deslocamento", parametros, (rs, linha) -> mapear(rs));
    }

    public List<ListaResumo> curtidasPor(Long usuarioId, Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("usuario", usuarioId)
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        return jdbc.query(SELECT + """
                 JOIN lista_curtida minha ON minha.lista_id = l.id AND minha.usuario_id = :usuario
                 WHERE l.publica
                 ORDER BY minha.criado_em DESC LIMIT :limite OFFSET :deslocamento
                """, parametros, (rs, linha) -> mapear(rs));
    }

    public List<ListaResumo> populares(int dias, Long viewer, int limite) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("dias", dias)
                .addValue("limite", limite);
        return jdbc.query(SELECT + """
                 WHERE l.publica AND EXISTS (SELECT 1 FROM lista_item li WHERE li.lista_id = l.id)
                 ORDER BY (SELECT COUNT(*) FROM lista_curtida lc
                           WHERE lc.lista_id = l.id AND lc.criado_em > now() - make_interval(days => :dias)) DESC,
                          qtd_curtidas DESC, l.atualizado_em DESC
                 LIMIT :limite
                """, parametros, (rs, linha) -> mapear(rs));
    }

    public List<ListaResumo> comMercado(Long mercadoId, Long viewer, int limite) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("mercado", mercadoId)
                .addValue("limite", limite);
        return jdbc.query(SELECT + """
                 WHERE l.publica AND EXISTS (SELECT 1 FROM lista_item li WHERE li.lista_id = l.id AND li.mercado_id = :mercado)
                 ORDER BY qtd_curtidas DESC, l.atualizado_em DESC
                 LIMIT :limite
                """, parametros, (rs, linha) -> mapear(rs));
    }

    public List<ListaResumo> buscar(String texto, Long viewer, int limite, int deslocamento) {
        MapSqlParameterSource parametros = parametros(viewer)
                .addValue("texto", "%" + texto.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%")
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento);
        return jdbc.query(SELECT + """
                 WHERE l.publica AND unaccent(lower(l.titulo)) LIKE unaccent(lower(:texto))
                 ORDER BY qtd_curtidas DESC, l.atualizado_em DESC
                 LIMIT :limite OFFSET :deslocamento
                """, parametros, (rs, linha) -> mapear(rs));
    }

    public List<MinhaLista> minhas(Long usuarioId, Long mercadoId) {
        MapSqlParameterSource parametros = parametros(usuarioId)
                .addValue("mercado", mercadoId, Types.BIGINT);
        return jdbc.query(SELECT.replace("FROM lista l", """
                       , EXISTS (SELECT 1 FROM lista_item li WHERE li.lista_id = l.id AND li.mercado_id = :mercado) AS contem
                FROM lista l""") + " WHERE l.usuario_id = :viewer ORDER BY l.atualizado_em DESC",
                parametros, (rs, linha) -> new MinhaLista(mapear(rs), rs.getBoolean("contem")));
    }

    public List<ItemLista> itens(Long listaId) {
        List<Object[]> linhas = jdbc.query("""
                SELECT li.posicao, li.mercado_id, li.observacao FROM lista_item li
                WHERE li.lista_id = :id ORDER BY li.posicao
                """, new MapSqlParameterSource("id", listaId), (rs, linha) -> new Object[] {
                rs.getInt("posicao"), rs.getLong("mercado_id"), rs.getString("observacao")
        });
        Map<Long, MercadoResumo> porId = mercados.porIds(linhas.stream().map(l -> (Long) l[1]).toList());
        List<ItemLista> itens = new ArrayList<>();
        for (Object[] linha : linhas) {
            MercadoResumo mercado = porId.get((Long) linha[1]);
            if (mercado != null) {
                itens.add(new ItemLista((Integer) linha[0], mercado, (String) linha[2]));
            }
        }
        return itens;
    }

    static MapSqlParameterSource parametros(Long viewer) {
        return new MapSqlParameterSource().addValue("viewer", viewer, Types.BIGINT);
    }

    private static ListaResumo mapear(ResultSet rs) throws SQLException {
        return new ListaResumo(
                rs.getLong("id"),
                rs.getString("titulo"),
                rs.getString("descricao"),
                rs.getBoolean("ranqueada"),
                rs.getBoolean("publica"),
                new Autor(rs.getLong("autor_id"), rs.getString("nome_exibicao")),
                rs.getInt("qtd_itens"),
                rs.getInt("qtd_curtidas"),
                rs.getInt("qtd_comentarios"),
                rs.getBoolean("eu_curti"),
                capa(rs.getString("capa")),
                rs.getTimestamp("criado_em").toInstant(),
                rs.getTimestamp("atualizado_em").toInstant());
    }

    private static List<MercadoMini> capa(String valor) {
        if (valor == null || valor.isEmpty()) {
            return List.of();
        }
        List<MercadoMini> capa = new ArrayList<>();
        for (String item : valor.split(SEPARADOR_ITEM)) {
            String[] campos = item.split(SEPARADOR_CAMPO, -1);
            capa.add(new MercadoMini(Long.valueOf(campos[0]), campos[1], campos[2].isEmpty() ? null : campos[2]));
        }
        return capa;
    }
}
