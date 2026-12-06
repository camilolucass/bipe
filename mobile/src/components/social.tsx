import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '@/api/client';
import type { Autor, Evento, MembroResumo } from '@/api/types';
import { Estrelas } from '@/components/Estrelas';
import { Icone, type NomeIcone } from '@/components/Icone';
import { formatarQuando, indiceDe, iniciais, plural } from '@/format';
import { cores, entrelinha, espaco, fonte, raio, tamanho, texto } from '@/theme';

export function Avatar({ autor, tamanho: lado = tamanho.avatar }: { autor: Autor; tamanho?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        estilos.avatar,
        { width: lado, height: lado, borderRadius: lado / 2, backgroundColor: cores.capas[indiceDe(autor.nomeExibicao, cores.capas.length)] },
      ]}
    >
      <Text style={[estilos.avatarTexto, { fontSize: lado / 2.6 }]}>{iniciais(autor.nomeExibicao)}</Text>
    </View>
  );
}

export function abrirMembro(id: number) {
  router.push(`/membro/${id}`);
}

export function BotaoSeguir({
  membroId,
  seguindo,
  aoMudar,
}: {
  membroId: number;
  seguindo: boolean;
  aoMudar?: (seguindo: boolean, seguidores: number) => void;
}) {
  const [estado, setEstado] = useState(seguindo);
  const [ocupado, setOcupado] = useState(false);

  async function alternar() {
    setOcupado(true);
    try {
      const resposta = await api.seguir(membroId, !estado);
      setEstado(resposta.seguindo);
      aoMudar?.(resposta.seguindo, resposta.seguidores);
    } catch (e) {
      if (e instanceof ApiError) setEstado(estado);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: estado, busy: ocupado }}
      disabled={ocupado}
      onPress={alternar}
      style={({ pressed }) => [estilos.seguir, estado && estilos.seguindo, pressed && estilos.pressionado]}
    >
      <Text style={[estilos.seguirTexto, estado && estilos.seguindoTexto]}>{estado ? 'Seguindo' : 'Seguir'}</Text>
    </Pressable>
  );
}

export function MembroLinha({ membro, euId }: { membro: MembroResumo; euId?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => abrirMembro(membro.id)}
      style={({ pressed }) => [estilos.membro, pressed && estilos.pressionado]}
    >
      <Avatar autor={membro} />
      <View style={estilos.membroTexto}>
        <Text style={estilos.membroNome} numberOfLines={1}>
          {membro.nomeExibicao}
        </Text>
        <Text style={estilos.membroMeta} numberOfLines={1}>
          {[plural(membro.visitados, 'mercado', 'mercados'), plural(membro.resenhas, 'resenha', 'resenhas'), plural(membro.seguidores, 'seguidor', 'seguidores')].join(' · ')}
        </Text>
      </View>
      {euId !== undefined && euId !== membro.id ? <BotaoSeguir membroId={membro.id} seguindo={membro.euSigo} /> : null}
    </Pressable>
  );
}

const ICONES: Record<Evento['tipo'], { nome: NomeIcone; cor: string }> = {
  AVALIOU: { nome: 'star', cor: cores.estrela },
  VISITOU: { nome: 'eye', cor: cores.visitado },
  CURTIU_MERCADO: { nome: 'heart', cor: cores.curtido },
  QUER_CONHECER: { nome: 'time', cor: cores.quero },
  CURTIU_AVALIACAO: { nome: 'heart', cor: cores.curtido },
  COMENTOU_AVALIACAO: { nome: 'chatbubble-outline', cor: cores.suave },
  CRIOU_LISTA: { nome: 'list', cor: cores.tinta },
  CURTIU_LISTA: { nome: 'heart', cor: cores.curtido },
  COMENTOU_LISTA: { nome: 'chatbubble-outline', cor: cores.suave },
  SEGUIU: { nome: 'person', cor: cores.tinta },
};

