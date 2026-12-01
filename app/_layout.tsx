import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View, ViewStyle } from 'react-native';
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
import { AppProvider, useApp } from '../src/mobile/context/AppContext';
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
        <AccessibleApp />
      </AppProvider>
    </GestureHandlerRootView>
  );
}

function AccessibleApp() {
  const { user } = useApp();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.dataset.serenaContrast = user.highContrast ? 'high' : 'default';
    document.documentElement.dataset.serenaColorVision = user.colorVisionMode;
    document.documentElement.dataset.serenaText = user.largeText ? 'large' : 'default';
  }, [user.colorVisionMode, user.highContrast, user.largeText]);

  const filters = [
    user.highContrast ? 'contrast(1.25)' : '',
    user.colorVisionMode === 'deuteranopia' ? 'hue-rotate(-8deg) saturate(0.82)' : '',
    user.colorVisionMode === 'protanopia' ? 'hue-rotate(12deg) saturate(0.78)' : '',
    user.colorVisionMode === 'tritanopia' ? 'hue-rotate(28deg) saturate(0.84)' : '',
  ].filter(Boolean);
  const webEffects = Platform.OS === 'web' && filters.length
    ? ({ filter: filters.join(' ') } as ViewStyle)
    : undefined;
  const textScale = user.largeText
    ? Platform.OS === 'web'
      ? ({ alignSelf: 'center', width: '92.6%', zoom: 1.08 } as ViewStyle)
      : styles.largeText
    : undefined;

  return (
    <View style={[styles.app, webEffects, textScale]}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  app: {
    backgroundColor: colors.background,
    flex: 1,
  },
  largeText: {
    alignSelf: 'center',
    transform: [{ scale: 1.06 }],
    width: '94.4%',
  },
});
