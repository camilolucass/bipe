import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { api, ApiError } from '@/api/client';
import { EscolherMercado } from '@/components/EscolherMercado';

export default function EscolherMercadoTela() {
  const { proposito, listaId, atuais, posicao } = useLocalSearchParams<{
    proposito: 'favorito' | 'lista';
    listaId?: string;
    atuais?: string;
    posicao?: string;
  }>();

  async function escolher(mercadoId: number) {
    try {
      if (proposito === 'favorito') {
        const lista = (atuais ? atuais.split(',') : []).map(Number).filter((id) => id > 0 && id !== mercadoId);
        const indice = Math.min(Number(posicao ?? lista.length), lista.length);
        lista.splice(indice, 0, mercadoId);
        await api.definirFavoritos(lista.slice(0, 4));
      } else if (listaId) {
        await api.adicionarALista(Number(listaId), mercadoId);
      }
      router.back();
    } catch (e) {
      Alert.alert('Não foi possível salvar', e instanceof ApiError ? e.message : 'Tente de novo.');
    }
  }

  return (
    <EscolherMercado
      dica={proposito === 'favorito' ? 'Escolha um dos seus 4 mercados favoritos.' : 'Escolha o mercado para pôr na lista.'}
      aoEscolher={(mercado) => void escolher(mercado.id)}
    />
  );
}
