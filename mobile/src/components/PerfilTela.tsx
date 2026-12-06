import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { Perfil } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { ListaCartao, MercadoCapa } from '@/components/capas';
import { AvaliacaoCartao } from '@/components/cartoes';
import { Histograma } from '@/components/graficos';
import { Icone, type NomeIcone } from '@/components/Icone';
import { Avatar, BotaoSeguir } from '@/components/social';
import { Aviso, Botao, Carregando, Cartao, Secao } from '@/components/ui';
import { anoAtual, local } from '@/format';
import { cores, entrelinha, espaco, fonte, tamanho, texto } from '@/theme';

export function PerfilTela({ membroId }: { membroId: number }) {
  const { usuario, sair } = useAuth();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setPerfil(await api.perfil(membroId));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível abrir este perfil.');
    }
  }, [membroId]);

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

  if (!perfil) {
    return erro ? (
      <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: atualizar }} />
    ) : (
      <Carregando />
    );
  }

  const { membro } = perfil;
  const eu = membro.id === usuario?.id;
  const est = membro.estatisticas;
  const secao = (nome: string) => () => router.push(`/membro/${membro.id}/${nome}`);
  const vagas = Array.from({ length: 4 }, (_, indice) => perfil.favoritos[indice] ?? null);

  return (
    <ScrollView
      contentContainerStyle={estilos.conteudo}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.laser} />}
    >
      <Stack.Screen options={{ title: membro.nomeExibicao }} />
      <View style={estilos.topo}>
        <Avatar autor={membro} tamanho={tamanho.avatar * 2} />
        <View style={estilos.topoTexto}>
          <Text style={estilos.nome}>{membro.nomeExibicao}</Text>
          {membro.cidade || membro.uf ? <Text style={estilos.meta}>{local(membro.cidade, membro.uf)}</Text> : null}
          {membro.meSegue && !eu ? <Text style={estilos.segueVoce}>Segue você</Text> : null}
        </View>
      </View>
      {membro.bio ? <Text style={estilos.bio}>{membro.bio}</Text> : null}
      <View style={estilos.acoesTopo}>
        {eu ? (
          <Botao titulo="Editar perfil" variante="secundario" aoPressionar={() => router.push('/perfil/editar')} estilo={{ flex: 1 }} />
        ) : (
          <BotaoSeguir membroId={membro.id} seguindo={membro.euSigo} aoMudar={() => void carregar()} />
        )}
      </View>

      <View style={estilos.numeros}>
        <Numero valor={est.visitados} rotulo="Mercados" aoPressionar={secao('mercados')} />
        <Numero valor={est.visitadosEsteAno} rotulo="Este ano" aoPressionar={() => router.push({ pathname: '/membro/[id]/ano', params: { id: String(membro.id), ano: String(anoAtual()) } })} />
        <Numero valor={est.listas} rotulo="Listas" aoPressionar={secao('listas')} />
        <Numero valor={est.seguindo} rotulo="Seguindo" aoPressionar={secao('seguindo')} />
        <Numero valor={est.seguidores} rotulo="Seguidores" aoPressionar={secao('seguidores')} />
      </View>

      <Secao titulo="Mercados favoritos" acao={eu ? { titulo: 'Editar', aoPressionar: () => router.push('/perfil/editar') } : undefined} />
      {perfil.favoritos.length === 0 && !eu ? (
        <Text style={estilos.vazio}>Ainda não escolheu favoritos.</Text>
      ) : (
        <View style={estilos.favoritos}>
          {vagas.map((mercado, indice) =>
            mercado ? (
              <MercadoCapa key={mercado.id} mercado={mercado} largura={tamanho.favorito} aoPressionar={() => router.push(`/mercado/${mercado.id}`)} />
            ) : (
              <Pressable
                key={`vaga-${indice}`}
                accessibilityRole="button"
                accessibilityLabel="Escolher favorito"
                disabled={!eu}
                onPress={() => router.push('/perfil/editar')}
                style={estilos.vaga}
              >
                {eu ? <Icone nome="add" cor={cores.suave} /> : null}
              </Pressable>
            ),
          )}
        </View>
      )}

      {perfil.recentes.length > 0 ? (
        <>
          <Secao picote titulo="Atividade recente" acao={{ titulo: 'Diário', aoPressionar: secao('diario') }} />
          <View style={estilos.favoritos}>
            {perfil.recentes.map((avaliacao) => (
              <MercadoCapa
                key={avaliacao.id}
                mercado={{ id: avaliacao.mercadoId, nome: avaliacao.mercadoNome, marca: null }}
                largura={tamanho.favorito}
                nota={avaliacao.notaMedia}
                curtiu={avaliacao.autorCurtiu}
                aoPressionar={() => router.push(`/avaliacao/${avaliacao.id}`)}
              />
            ))}
          </View>
        </>
      ) : null}

      {est.avaliacoes > 0 ? (
        <>
          <Secao picote titulo="Notas" />
          <Cartao>
            <Histograma distribuicao={perfil.distribuicaoNotas} cor={cores.estrela} />
          </Cartao>
        </>
      ) : null}

      {perfil.resenhasPopulares.length > 0 ? (
        <>
          <Secao picote titulo="Resenhas populares" acao={{ titulo: 'Ver todas', aoPressionar: secao('resenhas') }} />
          {perfil.resenhasPopulares.map((avaliacao) => (
            <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} mostrarMercado />
          ))}
        </>
      ) : null}

      {perfil.resenhasRecentes.length > 0 ? (
        <>
          <Secao picote titulo="Resenhas recentes" acao={{ titulo: 'Ver todas', aoPressionar: secao('resenhas') }} />
          {perfil.resenhasRecentes.map((avaliacao) => (
            <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} mostrarMercado />
          ))}
        </>
      ) : null}

      {perfil.listasRecentes.length > 0 ? (
        <>
          <Secao picote titulo="Listas" acao={{ titulo: 'Ver todas', aoPressionar: secao('listas') }} />
          {perfil.listasRecentes.map((lista) => (
            <ListaCartao key={lista.id} lista={lista} aoPressionar={() => router.push(`/lista/${lista.id}`)} />
          ))}
        </>
      ) : null}

      <Secao picote titulo="Mais" />
      <Cartao estilo={estilos.menu}>
        <ItemMenu icone="calendar-outline" rotulo="Diário" valor={est.avaliacoes} aoPressionar={secao('diario')} />
        <ItemMenu icone="chatbubble-outline" rotulo="Resenhas" valor={est.resenhas} aoPressionar={secao('resenhas')} />
        <ItemMenu icone="eye-outline" rotulo="Mercados visitados" valor={est.visitados} aoPressionar={secao('mercados')} />
        <ItemMenu icone="time-outline" rotulo="Quero conhecer" valor={est.queroConhecer} aoPressionar={secao('quero-conhecer')} />
        <ItemMenu icone="list" rotulo="Listas" valor={est.listas} aoPressionar={secao('listas')} />
        <ItemMenu icone="heart-outline" rotulo="Curtidas" valor={est.curtidos} aoPressionar={secao('curtidas')} />
        <ItemMenu icone="pulse-outline" rotulo="Atividade" aoPressionar={secao('atividade')} />
        <ItemMenu
          icone="star"
          rotulo={`Seu ano no mercado ${anoAtual()}`}
          ultimo
          aoPressionar={() => router.push({ pathname: '/membro/[id]/ano', params: { id: String(membro.id), ano: String(anoAtual()) } })}
        />
      </Cartao>

      {eu ? <Botao titulo="Sair da conta" variante="texto" aoPressionar={() => void sair()} estilo={{ marginTop: espaco.xl }} /> : null}
    </ScrollView>
  );
}

