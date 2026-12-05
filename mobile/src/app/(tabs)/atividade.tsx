import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api/client';
import type { EscopoAtividade, Evento } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { ListaPaginada } from '@/components/ListaPaginada';
import { EventoLinha } from '@/components/social';
import { Abas } from '@/components/ui';
import { espaco } from '@/theme';

const VAZIO: Record<EscopoAtividade, { titulo: string; mensagem: string }> = {
  AMIGOS: { titulo: 'Nada por aqui ainda', mensagem: 'Siga outras pessoas para ver o que elas andam bipando.' },
  EU: { titulo: 'Você ainda não fez nada', mensagem: 'Bipe um mercado, curta ou monte uma lista.' },
  RECEBIDAS: { titulo: 'Nenhuma interação ainda', mensagem: 'Curtidas, comentários e novos seguidores aparecem aqui.' },
};

export default function Atividade() {
  const { usuario } = useAuth();
  const [escopo, setEscopo] = useState<EscopoAtividade>('AMIGOS');
  const carregar = useCallback((pagina: number) => api.atividade(escopo, pagina), [escopo]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: espaco.lg, paddingTop: espaco.md }}>
        <Abas
          opcoes={[
            { valor: 'AMIGOS', rotulo: 'Amigos' },
            { valor: 'EU', rotulo: 'Você' },
            { valor: 'RECEBIDAS', rotulo: 'Recebidas' },
          ]}
          valor={escopo}
          aoMudar={setEscopo}
        />
      </View>
      <ListaPaginada<Evento>
        key={escopo}
        carregar={carregar}
        chave={(evento) => `${evento.tipo}-${evento.quando}-${evento.ator.id}`}
        renderizar={(evento) => <EventoLinha evento={evento} euId={usuario?.id} />}
        vazio={{
          ...VAZIO[escopo],
          acao: escopo === 'AMIGOS' ? { titulo: 'Encontrar pessoas', aoPressionar: () => router.push({ pathname: '/busca', params: { aba: 'membros' } }) } : undefined,
        }}
      />
    </View>
  );
}
