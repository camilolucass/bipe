package br.com.bipe.avaliacao;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import br.com.bipe.moderacao.MotivoDenuncia;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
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
            @PastOrPresent LocalDate dataVisita,
            @Size(max = 10) List<@NotBlank @Size(max = 40) String> tags,
            Boolean curtiu) {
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
            boolean revisita,
            List<String> tags,
            boolean autorCurtiu,
            int qtdCurtidas,
            int qtdComentarios,
            boolean euCurti,
            Instant criadoEm,
            boolean editada) {
    }

    public record ComentarioRequest(@NotBlank @Size(max = 1000) String texto) {
    }

    public record ComentarioResponse(Long id, Autor autor, String texto, Instant criadoEm, boolean podeApagar) {
    }

    public record AvaliacaoDetalhe(AvaliacaoResponse avaliacao, List<ComentarioResponse> comentarios) {
    }

    public record DenunciaRequest(@NotNull MotivoDenuncia motivo, @Size(max = 500) String detalhe) {
    }

    public record DenunciaCriada(Long id) {
    }

    public enum OrdemAvaliacoes {
        RECENTES,
        POPULARES,
        AMIGOS
    }
}
