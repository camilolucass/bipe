package br.com.bipe.lista;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.avaliacao.AvaliacaoConsultas;
import br.com.bipe.common.AcessoNegadoException;
import br.com.bipe.common.NaoEncontradoException;
import br.com.bipe.common.RegraNegocioException;
import br.com.bipe.lista.ListaDtos.ItemRequest;
import br.com.bipe.lista.ListaDtos.ListaDetalhe;
import br.com.bipe.lista.ListaDtos.ListaRequest;
import br.com.bipe.lista.ListaDtos.ListaResumo;

@Service
public class ListaService {

    private static final int MAXIMO_ITENS = 250;

    private final NamedParameterJdbcTemplate jdbc;
    private final ListaConsultas consultas;
    private final AvaliacaoConsultas avaliacoes;

    public ListaService(NamedParameterJdbcTemplate jdbc, ListaConsultas consultas, AvaliacaoConsultas avaliacoes) {
        this.jdbc = jdbc;
        this.consultas = consultas;
        this.avaliacoes = avaliacoes;
    }

    @Transactional
    public ListaDetalhe criar(UsuarioAtual usuario, ListaRequest requisicao) {
        KeyHolder chave = new GeneratedKeyHolder();
        jdbc.update("""
                INSERT INTO lista (usuario_id, titulo, descricao, ranqueada, publica)
                VALUES (:usuario, :titulo, :descricao, :ranqueada, :publica)
                """, dados(requisicao).addValue("usuario", usuario.id()), chave, new String[] {"id"});
        Long id = chave.getKey().longValue();
        substituirItens(id, requisicao.itens() == null ? List.of() : requisicao.itens());
        return detalhe(usuario, id);
    }

    @Transactional
    public ListaDetalhe atualizar(UsuarioAtual usuario, Long id, ListaRequest requisicao) {
        exigirDono(usuario.id(), id);
        jdbc.update("""
                UPDATE lista SET titulo = :titulo, descricao = :descricao, ranqueada = :ranqueada,
                                 publica = :publica, atualizado_em = now()
                WHERE id = :id
                """, dados(requisicao).addValue("id", id));
        if (requisicao.itens() != null) {
            substituirItens(id, requisicao.itens());
        }
        return detalhe(usuario, id);
    }

    @Transactional
    public void excluir(UsuarioAtual usuario, Long id) {
        Long dono = dono(id);
        if (!dono.equals(usuario.id()) && !usuario.moderador()) {
            throw new AcessoNegadoException("Só o dono da lista pode excluí-la");
        }
        jdbc.update("DELETE FROM lista WHERE id = :id", new MapSqlParameterSource("id", id));
    }

    @Transactional
    public ListaDetalhe adicionarItem(UsuarioAtual usuario, Long id, ItemRequest item) {
        exigirDono(usuario.id(), id);
        exigirMercados(Set.of(item.mercadoId()));
        MapSqlParameterSource parametros = new MapSqlParameterSource()
                .addValue("lista", id)
                .addValue("mercado", item.mercadoId())
                .addValue("observacao", vazioParaNulo(item.observacao()));
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM lista_item WHERE lista_id = :lista", parametros, Integer.class);
        if (total != null && total >= MAXIMO_ITENS) {
            throw new RegraNegocioException("Uma lista pode ter no máximo " + MAXIMO_ITENS + " mercados");
        }
        jdbc.update("""
                INSERT INTO lista_item (lista_id, mercado_id, posicao, observacao)
                VALUES (:lista, :mercado,
                        (SELECT COALESCE(MAX(posicao), 0) + 1 FROM lista_item WHERE lista_id = :lista),
                        :observacao)
                ON CONFLICT (lista_id, mercado_id) DO UPDATE
                    SET observacao = COALESCE(EXCLUDED.observacao, lista_item.observacao)
                """, parametros);
        tocar(id);
        return detalhe(usuario, id);
    }

