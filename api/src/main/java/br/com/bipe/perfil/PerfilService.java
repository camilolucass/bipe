package br.com.bipe.perfil;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Year;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.avaliacao.AvaliacaoConsultas;
import br.com.bipe.common.Contagem;
import br.com.bipe.common.NaoEncontradoException;
import br.com.bipe.common.RegraNegocioException;
import br.com.bipe.lista.ListaConsultas;
import br.com.bipe.mercado.MercadoConsultas;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.perfil.PerfilDtos.AtualizarPerfilRequest;
import br.com.bipe.perfil.PerfilDtos.Membro;
import br.com.bipe.perfil.PerfilDtos.MercadoVezes;
import br.com.bipe.perfil.PerfilDtos.Perfil;
import br.com.bipe.perfil.PerfilDtos.SeuAno;

@Service
public class PerfilService {

    private final NamedParameterJdbcTemplate jdbc;
    private final PerfilConsultas consultas;
    private final MercadoConsultas mercados;
    private final AvaliacaoConsultas avaliacoes;
    private final ListaConsultas listas;

    public PerfilService(NamedParameterJdbcTemplate jdbc, PerfilConsultas consultas, MercadoConsultas mercados,
                         AvaliacaoConsultas avaliacoes, ListaConsultas listas) {
        this.jdbc = jdbc;
        this.consultas = consultas;
        this.mercados = mercados;
        this.avaliacoes = avaliacoes;
        this.listas = listas;
    }

    @Transactional(readOnly = true)
    public Perfil perfil(Long membroId, Long viewer) {
        Membro membro = consultas.membro(membroId, viewer)
                .orElseThrow(() -> new NaoEncontradoException("Membro não encontrado"));
        return new Perfil(
                membro,
                favoritos(membroId),
                avaliacoes.porUsuario(membroId, false, viewer, 4, 0),
                avaliacoes.porUsuario(membroId, true, viewer, 3, 0),
                avaliacoes.popularesDoUsuario(membroId, viewer, 3),
                listas.doUsuario(membroId, viewer, 3, 0),
                consultas.distribuicao(membroId, null, viewer));
    }

    @Transactional
    public Perfil atualizar(Long usuarioId, AtualizarPerfilRequest requisicao) {
        String uf = vazioParaNulo(requisicao.uf());
        jdbc.update("""
                UPDATE usuario SET nome_exibicao = :nome, bio = :bio, cidade = :cidade, uf = :uf WHERE id = :id
                """, new MapSqlParameterSource()
                .addValue("id", usuarioId)
                .addValue("nome", requisicao.nomeExibicao().trim())
                .addValue("bio", vazioParaNulo(requisicao.bio()))
                .addValue("cidade", vazioParaNulo(requisicao.cidade()))
                .addValue("uf", uf == null ? null : uf.toUpperCase()));
        return perfil(usuarioId, usuarioId);
    }

    @Transactional
    public List<MercadoResumo> definirFavoritos(Long usuarioId, List<Long> mercadoIds) {
        Set<Long> distintos = new LinkedHashSet<>(mercadoIds);
        if (distintos.size() != mercadoIds.size()) {
            throw new RegraNegocioException("Um mercado aparece duas vezes nos favoritos");
        }
        if (mercados.porIds(distintos).size() != distintos.size()) {
            throw new NaoEncontradoException("Mercado não encontrado");
        }
        MapSqlParameterSource usuario = new MapSqlParameterSource("usuario", usuarioId);
        jdbc.update("DELETE FROM favorito WHERE usuario_id = :usuario", usuario);
        int posicao = 1;
        for (Long mercadoId : distintos) {
            jdbc.update("INSERT INTO favorito (usuario_id, posicao, mercado_id) VALUES (:usuario, :posicao, :mercado)",
                    new MapSqlParameterSource()
                            .addValue("usuario", usuarioId)
                            .addValue("posicao", posicao++)
                            .addValue("mercado", mercadoId));
        }
        return favoritos(usuarioId);
    }

    @Transactional(readOnly = true)
    public SeuAno seuAno(Long membroId, int ano, Long viewer) {
        if (!consultas.existe(membroId)) {
            throw new NaoEncontradoException("Membro não encontrado");
        }
        if (ano < 2000 || ano > Year.now().getValue()) {
            throw new RegraNegocioException("Ano inválido");
        }
        Map<String, Object> resumo = consultas.resumoDoAno(membroId, ano, viewer);
        List<Contagem> topo = consultas.maisVisitados(membroId, ano, viewer, 5);
        Map<Long, MercadoResumo> porId = mercados.porIds(topo.stream().map(c -> Long.valueOf(c.nome())).toList());
        List<MercadoVezes> maisVisitados = new ArrayList<>();
        for (Contagem contagem : topo) {
            MercadoResumo mercado = porId.get(Long.valueOf(contagem.nome()));
            if (mercado != null) {
                maisVisitados.add(new MercadoVezes(mercado, contagem.qtd()));
            }
        }
        Object media = resumo.get("media");
        return new SeuAno(
                ano,
                inteiro(resumo.get("visitas")),
                inteiro(resumo.get("mercados")),
                consultas.mercadosNovos(membroId, ano),
                inteiro(resumo.get("revisitas")),
                inteiro(resumo.get("resenhas")),
                inteiro(resumo.get("dias")),
                media == null ? null : new BigDecimal(media.toString()).setScale(1, RoundingMode.HALF_UP),
                consultas.porMes(membroId, ano, viewer),
                consultas.porDiaDaSemana(membroId, ano, viewer),
                consultas.distribuicao(membroId, ano, viewer),
                maisVisitados,
                consultas.marcas(membroId, ano, viewer, 5),
                consultas.tags(membroId, ano, viewer, 8),
                avaliacoes.melhoresDoAno(membroId, ano, viewer, 5));
    }

    private List<MercadoResumo> favoritos(Long membroId) {
        List<Long> ids = consultas.favoritos(membroId);
        Map<Long, MercadoResumo> porId = mercados.porIds(ids);
        return ids.stream().map(porId::get).filter(mercado -> mercado != null).toList();
    }

    private static int inteiro(Object valor) {
        return valor == null ? 0 : ((Number) valor).intValue();
    }

    private static String vazioParaNulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
