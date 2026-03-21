import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  View, Text, StyleSheet, Dimensions, Animated, Easing,
  TouchableOpacity, Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../App";

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, "Splash"> };
const { width: W, height: H } = Dimensions.get("window");

const CAPTIONS = [
  "Every star has a story…",
  "Yours is waiting in the sky.",
  "Name it. Find it. Keep it forever.",
  "A gift written in the cosmos.",
];

/* ── Deterministic random  ── */
function sr(seed: number) { const x = Math.sin(seed + 1) * 10000; return x - Math.floor(x); }

/* ── Twinkling star ── */
const TwinkleStar = React.memo(({ x, y, size, baseOp, speed, color }: { x: number; y: number; size: number; baseOp: number; speed: number; color: string }) => {
  const anim = useRef(new Animated.Value(baseOp)).current;
  useEffect(() => {
    const t = Animated.loop(Animated.sequence([
      Animated.timing(anim, { toValue: baseOp * 0.2, duration: speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(anim, { toValue: baseOp, duration: speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    t.start();
    return () => t.stop();
  }, []);
  return (
    <Animated.View style={{
      position: "absolute", left: x, top: y, width: size, height: size,
      borderRadius: size / 2, backgroundColor: color, opacity: anim,
      ...(size > 2.5 ? { shadowColor: color, shadowOpacity: 0.8, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } } : {}),
    }} />
  );
});

const SplashStarField = React.memo(() => {
  const COLORS = ["rgba(200,210,255,1)", "rgba(255,245,230,1)", "rgba(255,210,160,1)", "rgba(230,235,255,1)"];
  const stars = useMemo(() => Array.from({ length: 150 }, (_, i) => ({
    x: sr(i * 3.7) * W, y: sr(i * 11.1) * H,
    size: sr(i * 7.3) < 0.08 ? 2 + sr(i * 2.1) * 1.8 : sr(i * 7.3) < 0.25 ? 1.2 + sr(i * 5.3) * 0.8 : 0.4 + sr(i * 9.9) * 0.7,
    baseOp: sr(i * 7.3) < 0.08 ? 0.85 : sr(i * 7.3) < 0.25 ? 0.45 : 0.15 + sr(i * 8.8) * 0.2,
    speed: 2000 + sr(i * 13.7) * 4000,
    color: COLORS[Math.floor(sr(i * 17.3) * COLORS.length)],
  })), []);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((s, i) => <TwinkleStar key={i} {...s} />)}
    </View>
  );
});

/* ── Shooting star ── */
const ShootingStar = React.memo(({ delay }: { delay: number }) => {
  const pos = useRef(new Animated.ValueXY({ x: -50, y: -50 })).current;
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const shoot = () => {
      const sx = Math.random() * W * 0.6 + W * 0.2;
      const sy = Math.random() * H * 0.3;
      pos.setValue({ x: sx, y: sy });
      Animated.sequence([
        Animated.delay(delay + Math.random() * 6000),
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0.9, duration: 100, useNativeDriver: true }),
          Animated.timing(pos, { toValue: { x: sx + 140, y: sy + 90 }, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]),
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.delay(8000 + Math.random() * 10000),
      ]).start(() => shoot());
    };
    shoot();
    return () => { pos.stopAnimation(); opacity.stopAnimation(); };
  }, []);
  return (
    <Animated.View style={{
      position: "absolute", width: 50, height: 1.5, backgroundColor: "#fff",
      borderRadius: 1, opacity, transform: [{ translateX: pos.x }, { translateY: pos.y }, { rotate: "35deg" }],
      shadowColor: "#fff", shadowOpacity: 0.8, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
    }} />
  );
});

