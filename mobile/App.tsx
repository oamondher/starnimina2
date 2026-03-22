import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import SplashScreen from "./screens/SplashScreen";
import FindStarScreen from "./screens/FindStarScreen";
import StarDashboardScreen from "./screens/StarDashboardScreen";
import Star3DViewScreen from "./screens/Star3DViewScreen";
import SkyViewScreen from "./screens/SkyViewScreen";
import ARFinderScreen from "./screens/ARFinderScreen";
import ExploreScreen from "./screens/ExploreScreen";
import DemoDetailScreen from "./screens/DemoDetailScreen";
import DownloadsScreen from "./screens/DownloadsScreen";
import StarFactsScreen from "./screens/StarFactsScreen";
import { COLORS } from "./theme";
import { refreshNotificationsIfNeeded } from "./notifications";

export type RootStackParamList = {
  Splash: undefined;
  FindStar: undefined;
  StarDashboard: { code: string };
  Star3DView: {
    starName: string;
    registrationCode: string;
    registeredAt: string;
    ra: number;
    dec: number;
    mag: number;
    constellation: string | null;
    spect: string | null;
  };
  SkyView: {
    highlightRa?: number;
    highlightDec?: number;
    highlightName?: string;
  } | undefined;
  ARFinder: { code: string; starName: string; ra: number; dec: number };
  Explore: undefined;
  DemoDetail: { starId: string };
  Downloads: {
    starName: string;
    registrationCode: string;
    registeredAt: string;
    ra: number;
    dec: number;
    mag: number;
    constellation: string | null;
    spect: string | null;
    dedicatedTo?: string;
  };
  StarFacts: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function App() {
  // Configure notification display when app is in foreground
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
    // Auto-renew scheduled notifications if 10+ days passed
    refreshNotificationsIfNeeded().catch(() => {});
  }, []);

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.spaceDark },
          headerTintColor: COLORS.white,
          headerTitleStyle: { fontWeight: "bold" },
          cardStyle: { backgroundColor: COLORS.spaceDark },
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen name="FindStar" component={FindStarScreen} options={{ headerShown: false }} />
        <Stack.Screen name="StarDashboard" component={StarDashboardScreen} options={{ title: "⭐ My Star" }} />
        <Stack.Screen name="Star3DView" component={Star3DViewScreen} options={{ headerShown: false }} />
        <Stack.Screen name="SkyView" component={SkyViewScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="ARFinder"
          component={ARFinderScreen}
          options={{ title: "AR Star Finder", headerTransparent: true, headerTintColor: COLORS.gold }}
        />
        <Stack.Screen name="Explore" component={ExploreScreen} options={{ title: "✨ Explore Stars" }} />
        <Stack.Screen name="DemoDetail" component={DemoDetailScreen} options={{ title: "Star Details" }} />
        <Stack.Screen name="Downloads" component={DownloadsScreen} options={{ title: "📥 Downloads" }} />
        <Stack.Screen name="StarFacts" component={StarFactsScreen} options={{ title: "💡 Star Facts" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
