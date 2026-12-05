import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet } from 'react-native';

import { ApiError } from '@/api/client';
import type { Pagina } from '@/api/types';
import { Aviso, Carregando } from '@/components/ui';
import { cores, espaco } from '@/theme';

interface ListaPaginadaProps<T> {
  carregar: (pagina: number) => Promise<Pagina<T>>;
  chave: (item: T) => string;
  renderizar: (item: T) => ReactElement;
  vazio: { titulo: string; mensagem?: string; acao?: { titulo: string; aoPressionar: () => void } };
  cabecalho?: ReactElement;
  colunas?: number;
}

export function ListaPaginada<T>({ carregar, chave, renderizar, vazio, cabecalho, colunas }: ListaPaginadaProps<T>) {
  const [itens, setItens] = useState<T[] | null>(null);
  const [pagina, setPagina] = useState(0);
  const [temMais, setTemMais] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [maisCarregando, setMaisCarregando] = useState(false);
  const pedido = useRef(0);

  const buscar = useCallback(
    async (numero: number) => {
      const atual = ++pedido.current;
      try {
        const resposta = await carregar(numero);
        if (atual !== pedido.current) return;
        setItens((anteriores) => (numero === 0 || !anteriores ? resposta.itens : [...anteriores, ...resposta.itens]));
        setPagina(numero);
        setTemMais(resposta.temMais);
        setErro(null);
      } catch (e) {
        if (atual === pedido.current) setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar.');
      }
    },
    [carregar],
  );

  useFocusEffect(
    useCallback(() => {
      void buscar(0);
    }, [buscar]),
  );

  async function atualizar() {
    setAtualizando(true);
    await buscar(0);
    setAtualizando(false);
  }

  async function maisUma() {
    if (!temMais || maisCarregando) return;
    setMaisCarregando(true);
    await buscar(pagina + 1);
    setMaisCarregando(false);
  }

  if (itens === null && !erro) {
    return <Carregando />;
  }

  return (
    <FlatList
      data={itens ?? []}
      key={colunas ? `grade-${colunas}` : 'lista'}
      numColumns={colunas}
      columnWrapperStyle={colunas ? estilos.linhaGrade : undefined}
      keyExtractor={chave}
      renderItem={({ item }) => renderizar(item)}
      contentContainerStyle={estilos.conteudo}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
      onEndReachedThreshold={0.4}
      onEndReached={() => void maisUma()}
      ListHeaderComponent={cabecalho}
      ListFooterComponent={maisCarregando ? <ActivityIndicator color={cores.laser} style={{ margin: espaco.lg }} /> : undefined}
      ListEmptyComponent={
        erro ? (
          <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: atualizar }} />
        ) : (
          <Aviso titulo={vazio.titulo} mensagem={vazio.mensagem} acao={vazio.acao} />
        )
      }
    />
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
  },
  linhaGrade: {
    gap: espaco.md,
    marginBottom: espaco.md,
  },
});