export default function SplashScreen({ navigation }: Props) {
  const [captionIdx, setCaptionIdx] = useState(0);
  const navigatingRef = useRef(false);

  const logoScale = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const captionOpacity = useRef(new Animated.Value(0)).current;
  const captionY = useRef(new Animated.Value(20)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0.8)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const lineWidth = useRef(new Animated.Value(0)).current;
  const glowLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    Animated.sequence([
      Animated.delay(600),
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 40, friction: 6, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ]),
    ]).start();

    Animated.sequence([
      Animated.delay(1000),
      Animated.timing(lineWidth, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]).start();

    const glowLoop = Animated.loop(Animated.sequence([
      Animated.timing(glowAnim, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    glowLoopRef.current = glowLoop;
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
    CAPTIONS.forEach((_, i) => { timers.push(setTimeout(() => showCaption(i), 1200 + i * 3000)); });
    timers.push(setTimeout(() => {
      Animated.parallel([
        Animated.timing(btnOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(btnScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
      ]).start();
    }, 1200 + CAPTIONS.length * 3000 - 1000));

    return () => { timers.forEach(clearTimeout); glowLoop.stop(); };
  }, []);

  const handleEnter = () => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    glowLoopRef.current?.stop();
    setTimeout(() => { try { navigation.replace("FindStar"); } catch {} }, 50);
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#010209", "#030612", "#060a14", "#030612", "#010209"]}
        locations={[0, 0.2, 0.5, 0.8, 1]}
        style={StyleSheet.absoluteFill}
      />
      <SplashStarField />
      <ShootingStar delay={3000} />
      <ShootingStar delay={10000} />

      <View style={styles.content}>
        <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
          <Animated.View style={[styles.logoGlow, {
            opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.35] }),
            transform: [{ scale: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }],
          }]} />
          <Image source={require("../../assets/logo4you.png")} style={styles.logoImage} resizeMode="contain" />
          <Text style={styles.brandName}>Star4you</Text>
          <Animated.View style={[styles.decorLine, { width: lineWidth.interpolate({ inputRange: [0, 1], outputRange: [0, 120] }) }]} />
          <Text style={styles.brandTagline}>Name a Star · Find it in the Sky</Text>
        </Animated.View>

        <Animated.View style={[styles.captionWrap, { opacity: captionOpacity, transform: [{ translateY: captionY }] }]}>
          <Text style={styles.captionText}>{CAPTIONS[captionIdx]}</Text>
        </Animated.View>

        <Animated.View style={[styles.btnWrap, { opacity: btnOpacity, transform: [{ scale: btnScale }] }]}>
          <TouchableOpacity onPress={handleEnter} activeOpacity={0.85}>
            <LinearGradient colors={["#FFD700", "#FFA500"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.enterBtn}>
              <Text style={styles.enterBtnText}>✦  Explore the Stars  ✦</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleEnter} style={styles.skipBtn}>
            <Text style={styles.skipText}>Tap anywhere to continue</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#010209" },
  content: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, zIndex: 10 },
  logoWrap: { alignItems: "center", marginBottom: 60 },
  logoGlow: { position: "absolute", width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,215,0,0.12)", top: -30 },
  logoImage: { width: 130, height: 90, marginBottom: 20 },
  brandName: { fontFamily: "Playfair-Bold", color: "#FFD700", fontSize: 42, letterSpacing: 4, marginBottom: 14, textShadowColor: "rgba(255,215,0,0.4)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 25 },
  decorLine: { height: 1.5, backgroundColor: "rgba(255,215,0,0.4)", marginBottom: 14, borderRadius: 1 },
  brandTagline: { fontFamily: "Playfair-Italic", color: "rgba(255,255,255,0.55)", fontSize: 15, letterSpacing: 2 },
  captionWrap: { position: "absolute", bottom: 200, left: 32, right: 32, alignItems: "center" },
  captionText: { fontFamily: "Playfair-Italic", color: "rgba(255,255,255,0.85)", fontSize: 21, textAlign: "center", lineHeight: 32, letterSpacing: 0.5, textShadowColor: "rgba(0,0,0,0.8)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 },
  btnWrap: { position: "absolute", bottom: 80, alignItems: "center", zIndex: 20 },
  enterBtn: { paddingVertical: 16, paddingHorizontal: 44, borderRadius: 50, elevation: 8 },
  enterBtnText: { fontFamily: "Playfair-SemiBold", color: "#000", fontSize: 16, letterSpacing: 1.5 },
  skipBtn: { marginTop: 16, padding: 8 },
  skipText: { color: "rgba(255,255,255,0.3)", fontSize: 12, letterSpacing: 0.5 },
});
