import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { ListaDetalhe } from '@/api/types';
import { MercadoCartao } from '@/components/cartoes';
import { Comentarios } from '@/components/Comentarios';
import { Icone } from '@/components/Icone';
import { abrirMembro, Avatar } from '@/components/social';
import { Aviso, Botao, Carregando, Secao } from '@/components/ui';
import { formatarData, plural } from '@/format';
import { cores, entrelinha, espaco, fonte, tamanho, texto } from '@/theme';

export default function ListaTela() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const listaId = Number(id);
  const [dados, setDados] = useState<ListaDetalhe | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setDados(await api.lista(listaId));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível abrir esta lista.');
    }
  }, [listaId]);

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

  const { lista } = dados;

  async function curtir() {
    if (!dados) return;
    const curtir = !dados.lista.euCurti;
    setDados({ ...dados, lista: { ...dados.lista, euCurti: curtir, qtdCurtidas: dados.lista.qtdCurtidas + (curtir ? 1 : -1) } });
    try {
      const resposta = await api.curtirLista(listaId, curtir);
      setDados((atual) => (atual ? { ...atual, lista: { ...atual.lista, euCurti: resposta.curtido, qtdCurtidas: resposta.total } } : atual));
    } catch (e) {
      void carregar();
      Alert.alert('Não deu certo', e instanceof ApiError ? e.message : 'Tente de novo.');
    }
  }

  function tirar(mercadoId: number, nome: string) {
    Alert.alert(`Tirar ${nome} da lista?`, undefined, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Tirar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.tirarDaLista(listaId, mercadoId);
            await carregar();
          } catch (e) {
            Alert.alert('Não foi possível tirar', e instanceof ApiError ? e.message : 'Tente de novo.');
          }
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={tamanho.rodape}>
      <Stack.Screen
        options={{
          title: lista.titulo,
          headerRight: dados.minha
            ? () => (
                <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/lista/editar', params: { id: String(lista.id) } })} hitSlop={8}>
                  <Text style={estilos.editar}>Editar</Text>
                </Pressable>
              )
            : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
      >
        <Pressable accessibilityRole="link" onPress={() => abrirMembro(lista.autor.id)} style={estilos.autor}>
          <Avatar autor={lista.autor} tamanho={tamanho.avatar - espaco.sm} />
          <Text style={estilos.autorNome}>Lista de {lista.autor.nomeExibicao}</Text>
        </Pressable>
        <Text style={estilos.titulo}>{lista.titulo}</Text>
        <Text style={estilos.meta}>
          {[plural(lista.qtdItens, 'mercado', 'mercados'), lista.ranqueada ? 'ranqueada' : null, lista.publica ? null : 'privada', `atualizada em ${formatarData(lista.atualizadoEm)}`]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {lista.descricao ? <Text style={estilos.descricao}>{lista.descricao}</Text> : null}

        <View style={estilos.acoes}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: lista.euCurti }} disabled={dados.minha || !lista.publica} onPress={() => void curtir()} style={estilos.acao}>
            <Icone nome={lista.euCurti ? 'heart' : 'heart-outline'} cor={lista.euCurti ? cores.curtido : cores.suave} />
            <Text style={estilos.acaoTexto}>{plural(lista.qtdCurtidas, 'curtida', 'curtidas')}</Text>
          </Pressable>
          {dados.minha ? (
            <Botao
              titulo="Adicionar mercado"
              variante="secundario"
              aoPressionar={() => router.push({ pathname: '/escolher-mercado', params: { proposito: 'lista', listaId: String(lista.id) } })}
              estilo={{ flex: 1 }}
            />
          ) : null}
        </View>

        {dados.itens.length === 0 ? (
          <Aviso titulo="Lista vazia" mensagem={dados.minha ? 'Adicione mercados pela página de cada um ou pelo botão acima.' : undefined} />
        ) : (
          dados.itens.map((item) => (
            <View key={item.mercado.id} style={estilos.item}>
              {lista.ranqueada ? <Text style={estilos.posicao}>{item.posicao}</Text> : null}
              <View style={{ flex: 1 }}>
                <MercadoCartao mercado={item.mercado} aoPressionar={() => router.push(`/mercado/${item.mercado.id}`)} />
                {item.observacao ? <Text style={estilos.observacao}>{item.observacao}</Text> : null}
              </View>
              {dados.minha ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Tirar ${item.mercado.nome}`} onPress={() => tirar(item.mercado.id, item.mercado.nome)} hitSlop={8} style={estilos.tirar}>
                  <Icone nome="close" cor={cores.suave} tamanho={18} />
                </Pressable>
              ) : null}
            </View>
          ))
        )}

        {lista.publica ? (
          <>
            <Secao titulo={dados.comentarios.length ? plural(dados.comentarios.length, 'comentário', 'comentários') : 'Comentários'} />
            <Comentarios comentarios={dados.comentarios} aoEnviar={(textoNovo) => api.comentarLista(listaId, textoNovo)} aoMudar={carregar} />
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
    paddingBottom: espaco.xxl,
  },
  editar: {
    fontFamily: fonte.seminegrito,
    color: cores.laser,
    fontSize: texto.corpo,
  },
  autor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
  },
  autorNome: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
  },
  titulo: {
    fontFamily: fonte.titulo,
    fontSize: texto.titulo,
    color: cores.tinta,
    marginTop: espaco.md,
  },
  meta: {
    fontFamily: fonte.mono,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.xs,
  },
  descricao: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    lineHeight: entrelinha.corpo,
    color: cores.tinta,
    marginTop: espaco.md,
  },
  acoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.lg,
    marginVertical: espaco.lg,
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
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaco.sm,
  },
  posicao: {
    fontFamily: fonte.titulo,
    width: espaco.xl,
    fontSize: texto.subtitulo,
    color: cores.laser,
    marginTop: espaco.lg,
    textAlign: 'center',
  },
  observacao: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    fontStyle: 'italic',
    marginTop: -espaco.sm,
    marginBottom: espaco.md,
    marginHorizontal: espaco.sm,
  },
  tirar: {
    marginTop: espaco.lg,
  },
});
