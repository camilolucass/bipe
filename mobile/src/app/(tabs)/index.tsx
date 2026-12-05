import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { Explorar } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { LinhaDeCapas, ListaCartao } from '@/components/capas';
import { AvaliacaoCartao } from '@/components/cartoes';
import { Icone, type NomeIcone } from '@/components/Icone';
import { MembroLinha } from '@/components/social';
import { Aviso, Carregando, Secao } from '@/components/ui';
import { formatarNota } from '@/format';
import { cores, espaco, raio, tamanho, texto } from '@/theme';

export default function Inicio() {
  const { usuario } = useAuth();
  const [dados, setDados] = useState<Explorar | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setDados(await api.explorar());
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar o início.');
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

  if (!dados) {
    return erro ? (
      <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: atualizar }} />
    ) : (
      <Carregando />
    );
  }

  const abrirMercado = (id: number) => router.push(`/mercado/${id}`);

  return (
    <ScrollView
      contentContainerStyle={estilos.conteudo}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
    >
      <View style={estilos.atalhos}>
        <Atalho icone="navigate-outline" rotulo="Perto de mim" aoPressionar={() => router.push('/perto')} />
        <Atalho icone="add-circle" rotulo="Bipar" aoPressionar={() => router.push('/bipar')} />
        <Atalho icone="list" rotulo="Nova lista" aoPressionar={() => router.push('/lista/editar')} />
      </View>

      <Secao titulo="Populares da semana" acao={{ titulo: 'Ver mais', aoPressionar: () => router.push({ pathname: '/busca', params: { ordem: 'SEMANA' } }) }} />
      {dados.popularesDaSemana.length === 0 ? (
        <Text style={estilos.vazio}>Nenhum mercado no catálogo ainda.</Text>
      ) : (
        <LinhaDeCapas
          itens={dados.popularesDaSemana}
          mercadoDe={(mercado) => mercado}
          legendaDe={(mercado) => (mercado.poucasAvaliacoes ? undefined : `★ ${formatarNota(mercado.notaGeral)}`)}
          aoPressionar={(mercado) => abrirMercado(mercado.id)}
        />
      )}

      <Secao titulo="Novidades dos amigos" acao={{ titulo: 'Atividade', aoPressionar: () => router.push('/atividade') }} />
      {dados.novidadesDosAmigos.length === 0 ? (
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/busca', params: { aba: 'membros' } })} style={estilos.convite}>
          <Icone nome="people-outline" cor={cores.laser} />
          <Text style={estilos.conviteTexto}>Siga outras pessoas para ver onde elas andam comprando.</Text>
        </Pressable>
      ) : (
        dados.novidadesDosAmigos.slice(0, 4).map((avaliacao) => <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} mostrarMercado />)
      )}

      {dados.resenhasPopulares.length > 0 ? (
        <>
          <Secao titulo="Resenhas populares" />
          {dados.resenhasPopulares.map((avaliacao) => (
            <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} mostrarMercado />
          ))}
        </>
      ) : null}

      {dados.listasPopulares.length > 0 ? (
        <>
          <Secao titulo="Listas populares" acao={{ titulo: 'Ver mais', aoPressionar: () => router.push({ pathname: '/busca', params: { aba: 'listas' } }) }} />
          {dados.listasPopulares.map((lista) => (
            <ListaCartao key={lista.id} lista={lista} aoPressionar={() => router.push(`/lista/${lista.id}`)} />
          ))}
        </>
      ) : null}

      {dados.melhoresAvaliados.length > 0 ? (
        <>
          <Secao titulo="Mais bem avaliados" acao={{ titulo: 'Ranking', aoPressionar: () => router.push({ pathname: '/busca', params: { ordem: 'RANKING' } }) }} />
          <LinhaDeCapas
            itens={dados.melhoresAvaliados}
            mercadoDe={(mercado) => mercado}
            notaDe={(mercado) => (mercado.poucasAvaliacoes ? null : mercado.notaGeral)}
            aoPressionar={(mercado) => abrirMercado(mercado.id)}
          />
        </>
      ) : null}

      {dados.membrosEmDestaque.length > 0 ? (
        <>
          <Secao titulo="Quem está bipando" />
          {dados.membrosEmDestaque.map((membro) => (
            <MembroLinha key={membro.id} membro={membro} euId={usuario?.id} />
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

function Atalho({ icone, rotulo, aoPressionar }: { icone: NomeIcone; rotulo: string; aoPressionar: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={aoPressionar} style={({ pressed }) => [estilos.atalho, pressed && estilos.pressionado]}>
      <Icone nome={icone} cor={cores.laser} />
      <Text style={estilos.atalhoTexto}>{rotulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
    paddingBottom: espaco.xxl,
  },
  pressionado: {
    opacity: 0.85,
  },
  atalhos: {
    flexDirection: 'row',
    gap: espaco.sm,
  },
  atalho: {
    flex: 1,
    minHeight: tamanho.toque + espaco.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.xs,
    borderRadius: raio.md,
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.cartao,
  },
  atalhoTexto: {
    fontSize: texto.pequeno,
    fontWeight: '600',
    color: cores.tinta,
  },
  vazio: {
    fontSize: texto.corpo,
    color: cores.suave,
  },
  convite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    padding: espaco.lg,
    borderRadius: raio.lg,
    backgroundColor: cores.laserSuave,
  },
  conviteTexto: {
    flex: 1,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
});
