import { Tabs } from 'expo-router/tabs';
import { StyleSheet, View } from 'react-native';

import { Icone } from '@/components/Icone';
import { cores, fonte, raio, tamanho } from '@/theme';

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
        tabBarLabelStyle: { fontFamily: fonte.seminegrito },
        headerTitleStyle: { fontFamily: fonte.titulo },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          headerShown: false,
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
          tabBarActiveTintColor: cores.laser,
          tabBarInactiveTintColor: cores.laser,
          tabBarLabelStyle: { fontFamily: fonte.negrito },
          tabBarIcon: () => (
            <View style={estilos.bipar}>
              <Icone nome="add" cor={cores.cartao} tamanho={22} />
            </View>
          ),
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

const estilos = StyleSheet.create({
  bipar: {
    width: tamanho.toque - 4,
    height: tamanho.avatar - 4,
    borderRadius: raio.lg,
    backgroundColor: cores.laser,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
