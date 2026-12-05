import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api/client';
import type { Avaliacao, OrdemAvaliacoes } from '@/api/types';
import { AvaliacaoCartao } from '@/components/cartoes';
import { ListaPaginada } from '@/components/ListaPaginada';
import { Abas } from '@/components/ui';
import { espaco } from '@/theme';

export default function AvaliacoesDoMercado() {
  const parametros = useLocalSearchParams<{ id: string; ordem?: OrdemAvaliacoes; nome?: string }>();
  const mercadoId = Number(parametros.id);
  const [ordem, setOrdem] = useState<OrdemAvaliacoes>(parametros.ordem ?? 'POPULARES');
  const carregar = useCallback((pagina: number) => api.avaliacoesDoMercado(mercadoId, ordem, pagina), [mercadoId, ordem]);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: parametros.nome ? `Resenhas · ${parametros.nome}` : 'Resenhas' }} />
      <View style={{ paddingHorizontal: espaco.lg, paddingTop: espaco.md }}>
        <Abas
          opcoes={[
            { valor: 'POPULARES', rotulo: 'Populares' },
            { valor: 'RECENTES', rotulo: 'Recentes' },
            { valor: 'AMIGOS', rotulo: 'Amigos' },
          ]}
          valor={ordem}
          aoMudar={setOrdem}
        />
      </View>
      <ListaPaginada<Avaliacao>
        key={ordem}
        carregar={carregar}
        chave={(avaliacao) => String(avaliacao.id)}
        renderizar={(avaliacao) => <AvaliacaoCartao avaliacao={avaliacao} />}
        vazio={{ titulo: ordem === 'AMIGOS' ? 'Nenhum amigo escreveu sobre ele' : 'Nenhuma resenha ainda' }}
      />
    </View>
  );
}
