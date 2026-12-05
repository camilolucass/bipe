package br.com.bipe.mercado;

import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.avaliacao.AvaliacaoConsultas;
import br.com.bipe.common.NaoEncontradoException;
import br.com.bipe.common.RegraNegocioException;
import br.com.bipe.mercado.MercadoDtos.MercadoDetalhe;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.mercado.MercadoDtos.OrdemProximos;

@Service
public class MercadoService {

    public static final Set<Integer> RAIOS_PERMITIDOS = Set.of(1000, 3000, 5000, 10000);
    private static final int AVALIACOES_RECENTES = 10;
    private static final int LIMITE_PROXIMOS = 100;

    private final MercadoRepository mercados;
    private final MercadoConsultas consultas;
    private final AvaliacaoConsultas avaliacoes;

    public MercadoService(MercadoRepository mercados, MercadoConsultas consultas, AvaliacaoConsultas avaliacoes) {
        this.mercados = mercados;
        this.consultas = consultas;
        this.avaliacoes = avaliacoes;
    }

    @Transactional(readOnly = true)
    public List<MercadoResumo> buscar(String texto, String cidade, String uf, int pagina, int tamanho) {
        boolean semFiltro = vazio(texto) && vazio(cidade) && vazio(uf);
        if (semFiltro) {
            throw new RegraNegocioException("Informe um nome, uma cidade ou uma UF para buscar");
        }
        return consultas.buscar(texto, cidade, uf, tamanho + 1, pagina * tamanho);
    }

    @Transactional(readOnly = true)
    public List<MercadoResumo> proximos(double lat, double lng, int raio, OrdemProximos ordem) {
        if (!RAIOS_PERMITIDOS.contains(raio)) {
            throw new RegraNegocioException("Raio deve ser 1000, 3000, 5000 ou 10000 metros");
        }
        return consultas.proximos(lat, lng, raio, ordem, LIMITE_PROXIMOS);
    }

    @Transactional(readOnly = true)
    public MercadoDetalhe detalhe(Long id) {
        Mercado mercado = mercados.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Mercado não encontrado"));
        MercadoResumo resumo = consultas.resumoPorId(id)
                .orElseThrow(() -> new NaoEncontradoException("Mercado não encontrado"));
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
                avaliacoes.porMercado(id, AVALIACOES_RECENTES, 0));
    }

    private static boolean vazio(String valor) {
        return valor == null || valor.isBlank();
    }
}
