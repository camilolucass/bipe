package br.com.bipe.social;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.avaliacao.AvaliacaoDtos.ComentarioRequest;
import br.com.bipe.social.InteracaoService.Interacao;
import br.com.bipe.social.SocialService.Curtida;
import br.com.bipe.social.SocialService.Seguindo;
import jakarta.validation.Valid;

@RestController
public class SocialController {

    private final InteracaoService interacoes;
    private final SocialService social;

    public SocialController(InteracaoService interacoes, SocialService social) {
        this.interacoes = interacoes;
        this.social = social;
    }

    @PutMapping("/mercados/{id}/interacao")
    public Interacao interagir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                               @RequestBody InteracaoRequest requisicao) {
        return interacoes.atualizar(UsuarioAtual.de(jwt).id(), id,
                requisicao.visitado(), requisicao.curtido(), requisicao.queroConhecer());
    }

    @PostMapping("/avaliacoes/{id}/curtida")
    public Curtida curtirAvaliacao(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return social.curtirAvaliacao(UsuarioAtual.de(jwt).id(), id, true);
    }

    @DeleteMapping("/avaliacoes/{id}/curtida")
    public Curtida descurtirAvaliacao(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return social.curtirAvaliacao(UsuarioAtual.de(jwt).id(), id, false);
    }

    @PostMapping("/avaliacoes/{id}/comentarios")
    @ResponseStatus(HttpStatus.CREATED)
    public ComentarioCriado comentarAvaliacao(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                              @Valid @RequestBody ComentarioRequest requisicao) {
        return new ComentarioCriado(social.comentarAvaliacao(UsuarioAtual.de(jwt).id(), id, requisicao.texto()));
    }

    @PostMapping("/listas/{id}/curtida")
    public Curtida curtirLista(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return social.curtirLista(UsuarioAtual.de(jwt).id(), id, true);
    }

    @DeleteMapping("/listas/{id}/curtida")
    public Curtida descurtirLista(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return social.curtirLista(UsuarioAtual.de(jwt).id(), id, false);
    }

    @PostMapping("/listas/{id}/comentarios")
    @ResponseStatus(HttpStatus.CREATED)
    public ComentarioCriado comentarLista(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                          @Valid @RequestBody ComentarioRequest requisicao) {
        return new ComentarioCriado(social.comentarLista(UsuarioAtual.de(jwt).id(), id, requisicao.texto()));
    }

    @DeleteMapping("/comentarios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void apagarComentario(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        social.apagarComentario(UsuarioAtual.de(jwt), id);
    }

    @PostMapping("/membros/{id}/seguir")
    public Seguindo seguir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return social.seguir(UsuarioAtual.de(jwt).id(), id, true);
    }

    @DeleteMapping("/membros/{id}/seguir")
    public Seguindo deixarDeSeguir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return social.seguir(UsuarioAtual.de(jwt).id(), id, false);
    }

    public record InteracaoRequest(Boolean visitado, Boolean curtido, Boolean queroConhecer) {
    }

    public record ComentarioCriado(Long id) {
    }
}
