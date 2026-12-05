import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { Carregando } from '@/components/ui';
import { cores } from '@/theme';

function Navegacao() {
  const { carregando, usuario } = useAuth();

  if (carregando) {
    return <Carregando />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: cores.fundo },
        headerTintColor: cores.tinta,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: cores.fundo },
      }}
    >
      <Stack.Protected guard={!!usuario}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="perto" options={{ title: 'Perto de mim' }} />
        <Stack.Screen name="mercado/[id]/index" options={{ title: '' }} />
        <Stack.Screen name="mercado/[id]/avaliacoes" options={{ title: 'Avaliações' }} />
        <Stack.Screen name="avaliacao/[id]" options={{ title: 'Avaliação' }} />
        <Stack.Screen name="avaliar/[id]" options={{ title: 'Bipar mercado', presentation: 'modal' }} />
        <Stack.Screen name="lista/[id]" options={{ title: 'Lista' }} />
        <Stack.Screen name="lista/editar" options={{ title: 'Lista', presentation: 'modal' }} />
        <Stack.Screen name="lista/adicionar" options={{ title: 'Adicionar a uma lista', presentation: 'modal' }} />
        <Stack.Screen name="membro/[id]/index" options={{ title: '' }} />
        <Stack.Screen name="membro/[id]/[secao]" options={{ title: '' }} />
        <Stack.Screen name="membro/[id]/ano" options={{ title: 'Seu ano no mercado' }} />
        <Stack.Screen name="perfil/editar" options={{ title: 'Editar perfil', presentation: 'modal' }} />
        <Stack.Screen name="escolher-mercado" options={{ title: 'Escolher mercado', presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!usuario}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="registro" options={{ title: 'Criar conta' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Navegacao />
    </AuthProvider>
  );
}
