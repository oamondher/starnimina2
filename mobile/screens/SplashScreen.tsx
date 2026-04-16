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
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { useI18n } from "../i18n";
import { COLORS, GRADIENTS } from "../theme";

type Props = { navigation: StackNavigationProp<RootStackParamList, "Splash"> };

const { width: W, height: H } = Dimensions.get("window");

/* ── Floating gold particle ── */
const FloatingParticle = React.memo(({ delay, x, size }: { delay: number; x: number; size: number }) => {
  const y = useRef(new Animated.Value(H + 20)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = () => {
      y.setValue(H + 20);
      opacity.setValue(0);
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(y, { toValue: -20, duration: 8000 + Math.random() * 4000, easing: Easing.linear, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.6, duration: 1500, useNativeDriver: true }),
            Animated.delay(4000),
            Animated.timing(opacity, { toValue: 0, duration: 2000, useNativeDriver: true }),
          ]),
        ]),
      ]).start(() => animate());
    };
    animate();
  }, []);

  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: COLORS.gold,
        opacity,
        transform: [{ translateY: y }],
        shadowColor: COLORS.gold,
        shadowRadius: 8,
        shadowOpacity: 0.5,
      }}
    />
  );
});

export default function SplashScreen({ navigation }: Props) {
  const { t, lang } = useI18n();
  const isAr = lang === "ar";

  /* Emotional Arabic captions — the star speaks */
  const CAPTIONS = isAr
    ? [
        { text: "كل نجمة تحمل سرًّا… وسرُّك ينتظرك", emoji: "✦" },
        { text: "في السماء، اسمك محفور بين النجوم", emoji: "◇" },
        { text: "هدية من نور لا ينطفئ أبدًا", emoji: "❖" },
      ]
    : [
        { text: t("splash.caption1"), emoji: "✦" },
        { text: t("splash.caption2"), emoji: "◇" },
        { text: t("splash.caption3"), emoji: "❖" },
      ];

  const [captionIdx, setCaptionIdx] = useState(0);
  const navigatingRef = useRef(false);

  // Animations
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(40)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineY = useRef(new Animated.Value(20)).current;
  const captionOpacity = useRef(new Animated.Value(0)).current;
  const captionY = useRef(new Animated.Value(30)).current;
  const captionScale = useRef(new Animated.Value(0.95)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0.7)).current;
  const btnY = useRef(new Animated.Value(30)).current;
  const auroraPos = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0)).current;
  const dividerWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Aurora background drift
    Animated.loop(
      Animated.timing(auroraPos, { toValue: 1, duration: 12000, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
    ).start();

    // Gold glow pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, { toValue: 1, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glowPulse, { toValue: 0, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Logo entrance — cinematic
    Animated.sequence([
      Animated.delay(400),
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 30, friction: 6, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(logoY, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true }),
      ]),
    ]).start();

    // Tagline after logo
    Animated.sequence([
      Animated.delay(1200),
      Animated.parallel([
        Animated.timing(taglineOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.spring(taglineY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
      ]),
    ]).start();

    // Divider line expand
    Animated.sequence([
      Animated.delay(1600),
      Animated.spring(dividerWidth, { toValue: 1, tension: 40, friction: 8, useNativeDriver: false }),
    ]).start();

    // Caption cycling
    const showCaption = (idx: number) => {
      setCaptionIdx(idx);
      captionOpacity.setValue(0);
      captionY.setValue(30);
      captionScale.setValue(0.95);
      Animated.parallel([
        Animated.timing(captionOpacity, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(captionY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.spring(captionScale, { toValue: 1, tension: 60, friction: 6, useNativeDriver: true }),
      ]).start();
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(captionOpacity, { toValue: 0, duration: 600, useNativeDriver: true }),
          Animated.timing(captionScale, { toValue: 0.95, duration: 600, useNativeDriver: true }),
        ]).start();
      }, 2500);
    };

    const timers: ReturnType<typeof setTimeout>[] = [];
    CAPTIONS.forEach((_, i) => {
      timers.push(setTimeout(() => showCaption(i), 2000 + i * 3200));
    });

    // Button entrance — staggered
    timers.push(
      setTimeout(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Animated.parallel([
          Animated.spring(btnOpacity, { toValue: 1, tension: 40, friction: 6, useNativeDriver: true }),
          Animated.spring(btnScale, { toValue: 1, tension: 45, friction: 5, useNativeDriver: true }),
          Animated.spring(btnY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        ]).start();
      }, 2000 + CAPTIONS.length * 3200 - 1500)
    );

    return () => timers.forEach(clearTimeout);
  }, []);

  const handleEnter = useCallback(() => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.replace("FindStar");
  }, [navigation]);

  return (
    <ImageBackground
      source={require("../assets/splash-bg.png")}
      style={styles.container}
      resizeMode="cover"
    >
      {/* Multi-layer cinematic overlay */}
      <LinearGradient
        colors={GRADIENTS.cinematicOverlay as unknown as string[]}
        locations={[0, 0.2, 0.45, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Aurora glow effect */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.aurora,
          {
            opacity: glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.15] }),
            transform: [
              { translateX: auroraPos.interpolate({ inputRange: [0, 1], outputRange: [-30, 30] }) },
              { scale: glowPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
            ],
          },
        ]}
      />

      {/* Floating particles */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {Array.from({ length: 14 }).map((_, i) => (
          <FloatingParticle
            key={i}
            delay={i * 700}
            x={Math.random() * W}
            size={1.5 + Math.random() * 2}
          />
        ))}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Brand logo area */}
        <Animated.View
          style={[
            styles.logoArea,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }, { translateY: logoY }],
            },
          ]}
        >
          {/* Gold glow behind logo */}
          <Animated.View
            style={[
              styles.logoGlow,
              {
                opacity: glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.3] }),
                transform: [{ scale: glowPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] }) }],
              },
            ]}
          />
          <Text style={styles.brandIcon}>✦</Text>
          <Text style={[styles.brandName, isAr && styles.brandNameAr]}>Star4you</Text>
        </Animated.View>

        {/* Tagline */}
        <Animated.View style={{ opacity: taglineOpacity, transform: [{ translateY: taglineY }] }}>
          <Text style={[styles.tagline, isAr && styles.taglineAr]}>
            {isAr ? "سمِّ نجمة. اعثر عليها في السماء." : lang === "en" ? "Name a Star. Find it in the Sky." : "Nommez une Étoile. Trouvez-la."}
          </Text>
        </Animated.View>

        {/* Animated divider */}
        <Animated.View
          style={[
            styles.divider,
            { width: dividerWidth.interpolate({ inputRange: [0, 1], outputRange: [0, W * 0.4] }) },
          ]}
        />

        {/* Caption */}
        <Animated.View
          style={[
            styles.captionWrap,
            {
              opacity: captionOpacity,
              transform: [{ translateY: captionY }, { scale: captionScale }],
            },
          ]}
        >
          <Text style={styles.captionEmoji}>{CAPTIONS[captionIdx].emoji}</Text>
          <Text style={[styles.captionText, isAr && styles.captionTextAr]}>
            {CAPTIONS[captionIdx].text}
          </Text>
        </Animated.View>

        {/* Enter CTA */}
        <Animated.View
          style={[
            styles.btnWrap,
            {
              opacity: btnOpacity,
              transform: [{ scale: btnScale }, { translateY: btnY }],
            },
          ]}
        >
          <TouchableOpacity onPress={handleEnter} activeOpacity={0.85} style={styles.btnTouch}>
            <LinearGradient
              colors={GRADIENTS.goldBtn as unknown as string[]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.enterBtn}
            >
              <Text style={styles.enterBtnText}>
                {isAr ? "✦  استكشف النجوم" : t("splash.button")}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleEnter} style={styles.skipBtn} activeOpacity={0.5}>
            <Text style={styles.skipText}>
              {isAr ? "اضغط للمتابعة" : "Tap to continue"}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Bottom brand watermark */}
      <View style={styles.watermark}>
        <View style={styles.watermarkDot} />
        <Text style={styles.watermarkText}>STAR4YOU · TUNISIA</Text>
        <View style={styles.watermarkDot} />
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.spaceDark },
  aurora: {
    position: "absolute",
    top: H * 0.1,
    left: -W * 0.3,
    width: W * 1.6,
    height: H * 0.5,
    borderRadius: W,
    backgroundColor: COLORS.aurora1,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },

  // Logo
  logoArea: { alignItems: "center", marginBottom: 16 },
  logoGlow: {
    position: "absolute",
    width: 200,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,184,0,0.15)",
    top: -30,
  },
  brandIcon: {
    color: COLORS.gold,
    fontSize: 28,
    marginBottom: 8,
    textShadowColor: "rgba(255,184,0,0.6)",
    textShadowRadius: 20,
  },
  brandName: {
    color: COLORS.gold,
    fontSize: 46,
    fontWeight: "800",
    letterSpacing: 5,
    textShadowColor: "rgba(255,184,0,0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 30,
  },
  brandNameAr: { letterSpacing: 2 },

  // Tagline
  tagline: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 15,
    letterSpacing: 1.5,
    fontWeight: "300",
    textAlign: "center",
  },
  taglineAr: {
    fontSize: 17,
    letterSpacing: 0,
    fontWeight: "400",
    lineHeight: 28,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: "rgba(255,184,0,0.25)",
    marginVertical: 30,
    borderRadius: 1,
  },

  // Captions
  captionWrap: {
    alignItems: "center",
    minHeight: 80,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  captionEmoji: {
    color: "rgba(255,184,0,0.4)",
    fontSize: 16,
    marginBottom: 10,
  },
  captionText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 21,
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 32,
    letterSpacing: 0.3,
    fontWeight: "300",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 15,
  },
  captionTextAr: {
    fontSize: 24,
    fontStyle: "normal",
    fontWeight: "400",
    lineHeight: 40,
    letterSpacing: 0,
    writingDirection: "rtl",
  },

  // Button
  btnWrap: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 100 : 80,
    alignItems: "center",
    width: "100%",
  },
  btnTouch: {
    shadowColor: COLORS.gold,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  enterBtn: {
    paddingVertical: 18,
    paddingHorizontal: 52,
    borderRadius: 50,
  },
  enterBtnText: {
    color: COLORS.spaceDark,
    fontWeight: "800",
    fontSize: 17,
    letterSpacing: 1,
  },
  skipBtn: { marginTop: 18, padding: 10 },
  skipText: {
    color: "rgba(255,255,255,0.25)",
    fontSize: 12,
    letterSpacing: 1,
  },

  // Watermark
  watermark: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 40 : 24,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  watermarkDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "rgba(255,184,0,0.3)",
  },
  watermarkText: {
    color: "rgba(255,255,255,0.15)",
    fontSize: 9,
    letterSpacing: 3,
    fontWeight: "600",
  },
});
