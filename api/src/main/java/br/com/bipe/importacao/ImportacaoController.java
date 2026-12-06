package br.com.bipe.importacao;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClientException;

import br.com.bipe.importacao.ImportacaoService.ResumoImportacao;

@RestController
@RequestMapping("/admin/importacoes")
public class ImportacaoController {

    private final ImportacaoService service;

    public ImportacaoController(ImportacaoService service) {
        this.service = service;
    }

    @PostMapping("/osm")
    public ResumoImportacao importarOsm(@RequestParam String uf, @RequestParam(required = false) List<String> cidades) {
        return cidades == null || cidades.isEmpty() ? service.importarUf(uf) : service.importarCidades(uf, cidades);
    }

    @PostMapping("/piloto")
    public ResumoImportacao importarPiloto() {
        return service.importarPiloto();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail ufInvalida(IllegalArgumentException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    @ExceptionHandler(RestClientException.class)
    public ProblemDetail overpassIndisponivel(RestClientException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_GATEWAY,
                "Não foi possível consultar o OpenStreetMap agora: " + e.getMessage());
    }
}
