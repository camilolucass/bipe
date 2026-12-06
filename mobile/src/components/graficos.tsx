import { StyleSheet, Text, View } from 'react-native';

import { cores, espaco, fonte, raio, texto } from '@/theme';

const ALTURA = 72;

export function Histograma({ distribuicao, cor = cores.laser }: { distribuicao: Record<string, number>; cor?: string }) {
  const faixas = Object.entries(distribuicao);
  const maior = Math.max(1, ...faixas.map(([, qtd]) => qtd));
  const total = faixas.reduce((soma, [, qtd]) => soma + qtd, 0);
  return (
    <View accessible accessibilityLabel={`Distribuição de ${total} notas de meia a cinco estrelas`}>
      <View style={estilos.barras}>
        {faixas.map(([faixa, qtd]) => (
          <View key={faixa} style={estilos.coluna}>
            <View style={estilos.trilho}>
              <View style={[estilos.barra, { height: `${(qtd / maior) * 100}%`, backgroundColor: cor }]} />
            </View>
          </View>
        ))}
      </View>
      <View style={estilos.eixo}>
        <Text style={estilos.rotulo}>½★</Text>
        <Text style={estilos.rotulo}>★★★★★</Text>
      </View>
    </View>
  );
}

export function Barras({ valores, rotulos, cor = cores.laser }: { valores: number[]; rotulos: string[]; cor?: string }) {
  const maior = Math.max(1, ...valores);
  return (
    <View style={estilos.barras}>
      {valores.map((valor, indice) => (
        <View key={rotulos[indice]} style={estilos.coluna} accessible accessibilityLabel={`${rotulos[indice]}: ${valor}`}>
          <Text style={estilos.valor}>{valor > 0 ? valor : ''}</Text>
          <View style={estilos.trilho}>
            <View style={[estilos.barra, { height: `${(valor / maior) * 100}%`, backgroundColor: cor }]} />
          </View>
          <Text style={estilos.rotulo}>{rotulos[indice]}</Text>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  barras: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  coluna: {
    flex: 1,
    alignItems: 'center',
  },
  trilho: {
    width: '72%',
    height: ALTURA,
    justifyContent: 'flex-end',
  },
  barra: {
    width: '100%',
    minHeight: 2,
    borderTopLeftRadius: raio.sm / 2,
    borderTopRightRadius: raio.sm / 2,
  },
  eixo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: espaco.xs,
  },
  rotulo: {
    fontFamily: fonte.mono,
    fontSize: texto.mini,
    color: cores.suave,
    marginTop: espaco.xs,
  },
  valor: {
    fontFamily: fonte.mono,
    fontSize: texto.mini,
    color: cores.suave,
    marginBottom: espaco.xs / 2,
  },
});
