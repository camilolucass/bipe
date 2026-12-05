package br.com.bipe.atividade;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.atividade.AtividadeDtos.Escopo;
import br.com.bipe.atividade.AtividadeDtos.Evento;
import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.common.Pagina;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
public class AtividadeController {

    private final AtividadeConsultas consultas;

    public AtividadeController(AtividadeConsultas consultas) {
        this.consultas = consultas;
    }

    @GetMapping("/atividade")
    public Pagina<Evento> minha(@AuthenticationPrincipal Jwt jwt,
                                @RequestParam(defaultValue = "AMIGOS") Escopo escopo,
                                @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                @RequestParam(defaultValue = "30") @Min(1) @Max(60) int tamanho) {
        Long usuario = UsuarioAtual.de(jwt).id();
        return Pagina.de(consultas.listar(escopo, usuario, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @GetMapping("/membros/{id}/atividade")
    public Pagina<Evento> doMembro(@PathVariable Long id,
                                   @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                   @RequestParam(defaultValue = "30") @Min(1) @Max(60) int tamanho) {
        return Pagina.de(consultas.listar(Escopo.EU, id, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }
}
