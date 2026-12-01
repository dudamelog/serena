import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Redirect, router, Tabs } from 'expo-router';
import { AlertTriangle, CheckSquare, Heart, Home, Smile, User } from 'lucide-react-native';
import { AppHeader, LoadingScreen } from '../../src/mobile/components/ui';
import {
  GuideTarget,
  TutorialOverlay,
  TutorialRoute,
  TutorialTargetProvider,
  useTutorialGuide,
} from '../../src/mobile/components/TutorialOverlay';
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
    <TutorialTargetProvider>
      <GuidedTabs
        initials={initials}
        tutorialVisible={!user.tutorialCompleted}
        onNavigate={navigateTutorial}
        onComplete={completeTutorial}
      />
    </TutorialTargetProvider>
  );
}

function GuidedTabs({
  initials,
  tutorialVisible,
  onNavigate,
  onComplete,
}: {
  initials: string;
  tutorialVisible: boolean;
  onNavigate: (route: TutorialRoute) => void;
  onComplete: () => Promise<boolean>;
}) {
  const { reportTargetPress } = useTutorialGuide();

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
          listeners={{ tabPress: () => reportTargetPress('tab-humor') }}
          options={{
            title: 'Regulador de Humor',
            tabBarLabel: 'Humor',
            tabBarIcon: ({ color }) => (
              <GuideTarget id="tab-humor" style={styles.guideTarget}>
                <Smile size={21} color={color} />
              </GuideTarget>
            ),
          }}
        />
        <Tabs.Screen
          name="crise"
          listeners={{ tabPress: () => reportTargetPress('tab-sos') }}
          options={{
            title: 'Central de Crise',
            tabBarLabel: '',
            tabBarIcon: ({ focused }) => (
              <GuideTarget id="tab-sos" style={styles.guideTarget}>
                <View style={[styles.sosButton, focused && { backgroundColor: colors.brandInk }]}>
                  <AlertTriangle size={17} color={colors.onDanger} />
                  <Text style={styles.sosText}>SOS</Text>
                </View>
              </GuideTarget>
            ),
          }}
        />
        <Tabs.Screen
          name="tarefas"
          listeners={{ tabPress: () => reportTargetPress('tab-tasks') }}
          options={{
            title: 'Minhas Tarefas',
            tabBarLabel: 'Tarefas',
            tabBarIcon: ({ color }) => (
              <GuideTarget id="tab-tasks" style={styles.guideTarget}>
                <CheckSquare size={21} color={color} />
              </GuideTarget>
            ),
          }}
        />
        <Tabs.Screen
          name="bem-estar"
          listeners={{ tabPress: () => reportTargetPress('tab-zen') }}
          options={{
            title: 'Bem-estar',
            tabBarLabel: 'Zen',
            tabBarIcon: ({ color }) => (
              <GuideTarget id="tab-zen" style={styles.guideTarget}>
                <Heart size={21} color={color} />
              </GuideTarget>
            ),
          }}
        />
        <Tabs.Screen
          name="perfil"
          listeners={{ tabPress: () => reportTargetPress('tab-profile') }}
          options={{
            title: 'Meu Perfil',
            tabBarLabel: 'Perfil',
            tabBarIcon: ({ color }) => (
              <GuideTarget id="tab-profile" style={styles.guideTarget}>
                <User size={21} color={color} />
              </GuideTarget>
            ),
          }}
        />
      </Tabs>
      <TutorialOverlay
        visible={tutorialVisible}
        onNavigate={onNavigate}
        onComplete={onComplete}
      />
    </>
  );
}

const styles = StyleSheet.create({
  guideTarget: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 26,
    minWidth: 30,
  },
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
