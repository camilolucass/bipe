import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { AvaliacaoDetalhe, MotivoDenuncia } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { AvaliacaoCartao } from '@/components/cartoes';
import { Comentarios } from '@/components/Comentarios';
import { Icone } from '@/components/Icone';
import { Aviso, Carregando, Secao } from '@/components/ui';
import { plural } from '@/format';
import { cores, espaco, fonte, tamanho, texto } from '@/theme';

const MOTIVOS: { motivo: MotivoDenuncia; rotulo: string }[] = [
  { motivo: 'OFENSA', rotulo: 'Ofensa' },
  { motivo: 'INFORMACAO_FALSA', rotulo: 'Informação falsa' },
  { motivo: 'DADOS_PESSOAIS', rotulo: 'Expõe dados pessoais' },
  { motivo: 'SPAM', rotulo: 'Spam' },
];

export default function AvaliacaoTela() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const avaliacaoId = Number(id);
  const { usuario } = useAuth();
  const [dados, setDados] = useState<AvaliacaoDetalhe | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setDados(await api.avaliacao(avaliacaoId));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível abrir esta avaliação.');
    }
  }, [avaliacaoId]);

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

  if (!dados) {
    return erro ? (
      <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: atualizar }} />
    ) : (
      <Carregando />
    );
  }

  const { avaliacao } = dados;
  const minha = avaliacao.autor.id === usuario?.id;

  async function curtir() {
    if (!dados) return;
    const curtir = !dados.avaliacao.euCurti;
    setDados({ ...dados, avaliacao: { ...dados.avaliacao, euCurti: curtir, qtdCurtidas: dados.avaliacao.qtdCurtidas + (curtir ? 1 : -1) } });
    try {
      const resposta = await api.curtirAvaliacao(avaliacaoId, curtir);
      setDados((atual) => (atual ? { ...atual, avaliacao: { ...atual.avaliacao, euCurti: resposta.curtido, qtdCurtidas: resposta.total } } : atual));
    } catch (e) {
      void carregar();
      Alert.alert('Não deu certo', e instanceof ApiError ? e.message : 'Tente de novo.');
    }
  }

  function denunciar() {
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

  function apagar() {
    Alert.alert('Apagar esta visita do diário?', 'A nota sai da média do mercado. Isso não pode ser desfeito.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.apagarAvaliacao(avaliacaoId);
            router.back();
          } catch (e) {
            Alert.alert('Não foi possível apagar', e instanceof ApiError ? e.message : 'Tente de novo.');
          }
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={tamanho.rodape}>
      <Stack.Screen options={{ title: minha ? 'Sua avaliação' : `Avaliação de ${avaliacao.autor.nomeExibicao}` }} />
      <ScrollView
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
      >
        <Pressable accessibilityRole="link" onPress={() => router.push(`/mercado/${avaliacao.mercadoId}`)} style={estilos.mercado}>
          <Text style={estilos.mercadoNome}>{avaliacao.mercadoNome}</Text>
          <Icone nome="chevron-forward" cor={cores.suave} tamanho={16} />
        </Pressable>

        <AvaliacaoCartao avaliacao={avaliacao} completa />

        <View style={estilos.acoes}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: avaliacao.euCurti }}
            disabled={minha}
            onPress={() => void curtir()}
            style={estilos.acao}
          >
            <Icone nome={avaliacao.euCurti ? 'heart' : 'heart-outline'} cor={avaliacao.euCurti ? cores.curtido : cores.suave} />
            <Text style={estilos.acaoTexto}>{plural(avaliacao.qtdCurtidas, 'curtida', 'curtidas')}</Text>
          </Pressable>
          {minha ? (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/avaliar/[id]', params: { id: String(avaliacao.mercadoId), nome: avaliacao.mercadoNome, avaliacaoId: String(avaliacao.id) } })
                }
                style={estilos.acao}
              >
                <Icone nome="create-outline" cor={cores.suave} />
                <Text style={estilos.acaoTexto}>Editar</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={apagar} style={estilos.acao}>
                <Icone nome="trash-outline" cor={cores.suave} />
                <Text style={estilos.acaoTexto}>Apagar</Text>
              </Pressable>
            </>
          ) : (
            <Pressable accessibilityRole="button" onPress={denunciar} style={estilos.acao}>
              <Icone nome="flag-outline" cor={cores.suave} />
              <Text style={estilos.acaoTexto}>Denunciar</Text>
            </Pressable>
          )}
        </View>

        <Secao titulo={dados.comentarios.length ? plural(dados.comentarios.length, 'comentário', 'comentários') : 'Comentários'} />
        <Comentarios
          comentarios={dados.comentarios}
          aoEnviar={(textoNovo) => api.comentarAvaliacao(avaliacaoId, textoNovo)}
          aoMudar={carregar}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
    paddingBottom: espaco.xxl,
  },
  mercado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    marginBottom: espaco.md,
  },
  mercadoNome: {
    fontFamily: fonte.titulo,
    fontSize: texto.titulo,
    color: cores.tinta,
    flexShrink: 1,
  },
  acoes: {
    flexDirection: 'row',
    gap: espaco.xl,
  },
  acao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    minHeight: tamanho.toque,
  },
  acaoTexto: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
  },
});
