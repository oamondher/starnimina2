import React, { Suspense } from "react";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";

// Only import lightweight screens eagerly
import SplashScreen from "./screens/SplashScreen";
import FindStarScreen from "./screens/FindStarScreen";

// Lazy-load heavy screens with native module imports (camera, sensors, location, notifications)
// This prevents expo-camera, expo-sensors, expo-location, expo-notifications
// from being loaded at app startup, which causes crashes on some Android devices.
const StarDashboardScreen = React.lazy(() => import("./screens/StarDashboardScreen"));
const Star3DViewScreen = React.lazy(() => import("./screens/Star3DViewScreen"));
const SkyViewScreen = React.lazy(() => import("./screens/SkyViewScreen"));
const ARFinderScreen = React.lazy(() => import("./screens/ARFinderScreen"));
const ExploreScreen = React.lazy(() => import("./screens/ExploreScreen"));
const DemoDetailScreen = React.lazy(() => import("./screens/DemoDetailScreen"));

// Loading fallback for lazy screens
function ScreenLoading() {
  return (
    <View style={loadingStyles.container}>
      <ActivityIndicator size="large" color="#FFD700" />
    </View>
  );
}

// Error boundary to catch crashes gracefully instead of killing the app
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  state = { hasError: false, error: "" };
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={loadingStyles.container}>
          <Text style={{ color: "#FFD700", fontSize: 18, marginBottom: 10 }}>Something went wrong</Text>
          <Text style={{ color: "#888", fontSize: 12, textAlign: "center", paddingHorizontal: 30 }}>
            {this.state.error}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

// Wrap lazy components in Suspense
function withSuspense<P extends object>(LazyComponent: React.LazyExoticComponent<React.ComponentType<P>>) {
  return function SuspenseWrapper(props: P) {
    return (
      <Suspense fallback={<ScreenLoading />}>
        <ErrorBoundary>
          <LazyComponent {...props} />
        </ErrorBoundary>
      </Suspense>
    );
  };
}

const LazyStarDashboard = withSuspense(StarDashboardScreen);
const LazyStar3DView = withSuspense(Star3DViewScreen);
const LazySkyView = withSuspense(SkyViewScreen);
const LazyARFinder = withSuspense(ARFinderScreen);
const LazyExplore = withSuspense(ExploreScreen);
const LazyDemoDetail = withSuspense(DemoDetailScreen);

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
        <Stack.Screen name="StarDashboard" component={LazyStarDashboard} options={{ title: "⭐ My Star" }} />
        <Stack.Screen name="Star3DView" component={LazyStar3DView} options={{ headerShown: false }} />
        <Stack.Screen name="SkyView" component={LazySkyView} options={{ headerShown: false }} />
        <Stack.Screen
          name="ARFinder"
          component={LazyARFinder}
          options={{ title: "AR Star Finder", headerTransparent: true, headerTintColor: "#FFD700" }}
        />
        <Stack.Screen name="Explore" component={LazyExplore} options={{ title: "✨ Explore Stars" }} />
        <Stack.Screen name="DemoDetail" component={LazyDemoDetail} options={{ title: "Star Details" }} />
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
