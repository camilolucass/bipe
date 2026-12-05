package br.com.bipe.lista;

import java.time.Instant;
import java.util.List;

import br.com.bipe.avaliacao.AvaliacaoDtos.Autor;
import br.com.bipe.avaliacao.AvaliacaoDtos.ComentarioResponse;
import br.com.bipe.mercado.MercadoDtos.MercadoMini;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ListaDtos {

    private ListaDtos() {
    }

    public record ListaRequest(
            @NotBlank @Size(max = 120) String titulo,
            @Size(max = 1000) String descricao,
            boolean ranqueada,
            Boolean publica,
            @Size(max = 250) List<@Valid @NotNull ItemRequest> itens) {
    }

    public record ItemRequest(@NotNull Long mercadoId, @Size(max = 300) String observacao) {
    }

    public record ListaResumo(
            Long id,
            String titulo,
            String descricao,
            boolean ranqueada,
            boolean publica,
            Autor autor,
            int qtdItens,
            int qtdCurtidas,
            int qtdComentarios,
            boolean euCurti,
            List<MercadoMini> capa,
            Instant criadoEm,
            Instant atualizadoEm) {
    }

    public record ItemLista(int posicao, MercadoResumo mercado, String observacao) {
    }

    public record ListaDetalhe(
            ListaResumo lista,
            boolean minha,
            List<ItemLista> itens,
            List<ComentarioResponse> comentarios) {
    }

    public record MinhaLista(ListaResumo lista, boolean contemMercado) {
    }
}
