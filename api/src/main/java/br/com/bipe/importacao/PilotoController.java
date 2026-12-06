package br.com.bipe.importacao;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.config.BipeProperties.Piloto;

@RestController
public class PilotoController {

    private final ImportacaoService service;

    public PilotoController(ImportacaoService service) {
        this.service = service;
    }

    @GetMapping("/piloto")
    public Piloto piloto() {
        return service.piloto();
    }
}
