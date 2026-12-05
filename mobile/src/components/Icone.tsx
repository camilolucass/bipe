import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { cores } from '@/theme';

export type NomeIcone = ComponentProps<typeof Ionicons>['name'];

export function Icone({ nome, cor = cores.tinta, tamanho = 20 }: { nome: NomeIcone; cor?: ColorValue; tamanho?: number }) {
  return <Ionicons name={nome} size={tamanho} color={typeof cor === 'number' || cor === null ? undefined : cor} />;
}
