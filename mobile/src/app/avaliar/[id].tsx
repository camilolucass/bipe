import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api/client';
import { EstrelasInput } from '@/components/Estrelas';
import { Icone } from '@/components/Icone';
import { Botao, Carregando, Cartao, Chip } from '@/components/ui';
import { formatarData, formatarNota, hojeIso } from '@/format';
import { cores, espaco, fonte, raio, tamanho, texto } from '@/theme';

const LIMITE_RESENHA = 1000;
const LIMITE_TAGS = 10;

const TOPICOS = [
  { chave: 'atendimento', rotulo: 'Atendimento', pergunta: 'Como você foi atendido?' },
  { chave: 'limpeza', rotulo: 'Limpeza e estrutura', pergunta: 'O mercado estava limpo e organizado?' },
  { chave: 'qualidade', rotulo: 'Qualidade e variedade', pergunta: 'Encontrou o que queria, com qualidade?' },
] as const;

const SUGESTOES = ['hortifruti', 'açougue', 'padaria', 'fila', 'preço-bom', 'promoção', 'estacionamento', 'compra-do-mês'];

type Chave = (typeof TOPICOS)[number]['chave'];

function diasAtras(dias: number): string {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

function lerData(texto: string): string | null {
  const partes = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!partes) return null;
  const [, dia, mes, ano] = partes;
  const iso = `${ano}-${mes}-${dia}`;
  const data = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(data.getTime()) || data.getDate() !== Number(dia) || iso > hojeIso()) return null;
  return iso;
}

function normalizarTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-').replace(/,/g, '').slice(0, 40);
}

