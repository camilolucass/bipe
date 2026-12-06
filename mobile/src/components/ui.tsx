import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { cores, entrelinha, espaco, fonte, raio, tamanho, texto } from '@/theme';

interface BotaoProps {
  titulo: string;
  aoPressionar: () => void;
  variante?: 'primario' | 'secundario' | 'texto';
  carregando?: boolean;
  desabilitado?: boolean;
  estilo?: StyleProp<ViewStyle>;
}

export function Botao({ titulo, aoPressionar, variante = 'primario', carregando, desabilitado, estilo }: BotaoProps) {
  const inativo = desabilitado || carregando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inativo, busy: carregando }}
      onPress={aoPressionar}
      disabled={inativo}
      style={({ pressed }) => [
        estilos.botao,
        variante === 'primario' && estilos.botaoPrimario,
        variante === 'secundario' && estilos.botaoSecundario,
        variante === 'texto' && estilos.botaoTexto,
        inativo && estilos.botaoInativo,
        pressed && !inativo && estilos.botaoPressionado,
        estilo,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={variante === 'primario' ? cores.cartao : cores.laser} />
      ) : (
        <Text
          style={[
            estilos.botaoRotulo,
            variante === 'primario' ? estilos.rotuloPrimario : estilos.rotuloSecundario,
          ]}
        >
          {titulo}
        </Text>
      )}
    </Pressable>
  );
}

interface CampoProps extends TextInputProps {
  rotulo: string;
  erro?: string;
}

export function Campo({ rotulo, erro, style, ...props }: CampoProps) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.campoRotulo}>{rotulo}</Text>
      <TextInput
        placeholderTextColor={cores.suave}
        accessibilityLabel={rotulo}
        style={[estilos.entrada, erro ? estilos.entradaErro : null, style]}
        {...props}
      />
      {erro ? <Text style={estilos.erroTexto}>{erro}</Text> : null}
    </View>
  );
}

export function Carregando() {
  return (
    <View style={estilos.centro}>
      <ActivityIndicator color={cores.laser} size="large" />
    </View>
  );
}

interface AvisoProps {
  titulo: string;
  mensagem?: string;
  acao?: { titulo: string; aoPressionar: () => void };
}

export function Aviso({ titulo, mensagem, acao }: AvisoProps) {
  return (
    <View style={estilos.aviso}>
      <Text style={estilos.avisoTitulo}>{titulo}</Text>
      {mensagem ? <Text style={estilos.avisoMensagem}>{mensagem}</Text> : null}
      {acao ? <Botao titulo={acao.titulo} aoPressionar={acao.aoPressionar} variante="secundario" estilo={{ marginTop: espaco.lg }} /> : null}
    </View>
  );
}

export function Cartao({ children, estilo }: { children: ReactNode; estilo?: StyleProp<ViewStyle> }) {
  return <View style={[estilos.cartao, estilo]}>{children}</View>;
}

interface ChipProps {
  rotulo: string;
  ativo: boolean;
  aoPressionar: () => void;
}

export function Chip({ rotulo, ativo, aoPressionar }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      onPress={aoPressionar}
      style={[estilos.chip, ativo && estilos.chipAtivo]}
    >
      <Text style={[estilos.chipTexto, ativo && estilos.chipTextoAtivo]}>{rotulo}</Text>
    </Pressable>
  );
}

interface SecaoProps {
  titulo: string;
  acao?: { titulo: string; aoPressionar: () => void };
  picote?: boolean;
  estilo?: StyleProp<ViewStyle>;
}

export function Picote({ estilo }: { estilo?: StyleProp<ViewStyle> }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[estilos.picote, estilo]}>
      <View style={estilos.picoteLinha} />
    </View>
  );
}

