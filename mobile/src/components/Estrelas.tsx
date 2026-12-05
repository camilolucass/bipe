import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores } from '@/theme';

interface EstrelaProps {
  preenchimento: 0 | 0.5 | 1;
  tamanho: number;
}

function Estrela({ preenchimento, tamanho }: EstrelaProps) {
  return (
    <View style={{ width: tamanho, height: tamanho * 1.15 }}>
      <Text style={[estilos.glifo, { fontSize: tamanho, color: cores.estrelaVazia }]}>★</Text>
      {preenchimento > 0 && (
        <View style={[estilos.cheia, { width: preenchimento === 1 ? tamanho : tamanho / 2 }]}>
          <Text style={[estilos.glifo, { fontSize: tamanho, color: cores.estrela, width: tamanho }]}>★</Text>
        </View>
      )}
    </View>
  );
}

function preenchimentoDe(nota: number, posicao: number): 0 | 0.5 | 1 {
  const arredondada = Math.round(nota * 2) / 2;
  if (arredondada >= posicao) return 1;
  if (arredondada >= posicao - 0.5) return 0.5;
  return 0;
}

export function Estrelas({ nota, tamanho = 16 }: { nota: number | null; tamanho?: number }) {
  return (
    <View style={estilos.linha} accessible accessibilityLabel={nota === null ? 'Sem nota' : `${nota} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((posicao) => (
        <Estrela key={posicao} tamanho={tamanho} preenchimento={nota === null ? 0 : preenchimentoDe(nota, posicao)} />
      ))}
    </View>
  );
}

interface EstrelasInputProps {
  valor: number;
  aoMudar: (valor: number) => void;
  tamanho?: number;
  rotulo: string;
}

export function EstrelasInput({ valor, aoMudar, tamanho = 36, rotulo }: EstrelasInputProps) {
  return (
    <View
      style={estilos.linha}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={rotulo}
      accessibilityValue={{ min: 0, max: 5, now: valor, text: valor ? `${valor} estrelas` : 'sem nota' }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(evento) => {
        if (evento.nativeEvent.actionName === 'increment') aoMudar(Math.min(5, valor + 0.5));
        if (evento.nativeEvent.actionName === 'decrement') aoMudar(Math.max(0.5, valor - 0.5));
      }}
    >
      {[1, 2, 3, 4, 5].map((posicao) => (
        <View key={posicao} style={{ marginRight: 4 }}>
          <Estrela tamanho={tamanho} preenchimento={preenchimentoDe(valor, posicao)} />
          <View style={StyleSheet.absoluteFill}>
            <View style={estilos.metades}>
              <Pressable style={estilos.metade} hitSlop={4} onPress={() => aoMudar(posicao - 0.5)} />
              <Pressable style={estilos.metade} hitSlop={4} onPress={() => aoMudar(posicao)} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  glifo: {
    lineHeight: undefined,
    includeFontPadding: false,
  },
  cheia: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  metades: {
    flex: 1,
    flexDirection: 'row',
  },
  metade: {
    flex: 1,
  },
});
