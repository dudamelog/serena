import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Redirect, router, Tabs } from 'expo-router';
import { AlertTriangle, CheckSquare, Heart, Home, Smile, User } from 'lucide-react-native';
import { AppHeader, LoadingScreen } from '../../src/mobile/components/ui';
import { TutorialOverlay, TutorialRoute } from '../../src/mobile/components/TutorialOverlay';
import { useApp } from '../../src/mobile/context/AppContext';
import { colors, fonts, shadows } from '../../src/mobile/theme';

export default function TabsLayout() {
  const { isHydrated, isLoggedIn, user, updatePreferences } = useApp();
  const initials = user.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const navigateTutorial = useCallback((route: TutorialRoute) => {
    router.replace(route);
  }, []);
  const completeTutorial = useCallback(async () => {
    const result = await updatePreferences({ tutorialCompleted: true });
    if (!result.ok) return false;
    router.replace('/');
    return true;
  }, [updatePreferences]);

  if (!isHydrated) return <LoadingScreen />;
  if (!isLoggedIn) return <Redirect href="/login" />;

  return (
    <>
      <Tabs
      screenOptions={({ route }) => ({
        header: ({ options }) => <AppHeader title={(options.title as string) || route.name} initials={initials} />,
        tabBarActiveTintColor: route.name === 'crise' ? colors.danger : colors.brandStrong,
        tabBarInactiveTintColor: colors.softMuted,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabItem,
      })}
      >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarLabel: 'Início',
          tabBarIcon: ({ color }) => <Home size={21} color={color} />,
        }}
      />
      <Tabs.Screen
        name="humor"
        options={{
          title: 'Regulador de Humor',
          tabBarLabel: 'Humor',
          tabBarIcon: ({ color }) => <Smile size={21} color={color} />,
        }}
      />
      <Tabs.Screen
        name="crise"
        options={{
          title: 'Central de Crise',
          tabBarLabel: '',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.sosButton, focused && { backgroundColor: colors.brandInk }]}>
              <AlertTriangle size={17} color={colors.onDanger} />
              <Text style={styles.sosText}>SOS</Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="tarefas"
        options={{
          title: 'Minhas Tarefas',
          tabBarLabel: 'Tarefas',
          tabBarIcon: ({ color }) => <CheckSquare size={21} color={color} />,
        }}
      />
      <Tabs.Screen
        name="bem-estar"
        options={{
          title: 'Bem-estar',
          tabBarLabel: 'Zen',
          tabBarIcon: ({ color }) => <Heart size={21} color={color} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Meu Perfil',
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ color }) => <User size={21} color={color} />,
        }}
      />
      </Tabs>
      <TutorialOverlay
        visible={!user.tutorialCompleted}
        onNavigate={navigateTutorial}
        onComplete={completeTutorial}
      />
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    alignSelf: 'center',
    backgroundColor: colors.glassStrong,
    borderColor: colors.glassBorder,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopColor: colors.glassBorder,
    borderWidth: 1,
    height: 82,
    marginBottom: 0,
    maxWidth: 430,
    paddingBottom: 18,
    paddingTop: 8,
    width: '100%',
    ...shadows.glass,
  },
  tabItem: {
    borderRadius: 22,
    minWidth: 50,
  },
  tabLabel: {
    fontFamily: fonts.heading,
    fontSize: 11,
  },
  sosButton: {
    alignItems: 'center',
    backgroundColor: colors.danger,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: 27,
    height: 54,
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: colors.danger,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    width: 54,
  },
  sosText: {
    color: colors.onDanger,
    fontFamily: fonts.headingBold,
    fontSize: 9,
    marginTop: -1,
  },
});
