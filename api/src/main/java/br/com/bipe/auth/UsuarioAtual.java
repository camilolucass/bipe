package br.com.bipe.auth;

import org.springframework.security.oauth2.jwt.Jwt;

public record UsuarioAtual(Long id, boolean moderador) {

    public static UsuarioAtual de(Jwt jwt) {
        Object papel = jwt.getClaim("papel");
        boolean moderador = papel instanceof Iterable<?> papeis
                && iterableContem(papeis, "MODERADOR");
        return new UsuarioAtual(Long.valueOf(jwt.getSubject()), moderador);
    }

    public static UsuarioAtual opcional(Jwt jwt) {
        return jwt == null ? null : de(jwt);
    }

    public static Long idOuNulo(Jwt jwt) {
        return jwt == null ? null : Long.valueOf(jwt.getSubject());
    }

    private static boolean iterableContem(Iterable<?> itens, String valor) {
        for (Object item : itens) {
            if (valor.equals(String.valueOf(item))) {
                return true;
            }
        }
        return false;
    }
}
