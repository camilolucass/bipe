import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api/client';
import type { MercadoResumo } from '@/api/types';
import { MercadoCapa } from '@/components/capas';
import { Icone } from '@/components/Icone';
import { Botao, Campo, Carregando, Secao } from '@/components/ui';
import { cores, espaco, fonte, raio, tamanho, texto } from '@/theme';

export default function EditarPerfil() {
  const insets = useSafeAreaInsets();
  const [carregado, setCarregado] = useState(false);
  const [nome, setNome] = useState('');
  const [bio, setBio] = useState('');
  const [cidade, setCidade] = useState('');
  const [uf, setUf] = useState('');
  const [favoritos, setFavoritos] = useState<MercadoResumo[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const perfil = await api.eu();
      if (!carregado) {
        setNome(perfil.membro.nomeExibicao);
        setBio(perfil.membro.bio ?? '');
        setCidade(perfil.membro.cidade ?? '');
        setUf(perfil.membro.uf ?? '');
      }
      setFavoritos(perfil.favoritos);
      setCarregado(true);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível abrir seu perfil.');
      setCarregado(true);
    }
  }, [carregado]);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  const ufInvalida = uf.length > 0 && !/^[A-Za-z]{2}$/.test(uf);

  async function salvar() {
    setErro(null);
    setSalvando(true);
    try {
      await api.editarPerfil({ nomeExibicao: nome.trim(), bio: bio.trim() || null, cidade: cidade.trim() || null, uf: uf.trim().toUpperCase() || null });
      router.back();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  }

  function escolher(posicao: number) {
    const atuais = favoritos.filter((_, indice) => indice !== posicao).map((mercado) => mercado.id);
    router.push({ pathname: '/escolher-mercado', params: { proposito: 'favorito', atuais: atuais.join(','), posicao: String(posicao) } });
  }

  async function tirar(posicao: number) {
    try {
      setFavoritos(await api.definirFavoritos(favoritos.filter((_, indice) => indice !== posicao).map((mercado) => mercado.id)));
    } catch (e) {
      Alert.alert('Não deu certo', e instanceof ApiError ? e.message : 'Tente de novo.');
    }
  }

  if (!carregado) {
    return <Carregando />;
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <Secao titulo="Mercados favoritos" estilo={{ marginTop: 0 }} />
        <Text style={estilos.ajuda}>Os 4 mercados que aparecem no topo do seu perfil. Toque para trocar.</Text>
        <View style={estilos.favoritos}>
          {Array.from({ length: 4 }, (_, indice) => {
            const mercado = favoritos[indice];
            return mercado ? (
              <View key={mercado.id} style={{ width: tamanho.favorito }}>
                <MercadoCapa mercado={mercado} largura={tamanho.favorito} aoPressionar={() => escolher(indice)} />
                <Pressable accessibilityRole="button" accessibilityLabel={`Tirar ${mercado.nome} dos favoritos`} onPress={() => void tirar(indice)} hitSlop={8} style={estilos.tirar}>
                  <Icone nome="close" cor={cores.cartao} tamanho={14} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                key={`vaga-${indice}`}
                accessibilityRole="button"
                accessibilityLabel="Escolher favorito"
                onPress={() => escolher(favoritos.length)}
                style={estilos.vaga}
              >
                <Icone nome="add" cor={cores.suave} />
              </Pressable>
            );
          })}
        </View>

        <Secao titulo="Sobre você" />
        <Campo rotulo="Nome de exibição" value={nome} onChangeText={setNome} maxLength={60} />
        <Campo rotulo="Bio" value={bio} onChangeText={setBio} maxLength={300} multiline style={estilos.bio} textAlignVertical="top" />
        <View style={estilos.linha}>
          <View style={{ flex: 1 }}>
            <Campo rotulo="Cidade" value={cidade} onChangeText={setCidade} maxLength={120} />
          </View>
          <View style={{ width: tamanho.favorito }}>
            <Campo rotulo="UF" value={uf} onChangeText={(valor) => setUf(valor.toUpperCase())} maxLength={2} autoCapitalize="characters" erro={ufInvalida ? 'Sigla' : undefined} />
          </View>
        </View>
        {erro ? <Text style={estilos.erro}>{erro}</Text> : null}
      </ScrollView>
      <View style={[estilos.rodape, { paddingBottom: espaco.md + insets.bottom }]}>
        <Botao titulo="Salvar" aoPressionar={salvar} carregando={salvando} desabilitado={!nome.trim() || ufInvalida} />
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.lg,
  },
  ajuda: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginBottom: espaco.md,
  },
  favoritos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  vaga: {
    width: tamanho.favorito,
    height: tamanho.favorito * 1.4,
    borderRadius: raio.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: cores.linha,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tirar: {
    position: 'absolute',
    top: espaco.xs,
    right: espaco.xs,
    width: espaco.lg + espaco.xs,
    height: espaco.lg + espaco.xs,
    borderRadius: raio.total,
    backgroundColor: cores.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bio: {
    minHeight: tamanho.capa,
    paddingTop: espaco.md,
  },
  linha: {
    flexDirection: 'row',
    gap: espaco.md,
  },
  erro: {
    fontFamily: fonte.corpo,
    color: cores.erro,
    fontSize: texto.pequeno,
  },
  rodape: {
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
    borderTopWidth: 1,
    borderTopColor: cores.linha,
    backgroundColor: cores.fundo,
  },
});
