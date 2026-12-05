import { Tabs } from 'expo-router/tabs';
import { Text, type ColorValue } from 'react-native';

import { cores } from '@/theme';

function Icone({ glifo, cor }: { glifo: string; cor: ColorValue }) {
  return <Text style={{ color: cor, fontSize: 20, fontWeight: '700' }}>{glifo}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: cores.fundo },
        headerTintColor: cores.tinta,
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: cores.fundo },
        tabBarActiveTintColor: cores.laser,
        tabBarInactiveTintColor: cores.suave,
        tabBarStyle: { backgroundColor: cores.cartao, borderTopColor: cores.linha },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Perto de mim',
          tabBarIcon: ({ color }) => <Icone glifo="◎" cor={color} />,
        }}
      />
      <Tabs.Screen
        name="busca"
        options={{
          title: 'Buscar',
          tabBarIcon: ({ color }) => <Icone glifo="⌕" cor={color} />,
        }}
      />
      <Tabs.Screen
        name="diario"
        options={{
          title: 'Diário',
          tabBarIcon: ({ color }) => <Icone glifo="☰" cor={color} />,
        }}
      />
    </Tabs>
  );
}