    @Transactional
    public void removerItem(UsuarioAtual usuario, Long id, Long mercadoId) {
        exigirDono(usuario.id(), id);
        MapSqlParameterSource parametros = new MapSqlParameterSource()
                .addValue("lista", id)
                .addValue("mercado", mercadoId);
        jdbc.update("DELETE FROM lista_item WHERE lista_id = :lista AND mercado_id = :mercado", parametros);
        jdbc.update("""
                UPDATE lista_item li SET posicao = ordem.nova
                FROM (SELECT mercado_id, ROW_NUMBER() OVER (ORDER BY posicao) AS nova
                      FROM lista_item WHERE lista_id = :lista) ordem
                WHERE li.lista_id = :lista AND li.mercado_id = ordem.mercado_id
                """, parametros);
        tocar(id);
    }

    @Transactional(readOnly = true)
    public ListaDetalhe detalhe(UsuarioAtual usuario, Long id) {
        Long viewer = usuario == null ? null : usuario.id();
        ListaResumo lista = consultas.porId(id, viewer)
                .orElseThrow(() -> new NaoEncontradoException("Lista não encontrada"));
        boolean moderador = usuario != null && usuario.moderador();
        return new ListaDetalhe(
                lista,
                lista.autor().id().equals(viewer),
                consultas.itens(id),
                avaliacoes.comentariosDaLista(id, viewer, moderador));
    }

    private void substituirItens(Long id, List<ItemRequest> itens) {
        Set<Long> distintos = new HashSet<>();
        for (ItemRequest item : itens) {
            if (!distintos.add(item.mercadoId())) {
                throw new RegraNegocioException("Um mercado aparece duas vezes na lista");
            }
        }
        exigirMercados(distintos);
        MapSqlParameterSource lista = new MapSqlParameterSource("lista", id);
        jdbc.update("DELETE FROM lista_item WHERE lista_id = :lista", lista);
        MapSqlParameterSource[] lote = new MapSqlParameterSource[itens.size()];
        for (int i = 0; i < itens.size(); i++) {
            lote[i] = new MapSqlParameterSource()
                    .addValue("lista", id)
                    .addValue("mercado", itens.get(i).mercadoId())
                    .addValue("posicao", i + 1)
                    .addValue("observacao", vazioParaNulo(itens.get(i).observacao()));
        }
        if (lote.length > 0) {
            jdbc.batchUpdate("""
                    INSERT INTO lista_item (lista_id, mercado_id, posicao, observacao)
                    VALUES (:lista, :mercado, :posicao, :observacao)
                    """, lote);
        }
    }

    private void exigirMercados(Set<Long> ids) {
        if (ids.isEmpty()) {
            return;
        }
        Integer encontrados = jdbc.queryForObject("SELECT COUNT(*) FROM mercado WHERE id IN (:ids)",
                new MapSqlParameterSource("ids", ids), Integer.class);
        if (encontrados == null || encontrados != ids.size()) {
            throw new NaoEncontradoException("Mercado não encontrado");
        }
    }

    private void exigirDono(Long usuarioId, Long listaId) {
        if (!dono(listaId).equals(usuarioId)) {
            throw new AcessoNegadoException("Só o dono da lista pode editá-la");
        }
    }

    private Long dono(Long listaId) {
        return jdbc.query("SELECT usuario_id FROM lista WHERE id = :id", new MapSqlParameterSource("id", listaId),
                        (rs, linha) -> rs.getLong("usuario_id"))
                .stream().findFirst()
                .orElseThrow(() -> new NaoEncontradoException("Lista não encontrada"));
    }

    private void tocar(Long id) {
        jdbc.update("UPDATE lista SET atualizado_em = now() WHERE id = :id", new MapSqlParameterSource("id", id));
    }

    private static MapSqlParameterSource dados(ListaRequest requisicao) {
        return new MapSqlParameterSource()
                .addValue("titulo", requisicao.titulo().trim())
                .addValue("descricao", vazioParaNulo(requisicao.descricao()))
                .addValue("ranqueada", requisicao.ranqueada())
                .addValue("publica", requisicao.publica() == null || requisicao.publica());
    }

    private static String vazioParaNulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
