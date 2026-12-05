package br.com.bipe.config;

import java.math.BigDecimal;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "bipe")
public record BipeProperties(Jwt jwt, Ranking ranking, Avaliacao avaliacao, Importacao importacao) {

    public record Jwt(String segredo, long validadeHoras) {
    }

    public record Ranking(int pesoConfianca, BigDecimal mediaPadrao) {
    }

    public record Avaliacao(int limiteDiario, int minimoParaDestaque) {
    }

    public record Importacao(String overpassUrl) {
    }
}
