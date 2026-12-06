import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { MercadoResumo } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { MercadoCartao } from '@/components/cartoes';
import { Icone } from '@/components/Icone';
import { Aviso, Secao } from '@/components/ui';
import { cores, espaco, fonte, raio, tamanho, texto } from '@/theme';

interface EscolherMercadoProps {
  aoEscolher: (mercado: MercadoResumo) => void;
  dica?: string;
}

export function EscolherMercado({ aoEscolher, dica }: EscolherMercadoProps) {
  const { usuario } = useAuth();
  const [consulta, setConsulta] = useState('');
  const [resultados, setResultados] = useState<MercadoResumo[]>([]);
  const [sugestoes, setSugestoes] = useState<{ titulo: string; mercados: MercadoResumo[] }[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const pedido = useRef(0);

  useEffect(() => {
    if (!usuario) return;
    void (async () => {
      try {
        const [quero, visitados] = await Promise.all([
          api.mercadosDe(usuario.id, 'quero-conhecer'),
          api.mercadosDe(usuario.id, 'mercados'),
        ]);
        setSugestoes(
          [
            { titulo: 'Quero conhecer', mercados: quero.itens.slice(0, 5).map((item) => item.mercado) },
            { titulo: 'Onde você já foi', mercados: visitados.itens.slice(0, 10).map((item) => item.mercado) },
          ].filter((grupo) => grupo.mercados.length > 0),
        );
      } catch {
        setSugestoes([]);
      }
    })();
  }, [usuario]);

  const buscar = useCallback(async (termo: string) => {
    const atual = ++pedido.current;
    setCarregando(true);
    setErro(null);
    try {
      const resposta = await api.mercados({ q: termo, ordem: 'RANKING' });
      if (atual === pedido.current) setResultados(resposta.itens);
    } catch (e) {
      if (atual === pedido.current) setErro(e instanceof ApiError ? e.message : 'Não foi possível buscar.');
    } finally {
      if (atual === pedido.current) setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const termo = consulta.trim();
    if (termo.length < 2) {
      return;
    }
    const espera = setTimeout(() => void buscar(termo), 300);
    return () => clearTimeout(espera);
  }, [consulta, buscar]);

  const buscando = consulta.trim().length >= 2;

  return (
    <View style={{ flex: 1 }}>
      <View style={estilos.topo}>
        <View style={estilos.campo}>
          <Icone nome="search" cor={cores.suave} tamanho={18} />
          <TextInput
            value={consulta}
            onChangeText={setConsulta}
            placeholder="Em qual mercado você foi?"
            placeholderTextColor={cores.suave}
            accessibilityLabel="Buscar mercado"
            autoCorrect={false}
            autoFocus
            style={estilos.entrada}
          />
          {consulta ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => setConsulta('')} hitSlop={8}>
              <Icone nome="close" cor={cores.suave} tamanho={18} />
            </Pressable>
          ) : null}
        </View>
        {dica ? <Text style={estilos.dica}>{dica}</Text> : null}
      </View>
      {buscando ? (
        <FlatList
          data={resultados}
          keyExtractor={(mercado) => String(mercado.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.lista}
          renderItem={({ item }) => <MercadoCartao mercado={item} aoPressionar={() => aoEscolher(item)} />}
          ListFooterComponent={carregando ? <ActivityIndicator color={cores.laser} style={{ margin: espaco.lg }} /> : undefined}
          ListEmptyComponent={
            carregando ? undefined : erro ? (
              <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: () => void buscar(consulta.trim()) }} />
            ) : (
              <Aviso titulo="Nenhum mercado encontrado" mensagem="Tente outro nome ou confira a grafia. Acentos não importam." />
            )
          }
        />
      ) : (
        <FlatList
          data={sugestoes}
          keyExtractor={(grupo) => grupo.titulo}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.lista}
          renderItem={({ item: grupo }) => (
            <View>
              <Secao titulo={grupo.titulo} estilo={{ marginTop: 0 }} />
              {grupo.mercados.map((mercado) => (
                <MercadoCartao key={mercado.id} mercado={mercado} aoPressionar={() => aoEscolher(mercado)} />
              ))}
            </View>
          )}
          ListEmptyComponent={<Aviso titulo="Busque pelo nome" mensagem="Digite pelo menos 2 letras do nome ou da marca do mercado." />}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  topo: {
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
  },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    minHeight: tamanho.toque,
    paddingHorizontal: espaco.md,
    borderRadius: raio.md,
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.cartao,
  },
  entrada: {
    fontFamily: fonte.corpo,
    flex: 1,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  dica: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.sm,
  },
  lista: {
    padding: espaco.lg,
  },
});
