export type Papel = 'USUARIO' | 'MODERADOR';

export interface Usuario {
  id: number;
  nomeExibicao: string;
  papel: Papel;
}

export interface TokenResponse {
  token: string;
  expiraEm: string;
  usuario: Usuario;
}

export interface MercadoResumo {
  id: number;
  nome: string;
  marca: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  latitude: number;
  longitude: number;
  distanciaMetros: number | null;
  notaGeral: number | null;
  qtdAvaliacoes: number;
  notaRanking: number;
  poucasAvaliacoes: boolean;
}

export interface Estatisticas {
  qtdAvaliacoes: number;
  notaGeral: number | null;
  notaAtendimento: number | null;
  notaLimpeza: number | null;
  notaQualidade: number | null;
  notaRanking: number;
  poucasAvaliacoes: boolean;
}

export interface Autor {
  id: number;
  nomeExibicao: string;
}

export interface Avaliacao {
  id: number;
  mercadoId: number;
  mercadoNome: string;
  autor: Autor;
  notaAtendimento: number;
  notaLimpeza: number;
  notaQualidade: number;
  notaMedia: number;
  resenha: string | null;
  dataVisita: string;
  criadoEm: string;
  editada: boolean;
}

export type StatusMercado = 'ATIVO' | 'FECHADO' | 'PENDENTE';

export interface MercadoDetalhe {
  id: number;
  nome: string;
  marca: string | null;
  tipo: string | null;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  cep: string | null;
  latitude: number;
  longitude: number;
  status: StatusMercado;
  estatisticas: Estatisticas;
  distribuicaoEstrelas: Record<string, number>;
  avaliacoesRecentes: Avaliacao[];
}

export interface Pagina<T> {
  itens: T[];
  pagina: number;
  tamanho: number;
  temMais: boolean;
}

export interface AvaliacaoRequest {
  notaAtendimento: number;
  notaLimpeza: number;
  notaQualidade: number;
  resenha: string | null;
  dataVisita: string | null;
}

export type MotivoDenuncia = 'OFENSA' | 'INFORMACAO_FALSA' | 'SPAM' | 'DADOS_PESSOAIS' | 'OUTRO';

export type OrdemProximos = 'DISTANCIA' | 'NOTA';
