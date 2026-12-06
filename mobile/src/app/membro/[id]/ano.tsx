import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { SeuAno } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { MercadoCapa } from '@/components/capas';
import { AvaliacaoCartao } from '@/components/cartoes';
import { Barras, Histograma } from '@/components/graficos';
import { Icone } from '@/components/Icone';
import { Aviso, Carregando, Cartao, Picote, Secao } from '@/components/ui';
import { anoAtual, formatarNota } from '@/format';
import { cores, espaco, fonte, tamanho, texto } from '@/theme';

const MESES = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const DIAS_EXTENSO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export default function SeuAnoTela() {
  const parametros = useLocalSearchParams<{ id: string; ano?: string }>();
  const membroId = Number(parametros.id);
  const { usuario } = useAuth();
  const [ano, setAno] = useState(Number(parametros.ano ?? anoAtual()));
  const [dados, setDados] = useState<SeuAno | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setDados(null);
    try {
      setDados(await api.seuAno(membroId, ano));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível montar o resumo do ano.');
    }
  }, [membroId, ano]);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  const titulo = usuario?.id === membroId ? `Seu ${ano} no mercado` : `${ano} no mercado`;

  const seletor = (
    <View style={estilos.seletor}>
      <Pressable accessibilityRole="button" accessibilityLabel="Ano anterior" onPress={() => setAno(ano - 1)} hitSlop={12}>
        <Icone nome="chevron-back" cor={cores.laser} />
      </Pressable>
      <Text style={estilos.ano}>{ano}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Próximo ano"
        disabled={ano >= anoAtual()}
        onPress={() => setAno(ano + 1)}
        hitSlop={12}
        style={{ opacity: ano >= anoAtual() ? 0.3 : 1 }}
      >
        <Icone nome="chevron-forward" cor={cores.laser} />
      </Pressable>
    </View>
  );

  if (!dados) {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen options={{ title: titulo }} />
        {seletor}
        {erro ? <Aviso titulo="Algo deu errado" mensagem={erro} acao={{ titulo: 'Tentar de novo', aoPressionar: carregar }} /> : <Carregando />}
      </View>
    );
  }

  if (dados.visitas === 0) {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen options={{ title: titulo }} />
        {seletor}
        <Aviso titulo={`Nenhuma visita em ${ano}`} mensagem="As visitas registradas no diário aparecem aqui no fim do ano." />
      </View>
    );
  }

  const diaFavorito = dados.porDiaDaSemana.indexOf(Math.max(...dados.porDiaDaSemana));

  return (
    <ScrollView contentContainerStyle={estilos.conteudo}>
      <Stack.Screen options={{ title: titulo }} />
      {seletor}

      <View style={estilos.cupom} accessible accessibilityLabel={`Cupom do ano ${ano}: ${dados.visitas} idas ao mercado, ${dados.mercadosDistintos} mercados diferentes, nota média ${formatarNota(dados.notaMedia)}`}>
        <Text style={estilos.cupomTopo}>BIPE · CUPOM DO ANO</Text>
        <Text style={estilos.cupomSub}>{ano === anoAtual() ? `01/01 A ${hojeCurto()}/${ano}` : `01/01 A 31/12/${ano}`}</Text>
        <Picote estilo={estilos.cupomPicote} />
        <LinhaCupom rotulo="IDAS AO MERCADO" valor={dados.visitas} />
        <LinhaCupom rotulo="MERCADOS DIFERENTES" valor={dados.mercadosDistintos} />
        <LinhaCupom rotulo="PRIMEIRAS VISITAS" valor={dados.mercadosNovos} />
        <LinhaCupom rotulo="REVISITAS" valor={dados.revisitas} />
        <LinhaCupom rotulo="RESENHAS ESCRITAS" valor={dados.resenhas} />
        <LinhaCupom rotulo="DIAS DE MERCADO" valor={dados.diasDeMercado} />
        <LinhaCupom rotulo="NOTA MÉDIA" valor={`${formatarNota(dados.notaMedia)} ★`} />
        <Picote estilo={estilos.cupomPicote} />
        <View style={estilos.cupomTotal}>
          <Text style={estilos.cupomTotalRotulo}>TOTAL DE BIPES</Text>
          <Text style={estilos.cupomTotalValor}>{dados.visitas}</Text>
        </View>
        <CodigoDeBarras semente={ano * 31 + dados.visitas} />
        <Text style={estilos.cupomRodape}>OBRIGADO PELA PREFERÊNCIA</Text>
      </View>

      <Secao titulo="Mês a mês" />
      <Cartao>
        <Barras valores={dados.porMes} rotulos={MESES} />
      </Cartao>

      <Secao titulo="Dia da semana" />
      <Cartao>
        <Barras valores={dados.porDiaDaSemana} rotulos={DIAS} cor={cores.quero} />
        <Text style={estilos.legenda}>Dia preferido: {DIAS_EXTENSO[diaFavorito]}</Text>
      </Cartao>

      {dados.maisVisitados.length > 0 ? (
        <>
          <Secao titulo="Mais visitados" />
          <View style={estilos.capas}>
            {dados.maisVisitados.map((item) => (
              <MercadoCapa
                key={item.mercado.id}
                mercado={item.mercado}
                largura={tamanho.favorito}
                legenda={`${item.vezes}×`}
                aoPressionar={() => router.push(`/mercado/${item.mercado.id}`)}
              />
            ))}
          </View>
        </>
      ) : null}

      <Secao titulo="Suas notas" />
      <Cartao>
        <Histograma distribuicao={dados.distribuicaoNotas} cor={cores.estrela} />
      </Cartao>

      {dados.marcas.length > 0 ? (
        <>
          <Secao titulo="Redes favoritas" />
          {dados.marcas.map((marca, indice) => (
            <Ranking key={marca.nome} posicao={indice + 1} nome={marca.nome} qtd={marca.qtd} />
          ))}
        </>
      ) : null}

      {dados.tags.length > 0 ? (
        <>
          <Secao titulo="Tags que você mais usou" />
          <View style={estilos.tags}>
            {dados.tags.map((tag) => (
              <Text key={tag.nome} style={estilos.tag}>
                #{tag.nome} <Text style={estilos.tagQtd}>{tag.qtd}</Text>
              </Text>
            ))}
          </View>
        </>
      ) : null}

      {dados.melhores.length > 0 ? (
        <>
          <Secao titulo="As melhores visitas" />
          {dados.melhores.map((avaliacao) => (
            <AvaliacaoCartao key={avaliacao.id} avaliacao={avaliacao} mostrarMercado />
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

function hojeCurto(): string {
  const hoje = new Date();
  return `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}`;
}

function LinhaCupom({ rotulo, valor }: { rotulo: string; valor: number | string }) {
  return (
    <View style={estilos.linhaCupom}>
      <Text style={estilos.linhaCupomRotulo}>{rotulo}</Text>
      <View style={estilos.pontilhado}>
        <View style={estilos.pontilhadoLinha} />
      </View>
      <Text style={estilos.linhaCupomValor}>{valor}</Text>
    </View>
  );
}

function CodigoDeBarras({ semente }: { semente: number }) {
  const barras = Array.from({ length: 34 }, (_, indice) => 1 + ((semente * (indice + 7) * 2654435761) >>> 0) % 4);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={estilos.codigo}>
      {barras.map((largura, indice) => (
        <View key={indice} style={[estilos.barraCodigo, { width: largura }]} />
      ))}
    </View>
  );
}

function Ranking({ posicao, nome, qtd }: { posicao: number; nome: string; qtd: number }) {
  return (
    <View style={estilos.ranking}>
      <Text style={estilos.rankingPosicao}>{posicao}</Text>
      <Text style={estilos.rankingNome}>{nome}</Text>
      <Text style={estilos.rankingQtd}>{qtd}×</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  cupom: {
    padding: espaco.lg + espaco.xs,
    backgroundColor: cores.cartao,
    borderWidth: 1,
    borderColor: cores.linha,
    borderRadius: espaco.xs,
  },
  cupomTopo: {
    fontFamily: fonte.monoNegrito,
    fontSize: texto.pequeno,
    letterSpacing: 1,
    color: cores.tinta,
    textAlign: 'center',
  },
  cupomSub: {
    fontFamily: fonte.mono,
    fontSize: texto.mini + 1,
    color: cores.suave,
    textAlign: 'center',
    marginTop: espaco.xs,
  },
  cupomPicote: {
    marginTop: espaco.md,
    marginBottom: espaco.sm,
  },
  linhaCupom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espaco.xs,
    marginTop: espaco.sm,
  },
  linhaCupomRotulo: {
    fontFamily: fonte.mono,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  pontilhado: {
    flex: 1,
    height: 2,
    overflow: 'hidden',
    marginBottom: espaco.xs,
  },
  pontilhadoLinha: {
    height: espaco.sm,
    borderWidth: 2,
    borderColor: cores.linha,
    borderStyle: 'dotted',
  },
  linhaCupomValor: {
    fontFamily: fonte.monoNegrito,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  cupomTotal: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  cupomTotalRotulo: {
    fontFamily: fonte.monoNegrito,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  cupomTotalValor: {
    fontFamily: fonte.titulo,
    fontSize: texto.numero,
    color: cores.laser,
  },
  codigo: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: espaco.xs / 2,
    height: tamanho.toque - espaco.xs,
    marginTop: espaco.md,
  },
  barraCodigo: {
    backgroundColor: cores.tinta,
  },
  cupomRodape: {
    fontFamily: fonte.mono,
    fontSize: texto.mini,
    color: cores.suave,
    textAlign: 'center',
    marginTop: espaco.sm,
  },
  conteudo: {
    padding: espaco.lg,
    paddingBottom: espaco.xxl,
  },
  seletor: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.xl,
    paddingVertical: espaco.md,
  },
  ano: {
    fontFamily: fonte.titulo,
    fontSize: texto.titulo,
    color: cores.tinta,
  },
  legenda: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.md,
  },
  capas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaco.md,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaco.md,
  },
  tag: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.corpo,
    color: cores.quero,
  },
  tagQtd: {
    fontFamily: fonte.mono,
    color: cores.suave,
  },
  ranking: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: espaco.sm,
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
  },
  rankingPosicao: {
    fontFamily: fonte.titulo,
    width: espaco.xl,
    fontSize: texto.subtitulo,
    color: cores.laser,
  },
  rankingNome: {
    fontFamily: fonte.corpo,
    flex: 1,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  rankingQtd: {
    fontFamily: fonte.mono,
    fontSize: texto.pequeno,
    color: cores.suave,
  },
});
