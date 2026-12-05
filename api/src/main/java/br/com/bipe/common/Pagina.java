package br.com.bipe.common;

import java.util.List;

public record Pagina<T>(List<T> itens, int pagina, int tamanho, boolean temMais) {

    public static <T> Pagina<T> de(List<T> itensComExtra, int pagina, int tamanho) {
        boolean temMais = itensComExtra.size() > tamanho;
        List<T> itens = temMais ? itensComExtra.subList(0, tamanho) : itensComExtra;
        return new Pagina<>(List.copyOf(itens), pagina, tamanho, temMais);
    }
}
