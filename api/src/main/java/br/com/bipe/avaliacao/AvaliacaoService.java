package br.com.bipe.avaliacao;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.auth.UsuarioAtual;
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

@Service
public class AvaliacaoService {

    private static final ZoneId FUSO_BRASIL = ZoneId.of("America/Sao_Paulo");

    private final AvaliacaoRepository avaliacoes;
    private final AvaliacaoConsultas consultas;
    private final MercadoRepository mercados;
    private final DenunciaRepository denuncias;
    private final EstatisticaService estatisticas;
    private final BipeProperties propriedades;

    public AvaliacaoService(AvaliacaoRepository avaliacoes, AvaliacaoConsultas consultas, MercadoRepository mercados,
                            DenunciaRepository denuncias, EstatisticaService estatisticas,
                            BipeProperties propriedades) {
        this.avaliacoes = avaliacoes;
        this.consultas = consultas;
        this.mercados = mercados;
        this.denuncias = denuncias;
        this.estatisticas = estatisticas;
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
        preencher(avaliacao, requisicao);
        avaliacoes.saveAndFlush(avaliacao);
        estatisticas.recalcular(mercadoId);
        return resposta(avaliacao.getId());
    }

    @Transactional
    public AvaliacaoResponse atualizar(UsuarioAtual usuario, Long avaliacaoId, AvaliacaoRequest requisicao) {
        Avaliacao avaliacao = buscar(avaliacaoId);
        if (!avaliacao.getUsuarioId().equals(usuario.id())) {
            throw new AcessoNegadoException("Só o autor pode editar esta avaliação");
        }
        preencher(avaliacao, requisicao);
        avaliacoes.saveAndFlush(avaliacao);
        estatisticas.recalcular(avaliacao.getMercadoId());
        return resposta(avaliacao.getId());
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

    private Avaliacao buscar(Long avaliacaoId) {
        return avaliacoes.findById(avaliacaoId)
                .orElseThrow(() -> new NaoEncontradoException("Avaliação não encontrada"));
    }

    private AvaliacaoResponse resposta(Long avaliacaoId) {
        return consultas.porId(avaliacaoId)
                .orElseThrow(() -> new NaoEncontradoException("Avaliação não encontrada"));
    }

    private static String textoOuNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }
}
