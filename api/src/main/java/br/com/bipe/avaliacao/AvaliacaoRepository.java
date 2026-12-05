package br.com.bipe.avaliacao;

import java.time.Instant;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    long countByUsuarioIdAndCriadoEmAfter(Long usuarioId, Instant desde);

    boolean existsByUsuarioIdAndMercadoId(Long usuarioId, Long mercadoId);
}
