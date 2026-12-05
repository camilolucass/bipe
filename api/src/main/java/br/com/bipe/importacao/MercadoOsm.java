package br.com.bipe.importacao;

public record MercadoOsm(
        String osmId,
        String nome,
        String marca,
        String tipo,
        String endereco,
        String bairro,
        String cidade,
        String uf,
        String cep,
        double latitude,
        double longitude) {
}
