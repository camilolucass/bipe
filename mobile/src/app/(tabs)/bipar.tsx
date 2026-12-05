import { router } from 'expo-router';

import { EscolherMercado } from '@/components/EscolherMercado';

export default function Bipar() {
  return (
    <EscolherMercado
      dica="Escolha o mercado e registre a visita no seu diário."
      aoEscolher={(mercado) => router.push({ pathname: '/avaliar/[id]', params: { id: String(mercado.id), nome: mercado.nome } })}
    />
  );
}
