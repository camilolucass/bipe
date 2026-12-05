package br.com.bipe.moderacao;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.common.Pagina;
import br.com.bipe.moderacao.ModeracaoDtos.DecisaoRequest;
import br.com.bipe.moderacao.ModeracaoDtos.DenunciaItem;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
@RequestMapping("/moderacao/denuncias")
public class ModeracaoController {

    private final ModeracaoService service;

    public ModeracaoController(ModeracaoService service) {
        this.service = service;
    }

    @GetMapping
    public Pagina<DenunciaItem> listar(@RequestParam(defaultValue = "PENDENTE") StatusDenuncia status,
                                       @RequestParam(defaultValue = "0") @Min(0) int pagina,
                                       @RequestParam(defaultValue = "20") @Min(1) @Max(50) int tamanho) {
        return Pagina.de(service.listar(status, tamanho + 1, pagina * tamanho), pagina, tamanho);
    }

    @PatchMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void decidir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                        @Valid @RequestBody DecisaoRequest requisicao) {
        service.decidir(id, requisicao.acao(), UsuarioAtual.de(jwt).id());
    }
}
