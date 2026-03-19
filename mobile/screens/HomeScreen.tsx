import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { playTap, playWhoosh } from "../sounds";

type Props = { navigation: StackNavigationProp<RootStackParamList, "Home"> };

const { width, height } = Dimensions.get("window");

// Generate animated star field
const STARS = Array.from({ length: 80 }, (_, i) => ({
  x: Math.random() * width,
  y: Math.random() * height * 1.5,
  size: Math.random() * 3 + 0.5,
  opacity: Math.random() * 0.7 + 0.3,
  speed: Math.random() * 3000 + 2000,
}));

// Shooting stars data
const SHOOTING = Array.from({ length: 3 }, (_, i) => ({
  delay: i * 4000 + Math.random() * 3000,
  duration: 1200 + Math.random() * 800,
  startX: Math.random() * width * 0.5 + width * 0.2,
  startY: Math.random() * 200,
}));

function TwinklingStar({ star }: { star: (typeof STARS)[0] }) {
  const anim = useRef(new Animated.Value(star.opacity * 0.3)).current;

  useEffect(() => {
    const twinkle = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: star.opacity,
          duration: star.speed,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: star.opacity * 0.2,
          duration: star.speed * 0.8,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    twinkle.start();
    return () => twinkle.stop();
  }, []);

  return (
    <Animated.View
      style={[
        styles.twinkleStar,
        {
          left: star.x,
          top: star.y,
          width: star.size,
          height: star.size,
          borderRadius: star.size,
          opacity: anim,
          backgroundColor: star.size > 2 ? "#FFD700" : "#fff",
        },
      ]}
    />
  );
}

