package br.com.bipe.perfil;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.avaliacao.AvaliacaoConsultas;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.common.Pagina;
import br.com.bipe.lista.ListaConsultas;
import br.com.bipe.lista.ListaDtos.ListaResumo;
import br.com.bipe.mercado.MercadoConsultas;
import br.com.bipe.mercado.MercadoDtos.ColunaInteracao;
import br.com.bipe.mercado.MercadoDtos.MercadoMarcado;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.perfil.PerfilDtos.AtualizarPerfilRequest;
import br.com.bipe.perfil.PerfilDtos.FavoritosRequest;
import br.com.bipe.perfil.PerfilDtos.MembroResumo;
import br.com.bipe.perfil.PerfilDtos.Perfil;
import br.com.bipe.perfil.PerfilDtos.SeuAno;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
public class PerfilController {

    private final PerfilService service;
    private final PerfilConsultas consultas;
    private final AvaliacaoConsultas avaliacoes;
    private final MercadoConsultas mercados;
    private final ListaConsultas listas;

    public PerfilController(PerfilService service, PerfilConsultas consultas, AvaliacaoConsultas avaliacoes,
                            MercadoConsultas mercados, ListaConsultas listas) {
        this.service = service;
        this.consultas = consultas;
        this.avaliacoes = avaliacoes;
        this.mercados = mercados;
        this.listas = listas;
    }

    @GetMapping("/eu")
    public Perfil eu(@AuthenticationPrincipal Jwt jwt) {
        Long id = UsuarioAtual.de(jwt).id();
        return service.perfil(id, id);
    }

    @PutMapping("/eu")
    public Perfil atualizar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AtualizarPerfilRequest requisicao) {
        return service.atualizar(UsuarioAtual.de(jwt).id(), requisicao);
    }

    @PutMapping("/eu/favoritos")
    public List<MercadoResumo> favoritos(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody FavoritosRequest requisicao) {
        return service.definirFavoritos(UsuarioAtual.de(jwt).id(), requisicao.mercadoIds());
    }

    @GetMapping("/membros")
    public Pagina<MembroResumo> buscar(@AuthenticationPrincipal Jwt jwt,
                                       @RequestParam(required = false) String q,
                                       @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                       @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(consultas.buscar(q, UsuarioAtual.idOuNulo(jwt), tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}")
    public Perfil perfil(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.perfil(id, UsuarioAtual.idOuNulo(jwt));
    }

    @GetMapping("/membros/{id}/diario")
    public Pagina<AvaliacaoResponse> diario(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                            @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(avaliacoes.porUsuario(id, false, UsuarioAtual.idOuNulo(jwt), tamanho + 1, pagina * tamanho),
                pagina, tamanho);
    }

    @GetMapping("/membros/{id}/resenhas")
    public Pagina<AvaliacaoResponse> resenhas(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                              @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                              @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(avaliacoes.porUsuario(id, true, UsuarioAtual.idOuNulo(jwt), tamanho + 1, pagina * tamanho),
                pagina, tamanho);
    }

    @GetMapping("/membros/{id}/mercados")
    public Pagina<MercadoMarcado> visitados(@PathVariable Long id,
                                            @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                            @RequestParam(defaultValue = "30") @Min(1) @Max(60) int tamanho) {
        return Pagina.de(mercados.doMembro(id, ColunaInteracao.VISITADO, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}/quero-conhecer")
    public Pagina<MercadoMarcado> queroConhecer(@PathVariable Long id,
                                                @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                                @RequestParam(defaultValue = "30") @Min(1) @Max(60) int tamanho) {
        return Pagina.de(mercados.doMembro(id, ColunaInteracao.QUERO_CONHECER, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}/curtidas/mercados")
    public Pagina<MercadoMarcado> mercadosCurtidos(@PathVariable Long id,
                                                   @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                                   @RequestParam(defaultValue = "30") @Min(1) @Max(60) int tamanho) {
        return Pagina.de(mercados.doMembro(id, ColunaInteracao.CURTIDO, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}/curtidas/resenhas")
    public Pagina<AvaliacaoResponse> resenhasCurtidas(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                                      @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                                      @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(avaliacoes.curtidasPor(id, UsuarioAtual.idOuNulo(jwt), tamanho + 1, pagina * tamanho),
                pagina, tamanho);
    }

    @GetMapping("/membros/{id}/curtidas/listas")
    public Pagina<ListaResumo> listasCurtidas(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                              @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                              @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(listas.curtidasPor(id, UsuarioAtual.idOuNulo(jwt), tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}/listas")
    public Pagina<ListaResumo> listas(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                      @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                      @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(listas.doUsuario(id, UsuarioAtual.idOuNulo(jwt), tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}/seguidores")
    public Pagina<MembroResumo> seguidores(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                           @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                           @RequestParam(defaultValue = "30") @Min(1) @Max(60) int tamanho) {
        return Pagina.de(consultas.seguidores(id, UsuarioAtual.idOuNulo(jwt), tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}/seguindo")
    public Pagina<MembroResumo> seguindo(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                         @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                         @RequestParam(defaultValue = "30") @Min(1) @Max(60) int tamanho) {
        return Pagina.de(consultas.seguindo(id, UsuarioAtual.idOuNulo(jwt), tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}/ano/{ano}")
    public SeuAno ano(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable int ano) {
        return service.seuAno(id, ano, UsuarioAtual.idOuNulo(jwt));
    }
}
