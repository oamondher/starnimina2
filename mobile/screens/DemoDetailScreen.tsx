import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Animated,
  Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { DEMO_STARS, DemoStar } from "../demoStars";
import { playSuccess, playTap, playTwinkle } from "../sounds";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "DemoDetail">;
  route: RouteProp<RootStackParamList, "DemoDetail">;
};

const { width } = Dimensions.get("window");

function raToHMS(ra: number): string {
  const h = Math.floor(ra);
  const m = Math.floor((ra - h) * 60);
  const s = Math.round(((ra - h) * 60 - m) * 60);
  return `${h}h ${m}m ${s}s`;
}
function decToDMS(dec: number): string {
  const sign = dec >= 0 ? "+" : "-";
  const abs = Math.abs(dec);
  const d = Math.floor(abs);
  const m = Math.floor((abs - d) * 60);
  const s = Math.round(((abs - d) * 60 - m) * 60);
  return `${sign}${d}° ${m}' ${s}"`;
}

function starColor(spect: string): string {
  const first = spect.charAt(0).toUpperCase();
  switch (first) {
    case "O": return "#9bb0ff";
    case "B": return "#aabfff";
    case "A": return "#cad7ff";
    case "F": return "#f8f7ff";
    case "G": return "#fff4ea";
    case "K": return "#ffd2a1";
    case "M": return "#ffcc6f";
    default: return "#fff";
  }
}

