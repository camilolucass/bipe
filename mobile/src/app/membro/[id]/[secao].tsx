import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { api } from '@/api/client';
import type { Avaliacao, Evento, ListaResumo, MembroResumo, MercadoMarcado, Pagina } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { ListaCartao, MercadoCapa } from '@/components/capas';
import { AvaliacaoCartao } from '@/components/cartoes';
import { ListaPaginada } from '@/components/ListaPaginada';
import { EventoLinha, MembroLinha } from '@/components/social';
import { Abas, Aviso } from '@/components/ui';
import { espaco } from '@/theme';

type SecaoMembro =
  | 'diario'
  | 'resenhas'
  | 'mercados'
  | 'quero-conhecer'
  | 'listas'
  | 'curtidas'
  | 'seguidores'
  | 'seguindo'
  | 'atividade';

const TITULOS: Record<SecaoMembro, string> = {
  diario: 'Diário',
  resenhas: 'Resenhas',
  mercados: 'Mercados visitados',
  'quero-conhecer': 'Quero conhecer',
  listas: 'Listas',
  curtidas: 'Curtidas',
  seguidores: 'Seguidores',
  seguindo: 'Seguindo',
  atividade: 'Atividade',
};

type Curtidas = 'mercados' | 'resenhas' | 'listas';

const COLUNAS = 3;

export default function SecaoDoMembro() {
  const { id, secao } = useLocalSearchParams<{ id: string; secao: SecaoMembro }>();
  const membroId = Number(id);
  const { usuario } = useAuth();
  const eu = usuario?.id === membroId;
  const { width } = useWindowDimensions();
  const largura = (width - espaco.lg * 2 - espaco.md * (COLUNAS - 1)) / COLUNAS;
  const [curtidas, setCurtidas] = useState<Curtidas>('mercados');

  const avaliacoes = useCallback(
    (pagina: number): Promise<Pagina<Avaliacao>> =>
      secao === 'resenhas'
        ? api.resenhasDe(membroId, pagina)
        : secao === 'curtidas'
          ? api.resenhasCurtidasPor(membroId, pagina)
          : api.diarioDe(membroId, pagina),
    [membroId, secao],
  );
  const mercados = useCallback(
    (pagina: number): Promise<Pagina<MercadoMarcado>> =>
      api.mercadosDe(membroId, secao === 'quero-conhecer' ? 'quero-conhecer' : secao === 'curtidas' ? 'curtidas/mercados' : 'mercados', pagina),
    [membroId, secao],
  );
  const listas = useCallback(
    (pagina: number): Promise<Pagina<ListaResumo>> =>
      secao === 'curtidas' ? api.listasCurtidasPor(membroId, pagina) : api.listasDe(membroId, pagina),
    [membroId, secao],
  );
  const membros = useCallback(
    (pagina: number): Promise<Pagina<MembroResumo>> =>
      secao === 'seguidores' ? api.seguidoresDe(membroId, pagina) : api.seguidosPor(membroId, pagina),
    [membroId, secao],
  );
  const eventos = useCallback((pagina: number) => api.atividadeDe(membroId, pagina), [membroId]);

  const titulo = <Stack.Screen options={{ title: TITULOS[secao] ?? '' }} />;

  const gradeDeMercados = (
    <ListaPaginada<MercadoMarcado>
      key={`mercados-${secao}`}
      colunas={COLUNAS}
      carregar={mercados}
      chave={(item) => String(item.mercado.id)}
      renderizar={(item) => (
        <MercadoCapa
          mercado={item.mercado}
          largura={largura}
          nota={secao === 'quero-conhecer' ? undefined : item.notaDoMembro}
          curtiu={item.curtiu}
          legenda={item.visitas > 1 ? `${item.visitas}×` : undefined}
          aoPressionar={() => router.push(`/mercado/${item.mercado.id}`)}
        />
      )}
      vazio={{
        titulo: secao === 'quero-conhecer' ? 'Nenhum mercado na fila' : 'Nenhum mercado aqui',
        mensagem: eu && secao === 'quero-conhecer' ? 'Toque no relógio na página de um mercado para guardar aqui.' : undefined,
      }}
    />
  );

  const listaDeAvaliacoes = (
    <ListaPaginada<Avaliacao>
      key={`avaliacoes-${secao}`}
      carregar={avaliacoes}
      chave={(avaliacao) => String(avaliacao.id)}
      renderizar={(avaliacao) => <AvaliacaoCartao avaliacao={avaliacao} mostrarMercado />}
      vazio={{
        titulo: secao === 'resenhas' ? 'Nenhuma resenha ainda' : secao === 'curtidas' ? 'Nenhuma resenha curtida' : 'Diário vazio',
        mensagem: eu && secao === 'diario' ? 'Bipe o mercado onde você fez a última compra.' : undefined,
        acao: eu && secao === 'diario' ? { titulo: 'Bipar agora', aoPressionar: () => router.push('/bipar') } : undefined,
      }}
    />
  );

  const listaDeListas = (
    <ListaPaginada<ListaResumo>
      key={`listas-${secao}`}
      carregar={listas}
      chave={(lista) => String(lista.id)}
      renderizar={(lista) => <ListaCartao lista={lista} aoPressionar={() => router.push(`/lista/${lista.id}`)} />}
      vazio={{
        titulo: secao === 'curtidas' ? 'Nenhuma lista curtida' : 'Nenhuma lista ainda',
        acao: eu && secao === 'listas' ? { titulo: 'Criar lista', aoPressionar: () => router.push('/lista/editar') } : undefined,
      }}
    />
  );

  let conteudo;
  switch (secao) {
    case 'diario':
    case 'resenhas':
      conteudo = listaDeAvaliacoes;
      break;
    case 'mercados':
    case 'quero-conhecer':
      conteudo = gradeDeMercados;
      break;
    case 'listas':
      conteudo = listaDeListas;
      break;
    case 'curtidas':
      conteudo = (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: espaco.lg, paddingTop: espaco.md }}>
            <Abas
              opcoes={[
                { valor: 'mercados', rotulo: 'Mercados' },
                { valor: 'resenhas', rotulo: 'Resenhas' },
                { valor: 'listas', rotulo: 'Listas' },
              ]}
              valor={curtidas}
              aoMudar={setCurtidas}
            />
          </View>
          {curtidas === 'mercados' ? gradeDeMercados : curtidas === 'resenhas' ? listaDeAvaliacoes : listaDeListas}
        </View>
      );
      break;
    case 'seguidores':
    case 'seguindo':
      conteudo = (
        <ListaPaginada<MembroResumo>
          key={`membros-${secao}`}
          carregar={membros}
          chave={(membro) => String(membro.id)}
          renderizar={(membro) => <MembroLinha membro={membro} euId={usuario?.id} />}
          vazio={{ titulo: secao === 'seguidores' ? 'Ninguém segue ainda' : 'Não segue ninguém ainda' }}
        />
      );
      break;
    case 'atividade':
      conteudo = (
        <ListaPaginada<Evento>
          carregar={eventos}
          chave={(evento) => `${evento.tipo}-${evento.quando}`}
          renderizar={(evento) => <EventoLinha evento={evento} euId={usuario?.id} />}
          vazio={{ titulo: 'Nenhuma atividade ainda' }}
        />
      );
      break;
    default:
      conteudo = <Aviso titulo="Seção não encontrada" />;
  }

  return (
    <View style={{ flex: 1 }}>
      {titulo}
      {conteudo}
    </View>
  );
}
