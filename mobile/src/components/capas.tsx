import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import type { ListaResumo, MercadoMini } from '@/api/types';
import { Estrelas } from '@/components/Estrelas';
import { Icone } from '@/components/Icone';
import { indiceDe, iniciais, plural } from '@/format';
import { cores, espaco, fonte, raio, tamanho, texto } from '@/theme';

export function corDaCapa(mercado: MercadoMini): string {
  return cores.capas[indiceDe(mercado.nome, cores.capas.length)];
}

interface MercadoCapaProps {
  mercado: MercadoMini;
  largura?: number;
  nota?: number | null;
  curtiu?: boolean;
  legenda?: string;
  aoPressionar?: () => void;
}

export function MercadoCapa({ mercado, largura = tamanho.capa, nota, curtiu, legenda, aoPressionar }: MercadoCapaProps) {
  const sigla = iniciais(mercado.nome);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={mercado.nome}
      disabled={!aoPressionar}
      onPress={aoPressionar}
      style={({ pressed }) => [{ width: largura }, pressed && aoPressionar ? estilos.pressionado : null]}
    >
      <View style={[estilos.capa, { width: largura, height: largura * 1.4, backgroundColor: corDaCapa(mercado) }]}>
        <Text style={[estilos.sigla, { fontSize: largura / 3 }]} numberOfLines={1}>
          {sigla}
        </Text>
        <Text style={estilos.capaNome} numberOfLines={3}>
          {mercado.nome}
        </Text>
      </View>
      {nota !== undefined || curtiu || legenda ? (
        <View style={estilos.rodapeCapa}>
          {nota !== undefined && nota !== null ? <Estrelas nota={nota} tamanho={Math.max(10, largura / 9)} /> : null}
          {curtiu ? <Icone nome="heart" cor={cores.curtido} tamanho={12} /> : null}
          {legenda ? (
            <Text style={estilos.legenda} numberOfLines={1}>
              {legenda}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

interface LinhaDeCapasProps<T> {
  itens: T[];
  mercadoDe: (item: T) => MercadoMini;
  aoPressionar: (item: T) => void;
  notaDe?: (item: T) => number | null;
  legendaDe?: (item: T) => string | undefined;
}

export function LinhaDeCapas<T>({ itens, mercadoDe, aoPressionar, notaDe, legendaDe }: LinhaDeCapasProps<T>) {
  return (
    <FlatList
      horizontal
      data={itens}
      showsHorizontalScrollIndicator={false}
      keyExtractor={(item, indice) => `${mercadoDe(item).id}-${indice}`}
      ItemSeparatorComponent={() => <View style={{ width: espaco.md }} />}
      renderItem={({ item }) => (
        <MercadoCapa
          mercado={mercadoDe(item)}
          nota={notaDe ? notaDe(item) : undefined}
          legenda={legendaDe ? legendaDe(item) : undefined}
          aoPressionar={() => aoPressionar(item)}
        />
      )}
    />
  );
}

export function PilhaDeCapas({ capa }: { capa: MercadoMini[] }) {
  if (capa.length === 0) {
    return (
      <View style={[estilos.pilha, estilos.pilhaVazia]}>
        <Icone nome="list" cor={cores.suave} />
      </View>
    );
  }
  return (
    <View style={estilos.pilha}>
      {capa.slice(0, 5).map((mercado, indice) => (
        <View
          key={mercado.id}
          style={[
            estilos.capaPilha,
            { backgroundColor: corDaCapa(mercado), left: indice * (tamanho.capaPequena / 2.4), zIndex: 10 - indice },
          ]}
        >
          <Text style={estilos.siglaPilha}>{iniciais(mercado.nome)}</Text>
        </View>
      ))}
    </View>
  );
}

export function ListaCartao({ lista, aoPressionar }: { lista: ListaResumo; aoPressionar: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Lista ${lista.titulo}, de ${lista.autor.nomeExibicao}`}
      onPress={aoPressionar}
      style={({ pressed }) => [estilos.lista, pressed && estilos.pressionado]}
    >
      <PilhaDeCapas capa={lista.capa} />
      <View style={estilos.listaTexto}>
        <Text style={estilos.listaTitulo} numberOfLines={2}>
          {lista.titulo}
        </Text>
        <Text style={estilos.listaMeta} numberOfLines={1}>
          {lista.autor.nomeExibicao} · {plural(lista.qtdItens, 'mercado', 'mercados')}
        </Text>
        <View style={estilos.listaContadores}>
          {!lista.publica ? <Icone nome="lock-closed-outline" cor={cores.suave} tamanho={13} /> : null}
          {lista.ranqueada ? <Icone nome="reorder-three-outline" cor={cores.suave} tamanho={14} /> : null}
          <Icone nome={lista.euCurti ? 'heart' : 'heart-outline'} cor={lista.euCurti ? cores.curtido : cores.suave} tamanho={13} />
          <Text style={estilos.listaMeta}>{lista.qtdCurtidas}</Text>
          <Icone nome="chatbubble-outline" cor={cores.suave} tamanho={13} />
          <Text style={estilos.listaMeta}>{lista.qtdComentarios}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  pressionado: {
    opacity: 0.85,
  },
  capa: {
    borderRadius: raio.sm,
    padding: espaco.sm,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  sigla: {
    fontFamily: fonte.negrito,
    color: cores.cartao,
  },
  capaNome: {
    fontFamily: fonte.negrito,
    color: cores.cartao,
    fontSize: texto.mini,
  },
  rodapeCapa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    marginTop: espaco.xs,
  },
  legenda: {
    fontFamily: fonte.mono,
    flexShrink: 1,
    fontSize: texto.mini,
    color: cores.suave,
  },
  pilha: {
    width: tamanho.capaPequena * 2.2,
    height: tamanho.capaPequena,
  },
  pilhaVazia: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raio.sm,
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.fundo,
  },
  capaPilha: {
    position: 'absolute',
    top: 0,
    width: tamanho.capaPequena * 0.72,
    height: tamanho.capaPequena,
    borderRadius: raio.sm,
    borderWidth: 2,
    borderColor: cores.cartao,
    alignItems: 'center',
    justifyContent: 'center',
  },
  siglaPilha: {
    fontFamily: fonte.negrito,
    color: cores.cartao,
    fontSize: texto.pequeno,
  },
  lista: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.cartao,
    borderRadius: raio.lg,
    borderWidth: 1,
    borderColor: cores.linha,
    padding: espaco.md,
    marginBottom: espaco.md,
  },
  listaTexto: {
    flex: 1,
    marginLeft: espaco.md,
  },
  listaTitulo: {
    fontFamily: fonte.negrito,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  listaMeta: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
  },
  listaContadores: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    marginTop: espaco.xs,
  },
});
