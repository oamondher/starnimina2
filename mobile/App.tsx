import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import HomeScreen from "./screens/HomeScreen";
import LookupScreen from "./screens/LookupScreen";
import StarDetailScreen from "./screens/StarDetailScreen";
import ARFinderScreen from "./screens/ARFinderScreen";
import ExploreScreen from "./screens/ExploreScreen";
import DemoDetailScreen from "./screens/DemoDetailScreen";
import SkyViewScreen from "./screens/SkyViewScreen";

export type RootStackParamList = {
  Home: undefined;
  Lookup: undefined;
  Explore: undefined;
  SkyView: undefined;
  DemoDetail: { starId: string };
  StarDetail: { code: string };
  ARFinder: { code: string; starName: string; ra: number; dec: number };
};

const Stack = createStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: "#060612" },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "bold" },
          cardStyle: { backgroundColor: "#060612" },
          animationEnabled: true,
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Lookup" component={LookupScreen} options={{ title: "Find Your Star" }} />
        <Stack.Screen name="Explore" component={ExploreScreen} options={{ title: "✨ Explore Stars" }} />
        <Stack.Screen name="DemoDetail" component={DemoDetailScreen} options={{ title: "Star Details" }} />
        <Stack.Screen name="StarDetail" component={StarDetailScreen} options={{ title: "Star Registry" }} />
        <Stack.Screen
          name="ARFinder"
          component={ARFinderScreen}
          options={{ title: "AR Star Finder", headerTransparent: true, headerTintColor: "#FFD700" }}
        />
        <Stack.Screen
          name="SkyView"
          component={SkyViewScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
