package br.com.bipe.moderacao;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.validation.constraints.NotNull;

public final class ModeracaoDtos {

    private ModeracaoDtos() {
    }

    public enum AcaoModeracao {
        OCULTAR,
        REJEITAR,
        RESTAURAR
    }

    public record DecisaoRequest(@NotNull AcaoModeracao acao) {
    }

    public record DenunciaItem(
            Long id,
            MotivoDenuncia motivo,
            String detalhe,
            StatusDenuncia status,
            Instant criadoEm,
            Long avaliacaoId,
            boolean avaliacaoOculta,
            String resenha,
            BigDecimal notaMedia,
            Long mercadoId,
            String mercadoNome,
            Long autorId,
            String autorNome) {
    }
}
