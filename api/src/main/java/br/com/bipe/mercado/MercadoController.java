package br.com.bipe.mercado;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.avaliacao.AvaliacaoConsultas;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.common.Pagina;
import br.com.bipe.mercado.MercadoDtos.MercadoDetalhe;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.mercado.MercadoDtos.OrdemProximos;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
@RequestMapping("/mercados")
public class MercadoController {

    private final MercadoService service;
    private final AvaliacaoConsultas avaliacoes;

    public MercadoController(MercadoService service, AvaliacaoConsultas avaliacoes) {
        this.service = service;
        this.avaliacoes = avaliacoes;
    }

    @GetMapping
    public Pagina<MercadoResumo> buscar(@RequestParam(required = false) String q,
                                        @RequestParam(required = false) String cidade,
                                        @RequestParam(required = false) String uf,
                                        @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                        @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(service.buscar(q, cidade, uf, pagina, tamanho), pagina, tamanho);
    }

    @GetMapping("/proximos")
    public List<MercadoResumo> proximos(@RequestParam @DecimalMin("-90") @DecimalMax("90") double lat,
                                        @RequestParam @DecimalMin("-180") @DecimalMax("180") double lng,
                                        @RequestParam(defaultValue = "3000") int raio,
                                        @RequestParam(defaultValue = "DISTANCIA") OrdemProximos ordem) {
        return service.proximos(lat, lng, raio, ordem);
    }

    @GetMapping("/{id}")
    public MercadoDetalhe detalhe(@PathVariable Long id) {
        return service.detalhe(id);
    }

    @GetMapping("/{id}/avaliacoes")
    public Pagina<AvaliacaoResponse> avaliacoes(@PathVariable Long id,
                                                @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                                @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(avaliacoes.porMercado(id, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }
}
