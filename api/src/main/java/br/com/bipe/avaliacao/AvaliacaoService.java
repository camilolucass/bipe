package br.com.bipe.avaliacao;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoDetalhe;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoRequest;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.avaliacao.AvaliacaoDtos.DenunciaCriada;
import br.com.bipe.avaliacao.AvaliacaoDtos.DenunciaRequest;
import br.com.bipe.common.AcessoNegadoException;
import br.com.bipe.common.LimiteExcedidoException;
import br.com.bipe.common.NaoEncontradoException;
import br.com.bipe.common.RegraNegocioException;
import br.com.bipe.config.BipeProperties;
import br.com.bipe.mercado.Mercado;
import br.com.bipe.mercado.MercadoRepository;
import br.com.bipe.mercado.StatusMercado;
import br.com.bipe.moderacao.Denuncia;
import br.com.bipe.moderacao.DenunciaRepository;
import br.com.bipe.social.InteracaoService;

@Service
public class AvaliacaoService {

    private static final ZoneId FUSO_BRASIL = ZoneId.of("America/Sao_Paulo");

    private final AvaliacaoRepository avaliacoes;
    private final AvaliacaoConsultas consultas;
    private final MercadoRepository mercados;
    private final DenunciaRepository denuncias;
    private final EstatisticaService estatisticas;
    private final InteracaoService interacoes;
    private final NamedParameterJdbcTemplate jdbc;
    private final BipeProperties propriedades;

    public AvaliacaoService(AvaliacaoRepository avaliacoes, AvaliacaoConsultas consultas, MercadoRepository mercados,
                            DenunciaRepository denuncias, EstatisticaService estatisticas, InteracaoService interacoes,
                            NamedParameterJdbcTemplate jdbc, BipeProperties propriedades) {
        this.avaliacoes = avaliacoes;
        this.consultas = consultas;
        this.mercados = mercados;
        this.denuncias = denuncias;
        this.estatisticas = estatisticas;
        this.interacoes = interacoes;
        this.jdbc = jdbc;
        this.propriedades = propriedades;
    }

    @Transactional
    public AvaliacaoResponse criar(UsuarioAtual usuario, Long mercadoId, AvaliacaoRequest requisicao) {
        Mercado mercado = mercados.findById(mercadoId)
                .orElseThrow(() -> new NaoEncontradoException("Mercado não encontrado"));
        if (mercado.getStatus() != StatusMercado.ATIVO) {
            throw new RegraNegocioException("Este mercado não está aberto para avaliações");
        }
        Instant ultimas24h = Instant.now().minus(24, ChronoUnit.HOURS);
        if (avaliacoes.countByUsuarioIdAndCriadoEmAfter(usuario.id(), ultimas24h)
                >= propriedades.avaliacao().limiteDiario()) {
            throw new LimiteExcedidoException("Você atingiu o limite de avaliações das últimas 24 horas");
        }
        Avaliacao avaliacao = new Avaliacao(usuario.id(), mercadoId);
        avaliacao.marcarRevisita(avaliacoes.existsByUsuarioIdAndMercadoId(usuario.id(), mercadoId));
        preencher(avaliacao, requisicao);
        avaliacoes.saveAndFlush(avaliacao);
        salvarTags(avaliacao.getId(), requisicao.tags());
        interacoes.registrarVisita(usuario.id(), mercadoId, requisicao.curtiu());
        estatisticas.recalcular(mercadoId);
        return resposta(avaliacao.getId(), usuario.id());
    }

    @Transactional
    public AvaliacaoResponse atualizar(UsuarioAtual usuario, Long avaliacaoId, AvaliacaoRequest requisicao) {
        Avaliacao avaliacao = buscar(avaliacaoId);
        if (!avaliacao.getUsuarioId().equals(usuario.id())) {
            throw new AcessoNegadoException("Só o autor pode editar esta avaliação");
        }
        preencher(avaliacao, requisicao);
        avaliacoes.saveAndFlush(avaliacao);
        salvarTags(avaliacao.getId(), requisicao.tags());
        if (requisicao.curtiu() != null) {
            interacoes.atualizar(usuario.id(), avaliacao.getMercadoId(), null, requisicao.curtiu(), null);
        }
        estatisticas.recalcular(avaliacao.getMercadoId());
        return resposta(avaliacao.getId(), usuario.id());
    }

