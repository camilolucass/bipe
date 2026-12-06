import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Avaliacao, MercadoResumo } from '@/api/types';
import { Estrelas } from '@/components/Estrelas';
import { Icone } from '@/components/Icone';
import { Avatar } from '@/components/social';
import { formatarData, formatarDistancia, formatarNota, local } from '@/format';
import { cores, entrelinha, espaco, fonte, raio, tamanho, texto } from '@/theme';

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
      style={({ pressed }) => [estilos.mercado, pressed && estilos.pressionado]}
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
  completa?: boolean;
  aoPressionar?: () => void;
}

export function AvaliacaoCartao({ avaliacao, mostrarMercado, completa, aoPressionar }: AvaliacaoCartaoProps) {
  const abrir = aoPressionar ?? (() => router.push(`/avaliacao/${avaliacao.id}`));
  return (
    <Pressable
      accessibilityRole="button"
      disabled={completa}
      onPress={abrir}
      style={({ pressed }) => [estilos.avaliacao, pressed && !completa ? estilos.pressionado : null]}
    >
      <View style={estilos.avaliacaoTopo}>
        <Avatar autor={avaliacao.autor} />
        <View style={estilos.avaliacaoCabecalho}>
          <Text style={estilos.avaliacaoTitulo} numberOfLines={1}>
            {mostrarMercado ? avaliacao.mercadoNome : avaliacao.autor.nomeExibicao}
          </Text>
          <View style={estilos.avaliacaoLinha}>
            <Estrelas nota={avaliacao.notaMedia} tamanho={13} />
            {avaliacao.autorCurtiu ? <Icone nome="heart" cor={cores.curtido} tamanho={13} /> : null}
            {avaliacao.revisita ? <Icone nome="repeat" cor={cores.suave} tamanho={13} /> : null}
            <Text style={estilos.avaliacaoData}>
              {mostrarMercado ? `${avaliacao.autor.nomeExibicao} · ` : ''}
              {formatarData(avaliacao.dataVisita)}
              {avaliacao.editada ? ' · editada' : ''}
            </Text>
          </View>
        </View>
      </View>
      <View style={estilos.topicos}>
        <Topico rotulo="Atendimento" nota={avaliacao.notaAtendimento} />
        <Topico rotulo="Limpeza" nota={avaliacao.notaLimpeza} />
        <Topico rotulo="Qualidade" nota={avaliacao.notaQualidade} />
      </View>
      {avaliacao.resenha ? (
        <Text style={estilos.resenha} numberOfLines={completa ? undefined : 6}>
          {avaliacao.resenha}
        </Text>
      ) : null}
      {avaliacao.tags.length > 0 ? (
        <View style={estilos.tags}>
          {avaliacao.tags.map((tag) => (
            <Text key={tag} style={estilos.tag}>
              #{tag}
            </Text>
          ))}
        </View>
      ) : null}
      {!completa ? (
        <View style={estilos.contadores}>
          <Icone nome={avaliacao.euCurti ? 'heart' : 'heart-outline'} cor={avaliacao.euCurti ? cores.curtido : cores.suave} tamanho={14} />
          <Text style={estilos.contador}>{avaliacao.qtdCurtidas}</Text>
          <Icone nome="chatbubble-outline" cor={cores.suave} tamanho={14} />
          <Text style={estilos.contador}>{avaliacao.qtdComentarios}</Text>
        </View>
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
  pressionado: {
    opacity: 0.85,
  },
  selo: {
    width: tamanho.selo,
    height: tamanho.selo,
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
    fontFamily: fonte.titulo,
    color: cores.cartao,
    fontSize: texto.subtitulo,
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
    fontFamily: fonte.negrito,
    fontSize: texto.corpo + 1,
    color: cores.tinta,
  },
  mercadoLocal: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.xs / 2,
  },
  mercadoRodape: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: espaco.sm,
  },
  mercadoQtd: {
    fontFamily: fonte.corpo,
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
  avaliacaoCabecalho: {
    flex: 1,
    marginLeft: espaco.md,
  },
  avaliacaoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: espaco.xs,
    marginTop: espaco.xs / 2,
  },
  avaliacaoTitulo: {
    fontFamily: fonte.negrito,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  avaliacaoData: {
    fontFamily: fonte.mono,
    fontSize: texto.pequeno,
    color: cores.suave,
  },
  topicos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: espaco.sm,
  },
  topico: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginRight: espaco.md,
  },
  topicoNota: {
    fontFamily: fonte.negrito,
    color: cores.tinta,
  },
  resenha: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.tinta,
    lineHeight: entrelinha.corpo,
    marginTop: espaco.sm,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaco.sm,
    marginTop: espaco.sm,
  },
  tag: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.quero,
  },
  contadores: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    marginTop: espaco.md,
  },
  contador: {
    fontFamily: fonte.mono,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginRight: espaco.sm,
  },
});
