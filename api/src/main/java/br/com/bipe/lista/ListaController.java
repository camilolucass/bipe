package br.com.bipe.lista;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.common.Pagina;
import br.com.bipe.lista.ListaDtos.ItemRequest;
import br.com.bipe.lista.ListaDtos.ListaDetalhe;
import br.com.bipe.lista.ListaDtos.ListaRequest;
import br.com.bipe.lista.ListaDtos.ListaResumo;
import br.com.bipe.lista.ListaDtos.MinhaLista;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
public class ListaController {

    private final ListaService service;
    private final ListaConsultas consultas;

    public ListaController(ListaService service, ListaConsultas consultas) {
        this.service = service;
        this.consultas = consultas;
    }

    @GetMapping("/listas")
    public Pagina<ListaResumo> buscar(@AuthenticationPrincipal Jwt jwt,
                                      @RequestParam(required = false) String q,
                                      @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                      @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        Long viewer = UsuarioAtual.idOuNulo(jwt);
        List<ListaResumo> resultado = q == null || q.isBlank()
                ? (pagina == 0 ? consultas.populares(30, viewer, tamanho + 1) : List.of())
                : consultas.buscar(q, viewer, tamanho + 1, pagina * tamanho);
        return Pagina.de(resultado, pagina, tamanho);
    }

    @PostMapping("/listas")
    @ResponseStatus(HttpStatus.CREATED)
    public ListaDetalhe criar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ListaRequest requisicao) {
        return service.criar(UsuarioAtual.de(jwt), requisicao);
    }

    @GetMapping("/listas/{id}")
    public ListaDetalhe detalhe(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.detalhe(UsuarioAtual.opcional(jwt), id);
    }

    @PutMapping("/listas/{id}")
    public ListaDetalhe atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                  @Valid @RequestBody ListaRequest requisicao) {
        return service.atualizar(UsuarioAtual.de(jwt), id, requisicao);
    }

    @DeleteMapping("/listas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.excluir(UsuarioAtual.de(jwt), id);
    }

    @PostMapping("/listas/{id}/itens")
    public ListaDetalhe adicionarItem(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                      @Valid @RequestBody ItemRequest item) {
        return service.adicionarItem(UsuarioAtual.de(jwt), id, item);
    }

    @DeleteMapping("/listas/{id}/itens/{mercadoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerItem(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable Long mercadoId) {
        service.removerItem(UsuarioAtual.de(jwt), id, mercadoId);
    }

    @GetMapping("/eu/listas")
    public List<MinhaLista> minhas(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) Long mercadoId) {
        return consultas.minhas(UsuarioAtual.de(jwt).id(), mercadoId);
    }
}
