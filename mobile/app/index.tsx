// Splash screen — Immersive night sky with gold StarNomina branding
import { useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef } from "react";
import { Animated, Dimensions, ImageBackground, StyleSheet, View, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

SplashScreen.preventAutoHideAsync();

const { width: W, height: H } = Dimensions.get("window");
const galaxyImage = require("@/assets/galaxy-bg.png");

export default function Splash() {
  const router = useRouter();
  const fadeIn = useRef(new Animated.Value(0)).current;
  const titleFade = useRef(new Animated.Value(0)).current;
  const subtitleFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let isMounted = true;
    const go = async () => {
      try { await SplashScreen.hideAsync(); } catch {}

      // Animate sky appearing
      Animated.sequence([
        Animated.timing(fadeIn, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(titleFade, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(subtitleFade, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]).start();

      await new Promise((r) => setTimeout(r, 4000));
      if (!isMounted) return;

      Animated.timing(fadeIn, { toValue: 0, duration: 600, useNativeDriver: true }).start(() => {
        if (isMounted) router.replace("/login");
      });
    };
    go();
    return () => { isMounted = false; };
  }, [router]);

  return (
    <View style={styles.container}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeIn }]}>
        <ImageBackground
          source={galaxyImage}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        >
          {/* Subtle vignette */}
          <LinearGradient
            colors={["rgba(2,1,8,0.4)", "transparent", "rgba(2,1,8,0.7)"]}
            locations={[0, 0.4, 1]}
            style={StyleSheet.absoluteFill}
          />

          {/* Center branding */}
          <View style={styles.overlay}>
            <Animated.Text style={[styles.title, { opacity: titleFade }]}>
              Star<Text style={styles.goldText}>Nomina</Text>
            </Animated.Text>
            <Animated.Text style={[styles.subtitle, { opacity: subtitleFade }]}>
              International Star Registry
            </Animated.Text>
          </View>
        </ImageBackground>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020108",
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 38,
    fontWeight: "200",
    color: "#E8E6E3",
    letterSpacing: 4,
  },
  goldText: {
    color: "#CFAE5D",
    fontWeight: "300",
  },
  subtitle: {
    fontSize: 12,
    color: "rgba(207,174,93,0.7)",
    letterSpacing: 3,
    marginTop: 12,
    textTransform: "uppercase",
    fontWeight: "500",
  },
});