export function Secao({ titulo, acao, picote, estilo }: SecaoProps) {
  return (
    <>
      {picote ? <Picote /> : null}
      <View style={[estilos.secao, picote && estilos.secaoAposPicote, estilo]}>
        <Text accessibilityRole="header" style={estilos.secaoTitulo}>
          {titulo}
        </Text>
        {acao ? (
          <Pressable accessibilityRole="link" onPress={acao.aoPressionar} hitSlop={8}>
            <Text style={estilos.secaoAcao}>{acao.titulo}</Text>
          </Pressable>
        ) : null}
      </View>
    </>
  );
}

export function Abas<T extends string>({
  opcoes,
  valor,
  aoMudar,
}: {
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoMudar: (valor: T) => void;
}) {
  return (
    <View style={estilos.abas} accessibilityRole="tablist">
      {opcoes.map((opcao) => (
        <Chip key={opcao.valor} rotulo={opcao.rotulo} ativo={valor === opcao.valor} aoPressionar={() => aoMudar(opcao.valor)} />
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: espaco.xl,
    marginBottom: espaco.md,
  },
  secaoAposPicote: {
    marginTop: espaco.lg,
  },
  picote: {
    height: 2,
    overflow: 'hidden',
    marginTop: espaco.xl,
  },
  picoteLinha: {
    height: espaco.sm,
    borderWidth: 2,
    borderColor: cores.linha,
    borderStyle: 'dashed',
    borderRadius: 1,
  },
  secaoTitulo: {
    fontFamily: fonte.titulo,
    fontSize: texto.subtitulo,
    color: cores.tinta,
  },
  secaoAcao: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.pequeno,
    color: cores.laser,
  },
  abas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: espaco.sm,
  },
  botao: {
    minHeight: tamanho.toque,
    borderRadius: raio.md,
    paddingHorizontal: espaco.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoPrimario: {
    backgroundColor: cores.laser,
  },
  botaoSecundario: {
    backgroundColor: cores.cartao,
    borderWidth: 1,
    borderColor: cores.laser,
  },
  botaoTexto: {
    backgroundColor: 'transparent',
  },
  botaoInativo: {
    opacity: 0.5,
  },
  botaoPressionado: {
    opacity: 0.85,
  },
  botaoRotulo: {
    fontFamily: fonte.negrito,
    fontSize: texto.corpo,
  },
  rotuloPrimario: {
    color: cores.cartao,
  },
  rotuloSecundario: {
    color: cores.laser,
  },
  campo: {
    marginBottom: espaco.lg,
  },
  campoRotulo: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.pequeno,
    color: cores.tinta,
    marginBottom: espaco.xs,
  },
  entrada: {
    fontFamily: fonte.corpo,
    minHeight: tamanho.toque,
    borderWidth: 1,
    borderColor: cores.linha,
    borderRadius: raio.md,
    backgroundColor: cores.cartao,
    paddingHorizontal: espaco.md,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  entradaErro: {
    borderColor: cores.erro,
  },
  erroTexto: {
    fontFamily: fonte.corpo,
    color: cores.erro,
    fontSize: texto.pequeno,
    marginTop: espaco.xs,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.fundo,
  },
  aviso: {
    alignItems: 'center',
    paddingHorizontal: espaco.xl,
    paddingVertical: espaco.xxl,
  },
  avisoTitulo: {
    fontFamily: fonte.titulo,
    fontSize: texto.subtitulo,
    color: cores.tinta,
    textAlign: 'center',
  },
  avisoMensagem: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.suave,
    textAlign: 'center',
    marginTop: espaco.sm,
    lineHeight: entrelinha.corpo,
  },
  cartao: {
    backgroundColor: cores.cartao,
    borderRadius: raio.lg,
    borderWidth: 1,
    borderColor: cores.linha,
    padding: espaco.lg,
  },
  chip: {
    paddingHorizontal: espaco.md,
    paddingVertical: espaco.sm,
    borderRadius: raio.total,
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.cartao,
    marginRight: espaco.sm,
  },
  chipAtivo: {
    backgroundColor: cores.tinta,
    borderColor: cores.tinta,
  },
  chipTexto: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  chipTextoAtivo: {
    color: cores.cartao,
  },
});
