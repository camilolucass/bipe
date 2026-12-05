import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { Avaliacao } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { AvaliacaoCartao } from '@/components/cartoes';
import { Aviso, Carregando } from '@/components/ui';
import { cores, espaco, texto } from '@/theme';

export default function Diario() {
  const { usuario, sair } = useAuth();
  const navegacao = useNavigation();
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  useLayoutEffect(() => {
    navegacao.setOptions({
      headerRight: () => (
        <Pressable accessibilityRole="button" onPress={() => void sair()} hitSlop={8} style={{ marginRight: espaco.lg }}>
          <Text style={{ color: cores.laser, fontWeight: '600' }}>Sair</Text>
        </Pressable>
      ),
    });
  }, [navegacao, sair]);

  const carregar = useCallback(async () => {
    try {
      const pagina = await api.diario();
      setAvaliacoes(pagina.itens);
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar seu diário.');
    }
  }, []);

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

  if (avaliacoes === null && !erro) {
    return <Carregando />;
  }

  const total = avaliacoes?.length ?? 0;

  return (
    <FlatList
      data={avaliacoes ?? []}
      keyExtractor={(avaliacao) => String(avaliacao.id)}
      contentContainerStyle={estilos.lista}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
      ListHeaderComponent={
        <View style={estilos.cabecalho}>
          <Text style={estilos.ola}>Olá, {usuario?.nomeExibicao}</Text>
          <Text style={estilos.resumo}>
            {total === 0 ? 'Seu diário está vazio.' : `${total} ${total === 1 ? 'visita registrada' : 'visitas registradas'}`}
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <AvaliacaoCartao avaliacao={item} mostrarMercado aoPressionar={() => router.push(`/mercado/${item.mercadoId}`)} />
      )}
      ListEmptyComponent={
        erro ? (
          <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: atualizar }} />
        ) : (
          <Aviso
            titulo="Nenhum bipe ainda"
            mensagem="Avalie o mercado onde você fez a última compra. Leva menos de um minuto."
            acao={{ titulo: 'Achar um mercado', aoPressionar: () => router.push('/') }}
          />
        )
      }
    />
  );
}

const estilos = StyleSheet.create({
  lista: {
    padding: espaco.lg,
  },
  cabecalho: {
    marginBottom: espaco.lg,
  },
  ola: {
    fontSize: texto.titulo,
    fontWeight: '800',
    color: cores.tinta,
  },
  resumo: {
    fontSize: texto.corpo,
    color: cores.suave,
    marginTop: espaco.xs,
  },
});
