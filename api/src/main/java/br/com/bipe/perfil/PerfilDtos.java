package br.com.bipe.perfil;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.common.Contagem;
import br.com.bipe.lista.ListaDtos.ListaResumo;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class PerfilDtos {

    private PerfilDtos() {
    }

    public record PerfilEstatisticas(
            int visitados,
            int visitadosEsteAno,
            int avaliacoes,
            int resenhas,
            int listas,
            int seguidores,
            int seguindo,
            int curtidos,
            int queroConhecer) {
    }

    public record Membro(
            Long id,
            String nomeExibicao,
            String bio,
            String cidade,
            String uf,
            Instant membroDesde,
            PerfilEstatisticas estatisticas,
            boolean eu,
            boolean euSigo,
            boolean meSegue) {
    }

    public record Perfil(
            Membro membro,
            List<MercadoResumo> favoritos,
            List<AvaliacaoResponse> recentes,
            List<AvaliacaoResponse> resenhasRecentes,
            List<AvaliacaoResponse> resenhasPopulares,
            List<ListaResumo> listasRecentes,
            Map<String, Integer> distribuicaoNotas) {
    }

    public record MembroResumo(
            Long id,
            String nomeExibicao,
            String cidade,
            String uf,
            int visitados,
            int resenhas,
            int seguidores,
            boolean euSigo) {
    }

    public record AtualizarPerfilRequest(
            @NotBlank @Size(max = 60) String nomeExibicao,
            @Size(max = 300) String bio,
            @Size(max = 120) String cidade,
            @Pattern(regexp = "^$|^[A-Za-z]{2}$") String uf) {
    }

    public record FavoritosRequest(@NotNull @Size(max = 4) List<@NotNull Long> mercadoIds) {
    }

    public record MercadoVezes(MercadoResumo mercado, int vezes) {
    }

    public record SeuAno(
            int ano,
            int visitas,
            int mercadosDistintos,
            int mercadosNovos,
            int revisitas,
            int resenhas,
            int diasDeMercado,
            BigDecimal notaMedia,
            List<Integer> porMes,
            List<Integer> porDiaDaSemana,
            Map<String, Integer> distribuicaoNotas,
            List<MercadoVezes> maisVisitados,
            List<Contagem> marcas,
            List<Contagem> tags,
            List<AvaliacaoResponse> melhores) {
    }
}
