package br.com.bipe.mercado;

import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.avaliacao.AvaliacaoConsultas;
import br.com.bipe.avaliacao.AvaliacaoDtos.OrdemAvaliacoes;
import br.com.bipe.common.Contagem;
import br.com.bipe.common.NaoEncontradoException;
import br.com.bipe.common.RegraNegocioException;
import br.com.bipe.lista.ListaConsultas;
import br.com.bipe.mercado.MercadoDtos.FiltroMercados;
import br.com.bipe.mercado.MercadoDtos.MercadoDetalhe;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.mercado.MercadoDtos.OrdemProximos;

@Service
public class MercadoService {

    public static final Set<Integer> RAIOS_PERMITIDOS = Set.of(1000, 3000, 5000, 10000);
    private static final int LIMITE_PROXIMOS = 100;

    private final MercadoRepository mercados;
    private final MercadoConsultas consultas;
    private final AvaliacaoConsultas avaliacoes;
    private final ListaConsultas listas;

    public MercadoService(MercadoRepository mercados, MercadoConsultas consultas, AvaliacaoConsultas avaliacoes,
                          ListaConsultas listas) {
        this.mercados = mercados;
        this.consultas = consultas;
        this.avaliacoes = avaliacoes;
        this.listas = listas;
    }

    @Transactional(readOnly = true)
    public List<MercadoResumo> buscar(FiltroMercados filtro, Long viewer, int pagina, int tamanho) {
        return consultas.buscar(filtro, viewer, tamanho + 1, pagina * tamanho);
    }

    @Transactional(readOnly = true)
    public List<MercadoResumo> proximos(double lat, double lng, int raio, OrdemProximos ordem) {
        if (!RAIOS_PERMITIDOS.contains(raio)) {
            throw new RegraNegocioException("Raio deve ser 1000, 3000, 5000 ou 10000 metros");
        }
        return consultas.proximos(lat, lng, raio, ordem, LIMITE_PROXIMOS);
    }

    @Transactional(readOnly = true)
    public List<Contagem> marcas(String uf, String cidade) {
        return consultas.marcas(uf, cidade, 40);
    }

    @Transactional(readOnly = true)
    public MercadoDetalhe detalhe(Long id, Long viewer) {
        Mercado mercado = mercados.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Mercado não encontrado"));
        MercadoResumo resumo = consultas.resumoPorId(id)
                .orElseThrow(() -> new NaoEncontradoException("Mercado não encontrado"));
        boolean logado = viewer != null;
        return new MercadoDetalhe(
                mercado.getId(),
                mercado.getNome(),
                mercado.getMarca(),
                mercado.getTipo(),
                mercado.getEndereco(),
                mercado.getBairro(),
                mercado.getCidade(),
                mercado.getUf(),
                mercado.getCep(),
                mercado.getLatitude(),
                mercado.getLongitude(),
                mercado.getStatus(),
                consultas.estatisticas(resumo),
                consultas.distribuicaoEstrelas(id),
                consultas.contadores(id),
                logado ? consultas.minhaInteracao(id, viewer) : null,
                logado ? consultas.amigos(id, viewer, 12) : List.of(),
                consultas.tagsPopulares(id, 8),
                avaliacoes.porMercado(id, OrdemAvaliacoes.POPULARES, viewer, 3, 0),
                avaliacoes.porMercado(id, OrdemAvaliacoes.RECENTES, viewer, 5, 0),
                logado ? avaliacoes.porMercado(id, OrdemAvaliacoes.AMIGOS, viewer, 3, 0) : List.of(),
                listas.comMercado(id, viewer, 3),
                consultas.parecidos(resumo, mercado.getTipo(), 6));
    }
}
