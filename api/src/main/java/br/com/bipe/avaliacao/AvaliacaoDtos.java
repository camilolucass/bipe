package br.com.bipe.avaliacao;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import br.com.bipe.moderacao.MotivoDenuncia;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

public final class AvaliacaoDtos {

    private AvaliacaoDtos() {
    }

    public record AvaliacaoRequest(
            @NotNull @DecimalMin("0.5") @DecimalMax("5.0") BigDecimal notaAtendimento,
            @NotNull @DecimalMin("0.5") @DecimalMax("5.0") BigDecimal notaLimpeza,
            @NotNull @DecimalMin("0.5") @DecimalMax("5.0") BigDecimal notaQualidade,
            @Size(max = 1000) String resenha,
            @PastOrPresent LocalDate dataVisita) {
    }

    public record Autor(Long id, String nomeExibicao) {
    }

    public record AvaliacaoResponse(
            Long id,
            Long mercadoId,
            String mercadoNome,
            Autor autor,
            BigDecimal notaAtendimento,
            BigDecimal notaLimpeza,
            BigDecimal notaQualidade,
            BigDecimal notaMedia,
            String resenha,
            LocalDate dataVisita,
            Instant criadoEm,
            boolean editada) {
    }

    public record DenunciaRequest(@NotNull MotivoDenuncia motivo, @Size(max = 500) String detalhe) {
    }

    public record DenunciaCriada(Long id) {
    }
}
