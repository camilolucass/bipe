package br.com.bipe.social;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.auth.UsuarioAtual;
import br.com.bipe.common.AcessoNegadoException;
import br.com.bipe.common.NaoEncontradoException;
import br.com.bipe.common.RegraNegocioException;

@Service
public class SocialService {

    private final NamedParameterJdbcTemplate jdbc;

    public SocialService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public Curtida curtirAvaliacao(Long usuarioId, Long avaliacaoId, boolean curtir) {
        exigir("SELECT EXISTS (SELECT 1 FROM avaliacao WHERE id = :alvo AND NOT oculta)", avaliacaoId, "Avaliação não encontrada");
        MapSqlParameterSource parametros = parametros(usuarioId, avaliacaoId);
        if (curtir) {
            jdbc.update("""
                    INSERT INTO avaliacao_curtida (usuario_id, avaliacao_id) VALUES (:usuario, :alvo)
                    ON CONFLICT DO NOTHING
                    """, parametros);
        } else {
            jdbc.update("DELETE FROM avaliacao_curtida WHERE usuario_id = :usuario AND avaliacao_id = :alvo", parametros);
        }
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM avaliacao_curtida WHERE avaliacao_id = :alvo",
                parametros, Integer.class);
        return new Curtida(curtir, total == null ? 0 : total);
    }

    @Transactional
    public Curtida curtirLista(Long usuarioId, Long listaId, boolean curtir) {
        exigir("SELECT EXISTS (SELECT 1 FROM lista WHERE id = :alvo AND publica)", listaId, "Lista não encontrada");
        MapSqlParameterSource parametros = parametros(usuarioId, listaId);
        if (curtir) {
            jdbc.update("INSERT INTO lista_curtida (usuario_id, lista_id) VALUES (:usuario, :alvo) ON CONFLICT DO NOTHING",
                    parametros);
        } else {
            jdbc.update("DELETE FROM lista_curtida WHERE usuario_id = :usuario AND lista_id = :alvo", parametros);
        }
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM lista_curtida WHERE lista_id = :alvo", parametros, Integer.class);
        return new Curtida(curtir, total == null ? 0 : total);
    }

    @Transactional
    public Long comentarAvaliacao(Long usuarioId, Long avaliacaoId, String texto) {
        exigir("SELECT EXISTS (SELECT 1 FROM avaliacao WHERE id = :alvo AND NOT oculta)", avaliacaoId, "Avaliação não encontrada");
        return inserirComentario(usuarioId, "avaliacao_id", avaliacaoId, texto);
    }

    @Transactional
    public Long comentarLista(Long usuarioId, Long listaId, String texto) {
        exigir("SELECT EXISTS (SELECT 1 FROM lista WHERE id = :alvo AND publica)", listaId, "Lista não encontrada");
        return inserirComentario(usuarioId, "lista_id", listaId, texto);
    }

    @Transactional
    public void apagarComentario(UsuarioAtual usuario, Long comentarioId) {
        MapSqlParameterSource parametros = new MapSqlParameterSource()
                .addValue("id", comentarioId)
                .addValue("usuario", usuario.id());
        Boolean pode = jdbc.query("""
                SELECT (co.usuario_id = :usuario OR av.usuario_id = :usuario OR l.usuario_id = :usuario) AS pode
                FROM comentario co
                LEFT JOIN avaliacao av ON av.id = co.avaliacao_id
                LEFT JOIN lista l ON l.id = co.lista_id
                WHERE co.id = :id
                """, parametros, rs -> rs.next() ? Boolean.valueOf(rs.getBoolean("pode")) : null);
        if (pode == null) {
            throw new NaoEncontradoException("Comentário não encontrado");
        }
        if (!pode && !usuario.moderador()) {
            throw new AcessoNegadoException("Você não pode apagar este comentário");
        }
        jdbc.update("DELETE FROM comentario WHERE id = :id", parametros);
    }

    @Transactional
    public Seguindo seguir(Long seguidorId, Long seguidoId, boolean seguir) {
        if (seguidorId.equals(seguidoId)) {
            throw new RegraNegocioException("Você não pode seguir a si mesmo");
        }
        exigir("SELECT EXISTS (SELECT 1 FROM usuario WHERE id = :alvo)", seguidoId, "Membro não encontrado");
        MapSqlParameterSource parametros = parametros(seguidorId, seguidoId);
        if (seguir) {
            jdbc.update("INSERT INTO seguidor (seguidor_id, seguido_id) VALUES (:usuario, :alvo) ON CONFLICT DO NOTHING",
                    parametros);
        } else {
            jdbc.update("DELETE FROM seguidor WHERE seguidor_id = :usuario AND seguido_id = :alvo", parametros);
        }
        Integer seguidores = jdbc.queryForObject("SELECT COUNT(*) FROM seguidor WHERE seguido_id = :alvo",
                parametros, Integer.class);
        return new Seguindo(seguir, seguidores == null ? 0 : seguidores);
    }

    private Long inserirComentario(Long usuarioId, String coluna, Long alvoId, String texto) {
        String limpo = texto == null ? "" : texto.strip();
        if (limpo.isEmpty()) {
            throw new RegraNegocioException("O comentário está vazio");
        }
        return jdbc.queryForObject("INSERT INTO comentario (usuario_id, " + coluna + ", texto) VALUES (:usuario, :alvo, :texto) RETURNING id",
                parametros(usuarioId, alvoId).addValue("texto", limpo), Long.class);
    }

    private void exigir(String sql, Long alvoId, String mensagem) {
        Boolean existe = jdbc.queryForObject(sql, new MapSqlParameterSource("alvo", alvoId), Boolean.class);
        if (!Boolean.TRUE.equals(existe)) {
            throw new NaoEncontradoException(mensagem);
        }
    }

    private static MapSqlParameterSource parametros(Long usuarioId, Long alvoId) {
        return new MapSqlParameterSource().addValue("usuario", usuarioId).addValue("alvo", alvoId);
    }

    public record Curtida(boolean curtido, int total) {
    }

    public record Seguindo(boolean seguindo, int seguidores) {
    }
}
