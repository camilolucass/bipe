import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api/client';
import type { ItemLista } from '@/api/types';
import { Icone } from '@/components/Icone';
import { Botao, Campo, Carregando, Secao } from '@/components/ui';
import { cores, espaco, fonte, raio, tamanho, texto } from '@/theme';

export default function EditarLista() {
  const { id, mercadoId } = useLocalSearchParams<{ id?: string; mercadoId?: string }>();
  const editando = !!id;
  const insets = useSafeAreaInsets();
  const [carregando, setCarregando] = useState(editando);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [ranqueada, setRanqueada] = useState(false);
  const [publica, setPublica] = useState(true);
  const [itens, setItens] = useState<ItemLista[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      try {
        const dados = await api.lista(Number(id));
        setTitulo(dados.lista.titulo);
        setDescricao(dados.lista.descricao ?? '');
        setRanqueada(dados.lista.ranqueada);
        setPublica(dados.lista.publica);
        setItens(dados.itens);
      } catch (e) {
        setErro(e instanceof ApiError ? e.message : 'Não foi possível abrir a lista.');
      } finally {
        setCarregando(false);
      }
    })();
  }, [id]);

  function mover(indice: number, direcao: -1 | 1) {
    const destino = indice + direcao;
    if (destino < 0 || destino >= itens.length) return;
    const nova = [...itens];
    [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
    setItens(nova);
  }

  async function salvar() {
    setErro(null);
    setSalvando(true);
    const corpo = {
      titulo: titulo.trim(),
      descricao: descricao.trim() || null,
      ranqueada,
      publica,
    };
    try {
      if (editando) {
        await api.editarLista(Number(id), {
          ...corpo,
          itens: itens.map((item) => ({ mercadoId: item.mercado.id, observacao: item.observacao })),
        });
        router.back();
      } else {
        const criada = await api.criarLista({
          ...corpo,
          itens: mercadoId ? [{ mercadoId: Number(mercadoId), observacao: null }] : [],
        });
        router.replace(`/lista/${criada.lista.id}`);
      }
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar a lista.');
    } finally {
      setSalvando(false);
    }
  }

  function apagar() {
    Alert.alert('Apagar esta lista?', 'Isso não pode ser desfeito.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.apagarLista(Number(id));
            router.dismissAll();
          } catch (e) {
            Alert.alert('Não foi possível apagar', e instanceof ApiError ? e.message : 'Tente de novo.');
          }
        },
      },
    ]);
  }

  if (carregando) {
    return <Carregando />;
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: editando ? 'Editar lista' : 'Nova lista' }} />
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <Campo rotulo="Título" value={titulo} onChangeText={setTitulo} maxLength={120} placeholder="Ex.: Melhores hortifrutis de Lauro Müller" />
        <Campo
          rotulo="Descrição (opcional)"
          value={descricao}
          onChangeText={setDescricao}
          maxLength={1000}
          multiline
          style={estilos.descricao}
          textAlignVertical="top"
        />
        <Alternar rotulo="Lista ranqueada" ajuda="Mostra a posição de cada mercado." valor={ranqueada} aoMudar={setRanqueada} />
        <Alternar rotulo="Pública" ajuda="Outras pessoas podem ver, curtir e comentar." valor={publica} aoMudar={setPublica} />

        {editando ? (
          <>
            <Secao titulo={`Mercados (${itens.length})`} />
            {itens.length === 0 ? <Text style={estilos.vazio}>Adicione mercados pela página da lista.</Text> : null}
            {itens.map((item, indice) => (
              <View key={item.mercado.id} style={estilos.item}>
                {ranqueada ? <Text style={estilos.posicao}>{indice + 1}</Text> : null}
                <Text style={estilos.itemNome} numberOfLines={1}>
                  {item.mercado.nome}
                </Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Subir" disabled={indice === 0} onPress={() => mover(indice, -1)} hitSlop={6}>
                  <Icone nome="chevron-up" cor={indice === 0 ? cores.linha : cores.tinta} />
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Descer" disabled={indice === itens.length - 1} onPress={() => mover(indice, 1)} hitSlop={6}>
                  <Icone nome="chevron-down" cor={indice === itens.length - 1 ? cores.linha : cores.tinta} />
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Tirar ${item.mercado.nome}`} onPress={() => setItens(itens.filter((_, i) => i !== indice))} hitSlop={6}>
                  <Icone nome="close" cor={cores.suave} />
                </Pressable>
              </View>
            ))}
            <Botao titulo="Apagar lista" variante="texto" aoPressionar={apagar} estilo={{ marginTop: espaco.xl }} />
          </>
        ) : null}

        {erro ? <Text style={estilos.erro}>{erro}</Text> : null}
      </ScrollView>
      <View style={[estilos.rodape, { paddingBottom: espaco.md + insets.bottom }]}>
        <Botao titulo={editando ? 'Salvar' : 'Criar lista'} aoPressionar={salvar} carregando={salvando} desabilitado={!titulo.trim()} />
      </View>
    </KeyboardAvoidingView>
  );
}

function Alternar({ rotulo, ajuda, valor, aoMudar }: { rotulo: string; ajuda: string; valor: boolean; aoMudar: (valor: boolean) => void }) {
  return (
    <View style={estilos.alternar}>
      <View style={{ flex: 1 }}>
        <Text style={estilos.alternarRotulo}>{rotulo}</Text>
        <Text style={estilos.alternarAjuda}>{ajuda}</Text>
      </View>
      <Switch value={valor} onValueChange={aoMudar} trackColor={{ true: cores.laser, false: cores.linha }} accessibilityLabel={rotulo} />
    </View>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
  },
  descricao: {
    minHeight: tamanho.capa,
    paddingTop: espaco.md,
  },
  alternar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    paddingVertical: espaco.md,
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
  },
  alternarRotulo: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  alternarAjuda: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.xs / 2,
  },
  vazio: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.suave,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    minHeight: tamanho.toque,
    paddingHorizontal: espaco.md,
    marginBottom: espaco.sm,
    borderRadius: raio.md,
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.cartao,
  },
  posicao: {
    fontFamily: fonte.negrito,
    fontSize: texto.corpo,
    color: cores.laser,
  },
  itemNome: {
    fontFamily: fonte.corpo,
    flex: 1,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  erro: {
    fontFamily: fonte.corpo,
    color: cores.erro,
    fontSize: texto.pequeno,
    marginTop: espaco.md,
  },
  rodape: {
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
    backgroundColor: cores.fundo,
  },
});
