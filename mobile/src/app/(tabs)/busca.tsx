import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, TextInput, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { MercadoResumo } from '@/api/types';
import { MercadoCartao } from '@/components/cartoes';
import { Aviso } from '@/components/ui';
import { cores, espaco, raio, texto } from '@/theme';

export default function Busca() {
  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState<MercadoResumo[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const consulta = termo.trim();
    if (consulta.length < 2) {
      setResultados([]);
      setErro(null);
      return;
    }
    let ativo = true;
    const espera = setTimeout(async () => {
      setBuscando(true);
      try {
        const pagina = await api.buscarMercados(consulta);
        if (ativo) {
          setResultados(pagina.itens);
          setErro(null);
        }
      } catch (e) {
        if (ativo) setErro(e instanceof ApiError ? e.message : 'Não foi possível buscar agora.');
      } finally {
        if (ativo) setBuscando(false);
      }
    }, 400);
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [termo]);

  const consultaCurta = termo.trim().length < 2;

  return (
    <View style={{ flex: 1 }}>
      <View style={estilos.barra}>
        <TextInput
          value={termo}
          onChangeText={setTermo}
          placeholder="Nome do mercado"
          placeholderTextColor={cores.suave}
          accessibilityLabel="Buscar mercado pelo nome"
          autoCorrect={false}
          returnKeyType="search"
          style={estilos.entrada}
        />
        {buscando ? <ActivityIndicator color={cores.laser} style={estilos.indicador} /> : null}
      </View>

      <FlatList
        data={resultados}
        keyExtractor={(mercado) => String(mercado.id)}
        contentContainerStyle={estilos.lista}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <MercadoCartao mercado={item} aoPressionar={() => router.push(`/mercado/${item.id}`)} />
        )}
        ListEmptyComponent={
          erro ? (
            <Aviso titulo="Algo deu errado" mensagem={erro} />
          ) : consultaCurta ? (
            <Aviso titulo="Encontre um mercado" mensagem="Digite pelo menos 2 letras do nome. Acentos não importam." />
          ) : buscando ? undefined : (
            <Aviso titulo="Nenhum mercado encontrado" mensagem="Tente outro nome ou confira a grafia." />
          )
        }
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    padding: espaco.lg,
    paddingBottom: espaco.sm,
    justifyContent: 'center',
  },
  entrada: {
    minHeight: 48,
    borderRadius: raio.md,
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.cartao,
    paddingHorizontal: espaco.md,
    paddingRight: 44,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  indicador: {
    position: 'absolute',
    right: espaco.lg + espaco.md,
  },
  lista: {
    paddingHorizontal: espaco.lg,
    paddingBottom: espaco.xl,
  },
});
