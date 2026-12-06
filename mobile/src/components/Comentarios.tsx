import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { Comentario } from '@/api/types';
import { Icone } from '@/components/Icone';
import { Avatar } from '@/components/social';
import { formatarQuando } from '@/format';
import { cores, entrelinha, espaco, fonte, raio, tamanho, texto } from '@/theme';

const LIMITE = 1000;

interface ComentariosProps {
  comentarios: Comentario[];
  aoEnviar: (texto: string) => Promise<unknown>;
  aoMudar: () => Promise<void> | void;
}

export function Comentarios({ comentarios, aoEnviar, aoMudar }: ComentariosProps) {
  const [rascunho, setRascunho] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    const limpo = rascunho.trim();
    if (!limpo) return;
    setEnviando(true);
    try {
      await aoEnviar(limpo);
      setRascunho('');
      await aoMudar();
    } catch (e) {
      Alert.alert('Não foi possível comentar', e instanceof ApiError ? e.message : 'Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  function apagar(comentario: Comentario) {
    Alert.alert('Apagar comentário?', undefined, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.apagarComentario(comentario.id);
            await aoMudar();
          } catch (e) {
            Alert.alert('Não foi possível apagar', e instanceof ApiError ? e.message : 'Tente de novo.');
          }
        },
      },
    ]);
  }

  return (
    <View>
      {comentarios.length === 0 ? <Text style={estilos.vazio}>Ninguém comentou ainda.</Text> : null}
      {comentarios.map((comentario) => (
        <View key={comentario.id} style={estilos.comentario}>
          <Pressable accessibilityRole="link" onPress={() => router.push(`/membro/${comentario.autor.id}`)}>
            <Avatar autor={comentario.autor} tamanho={tamanho.avatar - espaco.sm} />
          </Pressable>
          <View style={estilos.corpo}>
            <Text style={estilos.autor}>
              {comentario.autor.nomeExibicao} <Text style={estilos.quando}>{formatarQuando(comentario.criadoEm)}</Text>
            </Text>
            <Text style={estilos.texto}>{comentario.texto}</Text>
          </View>
          {comentario.podeApagar ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Apagar comentário" onPress={() => apagar(comentario)} hitSlop={8}>
              <Icone nome="trash-outline" cor={cores.suave} tamanho={16} />
            </Pressable>
          ) : null}
        </View>
      ))}
      <View style={estilos.novo}>
        <TextInput
          value={rascunho}
          onChangeText={setRascunho}
          placeholder="Escreva um comentário"
          placeholderTextColor={cores.suave}
          accessibilityLabel="Escreva um comentário"
          maxLength={LIMITE}
          multiline
          style={estilos.entrada}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar comentário"
          accessibilityState={{ disabled: !rascunho.trim() || enviando, busy: enviando }}
          disabled={!rascunho.trim() || enviando}
          onPress={() => void enviar()}
          style={[estilos.enviar, (!rascunho.trim() || enviando) && estilos.inativo]}
        >
          <Icone nome="send" cor={cores.cartao} tamanho={18} />
        </Pressable>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  vazio: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.suave,
    marginBottom: espaco.md,
  },
  comentario: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaco.md,
    paddingVertical: espaco.md,
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
  },
  corpo: {
    flex: 1,
  },
  autor: {
    fontFamily: fonte.negrito,
    fontSize: texto.pequeno,
    color: cores.tinta,
  },
  quando: {
    fontFamily: fonte.mono,
    color: cores.suave,
  },
  texto: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.tinta,
    lineHeight: entrelinha.corpo,
    marginTop: espaco.xs / 2,
  },
  novo: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espaco.sm,
    marginTop: espaco.md,
  },
  entrada: {
    fontFamily: fonte.corpo,
    flex: 1,
    minHeight: tamanho.toque,
    maxHeight: tamanho.capa * 1.5,
    borderWidth: 1,
    borderColor: cores.linha,
    borderRadius: raio.md,
    backgroundColor: cores.cartao,
    paddingHorizontal: espaco.md,
    paddingVertical: espaco.md,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  enviar: {
    width: tamanho.toque,
    height: tamanho.toque,
    borderRadius: raio.md,
    backgroundColor: cores.laser,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inativo: {
    opacity: 0.5,
  },
});
