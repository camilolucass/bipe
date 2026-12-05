package br.com.bipe.atividade;

import java.math.BigDecimal;
import java.time.Instant;

import br.com.bipe.avaliacao.AvaliacaoDtos.Autor;
import br.com.bipe.mercado.MercadoDtos.MercadoMini;

public final class AtividadeDtos {

    private AtividadeDtos() {
    }

    public enum Escopo {
        AMIGOS,
        EU,
        RECEBIDAS
    }

    public enum TipoEvento {
        AVALIOU,
        VISITOU,
        CURTIU_MERCADO,
        QUER_CONHECER,
        CURTIU_AVALIACAO,
        COMENTOU_AVALIACAO,
        CRIOU_LISTA,
        CURTIU_LISTA,
        COMENTOU_LISTA,
        SEGUIU
    }

    public record Evento(
            TipoEvento tipo,
            Instant quando,
            Autor ator,
            MercadoMini mercado,
            Long avaliacaoId,
            BigDecimal nota,
            Long listaId,
            String listaTitulo,
            Autor alvo,
            String texto,
            boolean revisita) {
    }
}
