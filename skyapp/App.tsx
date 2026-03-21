import React from "react";
import { View, ActivityIndicator, StyleSheet, StatusBar, Text } from "react-native";
import { useFonts } from "expo-font";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

// Screens — imported eagerly (lightweight)
import SplashScreen from "./src/screens/SplashScreen";
import FindStarScreen from "./src/screens/FindStarScreen";
import StarDashboardScreen from "./src/screens/StarDashboardScreen";
import Star3DViewScreen from "./src/screens/Star3DViewScreen";
import SkyMapScreen from "./src/SkyMapScreen";
import ExploreScreen from "./src/screens/ExploreScreen";
import DemoDetailScreen from "./src/screens/DemoDetailScreen";

// ── Navigation type definitions ──
export type RootStackParamList = {
  Splash: undefined;
  FindStar: undefined;
  StarDashboard: {
    starName: string;
    registrationCode: string;
    registeredAt: string;
    ra: number;
    dec: number;
    mag: number;
    constellation: string | null;
    spect: string | null;
    ownerName?: string;
    certificateUrl?: string;
  };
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
  SkyMap: {
    focusRA?: number;
    focusDec?: number;
    starName?: string;
  } | undefined;
  Explore: undefined;
  DemoDetail: { starId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const DarkTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background: "#060612",
    card: "#060612",
    text: "#fff",
    border: "transparent",
    primary: "#FFD700",
  },
};

export default function App() {
  const [fontsLoaded] = useFonts({
    "Playfair-Bold": require("@expo-google-fonts/playfair-display/700Bold/PlayfairDisplay_700Bold.ttf"),
    "Playfair-SemiBold": require("@expo-google-fonts/playfair-display/600SemiBold/PlayfairDisplay_600SemiBold.ttf"),
    "Playfair-Regular": require("@expo-google-fonts/playfair-display/400Regular/PlayfairDisplay_400Regular.ttf"),
    "Playfair-Italic": require("@expo-google-fonts/playfair-display/400Regular_Italic/PlayfairDisplay_400Regular_Italic.ttf"),
    "SpaceMono": require("@expo-google-fonts/space-mono/400Regular/SpaceMono_400Regular.ttf"),
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <StatusBar barStyle="light-content" backgroundColor="#010209" />
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={DarkTheme}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#060612" },
          animation: "fade",
          gestureEnabled: false,
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="FindStar" component={FindStarScreen} />
        <Stack.Screen name="StarDashboard" component={StarDashboardScreen} />
        <Stack.Screen name="Star3DView" component={Star3DViewScreen} options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="SkyMap" component={SkyMapScreen} />
        <Stack.Screen name="Explore" component={ExploreScreen} />
        <Stack.Screen name="DemoDetail" component={DemoDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: "#010209",
    alignItems: "center",
    justifyContent: "center",
  },
});