export default function Avaliar() {
  const { id, nome, avaliacaoId } = useLocalSearchParams<{ id: string; nome?: string; avaliacaoId?: string }>();
  const editando = !!avaliacaoId;
  const insets = useSafeAreaInsets();
  const [carregando, setCarregando] = useState(editando);
  const [notas, setNotas] = useState<Record<Chave, number>>({ atendimento: 0, limpeza: 0, qualidade: 0 });
  const [resenha, setResenha] = useState('');
  const [data, setData] = useState(hojeIso());
  const [outraData, setOutraData] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [novaTag, setNovaTag] = useState('');
  const [curtiu, setCurtiu] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!avaliacaoId) return;
    void (async () => {
      try {
        const { avaliacao } = await api.avaliacao(Number(avaliacaoId));
        setNotas({ atendimento: avaliacao.notaAtendimento, limpeza: avaliacao.notaLimpeza, qualidade: avaliacao.notaQualidade });
        setResenha(avaliacao.resenha ?? '');
        setData(avaliacao.dataVisita);
        setTags(avaliacao.tags);
        setCurtiu(avaliacao.autorCurtiu);
      } catch (e) {
        setErro(e instanceof ApiError ? e.message : 'Não foi possível abrir a avaliação.');
      } finally {
        setCarregando(false);
      }
    })();
  }, [avaliacaoId]);

  const completas = TOPICOS.every(({ chave }) => notas[chave] > 0);
  const media = completas ? Math.round(((notas.atendimento + notas.limpeza + notas.qualidade) / 3) * 10) / 10 : null;
  const hoje = hojeIso();
  const ontem = diasAtras(1);
  const dataDigitadaInvalida = outraData.length === 10 && lerData(outraData) === null;

  function adicionarTag(valor: string) {
    const tag = normalizarTag(valor);
    if (!tag || tags.includes(tag) || tags.length >= LIMITE_TAGS) return;
    setTags([...tags, tag]);
    setNovaTag('');
  }

  function mudarOutraData(valor: string) {
    const digitos = valor.replace(/\D/g, '').slice(0, 8);
    const formatado = [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4)].filter(Boolean).join('/');
    setOutraData(formatado);
    const lida = lerData(formatado);
    if (lida) setData(lida);
  }

  async function enviar() {
    setErro(null);
    setEnviando(true);
    const corpo = {
      notaAtendimento: notas.atendimento,
      notaLimpeza: notas.limpeza,
      notaQualidade: notas.qualidade,
      resenha: resenha.trim() || null,
      dataVisita: data,
      tags,
      curtiu,
    };
    try {
      if (editando) {
        await api.editarAvaliacao(Number(avaliacaoId), corpo);
      } else {
        await api.avaliar(Number(id), corpo);
      }
      router.back();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar a avaliação.');
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) {
    return <Carregando />;
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: editando ? 'Editar avaliação' : 'Bipar mercado' }} />
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        {nome ? <Text style={estilos.mercado}>{nome}</Text> : null}

        <View style={estilos.linhaData}>
          <Icone nome="calendar-outline" cor={cores.suave} tamanho={18} />
          <Text style={estilos.rotuloData}>Fui em {formatarData(data)}</Text>
        </View>
        <View style={estilos.datas}>
          <Chip rotulo="Hoje" ativo={data === hoje} aoPressionar={() => { setData(hoje); setOutraData(''); }} />
          <Chip rotulo="Ontem" ativo={data === ontem} aoPressionar={() => { setData(ontem); setOutraData(''); }} />
          <TextInput
            value={outraData}
            onChangeText={mudarOutraData}
            placeholder="dd/mm/aaaa"
            placeholderTextColor={cores.suave}
            keyboardType="number-pad"
            accessibilityLabel="Outra data da visita"
            style={[estilos.entradaData, dataDigitadaInvalida && estilos.entradaErro]}
          />
        </View>
        {dataDigitadaInvalida ? <Text style={estilos.erro}>Data inválida ou no futuro.</Text> : null}

        <Text style={estilos.dica}>Toque na metade esquerda de uma estrela para dar meia estrela.</Text>
        {TOPICOS.map(({ chave, rotulo, pergunta }) => (
          <Cartao key={chave} estilo={estilos.topico}>
            <View style={estilos.topicoCabecalho}>
              <Text style={estilos.topicoRotulo}>{rotulo}</Text>
              <Text style={estilos.topicoNota}>{notas[chave] ? formatarNota(notas[chave]) : ''}</Text>
            </View>
            <Text style={estilos.pergunta}>{pergunta}</Text>
            <EstrelasInput rotulo={rotulo} valor={notas[chave]} aoMudar={(valor) => setNotas((atual) => ({ ...atual, [chave]: valor }))} />
          </Cartao>
        ))}

        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: curtiu }}
          onPress={() => setCurtiu(!curtiu)}
          style={({ pressed }) => [estilos.curtir, pressed && { opacity: 0.85 }]}
        >
          <Icone nome={curtiu ? 'heart' : 'heart-outline'} cor={curtiu ? cores.curtido : cores.suave} tamanho={26} />
          <Text style={estilos.curtirTexto}>{curtiu ? 'Você curtiu este mercado' : 'Curtiu o mercado?'}</Text>
        </Pressable>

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

        <Text style={estilos.rotulo}>Tags</Text>
        <View style={estilos.tags}>
          {tags.map((tag) => (
            <Pressable key={tag} accessibilityRole="button" accessibilityLabel={`Tirar a tag ${tag}`} onPress={() => setTags(tags.filter((t) => t !== tag))} style={estilos.tag}>
              <Text style={estilos.tagTexto}>#{tag}</Text>
              <Icone nome="close" cor={cores.quero} tamanho={14} />
            </Pressable>
          ))}
        </View>
        <TextInput
          value={novaTag}
          onChangeText={(valor) => (valor.endsWith(',') ? adicionarTag(valor) : setNovaTag(valor))}
          onSubmitEditing={() => adicionarTag(novaTag)}
          placeholder={tags.length >= LIMITE_TAGS ? 'Limite de 10 tags' : 'Adicionar tag e tocar em enter'}
          placeholderTextColor={cores.suave}
          editable={tags.length < LIMITE_TAGS}
          accessibilityLabel="Nova tag"
          autoCapitalize="none"
          returnKeyType="done"
          blurOnSubmit={false}
          style={estilos.entradaTag}
        />
        <View style={estilos.sugestoes}>
          {SUGESTOES.filter((sugestao) => !tags.includes(sugestao)).map((sugestao) => (
            <Chip key={sugestao} rotulo={`#${sugestao}`} ativo={false} aoPressionar={() => adicionarTag(sugestao)} />
          ))}
        </View>

        {erro ? <Text style={estilos.erro}>{erro}</Text> : null}
      </ScrollView>

      <View style={[estilos.rodape, { paddingBottom: espaco.md + insets.bottom }]}>
        <Text style={estilos.media}>{media === null ? 'Dê nota aos 3 tópicos' : `Sua nota: ${formatarNota(media)}`}</Text>
        <Botao titulo={editando ? 'Salvar' : 'Bipar'} aoPressionar={enviar} carregando={enviando} desabilitado={!completas || dataDigitadaInvalida} />
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
  },
  mercado: {
    fontFamily: fonte.titulo,
    fontSize: texto.titulo,
    color: cores.tinta,
  },
  linhaData: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    marginTop: espaco.md,
  },
  rotuloData: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  datas: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: espaco.sm,
  },
  entradaData: {
    fontFamily: fonte.corpo,
    flex: 1,
    minHeight: tamanho.toque - espaco.sm,
    borderWidth: 1,
    borderColor: cores.linha,
    borderRadius: raio.total,
    backgroundColor: cores.cartao,
    paddingHorizontal: espaco.md,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  entradaErro: {
    borderColor: cores.erro,
  },
  dica: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.lg,
    marginBottom: espaco.md,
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
    fontFamily: fonte.negrito,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  topicoNota: {
    fontFamily: fonte.titulo,
    fontSize: texto.subtitulo,
    color: cores.laser,
  },
  pergunta: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.xs / 2,
    marginBottom: espaco.md,
  },
  curtir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    minHeight: tamanho.toque,
  },
  curtirTexto: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  rotulo: {
    fontFamily: fonte.seminegrito,
    fontSize: texto.pequeno,
    color: cores.tinta,
    marginTop: espaco.md,
    marginBottom: espaco.xs,
  },
  resenha: {
    fontFamily: fonte.corpo,
    minHeight: tamanho.capa + espaco.lg,
    borderRadius: raio.md,
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.cartao,
    padding: espaco.md,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  contador: {
    fontFamily: fonte.mono,
    fontSize: texto.mini,
    color: cores.suave,
    textAlign: 'right',
    marginTop: espaco.xs,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaco.sm,
    marginBottom: espaco.sm,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    paddingHorizontal: espaco.sm,
    paddingVertical: espaco.xs,
    borderRadius: raio.total,
    backgroundColor: cores.cartao,
    borderWidth: 1,
    borderColor: cores.quero,
  },
  tagTexto: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.quero,
  },
  entradaTag: {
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
  sugestoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: espaco.sm,
    marginTop: espaco.sm,
  },
  erro: {
    fontFamily: fonte.corpo,
    color: cores.erro,
    fontSize: texto.pequeno,
    marginTop: espaco.sm,
  },
  rodape: {
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
    backgroundColor: cores.fundo,
  },
  media: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    textAlign: 'center',
    marginBottom: espaco.sm,
  },
});
