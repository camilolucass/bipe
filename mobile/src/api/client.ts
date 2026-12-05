import type {
  Avaliacao,
  AvaliacaoRequest,
  MercadoDetalhe,
  MercadoResumo,
  MotivoDenuncia,
  OrdemProximos,
  Pagina,
  TokenResponse,
} from './types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8080').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    mensagem: string,
    public readonly campos: Record<string, string> = {},
  ) {
    super(mensagem);
  }
}

let tokenAtual: string | null = null;
let aoExpirar: (() => void) | null = null;

export function definirToken(token: string | null) {
  tokenAtual = token;
}

export function definirAoExpirar(callback: (() => void) | null) {
  aoExpirar = callback;
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function requisitar<T>(metodo: Metodo, caminho: string, corpo?: unknown): Promise<T> {
  const cabecalhos: Record<string, string> = { Accept: 'application/json' };
  if (corpo !== undefined) {
    cabecalhos['Content-Type'] = 'application/json';
  }
  if (tokenAtual) {
    cabecalhos.Authorization = `Bearer ${tokenAtual}`;
  }

  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor do Bipe. Verifique sua internet.');
  }

  if (resposta.status === 401 && tokenAtual) {
    aoExpirar?.();
  }

  if (resposta.status === 204) {
    return undefined as T;
  }

  const texto = await resposta.text();
  const dados = texto ? safeJson(texto) : null;

  if (!resposta.ok) {
    const detalhe = (dados as { detail?: string } | null)?.detail;
    const campos = (dados as { campos?: Record<string, string> } | null)?.campos ?? {};
    throw new ApiError(resposta.status, detalhe ?? mensagemPadrao(resposta.status), campos);
  }

  return dados as T;
}

function safeJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

function mensagemPadrao(status: number): string {
  if (status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (status === 403) return 'Você não tem permissão para isso.';
  if (status === 404) return 'Não encontrado.';
  if (status === 429) return 'Muitas avaliações hoje. Tente amanhã.';
  return 'Algo deu errado. Tente de novo.';
}

function query(parametros: Record<string, string | number | undefined | null>): string {
  const partes = Object.entries(parametros)
    .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    .map(([chave, valor]) => `${encodeURIComponent(chave)}=${encodeURIComponent(String(valor))}`);
  return partes.length ? `?${partes.join('&')}` : '';
}

export const api = {
  registrar: (nomeExibicao: string, email: string, senha: string, aceiteTermos: boolean) =>
    requisitar<TokenResponse>('POST', '/auth/registro', { nomeExibicao, email, senha, aceiteTermos }),

  entrar: (email: string, senha: string) =>
    requisitar<TokenResponse>('POST', '/auth/login', { email, senha }),

  buscarMercados: (q: string, cidade?: string, uf?: string, pagina = 0) =>
    requisitar<Pagina<MercadoResumo>>('GET', `/mercados${query({ q, cidade, uf, pagina })}`),

  mercadosProximos: (lat: number, lng: number, raio: number, ordem: OrdemProximos) =>
    requisitar<MercadoResumo[]>('GET', `/mercados/proximos${query({ lat, lng, raio, ordem })}`),

  mercado: (id: number) => requisitar<MercadoDetalhe>('GET', `/mercados/${id}`),

  avaliacoesDoMercado: (id: number, pagina = 0) =>
    requisitar<Pagina<Avaliacao>>('GET', `/mercados/${id}/avaliacoes${query({ pagina })}`),

  avaliar: (mercadoId: number, avaliacao: AvaliacaoRequest) =>
    requisitar<Avaliacao>('POST', `/mercados/${mercadoId}/avaliacoes`, avaliacao),

  editarAvaliacao: (id: number, avaliacao: AvaliacaoRequest) =>
    requisitar<Avaliacao>('PUT', `/avaliacoes/${id}`, avaliacao),

  apagarAvaliacao: (id: number) => requisitar<void>('DELETE', `/avaliacoes/${id}`),

  denunciar: (avaliacaoId: number, motivo: MotivoDenuncia, detalhe?: string) =>
    requisitar<{ id: number }>('POST', `/avaliacoes/${avaliacaoId}/denuncias`, { motivo, detalhe }),

  diario: (pagina = 0) => requisitar<Pagina<Avaliacao>>('GET', `/eu/diario${query({ pagina })}`),
};
