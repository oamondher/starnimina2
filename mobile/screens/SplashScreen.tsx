import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  TouchableOpacity,
  Image,
  Platform,
} from "react-native";
import { Video, ResizeMode, AVPlaybackStatus } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";

type Props = { navigation: StackNavigationProp<RootStackParamList, "Splash"> };

const { width: W, height: H } = Dimensions.get("window");

const CAPTIONS = [
  "Every star has a story…",
  "Yours is waiting in the sky.",
  "Name it. Find it. Keep it forever.",
  "A gift written in the cosmos.",
];

export default function SplashScreen({ navigation }: Props) {
  const [captionIdx, setCaptionIdx] = useState(0);
  const navigatingRef = useRef(false); // Guard against double navigation
  const videoRef = useRef<Video>(null);

  const logoScale = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const captionOpacity = useRef(new Animated.Value(0)).current;
  const captionY = useRef(new Animated.Value(20)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0.8)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const lineWidth = useRef(new Animated.Value(0)).current;
  const glowAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    Animated.timing(overlayOpacity, {
      toValue: 1, duration: 1500, useNativeDriver: true,
    }).start();

    Animated.sequence([
      Animated.delay(800),
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 40, friction: 6, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ]),
    ]).start();

    // Decorative line animation
    Animated.sequence([
      Animated.delay(1200),
      Animated.timing(lineWidth, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]).start();

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    glowAnimRef.current = glowLoop;
    glowLoop.start();

    const showCaption = (idx: number) => {
      setCaptionIdx(idx);
      captionOpacity.setValue(0);
      captionY.setValue(20);
      Animated.parallel([
        Animated.timing(captionOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(captionY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
      ]).start();
      setTimeout(() => {
        Animated.timing(captionOpacity, { toValue: 0, duration: 500, useNativeDriver: true }).start();
      }, 2200);
    };

    const timers: ReturnType<typeof setTimeout>[] = [];
    CAPTIONS.forEach((_, i) => {
      timers.push(setTimeout(() => showCaption(i), 1500 + i * 3000));
    });

    timers.push(
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(btnOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
          Animated.spring(btnScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
        ]).start();
      }, 1500 + CAPTIONS.length * 3000 - 1000)
    );

    return () => {
      timers.forEach(clearTimeout);
      glowLoop.stop(); // Stop the infinite animation loop
    };
  }, []);

  const handleEnter = async () => {
    // Guard: prevent double navigation (Android can fire multiple touch events)
    if (navigatingRef.current) return;
    navigatingRef.current = true;

    try {
      // Stop all animations first
      glowAnimRef.current?.stop();

      // Stop and unload the video BEFORE navigating
      // This prevents expo-av from crashing during unmount cleanup
      if (videoRef.current) {
        try {
          await videoRef.current.stopAsync();
          await videoRef.current.unloadAsync();
        } catch {
          // Video might already be released — that's fine
        }
      }
    } catch {
      // Ignore cleanup errors
    }

    // Small delay for native cleanup, then navigate
    setTimeout(() => {
      try {
        navigation.replace("FindStar");
      } catch {
        // Navigation might fail if component unmounted
      }
    }, 50);
  };

  return (
    <View style={styles.container}>
      <Video
        ref={videoRef}
        source={require("../assets/splash-video.mp4")}
        style={StyleSheet.absoluteFill}
        resizeMode={ResizeMode.COVER}
        shouldPlay
        isLooping
        isMuted
      />

      <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
        <LinearGradient
          colors={["rgba(6,6,18,0.2)", "rgba(6,6,18,0.5)", "rgba(6,6,18,0.75)", "rgba(6,6,18,0.9)"]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <View style={styles.content}>
        {/* Logo area — elegant, no frame */}
        <Animated.View
          style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}
        >
          {/* Soft glow behind */}
          <Animated.View
            style={[styles.logoGlow, {
              opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.35] }),
              transform: [{ scale: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }],
            }]}
          />

          {/* Logo image */}
          <Image
            source={require("../assets/logo4you.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />

          {/* Brand name — Playfair Display elegant serif */}
          <Text style={styles.brandName}>Star4you</Text>

          {/* Decorative line */}
          <Animated.View style={[styles.decorLine, {
            width: lineWidth.interpolate({ inputRange: [0, 1], outputRange: [0, 120] }),
          }]} />

          {/* Tagline — light elegant serif italic */}
          <Text style={styles.brandTagline}>Name a Star · Find it in the Sky</Text>
        </Animated.View>

        {/* Caption */}
        <Animated.View
          style={[styles.captionWrap, { opacity: captionOpacity, transform: [{ translateY: captionY }] }]}
        >
          <Text style={styles.captionText}>{CAPTIONS[captionIdx]}</Text>
        </Animated.View>

        {/* Enter button */}
        <Animated.View
          style={[styles.btnWrap, { opacity: btnOpacity, transform: [{ scale: btnScale }] }]}
        >
          <TouchableOpacity onPress={handleEnter} activeOpacity={0.85}>
            <LinearGradient
              colors={["#FFD700", "#FFA500"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.enterBtn}
            >
              <Text style={styles.enterBtnText}>✦  Explore the Stars  ✦</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleEnter} style={styles.skipBtn}>
            <Text style={styles.skipText}>Tap anywhere to continue</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Removed full-screen touchArea — it caused double navigation on Android */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  overlay: { ...StyleSheet.absoluteFillObject },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    zIndex: 10,
  },

  logoWrap: {
    alignItems: "center",
    marginBottom: 60,
  },
  logoGlow: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,215,0,0.12)",
    top: -30,
  },
  logoImage: {
    width: 130,
    height: 90,
    marginBottom: 20,
  },
  brandName: {
    fontFamily: "Playfair-Bold",
    color: "#FFD700",
    fontSize: 42,
    letterSpacing: 4,
    marginBottom: 14,
    textShadowColor: "rgba(255,215,0,0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 25,
  },
  decorLine: {
    height: 1.5,
    backgroundColor: "rgba(255,215,0,0.4)",
    marginBottom: 14,
    borderRadius: 1,
  },
  brandTagline: {
    fontFamily: "Playfair-Italic",
    color: "rgba(255,255,255,0.55)",
    fontSize: 15,
    letterSpacing: 2,
  },

  captionWrap: {
    position: "absolute",
    bottom: 200,
    left: 32,
    right: 32,
    alignItems: "center",
  },
  captionText: {
    fontFamily: "Playfair-Italic",
    color: "rgba(255,255,255,0.85)",
    fontSize: 21,
    textAlign: "center",
    lineHeight: 32,
    letterSpacing: 0.5,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },

  btnWrap: {
    position: "absolute",
    bottom: 80,
    alignItems: "center",
    zIndex: 20,
  },
  enterBtn: {
    paddingVertical: 16,
    paddingHorizontal: 44,
    borderRadius: 50,
    elevation: 8,
  },
  enterBtnText: {
    fontFamily: "Playfair-SemiBold",
    color: "#000",
    fontSize: 16,
    letterSpacing: 1.5,
  },
  skipBtn: { marginTop: 16, padding: 8 },
  skipText: {
    color: "rgba(255,255,255,0.3)",
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
