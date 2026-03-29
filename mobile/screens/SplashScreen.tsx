import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  TouchableOpacity,
  ImageBackground,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { useI18n } from "../i18n";

type Props = { navigation: StackNavigationProp<RootStackParamList, "Splash"> };

const { width: W, height: H } = Dimensions.get("window");

export default function SplashScreen({ navigation }: Props) {
  const { t } = useI18n();
  const CAPTIONS = [
    t("splash.caption1"),
    t("splash.caption2"),
    t("splash.caption3"),
  ];
  const [captionIdx, setCaptionIdx] = useState(0);
  const navigatingRef = useRef(false);

  // Animations
  const titleScale = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const captionOpacity = useRef(new Animated.Value(0)).current;
  const captionY = useRef(new Animated.Value(20)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0.8)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Title entrance
    Animated.sequence([
      Animated.delay(600),
      Animated.parallel([
        Animated.spring(titleScale, {
          toValue: 1,
          tension: 40,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(titleOpacity, {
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
      timers.push(setTimeout(() => showCaption(i), 1200 + i * 3000));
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
      }, 1200 + CAPTIONS.length * 3000 - 1000)
    );

    return () => timers.forEach(clearTimeout);
  }, []);

  const handleEnter = useCallback(() => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    navigation.replace("FindStar");
  }, [navigation]);

  return (
    <ImageBackground
      source={require("../assets/splash-bg.png")}
      style={styles.container}
      resizeMode="cover"
    >
      {/* Dark overlay gradient */}
      <LinearGradient
        colors={[
          "rgba(6,6,18,0.15)",
          "rgba(6,6,18,0.35)",
          "rgba(6,6,18,0.55)",
          "rgba(6,6,18,0.8)",
        ]}
        style={StyleSheet.absoluteFill}
      />

      {/* Content */}
      <View style={styles.content}>
        {/* Brand name with glow */}
        <Animated.View
          style={[
            styles.titleWrap,
            {
              opacity: titleOpacity,
              transform: [{ scale: titleScale }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.titleGlow,
              {
                opacity: glowAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.1, 0.35],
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
          <Text style={styles.brandName}>Star4you</Text>
          <Text style={styles.brandTagline}>Name a Star. Find it in the Sky.</Text>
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
              <Text style={styles.enterBtnText}>{t("splash.button")}</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleEnter} style={styles.skipBtn}>
            <Text style={styles.skipText}>Tap anywhere to continue</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#060612",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  titleWrap: {
    alignItems: "center",
    marginBottom: 60,
  },
  titleGlow: {
    position: "absolute",
    width: 220,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,215,0,0.15)",
    top: -20,
  },
  brandName: {
    color: "#FFD700",
    fontSize: 42,
    fontWeight: "bold",
    letterSpacing: 4,
    marginBottom: 10,
    textShadowColor: "rgba(255,215,0,0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 25,
  },
  brandTagline: {
    color: "rgba(255,255,255,0.65)",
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
    color: "rgba(255,255,255,0.9)",
    fontSize: 20,
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 30,
    letterSpacing: 0.5,
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  btnWrap: {
    position: "absolute",
    bottom: 80,
    alignItems: "center",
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