function frase(evento: Evento, euId?: number): string {
  const mercado = evento.mercado?.nome ?? '';
  const lista = evento.listaTitulo ?? '';
  const alvo = evento.alvo ? (evento.alvo.id === euId ? 'você' : evento.alvo.nomeExibicao) : '';
  const deAlvo = evento.alvo ? (evento.alvo.id === euId ? 'sua' : `de ${evento.alvo.nomeExibicao}`) : '';
  switch (evento.tipo) {
    case 'AVALIOU':
      return evento.revisita ? `voltou ao ${mercado}` : `bipou ${mercado}`;
    case 'VISITOU':
      return `visitou ${mercado}`;
    case 'CURTIU_MERCADO':
      return `curtiu ${mercado}`;
    case 'QUER_CONHECER':
      return `quer conhecer ${mercado}`;
    case 'CURTIU_AVALIACAO':
      return evento.alvo?.id === euId ? `curtiu sua avaliação de ${mercado}` : `curtiu a avaliação ${deAlvo} sobre ${mercado}`;
    case 'COMENTOU_AVALIACAO':
      return evento.alvo?.id === euId ? `comentou sua avaliação de ${mercado}` : `comentou a avaliação ${deAlvo} sobre ${mercado}`;
    case 'CRIOU_LISTA':
      return `criou a lista ${lista}`;
    case 'CURTIU_LISTA':
      return evento.alvo?.id === euId ? `curtiu sua lista ${lista}` : `curtiu a lista ${lista}`;
    case 'COMENTOU_LISTA':
      return evento.alvo?.id === euId ? `comentou sua lista ${lista}` : `comentou a lista ${lista}`;
    case 'SEGUIU':
      return `começou a seguir ${alvo}`;
  }
}

function destino(evento: Evento): (() => void) | undefined {
  if (evento.avaliacaoId) return () => router.push(`/avaliacao/${evento.avaliacaoId}`);
  if (evento.listaId) return () => router.push(`/lista/${evento.listaId}`);
  if (evento.mercado) return () => router.push(`/mercado/${evento.mercado?.id}`);
  if (evento.alvo) return () => abrirMembro(evento.alvo!.id);
  return undefined;
}

export function EventoLinha({ evento, euId }: { evento: Evento; euId?: number }) {
  const icone = ICONES[evento.tipo];
  const ator = evento.ator.id === euId ? 'Você' : evento.ator.nomeExibicao;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={destino(evento)}
      style={({ pressed }) => [estilos.evento, pressed && estilos.pressionado]}
    >
      <Pressable accessibilityRole="link" accessibilityLabel={`Perfil de ${evento.ator.nomeExibicao}`} onPress={() => abrirMembro(evento.ator.id)}>
        <Avatar autor={evento.ator} />
      </Pressable>
      <View style={estilos.eventoTexto}>
        <Text style={estilos.eventoFrase}>
          <Text style={estilos.eventoAtor}>{ator}</Text> {frase(evento, euId)}
        </Text>
        {evento.tipo === 'AVALIOU' && evento.nota !== null ? (
          <View style={estilos.eventoNota}>
            <Estrelas nota={evento.nota} tamanho={12} />
          </View>
        ) : null}
        {evento.texto ? (
          <Text style={estilos.eventoCitacao} numberOfLines={2}>
            {evento.texto}
          </Text>
        ) : null}
      </View>
      <View style={estilos.eventoLado}>
        <Icone nome={icone.nome} cor={icone.cor} tamanho={14} />
        <Text style={estilos.eventoQuando}>{formatarQuando(evento.quando)}</Text>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  pressionado: {
    opacity: 0.85,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: {
    fontFamily: fonte.negrito,
    color: cores.cartao,
  },
  seguir: {
    paddingHorizontal: espaco.md,
    paddingVertical: espaco.sm,
    borderRadius: raio.total,
    borderWidth: 1,
    borderColor: cores.laser,
    backgroundColor: cores.laser,
  },
  seguindo: {
    backgroundColor: cores.cartao,
  },
  seguirTexto: {
    fontFamily: fonte.negrito,
    fontSize: texto.pequeno,
    color: cores.cartao,
  },
  seguindoTexto: {
    color: cores.laser,
  },
  membro: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: espaco.md,
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
  },
  membroTexto: {
    flex: 1,
    marginHorizontal: espaco.md,
  },
  membroNome: {
    fontFamily: fonte.negrito,
    fontSize: texto.corpo,
    color: cores.tinta,
  },
  membroMeta: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    marginTop: espaco.xs / 2,
  },
  evento: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: espaco.md,
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
  },
  eventoTexto: {
    flex: 1,
    marginHorizontal: espaco.md,
  },
  eventoFrase: {
    fontFamily: fonte.corpo,
    fontSize: texto.corpo,
    color: cores.tinta,
    lineHeight: entrelinha.corpo,
  },
  eventoAtor: {
    fontFamily: fonte.negrito,
  },
  eventoNota: {
    marginTop: espaco.xs,
  },
  eventoCitacao: {
    fontFamily: fonte.corpo,
    fontSize: texto.pequeno,
    color: cores.suave,
    lineHeight: entrelinha.pequeno,
    marginTop: espaco.xs,
  },
  eventoLado: {
    alignItems: 'flex-end',
    gap: espaco.xs,
  },
  eventoQuando: {
    fontFamily: fonte.mono,
    fontSize: texto.mini,
    color: cores.suave,
  },
});
