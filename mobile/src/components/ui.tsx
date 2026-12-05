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

import { cores, espaco, raio, texto } from '@/theme';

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

const estilos = StyleSheet.create({
  botao: {
    minHeight: 48,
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
    fontSize: texto.corpo,
    fontWeight: '700',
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
    fontSize: texto.pequeno,
    fontWeight: '600',
    color: cores.tinta,
    marginBottom: espaco.xs,
  },
  entrada: {
    minHeight: 48,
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
    fontSize: texto.subtitulo,
    fontWeight: '700',
    color: cores.tinta,
    textAlign: 'center',
  },
  avisoMensagem: {
    fontSize: texto.corpo,
    color: cores.suave,
    textAlign: 'center',
    marginTop: espaco.sm,
    lineHeight: 21,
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
    borderRadius: 999,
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
    fontSize: texto.pequeno,
    fontWeight: '600',
    color: cores.tinta,
  },
  chipTextoAtivo: {
    color: cores.cartao,
  },
});
