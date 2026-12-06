package br.com.bipe.importacao;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

import com.fasterxml.jackson.databind.JsonNode;

public final class OverpassParser {

    private static final Set<String> UFS = Set.of(
            "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
            "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO");

    private static final Map<String, String> TIPOS = Map.of(
            "supermarket", "SUPERMERCADO",
            "convenience", "MINIMERCADO",
            "wholesale", "ATACAREJO");

    private static final Pattern NOME_CIDADE = Pattern.compile("^[\\p{L}][\\p{L} .'-]{1,59}$");

    private OverpassParser() {
    }

    public static String consulta(String uf) {
        String sigla = validarUf(uf);
        return """
                [out:json][timeout:300];
                area["ISO3166-2"="BR-%s"]["admin_level"="4"]->.uf;
                nwr["shop"~"^(supermarket|convenience|wholesale)$"](area.uf);
                out center tags;
                """.formatted(sigla);
    }

    public static String consultaCidade(String uf, String cidade) {
        String sigla = validarUf(uf);
        String nome = validarCidade(cidade);
        return """
                [out:json][timeout:180];
                area["ISO3166-2"="BR-%s"]["admin_level"="4"]->.uf;
                rel["boundary"="administrative"]["admin_level"="8"]["name"="%s"](area.uf);
                map_to_area->.cidade;
                nwr["shop"~"^(supermarket|convenience|wholesale)$"](area.cidade);
                out center tags;
                """.formatted(sigla, nome);
    }

    public static String validarCidade(String cidade) {
        String nome = cidade == null ? "" : cidade.strip();
        if (!NOME_CIDADE.matcher(nome).matches()) {
            throw new IllegalArgumentException("Cidade inválida: " + cidade);
        }
        return nome;
    }

    public static String validarUf(String uf) {
        String sigla = uf == null ? "" : uf.trim().toUpperCase();
        if (!UFS.contains(sigla)) {
            throw new IllegalArgumentException("UF inválida: " + uf);
        }
        return sigla;
    }

    public static List<MercadoOsm> converter(JsonNode resposta, String uf) {
        return converter(resposta, uf, null);
    }

    public static List<MercadoOsm> converter(JsonNode resposta, String uf, String cidadePadrao) {
        String sigla = validarUf(uf);
        List<MercadoOsm> mercados = new ArrayList<>();
        for (JsonNode elemento : resposta.path("elements")) {
            converterElemento(elemento, sigla, cidadePadrao).ifPresent(mercados::add);
        }
        return mercados;
    }

    private static Optional<MercadoOsm> converterElemento(JsonNode elemento, String uf, String cidadePadrao) {
        JsonNode tags = elemento.path("tags");
        String nome = texto(tags, "name");
        String tipo = TIPOS.get(texto(tags, "shop"));
        JsonNode coordenadas = elemento.has("lat") ? elemento : elemento.path("center");
        if (nome == null || tipo == null || !coordenadas.has("lat") || !coordenadas.has("lon")) {
            return Optional.empty();
        }
        String id = elemento.path("type").asText() + "/" + elemento.path("id").asText();
        return Optional.of(new MercadoOsm(
                id,
                limitar(nome, 200),
                limitar(texto(tags, "brand"), 120),
                tipo,
                limitar(endereco(tags), 300),
                limitar(primeiro(tags, "addr:suburb", "addr:neighbourhood"), 120),
                limitar(Optional.ofNullable(texto(tags, "addr:city")).orElse(cidadePadrao), 120),
                uf,
                limitar(cep(texto(tags, "addr:postcode")), 9),
                coordenadas.path("lat").asDouble(),
                coordenadas.path("lon").asDouble()));
    }

    private static String endereco(JsonNode tags) {
        String rua = texto(tags, "addr:street");
        String numero = texto(tags, "addr:housenumber");
        if (rua == null) {
            return null;
        }
        return numero == null ? rua : rua + ", " + numero;
    }

    private static String cep(String valor) {
        if (valor == null) {
            return null;
        }
        String digitos = valor.replaceAll("\\D", "");
        return digitos.length() == 8 ? digitos.substring(0, 5) + "-" + digitos.substring(5) : null;
    }

    private static String primeiro(JsonNode tags, String... chaves) {
        for (String chave : chaves) {
            String valor = texto(tags, chave);
            if (valor != null) {
                return valor;
            }
        }
        return null;
    }

    private static String texto(JsonNode tags, String chave) {
        JsonNode valor = tags.get(chave);
        if (valor == null || valor.isNull()) {
            return null;
        }
        String texto = valor.asText().strip();
        return texto.isEmpty() ? null : texto;
    }

    private static String limitar(String valor, int maximo) {
        return valor == null || valor.length() <= maximo ? valor : valor.substring(0, maximo);
    }
}
