import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api/client';
import type { Interacao, MercadoDetalhe, OrdemAvaliacoes } from '@/api/types';
import { corDaCapa, LinhaDeCapas, ListaCartao, MercadoCapa } from '@/components/capas';
import { AvaliacaoCartao } from '@/components/cartoes';
import { Estrelas } from '@/components/Estrelas';
import { Histograma } from '@/components/graficos';
import { Icone, type NomeIcone } from '@/components/Icone';
import { abrirMembro, Avatar } from '@/components/social';
import { Aviso, Botao, Carregando, Cartao, Secao } from '@/components/ui';
import { formatarDistancia, formatarNota, local, plural } from '@/format';
import { cores, espaco, fonte, tamanho, texto } from '@/theme';

const TIPOS: Record<string, string> = {
  SUPERMERCADO: 'Supermercado',
  MINIMERCADO: 'Minimercado',
  ATACAREJO: 'Atacarejo',
};

export default function Mercado() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const mercadoId = Number(id);
  const insets = useSafeAreaInsets();
  const [mercado, setMercado] = useState<MercadoDetalhe | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setMercado(await api.mercado(mercadoId));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível abrir este mercado.');
    }
  }, [mercadoId]);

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

  async function alternar(campo: keyof Interacao) {
    if (!mercado?.minhaInteracao) return;
    const anterior = mercado.minhaInteracao;
    const valor = !anterior[campo];
    setMercado({ ...mercado, minhaInteracao: { ...anterior, [campo]: valor } });
    try {
      const nova = await api.interagir(mercado.id, { [campo]: valor });
      setMercado((atual) => (atual && atual.minhaInteracao ? { ...atual, minhaInteracao: { ...atual.minhaInteracao, ...nova } } : atual));
      void carregar();
    } catch (e) {
      setMercado((atual) => (atual ? { ...atual, minhaInteracao: anterior } : atual));
      Alert.alert('Não deu certo', e instanceof ApiError ? e.message : 'Tente de novo.');
    }
  }

  if (!mercado) {
    return erro ? (
      <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: atualizar }} />
    ) : (
      <Carregando />
    );
  }

  const { estatisticas, contadores, minhaInteracao: minha } = mercado;
  const aberto = mercado.status === 'ATIVO';
  const verTodas = (ordem: OrdemAvaliacoes) => () =>
    router.push({ pathname: '/mercado/[id]/avaliacoes', params: { id: String(mercado.id), ordem, nome: mercado.nome } });
  const bipar = () => router.push({ pathname: '/avaliar/[id]', params: { id: String(mercado.id), nome: mercado.nome } });

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: mercado.nome }} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: tamanho.rodape + insets.bottom }}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
      >
        <View style={[estilos.faixa, { backgroundColor: corDaCapa(mercado) }]} />
        <View style={estilos.cabecalho}>
          <MercadoCapa mercado={mercado} largura={tamanho.capa} />
          <View style={estilos.cabecalhoTexto}>
            <Text style={estilos.nome}>{mercado.nome}</Text>
            <Text style={estilos.meta}>{[mercado.marca, mercado.tipo ? TIPOS[mercado.tipo] : null].filter(Boolean).join(' · ')}</Text>
            <Text style={estilos.meta}>{local(mercado.cidade, mercado.uf, mercado.bairro)}</Text>
            {!aberto ? <Text style={estilos.fechado}>Este mercado está fechado.</Text> : null}
          </View>
        </View>

        <View style={estilos.contadores}>
          <Contador icone="eye" cor={cores.visitado} valor={contadores.visitas} rotulo="visitaram" />
          <Contador icone="heart" cor={cores.curtido} valor={contadores.curtidas} rotulo="curtiram" />
          <Contador icone="list" cor={cores.tinta} valor={contadores.listas} rotulo="listas" />
          <Contador icone="time" cor={cores.quero} valor={contadores.queremConhecer} rotulo="querem ir" />
        </View>

        <View style={estilos.corpo}>
          {minha ? (
            <Cartao estilo={estilos.acoes}>
              <View style={estilos.botoesAcao}>
                <BotaoAcao icone={minha.visitado ? 'eye' : 'eye-outline'} rotulo={minha.visitado ? 'Visitei' : 'Visitar'} ativo={minha.visitado} cor={cores.visitado} aoPressionar={() => void alternar('visitado')} />
                <BotaoAcao icone={minha.curtido ? 'heart' : 'heart-outline'} rotulo={minha.curtido ? 'Curti' : 'Curtir'} ativo={minha.curtido} cor={cores.curtido} aoPressionar={() => void alternar('curtido')} />
                <BotaoAcao icone={minha.queroConhecer ? 'time' : 'time-outline'} rotulo="Quero ir" ativo={minha.queroConhecer} cor={cores.quero} aoPressionar={() => void alternar('queroConhecer')} />
                <BotaoAcao
                  icone="add"
                  rotulo="Lista"
                  ativo={false}
                  cor={cores.tinta}
                  aoPressionar={() => router.push({ pathname: '/lista/adicionar', params: { mercadoId: String(mercado.id), nome: mercado.nome } })}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={minha.minhaAvaliacaoId ? () => router.push(`/avaliacao/${minha.minhaAvaliacaoId}`) : bipar}
                style={({ pressed }) => [estilos.minhaNota, pressed && estilos.pressionado]}
              >
                <Text style={estilos.minhaNotaRotulo}>{minha.minhaNota === null ? 'Dê sua nota' : 'Sua nota'}</Text>
                <Estrelas nota={minha.minhaNota} tamanho={22} />
                {minha.minhasVisitas > 1 ? <Text style={estilos.minhaNotaRotulo}>{plural(minha.minhasVisitas, 'visita', 'visitas')}</Text> : null}
              </Pressable>
            </Cartao>
          ) : null}

          <Secao titulo="Notas" />
          <Cartao>
            <View style={estilos.notaLinha}>
              <View style={estilos.notaGeral}>
                <Text style={estilos.notaNumero}>{estatisticas.poucasAvaliacoes ? '–' : formatarNota(estatisticas.notaGeral)}</Text>
                <Estrelas nota={estatisticas.poucasAvaliacoes ? null : estatisticas.notaGeral} tamanho={14} />
                <Text style={estilos.notaQtd}>
                  {estatisticas.qtdAvaliacoes === 0
                    ? 'Sem notas ainda'
                    : estatisticas.poucasAvaliacoes
                      ? `Poucas notas (${estatisticas.qtdAvaliacoes})`
                      : plural(estatisticas.qtdAvaliacoes, 'nota', 'notas')}
                </Text>
              </View>
              <View style={estilos.histograma}>
                <Histograma distribuicao={mercado.distribuicaoEstrelas} cor={cores.estrela} />
              </View>
            </View>
            <View style={estilos.topicos}>
              <BarraTopico rotulo="Atendimento" nota={estatisticas.notaAtendimento} />
              <BarraTopico rotulo="Limpeza" nota={estatisticas.notaLimpeza} />
              <BarraTopico rotulo="Qualidade" nota={estatisticas.notaQualidade} />
            </View>
          </Cartao>

          {mercado.tagsPopulares.length > 0 ? (
            <View style={estilos.tags}>
              {mercado.tagsPopulares.map((tag) => (
                <Text key={tag} style={estilos.tag}>
                  #{tag}
                </Text>
              ))}
            </View>
          ) : null}

          {mercado.amigos.length > 0 ? (
            <>
              <Secao titulo="Amigos que foram" />
              <FlatList
                horizontal
                data={mercado.amigos}
                keyExtractor={(item) => String(item.amigo.id)}
                showsHorizontalScrollIndicator={false}
                ItemSeparatorComponent={() => <View style={{ width: espaco.md }} />}
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${item.amigo.nomeExibicao}${item.nota !== null ? `, nota ${formatarNota(item.nota)}` : ''}`}
                    onPress={() => (item.avaliacaoId ? router.push(`/avaliacao/${item.avaliacaoId}`) : abrirMembro(item.amigo.id))}
                    style={estilos.amigo}
                  >
                    <Avatar autor={item.amigo} tamanho={tamanho.toque} />
                    <View style={estilos.amigoNota}>
                      {item.nota !== null ? <Estrelas nota={item.nota} tamanho={9} /> : <Icone nome="eye" cor={cores.visitado} tamanho={12} />}
                    </View>
                    <View style={estilos.amigoIcones}>
                      {item.curtiu ? <Icone nome="heart" cor={cores.curtido} tamanho={11} /> : null}
                      {item.temResenha ? <Icone nome="chatbubble-outline" cor={cores.suave} tamanho={11} /> : null}
                    </View>
                  </Pressable>
                )}
              />
            </>
          ) : null}

          {mercado.avaliacoesDeAmigos.length > 0 ? (
            <>
              <Secao titulo="Resenhas de amigos" acao={{ titulo: 'Ver todas', aoPressionar: verTodas('AMIGOS') }} />
              {mercado.avaliacoesDeAmigos.map((avaliacao) => (
                <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} />
              ))}
            </>
          ) : null}

          <Secao titulo="Resenhas populares" acao={mercado.avaliacoesPopulares.length > 0 ? { titulo: 'Ver todas', aoPressionar: verTodas('POPULARES') } : undefined} />
          {mercado.avaliacoesPopulares.length === 0 ? (
            <Text style={estilos.vazio}>Ninguém escreveu sobre este mercado ainda. Que tal ser o primeiro?</Text>
          ) : (
            mercado.avaliacoesPopulares.map((avaliacao) => <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} />)
          )}

          {mercado.avaliacoesRecentes.length > mercado.avaliacoesPopulares.length ? (
            <>
              <Secao titulo="Resenhas recentes" acao={{ titulo: 'Ver todas', aoPressionar: verTodas('RECENTES') }} />
              {mercado.avaliacoesRecentes
                .filter((avaliacao) => !mercado.avaliacoesPopulares.some((popular) => popular.id === avaliacao.id))
                .map((avaliacao) => (
                  <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} />
                ))}
            </>
          ) : null}

          {mercado.listas.length > 0 ? (
            <>
              <Secao titulo="Aparece nas listas" />
              {mercado.listas.map((lista) => (
                <ListaCartao key={lista.id} lista={lista} aoPressionar={() => router.push(`/lista/${lista.id}`)} />
              ))}
            </>
          ) : null}

          {mercado.parecidos.length > 0 ? (
            <>
              <Secao titulo="Por perto" />
              <LinhaDeCapas
                itens={mercado.parecidos}
                mercadoDe={(item) => item}
                legendaDe={(item) => formatarDistancia(item.distanciaMetros)}
                notaDe={(item) => (item.poucasAvaliacoes ? null : item.notaGeral)}
                aoPressionar={(item) => router.push(`/mercado/${item.id}`)}
              />
            </>
          ) : null}

          <Secao titulo="Endereço" />
          <Text style={estilos.endereco}>
            {[mercado.endereco, local(mercado.cidade, mercado.uf, mercado.bairro), mercado.cep].filter(Boolean).join('\n')}
          </Text>
          <Text style={estilos.atribuicao}>Dados do mercado © OpenStreetMap contributors</Text>
        </View>
      </ScrollView>

      {aberto ? (
        <View style={[estilos.rodape, { paddingBottom: espaco.md + insets.bottom }]}>
          <Botao titulo={minha?.visitado ? 'Bipar de novo' : 'Bipar este mercado'} aoPressionar={bipar} />
        </View>
      ) : null}
    </View>
  );
}

function Contador({ icone, cor, valor, rotulo }: { icone: NomeIcone; cor: string; valor: number; rotulo: string }) {
  return (
    <View style={estilos.contador} accessible accessibilityLabel={`${valor} ${rotulo}`}>
      <Icone nome={icone} cor={cor} tamanho={14} />
      <Text style={estilos.contadorValor}>{valor}</Text>
      <Text style={estilos.contadorRotulo}>{rotulo}</Text>
    </View>
  );
}

function BotaoAcao({
  icone,
  rotulo,
  ativo,
  cor,
  aoPressionar,
}: {
  icone: NomeIcone;
  rotulo: string;
  ativo: boolean;
  cor: string;
  aoPressionar: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ selected: ativo }}
      onPress={aoPressionar}
      style={({ pressed }) => [estilos.botaoAcao, pressed && estilos.pressionado]}
    >
      <Icone nome={icone} cor={ativo ? cor : cores.suave} tamanho={28} />
      <Text style={[estilos.botaoAcaoRotulo, ativo && { color: cor }]}>{rotulo}</Text>
    </Pressable>
  );
}

function BarraTopico({ rotulo, nota }: { rotulo: string; nota: number | null }) {
  const largura = nota === null ? 0 : (nota / 5) * 100;
  return (
    <View style={estilos.topico}>
      <Text style={estilos.topicoRotulo}>{rotulo}</Text>
      <View style={estilos.trilho}>
        <View style={[estilos.barra, { width: `${largura}%` }]} />
      </View>
      <Text style={estilos.topicoNota}>{formatarNota(nota)}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  pressionado: {
    opacity: 0.85,
  },
  faixa: {
    height: tamanho.capa,
    opacity: 0.9,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: espaco.lg,
    marginTop: -tamanho.capa / 2,
  },
  cabecalhoTexto: {
    flex: 1,
    marginLeft: espaco.lg,
  },
  nome: {
    fontFamily: fonte.titulo,
    fontSize: texto.titulo,
    color: cores.tinta,
  },
  meta: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.xs,
  },
  fechado: {
    fontFamily: fonte.seminegrito,
    marginTop: espaco.sm,
    color: cores.erro,
  },
  contadores: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: espaco.sm,
    columnGap: espaco.md,
    paddingHorizontal: espaco.lg,
    marginTop: espaco.lg,
  },
  contador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
  },
  contadorValor: {
    fontFamily: fonte.monoNegrito,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  contadorRotulo: {
    fontFamily: fonte.corpo,
    fontSize: texto.mini + 1,
    color: cores.suave,
  },
  corpo: {
    paddingHorizontal: espaco.lg,
  },
  acoes: {
    marginTop: espaco.lg,
  },
  botoesAcao: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  botaoAcao: {
    alignItems: 'center',
    minWidth: tamanho.toque + espaco.lg,
    gap: espaco.xs,
  },
  botaoAcaoRotulo: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.mini,
    color: cores.suave,
  },
  minhaNota: {
    alignItems: 'center',
    gap: espaco.xs,
    marginTop: espaco.md,
    paddingTop: espaco.md,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
  },
  minhaNotaRotulo: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
  },
  notaLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.lg,
  },
  notaGeral: {
    alignItems: 'center',
  },
  notaNumero: {
    fontFamily: fonte.titulo,
    fontSize: texto.numero,
    color: cores.tinta,
  },
  notaQtd: {
    fontFamily: fonte.mono,
    fontSize: texto.mini,
    color: cores.suave,
    marginTop: espaco.xs,
  },
  histograma: {
    flex: 1,
  },
  topicos: {
    marginTop: espaco.md,
    paddingTop: espaco.sm,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
  },
  topico: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: espaco.sm,
  },
  topicoRotulo: {
    fontFamily: fonte.corpo,
    width: tamanho.capa - espaco.sm,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  trilho: {
    flex: 1,
    height: espaco.sm,
    borderRadius: espaco.xs,
    backgroundColor: cores.fundo,
    overflow: 'hidden',
  },
  barra: {
    height: '100%',
    backgroundColor: cores.estrela,
    borderRadius: espaco.xs,
  },
  topicoNota: {
    fontFamily: fonte.negrito,
    width: espaco.xxl + espaco.xs,
    textAlign: 'right',
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaco.sm,
    marginTop: espaco.md,
  },
  tag: {
    fontFamily: fonte.medio,
    fontSize: texto.pequeno,
    color: cores.quero,
  },
  amigo: {
    alignItems: 'center',
    width: tamanho.toque + espaco.md,
  },
  amigoNota: {
    marginTop: espaco.xs,
    minHeight: espaco.md,
  },
  amigoIcones: {
    flexDirection: 'row',
    gap: espaco.xs / 2,
    minHeight: espaco.md,
  },
  vazio: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.suave,
  },
  endereco: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  atribuicao: {
    fontFamily: fonte.corpo,
    fontSize: texto.mini,
    color: cores.suave,
    textAlign: 'center',
    marginTop: espaco.xl,
  },
  rodape: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
    backgroundColor: cores.fundo,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
  },
});
