import React from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import SplashScreen from "./screens/SplashScreen";
import FindStarScreen from "./screens/FindStarScreen";
import StarDashboardScreen from "./screens/StarDashboardScreen";
import Star3DViewScreen from "./screens/Star3DViewScreen";
import SkyViewScreen from "./screens/SkyViewScreen";
import ARFinderScreen from "./screens/ARFinderScreen";
import ExploreScreen from "./screens/ExploreScreen";
import DemoDetailScreen from "./screens/DemoDetailScreen";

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
};

const Stack = createStackNavigator<RootStackParamList>();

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
      <View style={loadingStyles.container}>
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: "#060612" },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "bold" },
          cardStyle: { backgroundColor: "#060612" },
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
          options={{ title: "AR Star Finder", headerTransparent: true, headerTintColor: "#FFD700" }}
        />
        <Stack.Screen name="Explore" component={ExploreScreen} options={{ title: "✨ Explore Stars" }} />
        <Stack.Screen name="DemoDetail" component={DemoDetailScreen} options={{ title: "Star Details" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const loadingStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#060612",
    alignItems: "center",
    justifyContent: "center",
  },
});
