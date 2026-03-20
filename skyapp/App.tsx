import React from "react";
import { View, ActivityIndicator, StyleSheet, StatusBar } from "react-native";
import { useFonts } from "expo-font";
import SkyMapScreen from "./src/SkyMapScreen";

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
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <SkyMapScreen />
    </>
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
