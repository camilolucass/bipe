package br.com.bipe.moderacao;

import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.bipe.avaliacao.Avaliacao;
import br.com.bipe.avaliacao.AvaliacaoRepository;
import br.com.bipe.avaliacao.EstatisticaService;
import br.com.bipe.common.NaoEncontradoException;
import br.com.bipe.moderacao.ModeracaoDtos.AcaoModeracao;
import br.com.bipe.moderacao.ModeracaoDtos.DenunciaItem;

@Service
public class ModeracaoService {

    private final DenunciaRepository denuncias;
    private final AvaliacaoRepository avaliacoes;
    private final EstatisticaService estatisticas;
    private final NamedParameterJdbcTemplate jdbc;

    public ModeracaoService(DenunciaRepository denuncias, AvaliacaoRepository avaliacoes,
                            EstatisticaService estatisticas, NamedParameterJdbcTemplate jdbc) {
        this.denuncias = denuncias;
        this.avaliacoes = avaliacoes;
        this.estatisticas = estatisticas;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<DenunciaItem> listar(StatusDenuncia status, int limite, int deslocamento) {
        return jdbc.query("""
                SELECT d.id, d.motivo, d.detalhe, d.status, d.criado_em,
                       a.id AS avaliacao_id, a.oculta, a.resenha, a.nota_media,
                       m.id AS mercado_id, m.nome AS mercado_nome,
                       u.id AS autor_id, u.nome_exibicao AS autor_nome
                FROM denuncia d
                JOIN avaliacao a ON a.id = d.avaliacao_id
                JOIN mercado m ON m.id = a.mercado_id
                JOIN usuario u ON u.id = a.usuario_id
                WHERE d.status = :status
                ORDER BY d.criado_em
                LIMIT :limite OFFSET :deslocamento
                """, new MapSqlParameterSource()
                .addValue("status", status.name())
                .addValue("limite", limite)
                .addValue("deslocamento", deslocamento), (rs, linha) -> new DenunciaItem(
                rs.getLong("id"),
                MotivoDenuncia.valueOf(rs.getString("motivo")),
                rs.getString("detalhe"),
                StatusDenuncia.valueOf(rs.getString("status")),
                rs.getTimestamp("criado_em").toInstant(),
                rs.getLong("avaliacao_id"),
                rs.getBoolean("oculta"),
                rs.getString("resenha"),
                rs.getBigDecimal("nota_media"),
                rs.getLong("mercado_id"),
                rs.getString("mercado_nome"),
                rs.getLong("autor_id"),
                rs.getString("autor_nome")));
    }

    @Transactional
    public void decidir(Long denunciaId, AcaoModeracao acao, Long moderadorId) {
        Denuncia denuncia = denuncias.findById(denunciaId)
                .orElseThrow(() -> new NaoEncontradoException("Denúncia não encontrada"));
        Avaliacao avaliacao = avaliacoes.findById(denuncia.getAvaliacaoId())
                .orElseThrow(() -> new NaoEncontradoException("Avaliação não encontrada"));
        switch (acao) {
            case OCULTAR -> {
                avaliacao.ocultar();
                fecharPendentes(avaliacao.getId(), StatusDenuncia.PROCEDENTE, moderadorId);
                denuncia.decidir(StatusDenuncia.PROCEDENTE, moderadorId);
            }
            case REJEITAR -> denuncia.decidir(StatusDenuncia.IMPROCEDENTE, moderadorId);
            case RESTAURAR -> {
                avaliacao.restaurar();
                denuncia.decidir(StatusDenuncia.IMPROCEDENTE, moderadorId);
            }
        }
        avaliacoes.saveAndFlush(avaliacao);
        denuncias.saveAndFlush(denuncia);
        estatisticas.recalcular(avaliacao.getMercadoId());
    }

    private void fecharPendentes(Long avaliacaoId, StatusDenuncia decisao, Long moderadorId) {
        denuncias.findByAvaliacaoIdAndStatus(avaliacaoId, StatusDenuncia.PENDENTE)
                .forEach(pendente -> pendente.decidir(decisao, moderadorId));
    }
}
