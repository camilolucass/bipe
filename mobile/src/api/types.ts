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

export interface Pagina<T> {
  itens: T[];
  pagina: number;
  tamanho: number;
  temMais: boolean;
}

export interface Contagem {
  nome: string;
  qtd: number;
}

export interface Autor {
  id: number;
  nomeExibicao: string;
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

export interface MercadoMini {
  id: number;
  nome: string;
  marca: string | null;
}

export interface MercadoMarcado {
  mercado: MercadoResumo;
  notaDoMembro: number | null;
  curtiu: boolean;
  visitas: number;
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

export interface Contadores {
  visitas: number;
  curtidas: number;
  queremConhecer: number;
  listas: number;
}

export interface MinhaInteracao {
  visitado: boolean;
  curtido: boolean;
  queroConhecer: boolean;
  minhaNota: number | null;
  minhaAvaliacaoId: number | null;
  minhasVisitas: number;
}

export interface Interacao {
  visitado: boolean;
  curtido: boolean;
  queroConhecer: boolean;
}

export interface AmigoNoMercado {
  amigo: Autor;
  nota: number | null;
  curtiu: boolean;
  avaliacaoId: number | null;
  temResenha: boolean;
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
  revisita: boolean;
  tags: string[];
  autorCurtiu: boolean;
  qtdCurtidas: number;
  qtdComentarios: number;
  euCurti: boolean;
  criadoEm: string;
  editada: boolean;
}

export interface Comentario {
  id: number;
  autor: Autor;
  texto: string;
  criadoEm: string;
  podeApagar: boolean;
}

export interface AvaliacaoDetalhe {
  avaliacao: Avaliacao;
  comentarios: Comentario[];
}

export type StatusMercado = 'ATIVO' | 'FECHADO' | 'PENDENTE';

export interface ListaResumo {
  id: number;
  titulo: string;
  descricao: string | null;
  ranqueada: boolean;
  publica: boolean;
  autor: Autor;
  qtdItens: number;
  qtdCurtidas: number;
  qtdComentarios: number;
  euCurti: boolean;
  capa: MercadoMini[];
  criadoEm: string;
  atualizadoEm: string;
}

export interface ItemLista {
  posicao: number;
  mercado: MercadoResumo;
  observacao: string | null;
}

export interface ListaDetalhe {
  lista: ListaResumo;
  minha: boolean;
  itens: ItemLista[];
  comentarios: Comentario[];
}

export interface MinhaLista {
  lista: ListaResumo;
  contemMercado: boolean;
}

export interface ListaRequest {
  titulo: string;
  descricao: string | null;
  ranqueada: boolean;
  publica: boolean;
  itens?: { mercadoId: number; observacao: string | null }[];
}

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
  contadores: Contadores;
  minhaInteracao: MinhaInteracao | null;
  amigos: AmigoNoMercado[];
  tagsPopulares: string[];
  avaliacoesPopulares: Avaliacao[];
  avaliacoesRecentes: Avaliacao[];
  avaliacoesDeAmigos: Avaliacao[];
  listas: ListaResumo[];
  parecidos: MercadoResumo[];
}

export interface AvaliacaoRequest {
  notaAtendimento: number;
  notaLimpeza: number;
  notaQualidade: number;
  resenha: string | null;
  dataVisita: string | null;
  tags: string[];
  curtiu: boolean;
}

export interface PerfilEstatisticas {
  visitados: number;
  visitadosEsteAno: number;
  avaliacoes: number;
  resenhas: number;
  listas: number;
  seguidores: number;
  seguindo: number;
  curtidos: number;
  queroConhecer: number;
}

export interface Membro {
  id: number;
  nomeExibicao: string;
  bio: string | null;
  cidade: string | null;
  uf: string | null;
  membroDesde: string;
  estatisticas: PerfilEstatisticas;
  eu: boolean;
  euSigo: boolean;
  meSegue: boolean;
}

export interface Perfil {
  membro: Membro;
  favoritos: MercadoResumo[];
  recentes: Avaliacao[];
  resenhasRecentes: Avaliacao[];
  resenhasPopulares: Avaliacao[];
  listasRecentes: ListaResumo[];
  distribuicaoNotas: Record<string, number>;
}

export interface MembroResumo {
  id: number;
  nomeExibicao: string;
  cidade: string | null;
  uf: string | null;
  visitados: number;
  resenhas: number;
  seguidores: number;
  euSigo: boolean;
}

export interface MercadoVezes {
  mercado: MercadoResumo;
  vezes: number;
}

export interface SeuAno {
  ano: number;
  visitas: number;
  mercadosDistintos: number;
  mercadosNovos: number;
  revisitas: number;
  resenhas: number;
  diasDeMercado: number;
  notaMedia: number | null;
  porMes: number[];
  porDiaDaSemana: number[];
  distribuicaoNotas: Record<string, number>;
  maisVisitados: MercadoVezes[];
  marcas: Contagem[];
  tags: Contagem[];
  melhores: Avaliacao[];
}

export type TipoEvento =
  | 'AVALIOU'
  | 'VISITOU'
  | 'CURTIU_MERCADO'
  | 'QUER_CONHECER'
  | 'CURTIU_AVALIACAO'
  | 'COMENTOU_AVALIACAO'
  | 'CRIOU_LISTA'
  | 'CURTIU_LISTA'
  | 'COMENTOU_LISTA'
  | 'SEGUIU';

export interface Evento {
  tipo: TipoEvento;
  quando: string;
  ator: Autor;
  mercado: MercadoMini | null;
  avaliacaoId: number | null;
  nota: number | null;
  listaId: number | null;
  listaTitulo: string | null;
  alvo: Autor | null;
  texto: string | null;
  revisita: boolean;
}

export interface Piloto {
  uf: string;
  cidades: string[];
}

export interface Explorar {
  popularesDaSemana: MercadoResumo[];
  resenhasPopulares: Avaliacao[];
  listasPopulares: ListaResumo[];
  novidadesDosAmigos: Avaliacao[];
  melhoresAvaliados: MercadoResumo[];
  membrosEmDestaque: MembroResumo[];
}

export interface Curtida {
  curtido: boolean;
  total: number;
}

export interface Seguindo {
  seguindo: boolean;
  seguidores: number;
}

export type MotivoDenuncia = 'OFENSA' | 'INFORMACAO_FALSA' | 'SPAM' | 'DADOS_PESSOAIS' | 'OUTRO';
export type OrdemProximos = 'DISTANCIA' | 'NOTA';
export type OrdemNavegacao = 'RANKING' | 'NOTA' | 'POPULARES' | 'SEMANA' | 'CURTIDOS' | 'NOME';
export type OrdemAvaliacoes = 'POPULARES' | 'RECENTES' | 'AMIGOS';
export type TipoMercado = 'SUPERMERCADO' | 'MINIMERCADO' | 'ATACAREJO';
export type EscopoAtividade = 'AMIGOS' | 'EU' | 'RECEBIDAS';

export interface FiltroMercados {
  q?: string;
  cidade?: string;
  uf?: string;
  marca?: string;
  tipo?: TipoMercado;
  ordem?: OrdemNavegacao;
  ocultarVisitados?: boolean;
  pagina?: number;
}
