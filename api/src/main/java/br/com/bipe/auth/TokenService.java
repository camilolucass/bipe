package br.com.bipe.auth;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import br.com.bipe.auth.AuthDtos.TokenResponse;
import br.com.bipe.auth.AuthDtos.UsuarioResponse;
import br.com.bipe.config.BipeProperties;
import br.com.bipe.usuario.Usuario;

@Service
public class TokenService {

    private final JwtEncoder encoder;
    private final BipeProperties propriedades;

    public TokenService(JwtEncoder encoder, BipeProperties propriedades) {
        this.encoder = encoder;
        this.propriedades = propriedades;
    }

    public TokenResponse emitir(Usuario usuario) {
        Instant agora = Instant.now();
        Instant expiraEm = agora.plus(propriedades.jwt().validadeHoras(), ChronoUnit.HOURS);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("bipe-api")
                .subject(String.valueOf(usuario.getId()))
                .issuedAt(agora)
                .expiresAt(expiraEm)
                .claim("nome", usuario.getNomeExibicao())
                .claim("papel", List.of(usuario.getPapel().name()))
                .build();
        JwsHeader cabecalho = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(cabecalho, claims)).getTokenValue();
        return new TokenResponse(token, expiraEm,
                new UsuarioResponse(usuario.getId(), usuario.getNomeExibicao(), usuario.getPapel()));
    }
}
