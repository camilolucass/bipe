import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, definirAoExpirar, definirToken } from '@/api/client';
import type { TokenResponse, Usuario } from '@/api/types';

const CHAVE_SESSAO = 'bipe.sessao';

interface Sessao {
  token: string;
  expiraEm: string;
  usuario: Usuario;
}

interface AuthValor {
  carregando: boolean;
  usuario: Usuario | null;
  entrar: (email: string, senha: string) => Promise<void>;
  registrar: (nome: string, email: string, senha: string, aceiteTermos: boolean) => Promise<void>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthValor | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [carregando, setCarregando] = useState(true);

  const salvar = useCallback(async (resposta: TokenResponse) => {
    const nova: Sessao = { token: resposta.token, expiraEm: resposta.expiraEm, usuario: resposta.usuario };
    definirToken(nova.token);
    setSessao(nova);
    await SecureStore.setItemAsync(CHAVE_SESSAO, JSON.stringify(nova));
  }, []);

  const sair = useCallback(async () => {
    definirToken(null);
    setSessao(null);
    await SecureStore.deleteItemAsync(CHAVE_SESSAO);
  }, []);

  useEffect(() => {
    definirAoExpirar(() => {
      void sair();
    });
    return () => definirAoExpirar(null);
  }, [sair]);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const salva = await SecureStore.getItemAsync(CHAVE_SESSAO);
        if (!salva || !ativo) return;
        const anterior = JSON.parse(salva) as Sessao;
        if (new Date(anterior.expiraEm).getTime() > Date.now()) {
          definirToken(anterior.token);
          setSessao(anterior);
        } else {
          await SecureStore.deleteItemAsync(CHAVE_SESSAO);
        }
      } catch {
        await SecureStore.deleteItemAsync(CHAVE_SESSAO);
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const valor = useMemo<AuthValor>(
    () => ({
      carregando,
      usuario: sessao?.usuario ?? null,
      entrar: async (email, senha) => salvar(await api.entrar(email.trim(), senha)),
      registrar: async (nome, email, senha, aceiteTermos) =>
        salvar(await api.registrar(nome.trim(), email.trim(), senha, aceiteTermos)),
      sair,
    }),
    [carregando, sessao, salvar, sair],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValor {
  const valor = useContext(AuthContext);
  if (!valor) {
    throw new Error('useAuth precisa estar dentro de AuthProvider');
  }
  return valor;
}
