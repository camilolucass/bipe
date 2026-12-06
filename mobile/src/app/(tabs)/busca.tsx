import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { ListaResumo, MembroResumo, MercadoResumo, OrdemNavegacao, TipoMercado } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { ListaCartao } from '@/components/capas';
import { MercadoCartao } from '@/components/cartoes';
import { Icone } from '@/components/Icone';
import { MembroLinha } from '@/components/social';
import { Abas, Aviso, Chip } from '@/components/ui';
import { cores, espaco, fonte, raio, tamanho, texto } from '@/theme';

type Aba = 'mercados' | 'membros' | 'listas';

const ORDENS: { valor: OrdemNavegacao; rotulo: string }[] = [
  { valor: 'RANKING', rotulo: 'Ranking' },
  { valor: 'SEMANA', rotulo: 'Em alta' },
  { valor: 'POPULARES', rotulo: 'Mais avaliados' },
  { valor: 'CURTIDOS', rotulo: 'Mais curtidos' },
  { valor: 'NOTA', rotulo: 'Maior nota' },
  { valor: 'NOME', rotulo: 'A–Z' },
];

const TIPOS: { valor: TipoMercado | null; rotulo: string }[] = [
  { valor: null, rotulo: 'Todos' },
  { valor: 'SUPERMERCADO', rotulo: 'Supermercado' },
  { valor: 'ATACAREJO', rotulo: 'Atacarejo' },
  { valor: 'MINIMERCADO', rotulo: 'Minimercado' },
];

type Item = { tipo: 'mercado'; mercado: MercadoResumo } | { tipo: 'membro'; membro: MembroResumo } | { tipo: 'lista'; lista: ListaResumo };

