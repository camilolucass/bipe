import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { MercadoResumo, OrdemProximos } from '@/api/types';
import { MercadoCartao } from '@/components/cartoes';
import { Aviso, Carregando, Chip } from '@/components/ui';
import { cores, espaco, fonte, texto } from '@/theme';

const RAIOS = [1000, 3000, 5000, 10000] as const;

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'semPermissao' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'pronto'; mercados: MercadoResumo[] };

export default function PertoDeMim() {
  const [raio, setRaio] = useState<number>(3000);
  const [ordem, setOrdem] = useState<OrdemProximos>('DISTANCIA');
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const permissao = await Location.requestForegroundPermissionsAsync();
      if (permissao.status !== 'granted') {
        setEstado({ tipo: 'semPermissao' });
        return;
      }
      const posicao = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const mercados = await api.mercadosProximos(posicao.coords.latitude, posicao.coords.longitude, raio, ordem);
      setEstado({ tipo: 'pronto', mercados });
    } catch (e) {
      setEstado({
        tipo: 'erro',
        mensagem: e instanceof ApiError ? e.message : 'Não foi possível descobrir sua localização.',
      });
    }
  }, [raio, ordem]);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  function mudarRaio(novo: number) {
    setEstado({ tipo: 'carregando' });
    setRaio(novo);
  }

  function mudarOrdem(nova: OrdemProximos) {
    setEstado({ tipo: 'carregando' });
    setOrdem(nova);
  }

  async function atualizar() {
    setAtualizando(true);
    await carregar();
    setAtualizando(false);
  }

  const filtros = (
    <View style={estilos.filtros}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {RAIOS.map((r) => (
          <Chip key={r} rotulo={`${r / 1000} km`} ativo={raio === r} aoPressionar={() => mudarRaio(r)} />
        ))}
        <View style={estilos.separador} />
        <Chip rotulo="Mais perto" ativo={ordem === 'DISTANCIA'} aoPressionar={() => mudarOrdem('DISTANCIA')} />
        <Chip rotulo="Melhor nota" ativo={ordem === 'NOTA'} aoPressionar={() => mudarOrdem('NOTA')} />
      </ScrollView>
    </View>
  );

  if (estado.tipo === 'carregando') {
    return (
      <View style={{ flex: 1 }}>
        {filtros}
        <Carregando />
      </View>
    );
  }

  if (estado.tipo === 'semPermissao') {
    return (
      <Aviso
        titulo="Sem acesso à localização"
        mensagem="Libere a localização para ver mercados perto de você, ou busque pelo nome."
        acao={{ titulo: 'Buscar mercado', aoPressionar: () => router.push('/busca') }}
      />
    );
  }

  if (estado.tipo === 'erro') {
    return (
      <View style={{ flex: 1 }}>
        {filtros}
        <Aviso titulo="Algo deu errado" mensagem={estado.mensagem} acao={{ titulo: 'Tentar de novo', aoPressionar: atualizar }} />
      </View>
    );
  }

  return (
    <FlatList
      data={estado.mercados}
      keyExtractor={(mercado) => String(mercado.id)}
      contentContainerStyle={estilos.lista}
      ListHeaderComponent={filtros}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
      renderItem={({ item }) => (
        <MercadoCartao mercado={item} aoPressionar={() => router.push(`/mercado/${item.id}`)} />
      )}
      ListEmptyComponent={
        <Aviso
          titulo="Nenhum mercado neste raio"
          mensagem="Aumente o raio ou busque pelo nome. O catálogo ainda está crescendo."
        />
      }
      ListFooterComponent={
        estado.mercados.length > 0 ? <Text style={estilos.atribuicao}>Mercados © OpenStreetMap contributors</Text> : undefined
      }
    />
  );
}

const estilos = StyleSheet.create({
  lista: {
    paddingHorizontal: espaco.lg,
    paddingBottom: espaco.xl,
  },
  filtros: {
    paddingVertical: espaco.md,
    paddingHorizontal: espaco.lg,
    marginHorizontal: -espaco.lg,
  },
  separador: {
    width: 1,
    backgroundColor: cores.linha,
    marginRight: espaco.sm,
  },
  atribuicao: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno - 1,
    color: cores.suave,
    textAlign: 'center',
    marginTop: espaco.sm,
  },
});
