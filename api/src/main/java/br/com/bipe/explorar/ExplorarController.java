package br.com.bipe.explorar;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.avaliacao.AvaliacaoConsultas;
import br.com.bipe.avaliacao.AvaliacaoDtos.AvaliacaoResponse;
import br.com.bipe.lista.ListaConsultas;
import br.com.bipe.lista.ListaDtos.ListaResumo;
import br.com.bipe.mercado.MercadoConsultas;
import br.com.bipe.mercado.MercadoDtos.FiltroMercados;
import br.com.bipe.mercado.MercadoDtos.MercadoResumo;
import br.com.bipe.mercado.MercadoDtos.OrdemNavegacao;
import br.com.bipe.perfil.PerfilConsultas;
import br.com.bipe.perfil.PerfilDtos.MembroResumo;

@RestController
public class ExplorarController {

    private final MercadoConsultas mercados;
    private final AvaliacaoConsultas avaliacoes;
    private final ListaConsultas listas;
    private final PerfilConsultas membros;

    public ExplorarController(MercadoConsultas mercados, AvaliacaoConsultas avaliacoes, ListaConsultas listas,
                              PerfilConsultas membros) {
        this.mercados = mercados;
        this.avaliacoes = avaliacoes;
        this.listas = listas;
        this.membros = membros;
    }

    @GetMapping("/explorar")
    @Transactional(readOnly = true)
    public Explorar explorar(@AuthenticationPrincipal Jwt jwt,
                             @RequestParam(required = false) String uf,
                             @RequestParam(required = false) String cidade) {
        Long viewer = UsuarioAtual.idOuNulo(jwt);
        List<AvaliacaoResponse> resenhas = avaliacoes.populares(7, uf, cidade, viewer, 6);
        if (resenhas.isEmpty()) {
            resenhas = avaliacoes.populares(365, uf, cidade, viewer, 6);
        }
        return new Explorar(
                mercados.buscar(FiltroMercados.regiao(uf, cidade, OrdemNavegacao.SEMANA), viewer, 12, 0),
                resenhas,
                listas.populares(30, viewer, 6),
                viewer == null ? List.of() : avaliacoes.deQuemSigo(viewer, 10, 0),
                mercados.buscar(FiltroMercados.regiao(uf, cidade, OrdemNavegacao.RANKING), viewer, 12, 0),
                membros.emDestaque(viewer, 6));
    }

    public record Explorar(
            List<MercadoResumo> popularesDaSemana,
            List<AvaliacaoResponse> resenhasPopulares,
            List<ListaResumo> listasPopulares,
            List<AvaliacaoResponse> novidadesDosAmigos,
            List<MercadoResumo> melhoresAvaliados,
            List<MembroResumo> membrosEmDestaque) {
    }
}
