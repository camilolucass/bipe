package br.com.bipe.auth;

import java.time.Instant;

import br.com.bipe.usuario.Papel;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegistroRequest(
            @NotBlank @Size(min = 2, max = 60) String nomeExibicao,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Size(min = 8, max = 72) String senha,
            @AssertTrue(message = "É preciso aceitar os Termos de Uso e a Política de Privacidade") boolean aceiteTermos) {
    }

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String senha) {
    }

    public record UsuarioResponse(Long id, String nomeExibicao, Papel papel) {
    }

    public record TokenResponse(String token, Instant expiraEm, UsuarioResponse usuario) {
    }
}
