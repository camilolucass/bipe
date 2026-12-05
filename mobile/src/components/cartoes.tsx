import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Avaliacao, MercadoResumo } from '@/api/types';
import { Estrelas } from '@/components/Estrelas';
import { formatarData, formatarDistancia, formatarNota, local } from '@/format';
import { cores, espaco, raio, texto } from '@/theme';

export function NotaSelo({ nota, poucas }: { nota: number | null; poucas?: boolean }) {
  const semNota = nota === null || poucas;
  return (
    <View style={[estilos.selo, semNota && estilos.seloVazio]}>
      <Text style={[estilos.seloNumero, semNota && estilos.seloNumeroVazio]}>{formatarNota(nota)}</Text>
    </View>
  );
}

export function MercadoCartao({ mercado, aoPressionar }: { mercado: MercadoResumo; aoPressionar: () => void }) {
  const distancia = formatarDistancia(mercado.distanciaMetros);
  const avaliacoes =
    mercado.qtdAvaliacoes === 0
      ? 'Ainda sem avaliações'
      : `${mercado.qtdAvaliacoes} ${mercado.qtdAvaliacoes === 1 ? 'avaliação' : 'avaliações'}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${mercado.nome}, nota ${formatarNota(mercado.notaGeral)}, ${avaliacoes}`}
      onPress={aoPressionar}
      style={({ pressed }) => [estilos.mercado, pressed && { opacity: 0.85 }]}
    >
      <View style={estilos.mercadoTexto}>
        <Text style={estilos.mercadoNome} numberOfLines={1}>
          {mercado.nome}
        </Text>
        <Text style={estilos.mercadoLocal} numberOfLines={1}>
          {[distancia, local(mercado.cidade, mercado.uf, mercado.bairro)].filter(Boolean).join(' · ')}
        </Text>
        <View style={estilos.mercadoRodape}>
          <Estrelas nota={mercado.poucasAvaliacoes ? null : mercado.notaGeral} tamanho={14} />
          <Text style={estilos.mercadoQtd}>{avaliacoes}</Text>
        </View>
      </View>
      <NotaSelo nota={mercado.notaGeral} poucas={mercado.poucasAvaliacoes} />
    </Pressable>
  );
}

interface AvaliacaoCartaoProps {
  avaliacao: Avaliacao;
  mostrarMercado?: boolean;
  aoPressionar?: () => void;
  aoDenunciar?: () => void;
}

export function AvaliacaoCartao({ avaliacao, mostrarMercado, aoPressionar, aoDenunciar }: AvaliacaoCartaoProps) {
  return (
    <Pressable
      disabled={!aoPressionar}
      onPress={aoPressionar}
      style={({ pressed }) => [estilos.avaliacao, pressed && aoPressionar ? { opacity: 0.85 } : null]}
    >
      <View style={estilos.avaliacaoTopo}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.avaliacaoTitulo} numberOfLines={1}>
            {mostrarMercado ? avaliacao.mercadoNome : avaliacao.autor.nomeExibicao}
          </Text>
          <Text style={estilos.avaliacaoData}>
            {formatarData(avaliacao.dataVisita)}
            {avaliacao.editada ? ' · editada' : ''}
          </Text>
        </View>
        <Estrelas nota={avaliacao.notaMedia} tamanho={15} />
      </View>
      <View style={estilos.topicos}>
        <Topico rotulo="Atendimento" nota={avaliacao.notaAtendimento} />
        <Topico rotulo="Limpeza" nota={avaliacao.notaLimpeza} />
        <Topico rotulo="Qualidade" nota={avaliacao.notaQualidade} />
      </View>
      {avaliacao.resenha ? <Text style={estilos.resenha}>{avaliacao.resenha}</Text> : null}
      {aoDenunciar ? (
        <Pressable accessibilityRole="button" onPress={aoDenunciar} hitSlop={8} style={estilos.denunciar}>
          <Text style={estilos.denunciarTexto}>Denunciar</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

function Topico({ rotulo, nota }: { rotulo: string; nota: number }) {
  return (
    <Text style={estilos.topico}>
      {rotulo} <Text style={estilos.topicoNota}>{formatarNota(nota)}</Text>
    </Text>
  );
}

const estilos = StyleSheet.create({
  selo: {
    width: 52,
    height: 52,
    borderRadius: raio.md,
    backgroundColor: cores.laser,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: espaco.md,
  },
  seloVazio: {
    backgroundColor: cores.fundo,
    borderWidth: 1,
    borderColor: cores.linha,
  },
  seloNumero: {
    color: cores.cartao,
    fontSize: 19,
    fontWeight: '800',
  },
  seloNumeroVazio: {
    color: cores.suave,
  },
  mercado: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.cartao,
    borderRadius: raio.lg,
    borderWidth: 1,
    borderColor: cores.linha,
    padding: espaco.lg,
    marginBottom: espaco.md,
  },
  mercadoTexto: {
    flex: 1,
  },
  mercadoNome: {
    fontSize: texto.corpo + 1,
    fontWeight: '700',
    color: cores.tinta,
  },
  mercadoLocal: {
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: 2,
  },
  mercadoRodape: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: espaco.sm,
  },
  mercadoQtd: {
    fontSize: texto.pequeno,
    color: cores.suave,
    marginLeft: espaco.sm,
  },
  avaliacao: {
    backgroundColor: cores.cartao,
    borderRadius: raio.lg,
    borderWidth: 1,
    borderColor: cores.linha,
    padding: espaco.lg,
    marginBottom: espaco.md,
  },
  avaliacaoTopo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avaliacaoTitulo: {
    fontSize: texto.corpo,
    fontWeight: '700',
    color: cores.tinta,
  },
  avaliacaoData: {
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: 2,
  },
  topicos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: espaco.sm,
  },
  topico: {
    fontSize: texto.pequeno,
    color: cores.suave,
    marginRight: espaco.md,
  },
  topicoNota: {
    color: cores.tinta,
    fontWeight: '700',
  },
  resenha: {
    fontSize: texto.corpo,
    color: cores.tinta,
    lineHeight: 21,
    marginTop: espaco.sm,
  },
  denunciar: {
    alignSelf: 'flex-end',
    marginTop: espaco.sm,
  },
  denunciarTexto: {
    fontSize: texto.pequeno,
    color: cores.suave,
    textDecorationLine: 'underline',
  },
});
