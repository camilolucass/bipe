package br.com.bipe.mercado;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;

public final class MercadoDtos {

    private MercadoDtos() {
    }

    public record MercadoResumo(
            Long id,
            String nome,
            String marca,
            String bairro,
            String cidade,
            String uf,
            double latitude,
            double longitude,
            Integer distanciaMetros,
            BigDecimal notaGeral,
            int qtdAvaliacoes,
            BigDecimal notaRanking,
            boolean poucasAvaliacoes) {
    }

    public record Estatisticas(
            int qtdAvaliacoes,
            BigDecimal notaGeral,
            BigDecimal notaAtendimento,
            BigDecimal notaLimpeza,
            BigDecimal notaQualidade,
            BigDecimal notaRanking,
            boolean poucasAvaliacoes) {
    }

    public record MercadoDetalhe(
            Long id,
            String nome,
            String marca,
            String tipo,
            String endereco,
            String bairro,
            String cidade,
            String uf,
            String cep,
            double latitude,
            double longitude,
            StatusMercado status,
            Estatisticas estatisticas,
            Map<String, Integer> distribuicaoEstrelas,
            List<AvaliacaoResponse> avaliacoesRecentes) {
    }

    public enum OrdemProximos {
        DISTANCIA,
        NOTA
    }
}
