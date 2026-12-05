package br.com.bipe.moderacao;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DenunciaRepository extends JpaRepository<Denuncia, Long> {

    boolean existsByAvaliacaoIdAndUsuarioId(Long avaliacaoId, Long usuarioId);

    List<Denuncia> findByAvaliacaoIdAndStatus(Long avaliacaoId, StatusDenuncia status);
}
