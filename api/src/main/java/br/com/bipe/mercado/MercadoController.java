package br.com.bipe.mercado;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.avaliacao.AvaliacaoConsultas;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.avaliacao.AvaliacaoDtos.OrdemAvaliacoes;
import br.com.bipe.common.Contagem;
import br.com.bipe.common.Pagina;
import br.com.bipe.lista.ListaConsultas;
import br.com.bipe.lista.ListaDtos.ListaResumo;
import br.com.bipe.mercado.MercadoDtos.FiltroMercados;
import br.com.bipe.mercado.MercadoDtos.MercadoDetalhe;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.mercado.MercadoDtos.OrdemNavegacao;
import br.com.bipe.mercado.MercadoDtos.OrdemProximos;
import br.com.bipe.mercado.MercadoDtos.TipoMercado;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
@RequestMapping("/mercados")
public class MercadoController {

    private final MercadoService service;
    private final AvaliacaoConsultas avaliacoes;
    private final ListaConsultas listas;

    public MercadoController(MercadoService service, AvaliacaoConsultas avaliacoes, ListaConsultas listas) {
        this.service = service;
        this.avaliacoes = avaliacoes;
        this.listas = listas;
    }

    @GetMapping
    public Pagina<MercadoResumo> buscar(@AuthenticationPrincipal Jwt jwt,
                                        @RequestParam(required = false) String q,
                                        @RequestParam(required = false) String cidade,
                                        @RequestParam(required = false) String uf,
                                        @RequestParam(required = false) String marca,
                                        @RequestParam(required = false) TipoMercado tipo,
                                        @RequestParam(defaultValue = "RANKING") OrdemNavegacao ordem,
                                        @RequestParam(defaultValue = "false") boolean ocultarVisitados,
                                        @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                        @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        FiltroMercados filtro = new FiltroMercados(q, cidade, uf, marca, tipo, ordem, ocultarVisitados);
        return Pagina.de(service.buscar(filtro, UsuarioAtual.idOuNulo(jwt), pagina, tamanho), pagina, tamanho);
    }

    @GetMapping("/proximos")
    public List<MercadoResumo> proximos(@RequestParam @DecimalMin("-90") @DecimalMax("90") double lat,
                                        @RequestParam @DecimalMin("-180") @DecimalMax("180") double lng,
                                        @RequestParam(defaultValue = "3000") int raio,
                                        @RequestParam(defaultValue = "DISTANCIA") OrdemProximos ordem) {
        return service.proximos(lat, lng, raio, ordem);
    }

    @GetMapping("/marcas")
    public List<Contagem> marcas(@RequestParam(required = false) String uf,
                                 @RequestParam(required = false) String cidade) {
        return service.marcas(uf, cidade);
    }

    @GetMapping("/{id}")
    public MercadoDetalhe detalhe(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.detalhe(id, UsuarioAtual.idOuNulo(jwt));
    }

    @GetMapping("/{id}/avaliacoes")
    public Pagina<AvaliacaoResponse> avaliacoes(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                                @RequestParam(defaultValue = "RECENTES") OrdemAvaliacoes ordem,
                                                @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                                @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        Long viewer = UsuarioAtual.idOuNulo(jwt);
        OrdemAvaliacoes efetiva = viewer == null && ordem == OrdemAvaliacoes.AMIGOS ? OrdemAvaliacoes.RECENTES : ordem;
        return Pagina.de(avaliacoes.porMercado(id, efetiva, viewer, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/{id}/listas")
    public List<ListaResumo> listas(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return listas.comMercado(id, UsuarioAtual.idOuNulo(jwt), 50);
    }
}
