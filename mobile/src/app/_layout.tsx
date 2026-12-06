import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { Carregando } from '@/components/ui';
import { cores, fonte } from '@/theme';

void SplashScreen.preventAutoHideAsync();

function Navegacao() {
  const { carregando, usuario } = useAuth();
  const [fontesProntas, erroFontes] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
    SpaceGrotesk_700Bold,
  });
  const pronto = !carregando && (fontesProntas || !!erroFontes);

  useEffect(() => {
    if (pronto) void SplashScreen.hideAsync();
  }, [pronto]);

  if (!pronto) {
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
        headerTitleStyle: { fontFamily: fonte.titulo },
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
