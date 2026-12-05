package br.com.bipe.moderacao;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "denuncia")
public class Denuncia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "avaliacao_id", nullable = false, updatable = false)
    private Long avaliacaoId;

    @Column(name = "usuario_id", nullable = false, updatable = false)
    private Long usuarioId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MotivoDenuncia motivo;

    private String detalhe;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusDenuncia status = StatusDenuncia.PENDENTE;

    @Column(name = "decidido_por")
    private Long decididoPor;

    @Column(name = "decidido_em")
    private Instant decididoEm;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    protected Denuncia() {
    }

    public Denuncia(Long avaliacaoId, Long usuarioId, MotivoDenuncia motivo, String detalhe) {
        this.avaliacaoId = avaliacaoId;
        this.usuarioId = usuarioId;
        this.motivo = motivo;
        this.detalhe = detalhe;
        this.criadoEm = Instant.now();
    }

    public void decidir(StatusDenuncia decisao, Long moderadorId) {
        this.status = decisao;
        this.decididoPor = moderadorId;
        this.decididoEm = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getAvaliacaoId() {
        return avaliacaoId;
    }

    public StatusDenuncia getStatus() {
        return status;
    }
}
