package br.com.bipe.avaliacao;

import java.math.BigDecimal;
import java.math.RoundingMode;

import br.com.bipe.common.RegraNegocioException;

public final class NotaCalculadora {

    private static final BigDecimal MINIMA = new BigDecimal("0.5");
    private static final BigDecimal MAXIMA = new BigDecimal("5.0");
    private static final BigDecimal DOIS = BigDecimal.valueOf(2);
    private static final BigDecimal TRES = BigDecimal.valueOf(3);

    private NotaCalculadora() {
    }

    public static BigDecimal validarMeiaEstrela(BigDecimal nota, String topico) {
        if (nota == null || nota.compareTo(MINIMA) < 0 || nota.compareTo(MAXIMA) > 0
                || nota.multiply(DOIS).stripTrailingZeros().scale() > 0) {
            throw new RegraNegocioException(
                    "A nota de " + topico + " deve ir de 0,5 a 5 em passos de 0,5");
        }
        return nota.setScale(1, RoundingMode.UNNECESSARY);
    }

    public static BigDecimal media(BigDecimal atendimento, BigDecimal limpeza, BigDecimal qualidade) {
        return atendimento.add(limpeza).add(qualidade).divide(TRES, 1, RoundingMode.HALF_UP);
    }

    public static BigDecimal ranking(int pesoConfianca, BigDecimal mediaGlobal, BigDecimal somaNotas, int qtdAvaliacoes) {
        BigDecimal numerador = mediaGlobal.multiply(BigDecimal.valueOf(pesoConfianca)).add(somaNotas);
        BigDecimal denominador = BigDecimal.valueOf((long) pesoConfianca + qtdAvaliacoes);
        return numerador.divide(denominador, 2, RoundingMode.HALF_UP);
    }
}
