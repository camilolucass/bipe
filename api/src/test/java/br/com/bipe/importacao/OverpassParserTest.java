package br.com.bipe.importacao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

class OverpassParserTest {

    private static List<MercadoOsm> mercados;

    @BeforeAll
    static void carregar() throws IOException {
        try (InputStream entrada = OverpassParserTest.class.getResourceAsStream("/overpass-sc.json")) {
            JsonNode resposta = new ObjectMapper().readTree(entrada);
            mercados = OverpassParser.converter(resposta, "sc");
        }
    }

    @Test
    void ignoraSemNomeSemCoordenadaEForaDoTipo() {
        assertThat(mercados).extracting(MercadoOsm::osmId)
                .containsExactly("node/1001", "way/2002", "node/6006");
    }

    @Test
    void montaEnderecoCompletoDeUmNode() {
        MercadoOsm mercado = mercados.get(0);
        assertThat(mercado.nome()).isEqualTo("Supermercado Exemplo");
        assertThat(mercado.marca()).isEqualTo("Rede Exemplo");
        assertThat(mercado.tipo()).isEqualTo("SUPERMERCADO");
        assertThat(mercado.endereco()).isEqualTo("Rua Central, 120");
        assertThat(mercado.bairro()).isEqualTo("Centro");
        assertThat(mercado.cidade()).isEqualTo("Lauro Müller");
        assertThat(mercado.uf()).isEqualTo("SC");
        assertThat(mercado.cep()).isEqualTo("88880-000");
        assertThat(mercado.latitude()).isEqualTo(-28.3912);
        assertThat(mercado.longitude()).isEqualTo(-49.3871);
    }

    @Test
    void usaOCentroDeUmWayEDescartaCepInvalido() {
        MercadoOsm mercado = mercados.get(1);
        assertThat(mercado.tipo()).isEqualTo("ATACAREJO");
        assertThat(mercado.latitude()).isEqualTo(-28.3150);
        assertThat(mercado.cep()).isNull();
        assertThat(mercado.endereco()).isNull();
    }

    @Test
    void limpaEspacosEUsaNeighbourhoodComoBairro() {
        MercadoOsm mercado = mercados.get(2);
        assertThat(mercado.nome()).isEqualTo("Mercadinho do Bairro");
        assertThat(mercado.tipo()).isEqualTo("MINIMERCADO");
        assertThat(mercado.bairro()).isEqualTo("Vila Nova");
    }

    @Test
    void consultaUsaAUfInformada() {
        assertThat(OverpassParser.consulta("sc")).contains("\"BR-SC\"").contains("supermarket|convenience|wholesale");
    }

    @Test
    void recusaUfInexistente() {
        assertThatThrownBy(() -> OverpassParser.consulta("XX")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void consultaDeCidadeFiltraPeloMunicipioDentroDaUf() {
        String consulta = OverpassParser.consultaCidade("sc", " Lauro Müller ");
        assertThat(consulta).contains("\"BR-SC\"").contains("[\"name\"=\"Lauro Müller\"]").contains("map_to_area->.cidade")
                .contains("(area.cidade)");
    }

    @Test
    void aceitaNomesComApostrofoEHifen() {
        assertThat(OverpassParser.validarCidade("Herval d'Oeste")).isEqualTo("Herval d'Oeste");
        assertThat(OverpassParser.validarCidade("Balneário Barra do Sul")).isEqualTo("Balneário Barra do Sul");
    }

    @Test
    void recusaCidadeQueAlteraAConsulta() {
        assertThatThrownBy(() -> OverpassParser.consultaCidade("SC", "Orleans\"](area.uf);out;"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> OverpassParser.validarCidade(" ")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void usaACidadeDaImportacaoQuandoOMapaNaoTemCidade() throws IOException {
        try (InputStream entrada = OverpassParserTest.class.getResourceAsStream("/overpass-sc.json")) {
            List<MercadoOsm> daCidade = OverpassParser.converter(new ObjectMapper().readTree(entrada), "SC", "Orleans");
            assertThat(daCidade).extracting(MercadoOsm::cidade).containsExactly("Lauro Müller", "Orleans", "Orleans");
        }
    }
}
