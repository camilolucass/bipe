import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api/client';
import type { MinhaLista } from '@/api/types';
import { PilhaDeCapas } from '@/components/capas';
import { Icone } from '@/components/Icone';
import { Aviso, Botao, Carregando } from '@/components/ui';
import { plural } from '@/format';
import { cores, espaco, fonte, tamanho, texto } from '@/theme';

export default function AdicionarALista() {
  const { mercadoId, nome } = useLocalSearchParams<{ mercadoId: string; nome?: string }>();
  const id = Number(mercadoId);
  const insets = useSafeAreaInsets();
  const [listas, setListas] = useState<MinhaLista[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupada, setOcupada] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    try {
      setListas(await api.minhasListas(id));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar suas listas.');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  async function alternar(item: MinhaLista) {
    setOcupada(item.lista.id);
    try {
      if (item.contemMercado) {
        await api.tirarDaLista(item.lista.id, id);
      } else {
        await api.adicionarALista(item.lista.id, id);
      }
      await carregar();
    } catch (e) {
      Alert.alert('Não deu certo', e instanceof ApiError ? e.message : 'Tente de novo.');
    } finally {
      setOcupada(null);
    }
  }

  if (listas === null && !erro) {
    return <Carregando />;
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={listas ?? []}
        keyExtractor={(item) => String(item.lista.id)}
        contentContainerStyle={estilos.conteudo}
        ListHeaderComponent={nome ? <Text style={estilos.mercado}>{nome}</Text> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.contemMercado, busy: ocupada === item.lista.id }}
            disabled={ocupada !== null}
            onPress={() => void alternar(item)}
            style={({ pressed }) => [estilos.linha, pressed && { opacity: 0.85 }]}
          >
            <PilhaDeCapas capa={item.lista.capa} />
            <View style={estilos.texto}>
              <Text style={estilos.titulo} numberOfLines={1}>
                {item.lista.titulo}
              </Text>
              <Text style={estilos.meta}>{plural(item.lista.qtdItens, 'mercado', 'mercados')}</Text>
            </View>
            <Icone nome={item.contemMercado ? 'checkmark-circle' : 'add-circle-outline'} cor={item.contemMercado ? cores.sucesso : cores.suave} tamanho={26} />
          </Pressable>
        )}
        ListEmptyComponent={
          erro ? (
            <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: carregar }} />
          ) : (
            <Aviso titulo="Você ainda não tem listas" mensagem="Crie a primeira com este mercado dentro." />
          )
        }
      />
      <View style={[estilos.rodape, { paddingBottom: espaco.lg + insets.bottom }]}>
        <Botao titulo="Nova lista com este mercado" aoPressionar={() => router.push({ pathname: '/lista/editar', params: { mercadoId: String(id) } })} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
  },
  mercado: {
    fontFamily: fonte.titulo,
    fontSize: texto.subtitulo,
    color: cores.tinta,
    marginBottom: espaco.md,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: tamanho.capaPequena + espaco.lg,
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
    paddingVertical: espaco.sm,
  },
  texto: {
    flex: 1,
    marginHorizontal: espaco.md,
  },
  titulo: {
    fontFamily: fonte.negrito,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  meta: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
  },
  rodape: {
    padding: espaco.lg,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
    backgroundColor: cores.fundo,
  },
});
