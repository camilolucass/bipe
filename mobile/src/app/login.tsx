import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Botao, Campo } from '@/components/ui';
import { cores, espaco, fonte, texto } from '@/theme';

export default function Login() {
  const { entrar } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível entrar agora.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
          <View style={estilos.marca}>
            <Text style={estilos.logo}>bipe</Text>
            <View style={estilos.laser} />
            <Text style={estilos.slogan}>O diário das suas idas ao mercado.</Text>
          </View>

          <Campo
            rotulo="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="voce@exemplo.com"
          />
          <Campo
            rotulo="Senha"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            onSubmitEditing={enviar}
          />

          {erro ? <Text style={estilos.erro}>{erro}</Text> : null}

          <Botao titulo="Entrar" aoPressionar={enviar} carregando={enviando} desabilitado={!email || !senha} />

          <Botao
            titulo="Criar uma conta"
            variante="texto"
            aoPressionar={() => router.push('/registro')}
            estilo={{ marginTop: espaco.sm }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.fundo,
  },
  conteudo: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: espaco.xl,
  },
  marca: {
    alignItems: 'center',
    marginBottom: espaco.xxl,
  },
  logo: {
    fontFamily: fonte.negrito,
    fontSize: 56,
    color: cores.tinta,
    letterSpacing: -2,
  },
  laser: {
    width: 120,
    height: 3,
    backgroundColor: cores.laser,
    borderRadius: 2,
    marginTop: espaco.xs,
  },
  slogan: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.suave,
    marginTop: espaco.md,
  },
  erro: {
    fontFamily: fonte.corpo,
    color: cores.erro,
    fontSize: texto.pequeno,
    marginBottom: espaco.md,
    textAlign: 'center',
  },
});
