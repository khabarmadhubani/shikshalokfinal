import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Font from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
// Safe import — react-native-keyboard-controller native module is not available in Expo Go
let KeyboardProvider: React.ComponentType<{ children: React.ReactNode }>;
try {
  KeyboardProvider = require("react-native-keyboard-controller").KeyboardProvider;
} catch {
  KeyboardProvider = ({ children }: { children: React.ReactNode }) => <>{children}</>;
}
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import CustomSplash from "@/components/CustomSplash";
import { AppProvider } from "@/context/AppContext";
import { useAnalytics } from "@/hooks/useAnalytics";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function AnalyticsTracker() {
  useAnalytics();
  return null;
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="course/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="test/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="leaderboard" options={{ headerShown: false }} />
      <Stack.Screen name="ai-doubt" options={{ headerShown: false }} />
      <Stack.Screen name="bookmarks" options={{ headerShown: false }} />
      <Stack.Screen name="streak" options={{ headerShown: false }} />
      <Stack.Screen name="notifications" options={{ headerShown: false }} />
      <Stack.Screen name="analytics" options={{ headerShown: false }} />
      <Stack.Screen name="help" options={{ headerShown: false }} />
      <Stack.Screen name="privacy" options={{ headerShown: false }} />
      <Stack.Screen name="edit-profile" options={{ headerShown: false }} />
    </Stack>
  );
}

interface CachedBranding {
  splashScreenUrl?: string;
  logoUrl?: string;
  platformName?: string;
  appPrimaryColor?: string;
}

export default function RootLayout() {
  const [fontsReady, setFontsReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [branding, setBranding] = useState<CachedBranding>({});

  useEffect(() => {
    SplashScreen.hideAsync();

    // Load cached branding so CustomSplash can use the admin-configured logo/splash
    AsyncStorage.getItem("appSettings").then((stored) => {
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as CachedBranding;
          setBranding({
            splashScreenUrl: parsed.splashScreenUrl,
            logoUrl: parsed.logoUrl,
            platformName: parsed.platformName,
            appPrimaryColor: parsed.appPrimaryColor,
          });
        } catch { /* use defaults */ }
      }
    }).catch(() => {});

    async function loadFonts() {
      try {
        await Font.loadAsync({
          ...Ionicons.font,
          Inter_400Regular,
          Inter_500Medium,
          Inter_600SemiBold,
          Inter_700Bold,
        });
      } catch (e) {
        console.warn("Font loading error:", e);
      } finally {
        setFontsReady(true);
      }
    }
    loadFonts();
  }, []);

  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {/* Always render the app — splash overlays it while fonts / branding load */}
      <AppProvider>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <GestureHandlerRootView style={{ flex: 1 }}>
              <KeyboardProvider>
                <AnalyticsTracker />
                <RootLayoutNav />
              </KeyboardProvider>
            </GestureHandlerRootView>
          </QueryClientProvider>
        </ErrorBoundary>
      </AppProvider>

      {/* Custom splash overlays on top, fades out when animation is done
          AND fonts are ready — prevents a black flash if fonts load slowly */}
      {!(splashDone && fontsReady) && (
        <CustomSplash
          onFinish={() => setSplashDone(true)}
          splashScreenUrl={branding.splashScreenUrl}
          logoUrl={branding.logoUrl}
          platformName={branding.platformName}
          primaryColor={branding.appPrimaryColor}
        />
      )}
    </SafeAreaProvider>
  );
}
