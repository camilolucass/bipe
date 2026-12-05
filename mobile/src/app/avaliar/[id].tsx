import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api/client';
import { EstrelasInput } from '@/components/Estrelas';
import { Botao, Cartao } from '@/components/ui';
import { formatarNota, hojeIso } from '@/format';
import { cores, espaco, raio, texto } from '@/theme';

const LIMITE_RESENHA = 1000;

const TOPICOS = [
  { chave: 'atendimento', rotulo: 'Atendimento', pergunta: 'Como você foi atendido?' },
  { chave: 'limpeza', rotulo: 'Limpeza e estrutura', pergunta: 'O mercado estava limpo e organizado?' },
  { chave: 'qualidade', rotulo: 'Qualidade e variedade', pergunta: 'Encontrou o que queria, com qualidade?' },
] as const;

type Chave = (typeof TOPICOS)[number]['chave'];

export default function Avaliar() {
  const { id, nome } = useLocalSearchParams<{ id: string; nome?: string }>();
  const insets = useSafeAreaInsets();
  const [notas, setNotas] = useState<Record<Chave, number>>({ atendimento: 0, limpeza: 0, qualidade: 0 });
  const [resenha, setResenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const completas = TOPICOS.every(({ chave }) => notas[chave] > 0);
  const media = completas ? Math.round(((notas.atendimento + notas.limpeza + notas.qualidade) / 3) * 10) / 10 : null;

  async function enviar() {
    setErro(null);
    setEnviando(true);
    try {
      await api.avaliar(Number(id), {
        notaAtendimento: notas.atendimento,
        notaLimpeza: notas.limpeza,
        notaQualidade: notas.qualidade,
        resenha: resenha.trim() || null,
        dataVisita: hojeIso(),
      });
      router.back();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível enviar a avaliação.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        {nome ? <Text style={estilos.mercado}>{nome}</Text> : null}
        <Text style={estilos.dica}>Toque na metade esquerda de uma estrela para dar meia estrela.</Text>

        {TOPICOS.map(({ chave, rotulo, pergunta }) => (
          <Cartao key={chave} estilo={estilos.topico}>
            <View style={estilos.topicoCabecalho}>
              <Text style={estilos.topicoRotulo}>{rotulo}</Text>
              <Text style={estilos.topicoNota}>{notas[chave] ? formatarNota(notas[chave]) : ''}</Text>
            </View>
            <Text style={estilos.pergunta}>{pergunta}</Text>
            <EstrelasInput
              rotulo={rotulo}
              valor={notas[chave]}
              aoMudar={(valor) => setNotas((atual) => ({ ...atual, [chave]: valor }))}
            />
          </Cartao>
        ))}

        <Text style={estilos.rotulo}>Resenha (opcional)</Text>
        <TextInput
          value={resenha}
          onChangeText={setResenha}
          multiline
          maxLength={LIMITE_RESENHA}
          placeholder="Conte como foi a compra"
          placeholderTextColor={cores.suave}
          accessibilityLabel="Resenha"
          style={estilos.resenha}
          textAlignVertical="top"
        />
        <Text style={estilos.contador}>
          {resenha.length}/{LIMITE_RESENHA}
        </Text>

        {erro ? <Text style={estilos.erro}>{erro}</Text> : null}
      </ScrollView>

      <View style={[estilos.rodape, { paddingBottom: espaco.md + insets.bottom }]}>
        <Text style={estilos.media}>{media === null ? 'Dê nota aos 3 tópicos' : `Sua nota: ${formatarNota(media)}`}</Text>
        <Botao titulo="Bipar" aoPressionar={enviar} carregando={enviando} desabilitado={!completas} />
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
  },
  mercado: {
    fontSize: texto.subtitulo + 2,
    fontWeight: '800',
    color: cores.tinta,
  },
  dica: {
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.xs,
    marginBottom: espaco.lg,
  },
  topico: {
    marginBottom: espaco.md,
  },
  topicoCabecalho: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  topicoRotulo: {
    fontSize: texto.corpo + 1,
    fontWeight: '700',
    color: cores.tinta,
  },
  topicoNota: {
    fontSize: texto.subtitulo,
    fontWeight: '800',
    color: cores.laser,
  },
  pergunta: {
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: 2,
    marginBottom: espaco.md,
  },
  rotulo: {
    fontSize: texto.pequeno,
    fontWeight: '600',
    color: cores.tinta,
    marginTop: espaco.md,
    marginBottom: espaco.xs,
  },
  resenha: {
    minHeight: 120,
    borderRadius: raio.md,
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.cartao,
    padding: espaco.md,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  contador: {
    fontSize: 12,
    color: cores.suave,
    textAlign: 'right',
    marginTop: espaco.xs,
  },
  erro: {
    color: cores.erro,
    fontSize: texto.pequeno,
    marginTop: espaco.md,
  },
  rodape: {
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
    backgroundColor: cores.fundo,
  },
  media: {
    fontSize: texto.pequeno,
    color: cores.suave,
    textAlign: 'center',
    marginBottom: espaco.sm,
  },
});
