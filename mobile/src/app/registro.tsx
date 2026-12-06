import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Botao, Campo } from '@/components/ui';
import { cores, espaco, fonte, raio, texto } from '@/theme';

export default function Registro() {
  const { registrar } = useAuth();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [campos, setCampos] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  const senhaCurta = senha.length > 0 && senha.length < 8;

  async function enviar() {
    setErro(null);
    setCampos({});
    setEnviando(true);
    try {
      await registrar(nome, email, senha, aceite);
    } catch (e) {
      if (e instanceof ApiError) {
        setErro(e.message);
        setCampos(e.campos);
      } else {
        setErro('Não foi possível criar a conta agora.');
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={estilos.intro}>Crie sua conta para registrar suas visitas e avaliar mercados.</Text>

        <Campo
          rotulo="Como quer aparecer"
          value={nome}
          onChangeText={setNome}
          placeholder="Seu nome ou apelido"
          autoComplete="name"
          maxLength={60}
          erro={campos.nomeExibicao}
        />
        <Campo
          rotulo="E-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          erro={campos.email}
        />
        <Campo
          rotulo="Senha"
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          autoComplete="new-password"
          erro={senhaCurta ? 'Use pelo menos 8 caracteres' : campos.senha}
        />

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: aceite }}
          onPress={() => setAceite((atual) => !atual)}
          style={estilos.aceite}
        >
          <View style={[estilos.caixa, aceite && estilos.caixaMarcada]}>
            {aceite ? <Text style={estilos.check}>✓</Text> : null}
          </View>
          <Text style={estilos.aceiteTexto}>Li e aceito os Termos de Uso e a Política de Privacidade.</Text>
        </Pressable>

        {erro ? <Text style={estilos.erro}>{erro}</Text> : null}

        <Botao
          titulo="Criar conta"
          aoPressionar={enviar}
          carregando={enviando}
          desabilitado={!nome.trim() || !email.trim() || senha.length < 8 || !aceite}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    padding: espaco.xl,
  },
  intro: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.suave,
    marginBottom: espaco.xl,
    lineHeight: 21,
  },
  aceite: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: espaco.xl,
  },
  caixa: {
    width: 24,
    height: 24,
    borderRadius: raio.sm - 2,
    borderWidth: 2,
    borderColor: cores.linha,
    backgroundColor: cores.cartao,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: espaco.md,
  },
  caixaMarcada: {
    backgroundColor: cores.laser,
    borderColor: cores.laser,
  },
  check: {
    fontFamily: fonte.negrito,
    color: cores.cartao,
  },
  aceiteTexto: {
    fontFamily: fonte.corpo,
    flex: 1,
    fontSize: texto.pequeno,
    color: cores.tinta,
    lineHeight: 19,
  },
  erro: {
    fontFamily: fonte.corpo,
    color: cores.erro,
    fontSize: texto.pequeno,
    marginBottom: espaco.md,
  },
});
