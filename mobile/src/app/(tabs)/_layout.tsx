import { Tabs } from 'expo-router/tabs';

import { Icone } from '@/components/Icone';
import { cores } from '@/theme';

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
          title: 'Início',
          headerTitle: 'Bipe',
          tabBarIcon: ({ color, focused }) => <Icone nome={focused ? 'home' : 'home-outline'} cor={color} />,
        }}
      />
      <Tabs.Screen
        name="busca"
        options={{
          title: 'Buscar',
          tabBarIcon: ({ color, focused }) => <Icone nome={focused ? 'search' : 'search-outline'} cor={color} />,
        }}
      />
      <Tabs.Screen
        name="bipar"
        options={{
          title: 'Bipar',
          headerTitle: 'Bipar um mercado',
          tabBarIcon: ({ color }) => <Icone nome="add-circle" cor={color} tamanho={26} />,
        }}
      />
      <Tabs.Screen
        name="atividade"
        options={{
          title: 'Atividade',
          tabBarIcon: ({ color, focused }) => <Icone nome={focused ? 'pulse' : 'pulse-outline'} cor={color} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, focused }) => <Icone nome={focused ? 'person' : 'person-outline'} cor={color} />,
        }}
      />
    </Tabs>
  );
}
