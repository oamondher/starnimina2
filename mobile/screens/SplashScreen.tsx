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
} from "react-native";
import { Video, ResizeMode } from "expo-av";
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

  // Animations
  const logoScale = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const captionOpacity = useRef(new Animated.Value(0)).current;
  const captionY = useRef(new Animated.Value(20)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0.8)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Darken overlay
    Animated.timing(overlayOpacity, {
      toValue: 1,
      duration: 1500,
      useNativeDriver: true,
    }).start();

    // Logo entrance
    Animated.sequence([
      Animated.delay(800),
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 40,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Glow loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Caption cycling
    const showCaption = (idx: number) => {
      setCaptionIdx(idx);
      captionOpacity.setValue(0);
      captionY.setValue(20);
      Animated.parallel([
        Animated.timing(captionOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(captionY, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      // Fade out after
      setTimeout(() => {
        Animated.timing(captionOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start();
      }, 2200);
    };

    // Schedule captions
    const timers: ReturnType<typeof setTimeout>[] = [];
    CAPTIONS.forEach((_, i) => {
      timers.push(setTimeout(() => showCaption(i), 1500 + i * 3000));
    });

    // Show button after last caption
    timers.push(
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(btnOpacity, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.spring(btnScale, {
            toValue: 1,
            tension: 50,
            friction: 6,
            useNativeDriver: true,
          }),
        ]).start();
      }, 1500 + CAPTIONS.length * 3000 - 1000)
    );

    return () => timers.forEach(clearTimeout);
  }, []);

  const handleEnter = () => {
    navigation.replace("FindStar");
  };

  return (
    <View style={styles.container}>
      {/* Background video */}
      <Video
        source={require("../assets/splash-video.mp4")}
        style={StyleSheet.absoluteFill}
        resizeMode={ResizeMode.COVER}
        shouldPlay
        isLooping
        isMuted
      />

      {/* Dark overlay */}
      <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
        <LinearGradient
          colors={[
            "rgba(6,6,18,0.3)",
            "rgba(6,6,18,0.5)",
            "rgba(6,6,18,0.7)",
            "rgba(6,6,18,0.85)",
          ]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Content */}
      <View style={styles.content}>
        {/* Logo with glow + transparent frame */}
        <Animated.View
          style={[
            styles.logoWrap,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.logoGlow,
              {
                opacity: glowAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.15, 0.4],
                }),
                transform: [
                  {
                    scale: glowAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.3],
                    }),
                  },
                ],
              },
            ]}
          />
          {/* Transparent frame */}
          <View style={styles.logoFrame}>
            <View style={styles.logoFrameInner}>
              {/* Corner accents */}
              <View style={[styles.frameCorner, styles.frameCornerTL]} />
              <View style={[styles.frameCorner, styles.frameCornerTR]} />
              <View style={[styles.frameCorner, styles.frameCornerBL]} />
              <View style={[styles.frameCorner, styles.frameCornerBR]} />
              {/* Logo image */}
              <Image
                source={require("../assets/logo4you.png")}
                style={styles.logoImage}
                resizeMode="contain"
              />
              <Text style={styles.brandName}>Star4you</Text>
              <Text style={styles.brandTagline}>Name a Star. Find it in the Sky.</Text>
            </View>
          </View>
        </Animated.View>

        {/* Caption */}
        <Animated.View
          style={[
            styles.captionWrap,
            {
              opacity: captionOpacity,
              transform: [{ translateY: captionY }],
            },
          ]}
        >
          <Text style={styles.captionText}>{CAPTIONS[captionIdx]}</Text>
        </Animated.View>

        {/* Enter button */}
        <Animated.View
          style={[
            styles.btnWrap,
            {
              opacity: btnOpacity,
              transform: [{ scale: btnScale }],
            },
          ]}
        >
          <TouchableOpacity onPress={handleEnter} activeOpacity={0.85}>
            <LinearGradient
              colors={["#FFD700", "#FFA500"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.enterBtn}
            >
              <Text style={styles.enterBtnText}>Explore the Stars</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.replace("FindStar")}
            style={styles.skipBtn}
          >
            <Text style={styles.skipText}>Tap anywhere to continue</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Tap anywhere to skip */}
      <TouchableOpacity
        style={styles.touchArea}
        activeOpacity={1}
        onPress={handleEnter}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#060612",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    zIndex: 10,
  },
  touchArea: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
  },
  logoWrap: {
    alignItems: "center",
    marginBottom: 60,
  },
  logoGlow: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(255,215,0,0.15)",
    top: -40,
  },
  logoFrame: {
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.25)",
    borderRadius: 24,
    padding: 3,
    backgroundColor: "rgba(6,6,18,0.35)",
  },
  logoFrameInner: {
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.12)",
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: 40,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  frameCorner: {
    position: "absolute",
    width: 18,
    height: 18,
  },
  frameCornerTL: {
    top: -1,
    left: -1,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: "rgba(255,215,0,0.6)",
    borderTopLeftRadius: 6,
  },
  frameCornerTR: {
    top: -1,
    right: -1,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: "rgba(255,215,0,0.6)",
    borderTopRightRadius: 6,
  },
  frameCornerBL: {
    bottom: -1,
    left: -1,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderColor: "rgba(255,215,0,0.6)",
    borderBottomLeftRadius: 6,
  },
  frameCornerBR: {
    bottom: -1,
    right: -1,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderColor: "rgba(255,215,0,0.6)",
    borderBottomRightRadius: 6,
  },
  logoImage: {
    width: 120,
    height: 80,
    marginBottom: 16,
  },
  brandName: {
    color: "#FFD700",
    fontSize: 36,
    fontWeight: "bold",
    letterSpacing: 3,
    marginBottom: 8,
    textShadowColor: "rgba(255,215,0,0.3)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  brandTagline: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
    letterSpacing: 1,
    fontWeight: "300",
  },
  captionWrap: {
    position: "absolute",
    bottom: 200,
    left: 32,
    right: 32,
    alignItems: "center",
  },
  captionText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 20,
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 30,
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
    paddingHorizontal: 48,
    borderRadius: 50,
    elevation: 8,
  },
  enterBtnText: {
    color: "#000",
    fontWeight: "bold",
    fontSize: 17,
    letterSpacing: 1,
  },
  skipBtn: {
    marginTop: 16,
    padding: 8,
  },
  skipText: {
    color: "rgba(255,255,255,0.35)",
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
