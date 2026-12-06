import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api/client';
import type { Explorar, Piloto } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { LinhaDeCapas, ListaCartao } from '@/components/capas';
import { AvaliacaoCartao } from '@/components/cartoes';
import { Icone, type NomeIcone } from '@/components/Icone';
import { MembroLinha } from '@/components/social';
import { Aviso, Carregando, Secao } from '@/components/ui';
import { formatarNota } from '@/format';
import { cores, espaco, fonte, raio, tamanho, texto } from '@/theme';

export default function Inicio() {
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();
  const [dados, setDados] = useState<Explorar | null>(null);
  const [piloto, setPiloto] = useState<Piloto | null>(null);
  const pilotoGuardado = useRef<Piloto | null>(null);
  const [soPiloto, setSoPiloto] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const regiao = pilotoGuardado.current ?? (await api.piloto());
      pilotoGuardado.current = regiao;
      setPiloto(regiao);
      setDados(await api.explorar(soPiloto ? regiao.uf : null));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar o início.');
    }
  }, [soPiloto]);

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
      contentContainerStyle={[estilos.conteudo, { paddingTop: insets.top + espaco.sm }]}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
    >
      <View style={estilos.topo}>
        <Text style={estilos.marca}>bipe</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={soPiloto ? 'Mostrando a região piloto. Tocar para ver o Brasil todo' : 'Mostrando o Brasil todo. Tocar para ver a região piloto'}
          onPress={() => setSoPiloto(!soPiloto)}
          hitSlop={8}
          style={({ pressed }) => [estilos.regiao, pressed && estilos.pressionado]}
        >
          <Icone nome="location-outline" cor={cores.laser} tamanho={16} />
          <Text style={estilos.regiaoTexto}>{soPiloto && piloto ? `${piloto.cidades.join(' e ')}, ${piloto.uf}` : 'Brasil todo'}</Text>
          <Icone nome="chevron-down" cor={cores.suave} tamanho={14} />
        </Pressable>
      </View>

      <View style={estilos.destaque}>
        <Text accessibilityRole="header" style={estilos.destaqueTitulo}>
          {`Olá, ${usuario?.nomeExibicao.split(' ')[0] ?? ''}.\nOnde foi a compra hoje?`}
        </Text>
        <Text style={estilos.destaqueTexto}>Registre a visita em 3 notas e uma linha, se quiser.</Text>
        <View style={estilos.destaqueAcoes}>
          <Atalho icone="add" rotulo="Bipar um mercado" principal aoPressionar={() => router.push('/bipar')} />
          <Atalho icone="navigate-outline" rotulo="Perto" aoPressionar={() => router.push('/perto')} />
        </View>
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

      <Secao picote titulo="Novidades dos amigos" acao={{ titulo: 'Atividade', aoPressionar: () => router.push('/atividade') }} />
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
          <Secao picote titulo="Resenhas populares" />
          {dados.resenhasPopulares.map((avaliacao) => (
            <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} mostrarMercado />
          ))}
        </>
      ) : null}

      {dados.listasPopulares.length > 0 ? (
        <>
          <Secao picote titulo="Listas populares" acao={{ titulo: 'Ver mais', aoPressionar: () => router.push({ pathname: '/busca', params: { aba: 'listas' } }) }} />
          {dados.listasPopulares.map((lista) => (
            <ListaCartao key={lista.id} lista={lista} aoPressionar={() => router.push(`/lista/${lista.id}`)} />
          ))}
        </>
      ) : null}

      {dados.melhoresAvaliados.length > 0 ? (
        <>
          <Secao picote titulo="Mais bem avaliados" acao={{ titulo: 'Ranking', aoPressionar: () => router.push({ pathname: '/busca', params: { ordem: 'RANKING' } }) }} />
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
          <Secao picote titulo="Quem está bipando" />
          {dados.membrosEmDestaque.map((membro) => (
            <MembroLinha key={membro.id} membro={membro} euId={usuario?.id} />
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

function Atalho({
  icone,
  rotulo,
  principal,
  aoPressionar,
}: {
  icone: NomeIcone;
  rotulo: string;
  principal?: boolean;
  aoPressionar: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={aoPressionar}
      style={({ pressed }) => [estilos.atalho, principal && estilos.atalhoPrincipal, pressed && estilos.pressionado]}
    >
      <Icone nome={icone} cor={cores.cartao} tamanho={18} />
      <Text style={estilos.atalhoTexto}>{rotulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    paddingHorizontal: espaco.lg,
    paddingBottom: espaco.xxl,
  },
  pressionado: {
    opacity: 0.85,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: espaco.md,
  },
  marca: {
    fontFamily: fonte.titulo,
    fontSize: texto.titulo - 2,
    color: cores.tinta,
  },
  regiao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    minHeight: tamanho.toque,
  },
  regiaoTexto: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  destaque: {
    padding: espaco.lg + espaco.xs,
    borderRadius: raio.lg,
    backgroundColor: cores.tinta,
  },
  destaqueTitulo: {
    fontFamily: fonte.titulo,
    fontSize: texto.titulo,
    lineHeight: texto.titulo + espaco.xs,
    color: cores.cartao,
  },
  destaqueTexto: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno + 1,
    color: cores.linha,
    marginTop: espaco.sm,
  },
  destaqueAcoes: {
    flexDirection: 'row',
    gap: espaco.sm,
    marginTop: espaco.lg,
  },
  atalho: {
    flexDirection: 'row',
    minHeight: tamanho.toque,
    paddingHorizontal: espaco.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.sm,
    borderRadius: raio.md,
    borderWidth: 1,
    borderColor: cores.suave,
  },
  atalhoPrincipal: {
    flex: 1,
    borderColor: cores.laser,
    backgroundColor: cores.laser,
  },
  atalhoTexto: {
    fontFamily: fonte.negrito,
    fontSize: texto.corpo,
    color: cores.cartao,
  },
  vazio: {
    fontFamily: fonte.corpo,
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
    fontFamily: fonte.corpo,
    flex: 1,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
});