export default function Busca() {
  const parametros = useLocalSearchParams<{ aba?: Aba; ordem?: OrdemNavegacao }>();
  const { usuario } = useAuth();
  const [aba, setAba] = useState<Aba>(parametros.aba ?? 'mercados');
  const [consulta, setConsulta] = useState('');
  const [ordem, setOrdem] = useState<OrdemNavegacao>(parametros.ordem ?? 'RANKING');
  const [tipo, setTipo] = useState<TipoMercado | null>(null);
  const [ocultarVisitados, setOcultarVisitados] = useState(false);
  const [itens, setItens] = useState<Item[]>([]);
  const [pagina, setPagina] = useState(0);
  const [temMais, setTemMais] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const pedido = useRef(0);

  const [vistos, setVistos] = useState({ aba: parametros.aba, ordem: parametros.ordem });
  if (vistos.aba !== parametros.aba || vistos.ordem !== parametros.ordem) {
    setVistos({ aba: parametros.aba, ordem: parametros.ordem });
    if (parametros.aba) setAba(parametros.aba);
    if (parametros.ordem) setOrdem(parametros.ordem);
  }

  const buscar = useCallback(
    async (numero: number) => {
      const atual = ++pedido.current;
      setCarregando(true);
      setErro(null);
      try {
        const q = consulta.trim();
        let novos: Item[] = [];
        let mais = false;
        if (aba === 'mercados') {
          const resposta = await api.mercados({ q, ordem, tipo: tipo ?? undefined, ocultarVisitados: ocultarVisitados || undefined, pagina: numero });
          novos = resposta.itens.map((mercado) => ({ tipo: 'mercado', mercado }));
          mais = resposta.temMais;
        } else if (aba === 'membros') {
          const resposta = await api.membros(q, numero);
          novos = resposta.itens.map((membro) => ({ tipo: 'membro', membro }));
          mais = resposta.temMais;
        } else {
          const resposta = await api.listas(q, numero);
          novos = resposta.itens.map((lista) => ({ tipo: 'lista', lista }));
          mais = resposta.temMais;
        }
        if (atual !== pedido.current) return;
        setItens((anteriores) => (numero === 0 ? novos : [...anteriores, ...novos]));
        setPagina(numero);
        setTemMais(mais);
      } catch (e) {
        if (atual === pedido.current) setErro(e instanceof ApiError ? e.message : 'Não foi possível buscar.');
      } finally {
        if (atual === pedido.current) setCarregando(false);
      }
    },
    [aba, consulta, ordem, tipo, ocultarVisitados],
  );

  useEffect(() => {
    const espera = setTimeout(() => void buscar(0), 300);
    return () => clearTimeout(espera);
  }, [buscar]);

  const placeholder = aba === 'mercados' ? 'Nome ou marca do mercado' : aba === 'membros' ? 'Nome de alguém' : 'Título da lista';

  return (
    <View style={{ flex: 1 }}>
      <View style={estilos.topo}>
        <View style={estilos.campo}>
          <Icone nome="search" cor={cores.suave} tamanho={18} />
          <TextInput
            value={consulta}
            onChangeText={setConsulta}
            placeholder={placeholder}
            placeholderTextColor={cores.suave}
            accessibilityLabel="Buscar"
            returnKeyType="search"
            autoCorrect={false}
            style={estilos.entrada}
          />
          {consulta ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => setConsulta('')} hitSlop={8}>
              <Icone nome="close" cor={cores.suave} tamanho={18} />
            </Pressable>
          ) : null}
        </View>
        <Abas
          opcoes={[
            { valor: 'mercados', rotulo: 'Mercados' },
            { valor: 'membros', rotulo: 'Membros' },
            { valor: 'listas', rotulo: 'Listas' },
          ]}
          valor={aba}
          aoMudar={(nova) => {
            setItens([]);
            setAba(nova);
          }}
        />
        {aba === 'mercados' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={estilos.filtros}>
              {ORDENS.map((opcao) => (
                <Chip key={opcao.valor} rotulo={opcao.rotulo} ativo={ordem === opcao.valor} aoPressionar={() => setOrdem(opcao.valor)} />
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={estilos.filtros}>
              {TIPOS.map((opcao) => (
                <Chip key={opcao.rotulo} rotulo={opcao.rotulo} ativo={tipo === opcao.valor} aoPressionar={() => setTipo(opcao.valor)} />
              ))}
            </ScrollView>
            <View style={estilos.alternar}>
              <Text style={estilos.alternarTexto}>Esconder os que já visitei</Text>
              <Switch
                value={ocultarVisitados}
                onValueChange={setOcultarVisitados}
                trackColor={{ true: cores.laser, false: cores.linha }}
                accessibilityLabel="Esconder os que já visitei"
              />
            </View>
          </>
        ) : null}
      </View>

      <FlatList
        data={itens}
        keyExtractor={(item) => (item.tipo === 'mercado' ? `m${item.mercado.id}` : item.tipo === 'membro' ? `u${item.membro.id}` : `l${item.lista.id}`)}
        contentContainerStyle={estilos.lista}
        keyboardShouldPersistTaps="handled"
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (temMais && !carregando) void buscar(pagina + 1);
        }}
        ListHeaderComponent={
          aba === 'mercados' ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/perto')} style={({ pressed }) => [estilos.perto, pressed && estilos.pressionado]}>
              <Icone nome="navigate-outline" cor={cores.laser} />
              <Text style={estilos.pertoTexto}>Mercados perto de mim</Text>
              <Icone nome="chevron-forward" cor={cores.suave} tamanho={16} />
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) =>
          item.tipo === 'mercado' ? (
            <MercadoCartao mercado={item.mercado} aoPressionar={() => router.push(`/mercado/${item.mercado.id}`)} />
          ) : item.tipo === 'membro' ? (
            <MembroLinha membro={item.membro} euId={usuario?.id} />
          ) : (
            <ListaCartao lista={item.lista} aoPressionar={() => router.push(`/lista/${item.lista.id}`)} />
          )
        }
        ListFooterComponent={carregando ? <ActivityIndicator color={cores.laser} style={{ margin: espaco.lg }} /> : undefined}
        ListEmptyComponent={
          carregando ? undefined : erro ? (
            <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: () => void buscar(0) }} />
          ) : (
            <Aviso
              titulo={aba === 'mercados' ? 'Nenhum mercado encontrado' : aba === 'membros' ? 'Ninguém encontrado' : 'Nenhuma lista encontrada'}
              mensagem="Tente outro nome ou confira a grafia. Acentos não importam."
            />
          )
        }
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  topo: {
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
    gap: espaco.md,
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
  filtros: {
    flexGrow: 0,
  },
  alternar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  alternarTexto: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  lista: {
    padding: espaco.lg,
  },
  pressionado: {
    opacity: 0.85,
  },
  perto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    minHeight: tamanho.toque,
    marginBottom: espaco.md,
  },
  pertoTexto: {
    fontFamily: fonte.seminegrito,
    flex: 1,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
});