    @Transactional
    public void excluir(UsuarioAtual usuario, Long avaliacaoId) {
        Avaliacao avaliacao = buscar(avaliacaoId);
        if (!avaliacao.getUsuarioId().equals(usuario.id()) && !usuario.moderador()) {
            throw new AcessoNegadoException("Só o autor ou um moderador pode apagar esta avaliação");
        }
        Long mercadoId = avaliacao.getMercadoId();
        avaliacoes.delete(avaliacao);
        avaliacoes.flush();
        estatisticas.recalcular(mercadoId);
    }

    @Transactional(readOnly = true)
    public AvaliacaoDetalhe detalhe(UsuarioAtual usuario, Long avaliacaoId) {
        Long viewer = usuario == null ? null : usuario.id();
        AvaliacaoResponse avaliacao = consultas.porId(avaliacaoId, viewer)
                .orElseThrow(() -> new NaoEncontradoException("Avaliação não encontrada"));
        boolean moderador = usuario != null && usuario.moderador();
        return new AvaliacaoDetalhe(avaliacao, consultas.comentariosDaAvaliacao(avaliacaoId, viewer, moderador));
    }

    @Transactional
    public DenunciaCriada denunciar(UsuarioAtual usuario, Long avaliacaoId, DenunciaRequest requisicao) {
        Avaliacao avaliacao = buscar(avaliacaoId);
        if (avaliacao.getUsuarioId().equals(usuario.id())) {
            throw new RegraNegocioException("Você não pode denunciar a própria avaliação");
        }
        if (denuncias.existsByAvaliacaoIdAndUsuarioId(avaliacaoId, usuario.id())) {
            throw new RegraNegocioException("Você já denunciou esta avaliação");
        }
        String detalhe = textoOuNulo(requisicao.detalhe());
        Denuncia denuncia = denuncias.save(new Denuncia(avaliacaoId, usuario.id(), requisicao.motivo(), detalhe));
        return new DenunciaCriada(denuncia.getId());
    }

    private void preencher(Avaliacao avaliacao, AvaliacaoRequest requisicao) {
        LocalDate hoje = LocalDate.now(FUSO_BRASIL);
        LocalDate dataVisita = requisicao.dataVisita() == null ? hoje : requisicao.dataVisita();
        if (dataVisita.isAfter(hoje)) {
            throw new RegraNegocioException("A data da visita não pode estar no futuro");
        }
        avaliacao.preencher(
                NotaCalculadora.validarMeiaEstrela(requisicao.notaAtendimento(), "atendimento"),
                NotaCalculadora.validarMeiaEstrela(requisicao.notaLimpeza(), "limpeza"),
                NotaCalculadora.validarMeiaEstrela(requisicao.notaQualidade(), "qualidade"),
                textoOuNulo(requisicao.resenha()),
                dataVisita);
    }

    private void salvarTags(Long avaliacaoId, List<String> tags) {
        if (tags == null) {
            return;
        }
        MapSqlParameterSource alvo = new MapSqlParameterSource("avaliacao", avaliacaoId);
        jdbc.update("DELETE FROM avaliacao_tag WHERE avaliacao_id = :avaliacao", alvo);
        Set<String> normalizadas = new LinkedHashSet<>();
        for (String tag : tags) {
            String limpa = tag == null ? "" : tag.strip().toLowerCase(Locale.ROOT).replaceAll("\\s+", "-").replace(",", "");
            if (!limpa.isEmpty()) {
                normalizadas.add(limpa.length() > 40 ? limpa.substring(0, 40) : limpa);
            }
        }
        for (String tag : normalizadas) {
            jdbc.update("INSERT INTO avaliacao_tag (avaliacao_id, tag) VALUES (:avaliacao, :tag)",
                    new MapSqlParameterSource().addValue("avaliacao", avaliacaoId).addValue("tag", tag));
        }
    }

    private Avaliacao buscar(Long avaliacaoId) {
        return avaliacoes.findById(avaliacaoId)
                .orElseThrow(() -> new NaoEncontradoException("Avaliação não encontrada"));
    }

    private AvaliacaoResponse resposta(Long avaliacaoId, Long viewer) {
        return consultas.porId(avaliacaoId, viewer)
                .orElseThrow(() -> new NaoEncontradoException("Avaliação não encontrada"));
    }

    private static String textoOuNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }
}
