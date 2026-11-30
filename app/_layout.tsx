import React from 'react';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import {
  IBMPlexSansCondensed_600SemiBold,
  IBMPlexSansCondensed_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-condensed';
import {
  Sora_400Regular,
  Sora_600SemiBold,
} from '@expo-google-fonts/sora';
import { AppProvider } from '../src/mobile/context/AppContext';
import { LoadingScreen } from '../src/mobile/components/ui';
import { colors } from '../src/mobile/theme';
import { serenaFaviconHref } from '../src/mobile/brandAssets';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    IBMPlexSansCondensed_600SemiBold,
    IBMPlexSansCondensed_700Bold,
    Sora_400Regular,
    Sora_600SemiBold,
  });

  if (!fontsLoaded) return <LoadingScreen />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <Head>
        <title>Serena</title>
        <link rel="icon" type="image/svg+xml" href={serenaFaviconHref} />
      </Head>
      <AppProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </AppProvider>
    </GestureHandlerRootView>
  );
}
