package br.com.bipe.importacao;

import java.util.ArrayList;
import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import br.com.bipe.config.BipeProperties;

import com.fasterxml.jackson.databind.JsonNode;

@Service
public class ImportacaoService {

    private static final String UPSERT = """
            INSERT INTO mercado (nome, marca, tipo, endereco, bairro, cidade, uf, cep, latitude, longitude, osm_id)
            VALUES (:nome, :marca, :tipo, :endereco, :bairro, :cidade, :uf, :cep, :latitude, :longitude, :osmId)
            ON CONFLICT (osm_id) DO UPDATE SET
                nome = EXCLUDED.nome,
                marca = EXCLUDED.marca,
                tipo = EXCLUDED.tipo,
                endereco = COALESCE(EXCLUDED.endereco, mercado.endereco),
                bairro = COALESCE(EXCLUDED.bairro, mercado.bairro),
                cidade = COALESCE(EXCLUDED.cidade, mercado.cidade),
                uf = EXCLUDED.uf,
                cep = COALESCE(EXCLUDED.cep, mercado.cep),
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                atualizado_em = now()
            RETURNING (xmax = 0) AS inserido
            """;

    private final RestClient restClient;
    private final NamedParameterJdbcTemplate jdbc;
    private final BipeProperties.Piloto piloto;

    public ImportacaoService(RestClient.Builder builder, BipeProperties propriedades, NamedParameterJdbcTemplate jdbc) {
        this.restClient = builder.baseUrl(propriedades.importacao().overpassUrl()).build();
        this.jdbc = jdbc;
        this.piloto = propriedades.piloto();
    }

    public ResumoImportacao importarUf(String uf) {
        String sigla = OverpassParser.validarUf(uf);
        JsonNode resposta = consultar(OverpassParser.consulta(sigla));
        int lidos = resposta.path("elements").size();
        return gravar(sigla, lidos, OverpassParser.converter(resposta, sigla));
    }

    public ResumoImportacao importarCidades(String uf, List<String> cidades) {
        String sigla = OverpassParser.validarUf(uf);
        if (cidades == null || cidades.isEmpty()) {
            throw new IllegalArgumentException("Informe pelo menos uma cidade");
        }
        List<String> nomes = cidades.stream().map(OverpassParser::validarCidade).distinct().toList();
        int lidos = 0;
        List<MercadoOsm> mercados = new ArrayList<>();
        for (String cidade : nomes) {
            JsonNode resposta = consultar(OverpassParser.consultaCidade(sigla, cidade));
            lidos += resposta.path("elements").size();
            mercados.addAll(OverpassParser.converter(resposta, sigla, cidade));
        }
        return gravar(sigla, lidos, mercados);
    }

    public ResumoImportacao importarPiloto() {
        return importarCidades(piloto.uf(), piloto.cidades());
    }

    public BipeProperties.Piloto piloto() {
        return piloto;
    }

    private JsonNode consultar(String consulta) {
        MultiValueMap<String, String> formulario = new LinkedMultiValueMap<>();
        formulario.add("data", consulta);
        JsonNode resposta = restClient.post()
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .header("User-Agent", "bipe-api/0.1 (importador de mercados)")
                .body(formulario)
                .retrieve()
                .body(JsonNode.class);
        if (resposta == null) {
            throw new IllegalStateException("O Overpass não retornou dados");
        }
        return resposta;
    }

    public ResumoImportacao gravar(String uf, int lidos, List<MercadoOsm> mercados) {
        int inseridos = 0;
        int atualizados = 0;
        for (MercadoOsm mercado : mercados) {
            Boolean inserido = jdbc.queryForObject(UPSERT, parametros(mercado), Boolean.class);
            if (Boolean.TRUE.equals(inserido)) {
                inseridos++;
            } else {
                atualizados++;
            }
        }
        return new ResumoImportacao(uf, lidos, inseridos, atualizados, lidos - mercados.size());
    }

    private static MapSqlParameterSource parametros(MercadoOsm mercado) {
        return new MapSqlParameterSource()
                .addValue("nome", mercado.nome())
                .addValue("marca", mercado.marca())
                .addValue("tipo", mercado.tipo())
                .addValue("endereco", mercado.endereco())
                .addValue("bairro", mercado.bairro())
                .addValue("cidade", mercado.cidade())
                .addValue("uf", mercado.uf())
                .addValue("cep", mercado.cep())
                .addValue("latitude", mercado.latitude())
                .addValue("longitude", mercado.longitude())
                .addValue("osmId", mercado.osmId());
    }

    public record ResumoImportacao(String uf, int lidos, int inseridos, int atualizados, int ignorados) {
    }
}
