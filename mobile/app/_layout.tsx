// Root layout — StarNomina
import { MaterialIcons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import React, { useEffect } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { I18nProvider } from "@/i18n";
import { ThemeProvider, useTheme } from "@/theme";
import { StarProvider } from "@/starContext";
import { refreshNotificationsIfNeeded } from "@/notifications";

/* ── Global crash catcher: shows alert instead of silently closing ── */
if (typeof ErrorUtils !== "undefined") {
  const prev = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
    try {
      const msg = error?.message || String(error);
      const stack = (error?.stack || "").slice(0, 400);
      Alert.alert(
        isFatal ? "Fatal Error" : "Error",
        `${msg}\n\n${stack}`,
        [{ text: "OK" }],
      );
    } catch {}
    if (prev) prev(error, isFatal);
  });
}

/* ── React Error Boundary ── */
class CrashBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  state = { hasError: false, error: "" };
  static getDerivedStateFromError(err: any) {
    return { hasError: true, error: String(err?.message || err) };
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 32, backgroundColor: "#020108" }}>
          <Text style={{ color: "#EF4444", fontSize: 18, fontWeight: "700", marginBottom: 12 }}>App Error</Text>
          <Text style={{ color: "#9B9488", fontSize: 13, textAlign: "center", lineHeight: 20 }}>
            {this.state.error}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "index",
};

SplashScreen.preventAutoHideAsync();

function InnerLayout() {
  const { theme, isDark } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} backgroundColor={theme.bg} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="star-3d" />
        <Stack.Screen name="downloads" />
        <Stack.Screen name="star-facts" />
        <Stack.Screen name="star-story" />
        <Stack.Screen name="terms" />
        <Stack.Screen name="privacy" />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    ...MaterialIcons.font,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  useEffect(() => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowInForeground: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    refreshNotificationsIfNeeded().catch(() => {});
  }, []);

  if (!loaded) return null;

  return (
    <CrashBoundary>
      <ThemeProvider>
        <I18nProvider>
          <StarProvider>
            <SafeAreaProvider>
              <InnerLayout />
            </SafeAreaProvider>
          </StarProvider>
        </I18nProvider>
      </ThemeProvider>
    </CrashBoundary>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
