import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api/client';
import type { MercadoDetalhe, MotivoDenuncia } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { AvaliacaoCartao } from '@/components/cartoes';
import { Estrelas } from '@/components/Estrelas';
import { Aviso, Botao, Carregando, Cartao } from '@/components/ui';
import { formatarNota, local } from '@/format';
import { cores, espaco, raio, texto } from '@/theme';

const MOTIVOS: { motivo: MotivoDenuncia; rotulo: string }[] = [
  { motivo: 'OFENSA', rotulo: 'Ofensa' },
  { motivo: 'INFORMACAO_FALSA', rotulo: 'Informação falsa' },
  { motivo: 'DADOS_PESSOAIS', rotulo: 'Expõe dados pessoais' },
  { motivo: 'SPAM', rotulo: 'Spam' },
];

export default function Mercado() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const mercadoId = Number(id);
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();
  const [mercado, setMercado] = useState<MercadoDetalhe | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setMercado(await api.mercado(mercadoId));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível abrir este mercado.');
    }
  }, [mercadoId]);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  async function atualizar() {
    setAtualizando(true);
    await carregar();
    setAtualizando(false);
  }

  function denunciar(avaliacaoId: number) {
    Alert.alert('Denunciar avaliação', 'Qual o problema com esta resenha?', [
      ...MOTIVOS.map(({ motivo, rotulo }) => ({
        text: rotulo,
        onPress: async () => {
          try {
            await api.denunciar(avaliacaoId, motivo);
            Alert.alert('Denúncia enviada', 'Obrigado. A moderação vai analisar.');
          } catch (e) {
            Alert.alert('Não foi possível denunciar', e instanceof ApiError ? e.message : 'Tente de novo mais tarde.');
          }
        },
      })),
      { text: 'Cancelar', style: 'cancel' as const },
    ]);
  }

  if (!mercado) {
    return erro ? (
      <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: atualizar }} />
    ) : (
      <Carregando />
    );
  }

  const { estatisticas } = mercado;
  const aberto = mercado.status === 'ATIVO';
  const maiorFaixa = Math.max(1, ...Object.values(mercado.distribuicaoEstrelas));

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: mercado.nome }} />
      <ScrollView
        contentContainerStyle={[estilos.conteudo, { paddingBottom: 96 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
      >
        <Text style={estilos.nome}>{mercado.nome}</Text>
        <Text style={estilos.endereco}>
          {[mercado.endereco, local(mercado.cidade, mercado.uf, mercado.bairro)].filter(Boolean).join(' · ')}
        </Text>
        {!aberto ? <Text style={estilos.fechado}>Este mercado está fechado.</Text> : null}

        <Cartao estilo={estilos.resumo}>
          <View style={estilos.notaGeral}>
            <Text style={estilos.notaNumero}>
              {estatisticas.poucasAvaliacoes ? '–' : formatarNota(estatisticas.notaGeral)}
            </Text>
            <Estrelas nota={estatisticas.poucasAvaliacoes ? null : estatisticas.notaGeral} tamanho={18} />
            <Text style={estilos.notaQtd}>
              {estatisticas.qtdAvaliacoes === 0
                ? 'Seja o primeiro a avaliar'
                : estatisticas.poucasAvaliacoes
                  ? `Poucas avaliações (${estatisticas.qtdAvaliacoes})`
                  : `${estatisticas.qtdAvaliacoes} avaliações`}
            </Text>
          </View>
          <View style={estilos.topicos}>
            <BarraTopico rotulo="Atendimento" nota={estatisticas.notaAtendimento} />
            <BarraTopico rotulo="Limpeza" nota={estatisticas.notaLimpeza} />
            <BarraTopico rotulo="Qualidade" nota={estatisticas.notaQualidade} />
          </View>
        </Cartao>

        {estatisticas.qtdAvaliacoes > 0 ? (
          <Cartao estilo={{ marginTop: espaco.md }}>
            <Text style={estilos.secao}>Distribuição das notas</Text>
            <View style={estilos.distribuicao}>
              {Object.entries(mercado.distribuicaoEstrelas).map(([faixa, qtd]) => (
                <View key={faixa} style={estilos.colunaFaixa}>
                  <View style={estilos.trilhoFaixa}>
                    <View style={[estilos.barraFaixa, { height: `${(qtd / maiorFaixa) * 100}%` }]} />
                  </View>
                  <Text style={estilos.rotuloFaixa}>{Number(faixa) % 1 === 0 ? Number(faixa) : ''}</Text>
                </View>
              ))}
            </View>
          </Cartao>
        ) : null}

        <Text style={[estilos.secao, { marginTop: espaco.xl, marginBottom: espaco.md }]}>Avaliações recentes</Text>
        {mercado.avaliacoesRecentes.length === 0 ? (
          <Text style={estilos.vazio}>Ninguém bipou este mercado ainda.</Text>
        ) : (
          mercado.avaliacoesRecentes.map((avaliacao) => (
            <AvaliacaoCartao
              key={avaliacao.id}
              avaliacao={avaliacao}
              aoDenunciar={avaliacao.autor.id === usuario?.id ? undefined : () => denunciar(avaliacao.id)}
            />
          ))
        )}

        <Text style={estilos.atribuicao}>Dados do mercado © OpenStreetMap contributors</Text>
      </ScrollView>

      {aberto ? (
        <View style={[estilos.rodape, { paddingBottom: espaco.md + insets.bottom }]}>
          <Botao
            titulo="Bipar este mercado"
            aoPressionar={() => router.push({ pathname: '/avaliar/[id]', params: { id: String(mercado.id), nome: mercado.nome } })}
          />
        </View>
      ) : null}
    </View>
  );
}

function BarraTopico({ rotulo, nota }: { rotulo: string; nota: number | null }) {
  const largura = nota === null ? 0 : (nota / 5) * 100;
  return (
    <View style={estilos.topico}>
      <Text style={estilos.topicoRotulo}>{rotulo}</Text>
      <View style={estilos.trilho}>
        <View style={[estilos.barra, { width: `${largura}%` }]} />
      </View>
      <Text style={estilos.topicoNota}>{formatarNota(nota)}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
  },
  nome: {
    fontSize: texto.titulo,
    fontWeight: '800',
    color: cores.tinta,
  },
  endereco: {
    fontSize: texto.corpo,
    color: cores.suave,
    marginTop: espaco.xs,
  },
  fechado: {
    marginTop: espaco.sm,
    color: cores.erro,
    fontWeight: '600',
  },
  resumo: {
    marginTop: espaco.lg,
  },
  notaGeral: {
    alignItems: 'center',
    paddingBottom: espaco.lg,
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
  },
  notaNumero: {
    fontSize: 44,
    fontWeight: '900',
    color: cores.tinta,
  },
  notaQtd: {
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.xs,
  },
  topicos: {
    paddingTop: espaco.md,
  },
  topico: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: espaco.sm,
  },
  topicoRotulo: {
    width: 96,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  trilho: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: cores.fundo,
    overflow: 'hidden',
  },
  barra: {
    height: '100%',
    backgroundColor: cores.estrela,
    borderRadius: 4,
  },
  topicoNota: {
    width: 36,
    textAlign: 'right',
    fontSize: texto.pequeno,
    fontWeight: '700',
    color: cores.tinta,
  },
  secao: {
    fontSize: texto.subtitulo,
    fontWeight: '700',
    color: cores.tinta,
  },
  distribuicao: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 96,
    marginTop: espaco.md,
  },
  colunaFaixa: {
    flex: 1,
    alignItems: 'center',
  },
  trilhoFaixa: {
    width: '70%',
    height: 72,
    justifyContent: 'flex-end',
  },
  barraFaixa: {
    width: '100%',
    backgroundColor: cores.laser,
    borderTopLeftRadius: raio.sm / 2,
    borderTopRightRadius: raio.sm / 2,
    minHeight: 2,
  },
  rotuloFaixa: {
    fontSize: 11,
    color: cores.suave,
    marginTop: espaco.xs,
    height: 14,
  },
  vazio: {
    fontSize: texto.corpo,
    color: cores.suave,
  },
  atribuicao: {
    fontSize: texto.pequeno - 1,
    color: cores.suave,
    textAlign: 'center',
    marginTop: espaco.lg,
  },
  rodape: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
    backgroundColor: cores.fundo,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
  },
});
