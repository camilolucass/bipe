package br.com.bipe.auth;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.auth.AuthDtos.LoginRequest;
import br.com.bipe.auth.AuthDtos.RegistroRequest;
import br.com.bipe.auth.AuthDtos.TokenResponse;
import br.com.bipe.common.RegraNegocioException;
import br.com.bipe.usuario.Usuario;
import br.com.bipe.usuario.UsuarioRepository;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder passwordEncoder, TokenService tokenService) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    @Transactional
    public TokenResponse registrar(RegistroRequest requisicao) {
        String email = requisicao.email().trim().toLowerCase();
        if (usuarios.existsByEmailIgnoreCase(email)) {
            throw new RegraNegocioException("Já existe uma conta com este e-mail");
        }
        Usuario usuario = usuarios.save(new Usuario(
                requisicao.nomeExibicao().trim(), email, passwordEncoder.encode(requisicao.senha())));
        return tokenService.emitir(usuario);
    }

    @Transactional(readOnly = true)
    public TokenResponse entrar(LoginRequest requisicao) {
        Usuario usuario = usuarios.findByEmailIgnoreCase(requisicao.email().trim())
                .filter(u -> passwordEncoder.matches(requisicao.senha(), u.getSenhaHash()))
                .orElseThrow(() -> new BadCredentialsException("E-mail ou senha inválidos"));
        return tokenService.emitir(usuario);
    }
}
