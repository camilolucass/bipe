package br.com.bipe.mercado;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import br.com.bipe.avaliacao.AvaliacaoDtos.Autor;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.lista.ListaDtos.ListaResumo;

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

    public record MercadoMini(Long id, String nome, String marca) {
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

    public record Contadores(int visitas, int curtidas, int queremConhecer, int listas) {
    }

    public record MinhaInteracao(
            boolean visitado,
            boolean curtido,
            boolean queroConhecer,
            BigDecimal minhaNota,
            Long minhaAvaliacaoId,
            int minhasVisitas) {
    }

    public record AmigoNoMercado(Autor amigo, BigDecimal nota, boolean curtiu, Long avaliacaoId, boolean temResenha) {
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
            Contadores contadores,
            MinhaInteracao minhaInteracao,
            List<AmigoNoMercado> amigos,
            List<String> tagsPopulares,
            List<AvaliacaoResponse> avaliacoesPopulares,
            List<AvaliacaoResponse> avaliacoesRecentes,
            List<AvaliacaoResponse> avaliacoesDeAmigos,
            List<ListaResumo> listas,
            List<MercadoResumo> parecidos) {
    }

    public record MercadoMarcado(MercadoResumo mercado, BigDecimal notaDoMembro, boolean curtiu, int visitas) {
    }

    public record FiltroMercados(
            String texto,
            String cidade,
            String uf,
            String marca,
            TipoMercado tipo,
            OrdemNavegacao ordem,
            boolean ocultarVisitados) {

        public static FiltroMercados regiao(String uf, String cidade, OrdemNavegacao ordem) {
            return new FiltroMercados(null, cidade, uf, null, null, ordem, false);
        }
    }

    public enum OrdemProximos {
        DISTANCIA,
        NOTA
    }

    public enum OrdemNavegacao {
        RANKING,
        NOTA,
        POPULARES,
        SEMANA,
        CURTIDOS,
        NOME
    }

    public enum TipoMercado {
        SUPERMERCADO,
        MINIMERCADO,
        ATACAREJO
    }

    public enum ColunaInteracao {
        VISITADO("visitado", "visitado_em"),
        CURTIDO("curtido", "curtido_em"),
        QUERO_CONHECER("quero_conhecer", "quero_conhecer_em");

        private final String coluna;
        private final String data;

        ColunaInteracao(String coluna, String data) {
            this.coluna = coluna;
            this.data = data;
        }

        public String coluna() {
            return coluna;
        }

        public String data() {
            return data;
        }
    }
}
