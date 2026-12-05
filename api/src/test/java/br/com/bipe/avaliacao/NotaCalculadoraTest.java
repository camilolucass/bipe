package br.com.bipe.avaliacao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import br.com.bipe.common.RegraNegocioException;

class NotaCalculadoraTest {

    @Test
    void mediaDosTresTopicosComUmaCasa() {
        BigDecimal media = NotaCalculadora.media(new BigDecimal("4.5"), new BigDecimal("5.0"), new BigDecimal("2.5"));
        assertThat(media).isEqualByComparingTo("4.0");
        assertThat(media.scale()).isEqualTo(1);
    }

    @Test
    void mediaArredondaParaCima() {
        BigDecimal media = NotaCalculadora.media(new BigDecimal("5.0"), new BigDecimal("4.5"), new BigDecimal("4.5"));
        assertThat(media).isEqualByComparingTo("4.7");
    }

    @ParameterizedTest
    @ValueSource(strings = {"0.5", "1", "2.5", "4.50", "5", "5.0"})
    void aceitaMeiasEstrelas(String nota) {
        assertThat(NotaCalculadora.validarMeiaEstrela(new BigDecimal(nota), "limpeza"))
                .isEqualByComparingTo(nota);
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "0.4", "4.3", "4.75", "5.5", "-1"})
    void recusaNotasForaDaEscala(String nota) {
        assertThatThrownBy(() -> NotaCalculadora.validarMeiaEstrela(new BigDecimal(nota), "limpeza"))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("limpeza");
    }

    @Test
    void recusaNotaNula() {
        assertThatThrownBy(() -> NotaCalculadora.validarMeiaEstrela(null, "atendimento"))
                .isInstanceOf(RegraNegocioException.class);
    }

    @Test
    void rankingPuxaPoucasAvaliacoesParaAMediaGeral() {
        BigDecimal umaNotaCinco = NotaCalculadora.ranking(10, new BigDecimal("3.8"), new BigDecimal("5.0"), 1);
        BigDecimal duzentasNotas = NotaCalculadora.ranking(10, new BigDecimal("3.8"), new BigDecimal("920.0"), 200);
        assertThat(umaNotaCinco).isEqualByComparingTo("3.91");
        assertThat(duzentasNotas).isEqualByComparingTo("4.56");
        assertThat(duzentasNotas).isGreaterThan(umaNotaCinco);
    }

    @Test
    void rankingSemAvaliacoesEhAMediaGeral() {
        assertThat(NotaCalculadora.ranking(10, new BigDecimal("3.5"), BigDecimal.ZERO, 0))
                .isEqualByComparingTo("3.50");
    }
}
