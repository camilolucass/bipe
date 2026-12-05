package br.com.bipe.avaliacao;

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
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoDetalhe;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoRequest;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.avaliacao.AvaliacaoDtos.DenunciaCriada;
import br.com.bipe.avaliacao.AvaliacaoDtos.DenunciaRequest;
import br.com.bipe.common.Pagina;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
public class AvaliacaoController {

    private final AvaliacaoService service;
    private final AvaliacaoConsultas consultas;

    public AvaliacaoController(AvaliacaoService service, AvaliacaoConsultas consultas) {
        this.service = service;
        this.consultas = consultas;
    }

    @PostMapping("/mercados/{mercadoId}/avaliacoes")
    @ResponseStatus(HttpStatus.CREATED)
    public AvaliacaoResponse criar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long mercadoId,
                                   @Valid @RequestBody AvaliacaoRequest requisicao) {
        return service.criar(UsuarioAtual.de(jwt), mercadoId, requisicao);
    }

    @GetMapping("/avaliacoes/{id}")
    public AvaliacaoDetalhe detalhe(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.detalhe(UsuarioAtual.opcional(jwt), id);
    }

    @PutMapping("/avaliacoes/{id}")
    public AvaliacaoResponse atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                       @Valid @RequestBody AvaliacaoRequest requisicao) {
        return service.atualizar(UsuarioAtual.de(jwt), id, requisicao);
    }

    @DeleteMapping("/avaliacoes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.excluir(UsuarioAtual.de(jwt), id);
    }

    @PostMapping("/avaliacoes/{id}/denuncias")
    @ResponseStatus(HttpStatus.CREATED)
    public DenunciaCriada denunciar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                    @Valid @RequestBody DenunciaRequest requisicao) {
        return service.denunciar(UsuarioAtual.de(jwt), id, requisicao);
    }

    @GetMapping("/eu/diario")
    public Pagina<AvaliacaoResponse> diario(@AuthenticationPrincipal Jwt jwt,
                                            @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        Long usuarioId = UsuarioAtual.de(jwt).id();
        return Pagina.de(consultas.porUsuario(usuarioId, false, usuarioId, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }
}