export default function DemoDetailScreen({ navigation, route }: Props) {
  const star = DEMO_STARS.find((s) => s.id === route.params.starId);

  // Animations
  const heroScale = useRef(new Animated.Value(0)).current;
  const heroGlow = useRef(new Animated.Value(0)).current;
  const contentY = useRef(new Animated.Value(40)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const coordSlide = useRef(new Animated.Value(80)).current;
  const coordOpacity = useRef(new Animated.Value(0)).current;
  const factY = useRef(new Animated.Value(40)).current;
  const factOpacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const twinkleAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    playSuccess();

    Animated.stagger(200, [
      // Star appear
      Animated.spring(heroScale, { toValue: 1, tension: 40, friction: 5, useNativeDriver: true }),
      // Content slide
      Animated.parallel([
        Animated.spring(contentY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.timing(contentOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
      // Coordinates
      Animated.parallel([
        Animated.spring(coordSlide, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.timing(coordOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      // Fun fact
      Animated.parallel([
        Animated.spring(factY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.timing(factOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      // Button
      Animated.spring(btnScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
    ]).start();

    // Continuous glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(heroGlow, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(heroGlow, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Button pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Twinkle
    Animated.loop(
      Animated.sequence([
        Animated.timing(twinkleAnim, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(twinkleAnim, { toValue: 0.3, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  if (!star) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>Star not found</Text>
      </View>
    );
  }

  const color = starColor(star.spect);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Star hero */}
      <Animated.View style={[styles.heroWrap, { transform: [{ scale: heroScale }] }]}>
        {/* Outer glow rings */}
        <Animated.View
          style={[
            styles.glowRing3,
            {
              backgroundColor: color,
              opacity: heroGlow.interpolate({ inputRange: [0, 1], outputRange: [0.03, 0.08] }),
              transform: [{ scale: heroGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }) }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.glowRing2,
            {
              backgroundColor: color,
              opacity: heroGlow.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.15] }),
              transform: [{ scale: heroGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.glowRing1,
            {
              backgroundColor: color,
              opacity: heroGlow.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.35] }),
            },
          ]}
        />
        {/* Core */}
        <Animated.View
          style={[
            styles.starCore,
            {
              backgroundColor: color,
              opacity: twinkleAnim,
              shadowColor: color,
              shadowOpacity: 1,
              shadowRadius: 30,
            },
          ]}
        />
      </Animated.View>

      {/* Name & type */}
      <Animated.View style={[styles.nameSection, { opacity: contentOpacity, transform: [{ translateY: contentY }] }]}>
        <Text style={[styles.starName, { color }]}>{star.name}</Text>
        <Text style={styles.properName}>{star.properName}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>⭐ GUEST PREVIEW</Text>
        </View>
        <Text style={styles.description}>{star.description}</Text>
      </Animated.View>

      {/* Coordinates panel */}
      <Animated.View style={{ opacity: coordOpacity, transform: [{ translateX: coordSlide }] }}>
        <LinearGradient colors={["rgba(20,20,50,0.8)", "rgba(10,10,30,0.9)"]} style={styles.coordPanel}>
          <Text style={styles.coordTitle}>⊕ STELLAR COORDINATES</Text>
          <View style={styles.coordGrid}>
            {[
              { icon: "⊕", label: "RIGHT ASCENSION", value: raToHMS(star.ra) },
              { icon: "◎", label: "DECLINATION", value: decToDMS(star.dec) },
              { icon: "✦", label: "MAGNITUDE", value: star.mag.toFixed(2) },
              { icon: "⬡", label: "DISTANCE", value: `${(star.dist * 3.26).toFixed(0)} ly` },
              { icon: "⟡", label: "CONSTELLATION", value: star.constellation },
              { icon: "⊛", label: "SPECTRAL TYPE", value: star.spect },
            ].map((c) => (
              <View key={c.label} style={styles.coordRow}>
                <Text style={styles.coordIcon}>{c.icon}</Text>
                <Text style={styles.coordLabel}>{c.label}</Text>
                <Text style={[styles.coordValue, { color }]}>{c.value}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Fun fact */}
      <Animated.View style={{ opacity: factOpacity, transform: [{ translateY: factY }] }}>
        <LinearGradient colors={["rgba(255,215,0,0.06)", "rgba(255,215,0,0.02)"]} style={styles.factCard}>
          <Text style={styles.factEmoji}>💡</Text>
          <Text style={styles.factTitle}>Fun Fact</Text>
          <Text style={styles.factText}>{star.funFact}</Text>
        </LinearGradient>
      </Animated.View>

      {/* AR Button */}
      <Animated.View style={{ transform: [{ scale: Animated.multiply(btnScale, pulseAnim) }] }}>
        <TouchableOpacity
          style={styles.arBtn}
          activeOpacity={0.85}
          onPress={() => {
            playTap();
            navigation.navigate("ARFinder", {
              code: `DEMO-${star.id.toUpperCase()}`,
              starName: star.name,
              ra: star.ra,
              dec: star.dec,
            });
          }}
        >
          <LinearGradient colors={["#FFD700", "#FFA500"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.arBtnGradient}>
            <Text style={styles.arBtnEmoji}>🔭</Text>
            <Text style={styles.arBtnText}>Find {star.name} in the Sky (AR)</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      {/* Upsell */}
      <View style={styles.upsell}>
        <Text style={styles.upsellText}>
          ✨ Want to name your own star? Visit{" "}
          <Text style={styles.upsellLink}>starnomina.com</Text>
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  content: { paddingBottom: 40, alignItems: "center" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#060612" },
  error: { color: "#f87171", fontSize: 16 },

  // Hero
  heroWrap: { width: 200, height: 200, alignItems: "center", justifyContent: "center", marginTop: 24, marginBottom: 8 },
  glowRing3: { position: "absolute", width: 180, height: 180, borderRadius: 90 },
  glowRing2: { position: "absolute", width: 120, height: 120, borderRadius: 60 },
  glowRing1: { position: "absolute", width: 70, height: 70, borderRadius: 35 },
  starCore: {
    width: 30,
    height: 30,
    borderRadius: 15,
    shadowOffset: { width: 0, height: 0 },
  },

  // Name
  nameSection: { alignItems: "center", paddingHorizontal: 24, marginBottom: 20 },
  starName: { fontSize: 34, fontWeight: "bold", textAlign: "center", marginBottom: 4 },
  properName: { color: "#6b7280", fontSize: 15, fontStyle: "italic", marginBottom: 10 },
  badge: { backgroundColor: "rgba(255,215,0,0.1)", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(255,215,0,0.25)", marginBottom: 14 },
  badgeText: { color: "#FFD700", fontSize: 11, fontWeight: "bold", letterSpacing: 2 },
  description: { color: "#d1d5db", fontSize: 15, textAlign: "center", lineHeight: 23 },

  // Coordinates
  coordPanel: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  coordTitle: { color: "#FFD700", fontSize: 12, fontWeight: "bold", letterSpacing: 3, textAlign: "center", marginBottom: 16 },
  coordGrid: { gap: 10 },
  coordRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  coordIcon: { color: "#4b5563", fontSize: 16, width: 22, textAlign: "center" },
  coordLabel: { color: "#6b7280", fontSize: 11, letterSpacing: 1, flex: 1 },
  coordValue: { fontSize: 14, fontWeight: "bold", fontFamily: "monospace" },

  // Fun fact
  factCard: {
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 18,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.12)",
  },
  factEmoji: { fontSize: 28, marginBottom: 6 },
  factTitle: { color: "#FFD700", fontSize: 14, fontWeight: "bold", marginBottom: 8, letterSpacing: 1 },
  factText: { color: "#d1d5db", fontSize: 14, textAlign: "center", lineHeight: 22 },

  // AR button
  arBtn: { marginHorizontal: 24, marginBottom: 16, borderRadius: 50, overflow: "hidden", elevation: 8 },
  arBtnGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 18, paddingHorizontal: 24, gap: 10 },
  arBtnEmoji: { fontSize: 22 },
  arBtnText: { color: "#000", fontWeight: "bold", fontSize: 16 },

  // Upsell
  upsell: { paddingHorizontal: 32, paddingTop: 8 },
  upsellText: { color: "#6b7280", fontSize: 13, textAlign: "center", lineHeight: 20 },
  upsellLink: { color: "#FFD700", fontWeight: "600" },
});