function ShootingStar({ data }: { data: (typeof SHOOTING)[0] }) {
  const pos = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shoot = () => {
      pos.setValue(0);
      opacity.setValue(0);
      Animated.sequence([
        Animated.delay(data.delay + Math.random() * 5000),
        Animated.parallel([
          Animated.timing(pos, {
            toValue: 1,
            duration: data.duration,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 1,
              duration: data.duration * 0.3,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: data.duration * 0.7,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]).start(() => shoot());
    };
    shoot();
  }, []);

  return (
    <Animated.View
      style={[
        styles.shootingStar,
        {
          opacity,
          transform: [
            {
              translateX: pos.interpolate({
                inputRange: [0, 1],
                outputRange: [data.startX, data.startX + 200],
              }),
            },
            {
              translateY: pos.interpolate({
                inputRange: [0, 1],
                outputRange: [data.startY, data.startY + 150],
              }),
            },
            { rotate: "35deg" },
          ],
        },
      ]}
    />
  );
}

export default function HomeScreen({ navigation }: Props) {
  // Entrance animations
  const logoScale = useRef(new Animated.Value(0)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(40)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const btn1Scale = useRef(new Animated.Value(0)).current;
  const btn2Scale = useRef(new Animated.Value(0)).current;
  const btn3Scale = useRef(new Animated.Value(0)).current;
  const featuresY = useRef(new Animated.Value(60)).current;
  const featuresOpacity = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Staggered entrance
    Animated.stagger(150, [
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(logoRotate, { toValue: 1, duration: 1200, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(titleY, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
      Animated.timing(subtitleOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(btn1Scale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
      Animated.spring(btn2Scale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
      Animated.spring(btn3Scale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(featuresY, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true }),
        Animated.timing(featuresOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    ]).start();

    // Continuous pulse on CTA button
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Glow animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const featureCards = [
    { emoji: "🌌", title: "AR Sky View", desc: "Point your phone at the sky and see stars highlighted in real time.", gradient: ["#1a1a4e", "#0d0d2b"] as [string, string] },
    { emoji: "✨", title: "Explore 8,000+ Stars", desc: "Browse famous stars, learn their stories, find them in the night sky.", gradient: ["#2d1b4e", "#0d0d2b"] as [string, string] },
    { emoji: "📍", title: "Live Sky Tracking", desc: "Real-time altitude & azimuth from your GPS coordinates.", gradient: ["#1b3d4e", "#0d0d2b"] as [string, string] },
    { emoji: "📜", title: "Star Certificate", desc: "Access your certificate with constellation map and coordinates.", gradient: ["#4e3b1b", "#0d0d2b"] as [string, string] },
  ];

  return (
    <View style={styles.container}>
      {/* Animated star background */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {STARS.map((s, i) => (
          <TwinklingStar key={i} star={s} />
        ))}
        {SHOOTING.map((s, i) => (
          <ShootingStar key={`shoot-${i}`} data={s} />
        ))}
      </View>

      {/* Gradient overlay */}
      <LinearGradient
        colors={["transparent", "rgba(6,6,18,0.5)", "rgba(6,6,18,0.9)", "#060612"]}
        locations={[0, 0.3, 0.6, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <ScrollView
        style={StyleSheet.absoluteFill}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <Animated.View
          style={[
            styles.logoWrap,
            {
              transform: [
                { scale: logoScale },
                { rotate: logoRotate.interpolate({ inputRange: [0, 1], outputRange: ["-180deg", "0deg"] }) },
              ],
            },
          ]}
        >
          <Text style={styles.logoEmoji}>⭐</Text>
          <Animated.View
            style={[
              styles.logoGlow,
              {
                opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.8] }),
                transform: [{ scale: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] }) }],
              },
            ]}
          />
        </Animated.View>

        <Animated.Text style={[styles.brand, { opacity: titleOpacity, transform: [{ translateY: titleY }] }]}>
          STARNOMINA
        </Animated.Text>

        <Animated.Text style={[styles.tagline, { opacity: titleOpacity, transform: [{ translateY: titleY }] }]}>
          Name a Star. Find it in the Sky.
        </Animated.Text>

        <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
          Register a star in the cosmos, find it with augmented reality, or explore the universe&apos;s most famous stars.
        </Animated.Text>

        {/* Primary CTA */}
        <Animated.View style={{ transform: [{ scale: Animated.multiply(btn1Scale, pulseAnim) }] }}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.85}
            onPress={() => { playTap(); navigation.navigate("Lookup"); }}
          >
            <LinearGradient colors={["#FFD700", "#FFA500"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.buttonGradient}>
              <Text style={styles.primaryBtnEmoji}>🔭</Text>
              <Text style={styles.primaryBtnText}>Find My Star</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Secondary CTA — Sky View */}
        <Animated.View style={{ transform: [{ scale: btn2Scale }] }}>
          <TouchableOpacity
            style={styles.skyViewButton}
            activeOpacity={0.85}
            onPress={() => { playWhoosh(); navigation.navigate("SkyView"); }}
          >
            <LinearGradient colors={["#1a0a3e", "#0d1b4e"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.skyViewGradient}>
              <Text style={styles.skyViewEmoji}>🌌</Text>
              <View>
                <Text style={styles.skyViewTitle}>Sky View</Text>
                <Text style={styles.skyViewDesc}>Point your phone at the sky</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Tertiary CTA — Explore */}
        <Animated.View style={{ transform: [{ scale: btn3Scale }] }}>
          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.85}
            onPress={() => { playWhoosh(); navigation.navigate("Explore"); }}
          >
            <Text style={styles.secondaryBtnEmoji}>✨</Text>
            <Text style={styles.secondaryBtnText}>Explore Stars — No Code Needed</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>DISCOVER</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Feature cards */}
        <Animated.View style={[styles.features, { opacity: featuresOpacity, transform: [{ translateY: featuresY }] }]}>
          {featureCards.map((f, idx) => (
            <TouchableOpacity
              key={f.title}
              activeOpacity={0.8}
              onPress={() => {
                playTap();
                if (idx === 0) navigation.navigate("SkyView");
                else if (idx === 1) navigation.navigate("Explore");
              }}
            >
              <LinearGradient colors={f.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.featureCard}>
                <Text style={styles.featureEmoji}>{f.emoji}</Text>
                <View style={styles.featureTextBlock}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text style={styles.featureDesc}>{f.desc}</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </Animated.View>

        {/* Stats */}
        <View style={styles.statsStrip}>
          {[
            { value: "8,921", label: "Stars" },
            { value: "88", label: "Constellations" },
            { value: "AR", label: "Sky View" },
          ].map((s) => (
            <View key={s.label} style={styles.statItem}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don&apos;t have a star yet?</Text>
          <TouchableOpacity style={styles.footerCta}>
            <Text style={styles.footerCtaText}>🌟 Visit starnomina.com</Text>
          </TouchableOpacity>
          <Text style={styles.copyright}>© 2026 StarNomina · International Star Registry</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  content: { paddingBottom: 60, alignItems: "center" },
  twinkleStar: { position: "absolute" },
  shootingStar: {
    position: "absolute", width: 60, height: 2, backgroundColor: "#fff", borderRadius: 1,
    shadowColor: "#fff", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 6,
  },
  logoWrap: { marginTop: 80, marginBottom: 16, width: 100, height: 100, alignItems: "center", justifyContent: "center" },
  logoEmoji: { fontSize: 64, zIndex: 2 },
  logoGlow: { position: "absolute", width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,215,0,0.15)" },
  brand: { color: "#FFD700", fontWeight: "bold", fontSize: 32, letterSpacing: 8, marginBottom: 8, textAlign: "center" },
  tagline: { color: "#e0e0e0", fontSize: 18, fontWeight: "600", marginBottom: 12, textAlign: "center" },
  subtitle: { color: "#9ca3af", fontSize: 14, textAlign: "center", lineHeight: 21, paddingHorizontal: 32, marginBottom: 32 },
  primaryButton: { marginHorizontal: 32, marginBottom: 14, borderRadius: 50, overflow: "hidden", elevation: 8 },
  buttonGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 18, paddingHorizontal: 32, gap: 10 },
  primaryBtnEmoji: { fontSize: 22 },
  primaryBtnText: { color: "#000", fontWeight: "bold", fontSize: 18, letterSpacing: 1 },
  skyViewButton: {
    marginHorizontal: 32, marginBottom: 12, borderRadius: 18, overflow: "hidden", elevation: 5,
    borderWidth: 1, borderColor: "rgba(100,100,255,0.2)",
  },
  skyViewGradient: {
    flexDirection: "row", alignItems: "center", paddingVertical: 16, paddingHorizontal: 20, gap: 14,
  },
  skyViewEmoji: { fontSize: 28 },
  skyViewTitle: { color: "#fff", fontWeight: "bold", fontSize: 16, letterSpacing: 0.5 },
  skyViewDesc: { color: "rgba(180,180,255,0.7)", fontSize: 12, marginTop: 2 },
  secondaryButton: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    marginHorizontal: 32, marginBottom: 28, paddingVertical: 16, paddingHorizontal: 24,
    borderRadius: 50, borderWidth: 1.5, borderColor: "rgba(255,215,0,0.4)", backgroundColor: "rgba(255,215,0,0.06)", gap: 8,
  },
  secondaryBtnEmoji: { fontSize: 18 },
  secondaryBtnText: { color: "#FFD700", fontWeight: "600", fontSize: 15 },
  divider: { flexDirection: "row", alignItems: "center", width: width - 64, marginBottom: 24, gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.08)" },
  dividerText: { color: "#4b5563", fontSize: 11, letterSpacing: 4, fontWeight: "bold" },
  features: { width: width - 32, gap: 12, marginBottom: 24 },
  featureCard: { flexDirection: "row", borderRadius: 18, padding: 18, gap: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", overflow: "hidden" },
  featureEmoji: { fontSize: 32, marginTop: 2 },
  featureTextBlock: { flex: 1 },
  featureTitle: { color: "#fff", fontWeight: "bold", fontSize: 16, marginBottom: 4 },
  featureDesc: { color: "#a0a0b0", fontSize: 13, lineHeight: 19 },
  statsStrip: {
    flexDirection: "row", justifyContent: "space-around", width: width - 48,
    backgroundColor: "rgba(255,215,0,0.05)", borderRadius: 16, paddingVertical: 18,
    borderWidth: 1, borderColor: "rgba(255,215,0,0.12)", marginBottom: 32,
  },
  statItem: { alignItems: "center", flex: 1 },
  statValue: { color: "#FFD700", fontWeight: "bold", fontSize: 22, marginBottom: 2 },
  statLabel: { color: "#6b7280", fontSize: 11, letterSpacing: 1 },
  footer: { alignItems: "center", paddingHorizontal: 24, gap: 8 },
  footerText: { color: "#4b5563", fontSize: 14 },
  footerCta: { paddingVertical: 8, paddingHorizontal: 20, borderRadius: 20, backgroundColor: "rgba(255,215,0,0.08)", borderWidth: 1, borderColor: "rgba(255,215,0,0.2)" },
  footerCtaText: { color: "#FFD700", fontWeight: "600", fontSize: 14 },
  copyright: { color: "#374151", fontSize: 11, marginTop: 8 },
});