function Numero({ valor, rotulo, aoPressionar }: { valor: number; rotulo: string; aoPressionar: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={aoPressionar} style={({ pressed }) => [estilos.numero, pressed && estilos.pressionado]}>
      <Text style={estilos.numeroValor}>{valor}</Text>
      <Text style={estilos.numeroRotulo}>{rotulo}</Text>
    </Pressable>
  );
}

function ItemMenu({
  icone,
  rotulo,
  valor,
  ultimo,
  aoPressionar,
}: {
  icone: NomeIcone;
  rotulo: string;
  valor?: number;
  ultimo?: boolean;
  aoPressionar: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={aoPressionar}
      style={({ pressed }) => [estilos.item, !ultimo && estilos.itemDivisor, pressed && estilos.pressionado]}
    >
      <Icone nome={icone} cor={cores.suave} tamanho={18} />
      <Text style={estilos.itemRotulo}>{rotulo}</Text>
      {valor !== undefined ? <Text style={estilos.itemValor}>{valor}</Text> : null}
      <Icone nome="chevron-forward" cor={cores.linha} tamanho={16} />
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
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topoTexto: {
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
    fontSize: texto.corpo,
    color: cores.suave,
    marginTop: espaco.xs,
  },
  segueVoce: {
    fontFamily: fonte.negrito,
    alignSelf: 'flex-start',
    fontSize: texto.mini,
    color: cores.suave,
    borderWidth: 1,
    borderColor: cores.linha,
    borderRadius: espaco.xs,
    paddingHorizontal: espaco.xs,
    marginTop: espaco.xs,
  },
  bio: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.tinta,
    lineHeight: entrelinha.corpo,
    marginTop: espaco.md,
  },
  acoesTopo: {
    flexDirection: 'row',
    marginTop: espaco.lg,
  },
  numeros: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: espaco.lg,
    paddingVertical: espaco.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: cores.linha,
  },
  numero: {
    alignItems: 'center',
    flex: 1,
  },
  numeroValor: {
    fontFamily: fonte.titulo,
    fontSize: texto.subtitulo,
    color: cores.tinta,
  },
  numeroRotulo: {
    fontFamily: fonte.corpo,
    fontSize: texto.mini,
    color: cores.suave,
    marginTop: espaco.xs / 2,
  },
  favoritos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  vaga: {
    width: tamanho.favorito,
    height: tamanho.favorito * 1.4,
    borderRadius: espaco.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: cores.linha,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vazio: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.suave,
  },
  menu: {
    paddingVertical: 0,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: tamanho.toque,
    gap: espaco.md,
  },
  itemDivisor: {
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
  },
  itemRotulo: {
    fontFamily: fonte.corpo,
    flex: 1,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  itemValor: {
    fontFamily: fonte.mono,
    fontSize: texto.pequeno,
    color: cores.suave,
  },
});
