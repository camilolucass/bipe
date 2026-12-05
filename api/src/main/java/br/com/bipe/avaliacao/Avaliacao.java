package br.com.bipe.avaliacao;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "avaliacao")
public class Avaliacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false, updatable = false)
    private Long usuarioId;

    @Column(name = "mercado_id", nullable = false, updatable = false)
    private Long mercadoId;

    @Column(name = "nota_atendimento", nullable = false, precision = 2, scale = 1)
    private BigDecimal notaAtendimento;

    @Column(name = "nota_limpeza", nullable = false, precision = 2, scale = 1)
    private BigDecimal notaLimpeza;

    @Column(name = "nota_qualidade", nullable = false, precision = 2, scale = 1)
    private BigDecimal notaQualidade;

    @Column(name = "nota_media", nullable = false, precision = 2, scale = 1)
    private BigDecimal notaMedia;

    @Column(length = 1000)
    private String resenha;

    @Column(name = "data_visita", nullable = false)
    private LocalDate dataVisita;

    @Column(nullable = false)
    private boolean oculta;

    @Column(nullable = false)
    private boolean revisita;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected Avaliacao() {
    }

    public Avaliacao(Long usuarioId, Long mercadoId) {
        this.usuarioId = usuarioId;
        this.mercadoId = mercadoId;
        this.criadoEm = Instant.now();
        this.atualizadoEm = this.criadoEm;
    }

    public void preencher(BigDecimal atendimento, BigDecimal limpeza, BigDecimal qualidade,
                          String resenha, LocalDate dataVisita) {
        this.notaAtendimento = atendimento;
        this.notaLimpeza = limpeza;
        this.notaQualidade = qualidade;
        this.notaMedia = NotaCalculadora.media(atendimento, limpeza, qualidade);
        this.resenha = resenha;
        this.dataVisita = dataVisita;
        this.atualizadoEm = Instant.now();
    }

    public void marcarRevisita(boolean revisita) {
        this.revisita = revisita;
    }

    public void ocultar() {
        this.oculta = true;
    }

    public void restaurar() {
        this.oculta = false;
    }

    public Long getId() {
        return id;
    }

    public Long getUsuarioId() {
        return usuarioId;
    }

    public Long getMercadoId() {
        return mercadoId;
    }

    public BigDecimal getNotaAtendimento() {
        return notaAtendimento;
    }

    public BigDecimal getNotaLimpeza() {
        return notaLimpeza;
    }

    public BigDecimal getNotaQualidade() {
        return notaQualidade;
    }

    public BigDecimal getNotaMedia() {
        return notaMedia;
    }

    public String getResenha() {
        return resenha;
    }

    public LocalDate getDataVisita() {
        return dataVisita;
    }

    public boolean isOculta() {
        return oculta;
    }

    public boolean isRevisita() {
        return revisita;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }
}
