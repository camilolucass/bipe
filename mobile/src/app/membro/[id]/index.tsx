import { useLocalSearchParams } from 'expo-router';

import { PerfilTela } from '@/components/PerfilTela';

export default function PerfilDoMembro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PerfilTela membroId={Number(id)} />;
}
