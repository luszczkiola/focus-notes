import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useTaskStore } from '@/store/useTaskStore';
import { useOutreachStore } from '@/store/useOutreachStore';
import { useSettingsStore } from '@/store/useSettingsStore';

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const load = useTaskStore(s => s.load);
  const runMaintenance = useTaskStore(s => s.runMaintenance);
  const loadOutreach = useOutreachStore(s => s.load);
  const loadSettings = useSettingsStore(s => s.load);
  const getAgingDays = useSettingsStore(s => s.getAgingDays);
  const getFadedDays = useSettingsStore(s => s.getFadedDays);

  useEffect(() => {
    (async () => {
      try {
        await loadSettings();
        await load();
        await loadOutreach();
        await runMaintenance(getAgingDays(), getFadedDays());
      } catch (e) {
        console.error('Startup load failed', e);
      }
    })();
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <RootLayoutNav />
        </GestureHandlerRootView>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
