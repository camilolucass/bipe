import Constants from 'expo-constants';

import type {
  Avaliacao,
  AvaliacaoDetalhe,
  AvaliacaoRequest,
  Contagem,
  Curtida,
  EscopoAtividade,
  Evento,
  Explorar,
  FiltroMercados,
  Interacao,
  ListaDetalhe,
  ListaRequest,
  ListaResumo,
  MembroResumo,
  MercadoDetalhe,
  MercadoMarcado,
  MercadoResumo,
  MinhaLista,
  MotivoDenuncia,
  OrdemAvaliacoes,
  OrdemProximos,
  Pagina,
  Perfil,
  Piloto,
  Seguindo,
  SeuAno,
  TokenResponse,
} from './types';

function enderecoPadrao(): string {
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:8080` : 'http://10.0.2.2:8080';
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || enderecoPadrao()).replace(/\/$/, '');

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

function query(parametros: Record<string, string | number | boolean | undefined | null>): string {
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

  piloto: () => requisitar<Piloto>('GET', '/piloto'),

  explorar: (uf?: string | null, cidade?: string | null) =>
    requisitar<Explorar>('GET', `/explorar${query({ uf, cidade })}`),

  mercados: (filtro: FiltroMercados) =>
    requisitar<Pagina<MercadoResumo>>('GET', `/mercados${query({ ...filtro })}`),

  marcas: (uf?: string, cidade?: string) => requisitar<Contagem[]>('GET', `/mercados/marcas${query({ uf, cidade })}`),

  mercadosProximos: (lat: number, lng: number, raio: number, ordem: OrdemProximos) =>
    requisitar<MercadoResumo[]>('GET', `/mercados/proximos${query({ lat, lng, raio, ordem })}`),

  mercado: (id: number) => requisitar<MercadoDetalhe>('GET', `/mercados/${id}`),

  avaliacoesDoMercado: (id: number, ordem: OrdemAvaliacoes, pagina = 0) =>
    requisitar<Pagina<Avaliacao>>('GET', `/mercados/${id}/avaliacoes${query({ ordem, pagina })}`),

  listasDoMercado: (id: number) => requisitar<ListaResumo[]>('GET', `/mercados/${id}/listas`),

  interagir: (id: number, mudanca: Partial<Interacao>) =>
    requisitar<Interacao>('PUT', `/mercados/${id}/interacao`, mudanca),

  avaliar: (mercadoId: number, avaliacao: AvaliacaoRequest) =>
    requisitar<Avaliacao>('POST', `/mercados/${mercadoId}/avaliacoes`, avaliacao),

  avaliacao: (id: number) => requisitar<AvaliacaoDetalhe>('GET', `/avaliacoes/${id}`),

  editarAvaliacao: (id: number, avaliacao: AvaliacaoRequest) =>
    requisitar<Avaliacao>('PUT', `/avaliacoes/${id}`, avaliacao),

  apagarAvaliacao: (id: number) => requisitar<void>('DELETE', `/avaliacoes/${id}`),

  curtirAvaliacao: (id: number, curtir: boolean) =>
    requisitar<Curtida>(curtir ? 'POST' : 'DELETE', `/avaliacoes/${id}/curtida`),

  comentarAvaliacao: (id: number, texto: string) =>
    requisitar<{ id: number }>('POST', `/avaliacoes/${id}/comentarios`, { texto }),

  apagarComentario: (id: number) => requisitar<void>('DELETE', `/comentarios/${id}`),

  denunciar: (avaliacaoId: number, motivo: MotivoDenuncia, detalhe?: string) =>
    requisitar<{ id: number }>('POST', `/avaliacoes/${avaliacaoId}/denuncias`, { motivo, detalhe }),

  listas: (q?: string, pagina = 0) => requisitar<Pagina<ListaResumo>>('GET', `/listas${query({ q, pagina })}`),

  lista: (id: number) => requisitar<ListaDetalhe>('GET', `/listas/${id}`),

  criarLista: (lista: ListaRequest) => requisitar<ListaDetalhe>('POST', '/listas', lista),

  editarLista: (id: number, lista: ListaRequest) => requisitar<ListaDetalhe>('PUT', `/listas/${id}`, lista),

  apagarLista: (id: number) => requisitar<void>('DELETE', `/listas/${id}`),

  adicionarALista: (id: number, mercadoId: number) =>
    requisitar<ListaDetalhe>('POST', `/listas/${id}/itens`, { mercadoId }),

  tirarDaLista: (id: number, mercadoId: number) => requisitar<void>('DELETE', `/listas/${id}/itens/${mercadoId}`),

  curtirLista: (id: number, curtir: boolean) => requisitar<Curtida>(curtir ? 'POST' : 'DELETE', `/listas/${id}/curtida`),

  comentarLista: (id: number, texto: string) =>
    requisitar<{ id: number }>('POST', `/listas/${id}/comentarios`, { texto }),

  minhasListas: (mercadoId?: number) => requisitar<MinhaLista[]>('GET', `/eu/listas${query({ mercadoId })}`),

  eu: () => requisitar<Perfil>('GET', '/eu'),

  editarPerfil: (dados: { nomeExibicao: string; bio: string | null; cidade: string | null; uf: string | null }) =>
    requisitar<Perfil>('PUT', '/eu', dados),

  definirFavoritos: (mercadoIds: number[]) => requisitar<MercadoResumo[]>('PUT', '/eu/favoritos', { mercadoIds }),

  membros: (q?: string, pagina = 0) => requisitar<Pagina<MembroResumo>>('GET', `/membros${query({ q, pagina })}`),

  perfil: (id: number) => requisitar<Perfil>('GET', `/membros/${id}`),

  diarioDe: (id: number, pagina = 0) => requisitar<Pagina<Avaliacao>>('GET', `/membros/${id}/diario${query({ pagina })}`),

  resenhasDe: (id: number, pagina = 0) => requisitar<Pagina<Avaliacao>>('GET', `/membros/${id}/resenhas${query({ pagina })}`),

  mercadosDe: (id: number, colecao: 'mercados' | 'quero-conhecer' | 'curtidas/mercados', pagina = 0) =>
    requisitar<Pagina<MercadoMarcado>>('GET', `/membros/${id}/${colecao}${query({ pagina })}`),

  resenhasCurtidasPor: (id: number, pagina = 0) =>
    requisitar<Pagina<Avaliacao>>('GET', `/membros/${id}/curtidas/resenhas${query({ pagina })}`),

  listasCurtidasPor: (id: number, pagina = 0) =>
    requisitar<Pagina<ListaResumo>>('GET', `/membros/${id}/curtidas/listas${query({ pagina })}`),

  listasDe: (id: number, pagina = 0) => requisitar<Pagina<ListaResumo>>('GET', `/membros/${id}/listas${query({ pagina })}`),

  seguidoresDe: (id: number, pagina = 0) =>
    requisitar<Pagina<MembroResumo>>('GET', `/membros/${id}/seguidores${query({ pagina })}`),

  seguidosPor: (id: number, pagina = 0) =>
    requisitar<Pagina<MembroResumo>>('GET', `/membros/${id}/seguindo${query({ pagina })}`),

  seguir: (id: number, seguir: boolean) => requisitar<Seguindo>(seguir ? 'POST' : 'DELETE', `/membros/${id}/seguir`),

  seuAno: (id: number, ano: number) => requisitar<SeuAno>('GET', `/membros/${id}/ano/${ano}`),

  atividade: (escopo: EscopoAtividade, pagina = 0) =>
    requisitar<Pagina<Evento>>('GET', `/atividade${query({ escopo, pagina })}`),

  atividadeDe: (id: number, pagina = 0) => requisitar<Pagina<Evento>>('GET', `/membros/${id}/atividade${query({ pagina })}`),
};
