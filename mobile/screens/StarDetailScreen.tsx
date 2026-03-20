import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Easing,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { API_BASE } from "../config";
import { playSuccess, playTap, playTwinkle } from "../sounds";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "StarDashboard">;
  route: RouteProp<RootStackParamList, "StarDashboard">;  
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

type StarData = {
  registrationCode: string;
  starName: string;
  dedicatedTo?: string;
  dedicationDate: string;
  occasion: string;
  packageType: string;
  registeredAt: string;
  star: {
    ra: number;
    dec: number;
    mag: number;
    constellation: string | null;
    properName: string | null;
    spect: string | null;
    dist: number | null;
    isBinary: boolean;
    hipId: number | null;
  };
};

export default function StarDetailScreen({ navigation, route }: Props) {
  const { code } = route.params;
  const [data, setData] = useState<StarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Animations
  const starScale = useRef(new Animated.Value(0)).current;
  const starGlow = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(30)).current;
  const section1Y = useRef(new Animated.Value(50)).current;
  const section1Opacity = useRef(new Animated.Value(0)).current;
  const section2Y = useRef(new Animated.Value(50)).current;
  const section2Opacity = useRef(new Animated.Value(0)).current;
  const section3Y = useRef(new Animated.Value(50)).current;
  const section3Opacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const twinkleAnim = useRef(new Animated.Value(0.5)).current;
  const loadingPulse = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    // Loading pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(loadingPulse, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(loadingPulse, { toValue: 0.6, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(code)}`)
      .then(r => r.json())
      .then(d => {
        if (d.star) {
          setData(d);
          playSuccess();
          // Start entrance animations
          Animated.stagger(180, [
            Animated.spring(starScale, { toValue: 1, tension: 40, friction: 5, useNativeDriver: true }),
            Animated.parallel([
              Animated.spring(headerY, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
              Animated.timing(headerOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.spring(section1Y, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
              Animated.timing(section1Opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.spring(section2Y, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
              Animated.timing(section2Opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.spring(section3Y, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
              Animated.timing(section3Opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
            ]),
            Animated.spring(btnScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
          ]).start();

          // Continuous animations
          Animated.loop(
            Animated.sequence([
              Animated.timing(starGlow, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
              Animated.timing(starGlow, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
          ).start();
          Animated.loop(
            Animated.sequence([
              Animated.timing(pulseAnim, { toValue: 1.05, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
              Animated.timing(pulseAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
          ).start();
          Animated.loop(
            Animated.sequence([
              Animated.timing(twinkleAnim, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
              Animated.timing(twinkleAnim, { toValue: 0.4, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
          ).start();
        } else {
          setError(d.error ?? "Not found");
        }
      })
      .catch(() => setError("Connection error"))
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <Animated.View style={{ opacity: loadingPulse }}>
          <Text style={{ fontSize: 56 }}>⭐</Text>
        </Animated.View>
        <ActivityIndicator color="#FFD700" size="large" />
        <Text style={styles.loadingText}>Locating your star in the cosmos…</Text>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.centered}>
        <Text style={{ fontSize: 48, marginBottom: 12 }}>🔍</Text>
        <Text style={styles.errorText}>⚠️ {error || "Could not load star data"}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Star visual */}
      <Animated.View style={[styles.starVisual, { transform: [{ scale: starScale }] }]}>
        <Animated.View
          style={[
            styles.glowOuter,
            {
              opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.15] }),
              transform: [{ scale: starGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }) }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.glowInner,
            {
              opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.35] }),
            },
          ]}
        />
        <Animated.View style={[styles.starDot, { opacity: twinkleAnim }]} />
      </Animated.View>

      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerOpacity, transform: [{ translateY: headerY }] }]}>
        <Text style={styles.starName}>{data.starName}</Text>
        {data.dedicatedTo && <Text style={styles.dedicatedTo}>Dedicated to {data.dedicatedTo}</Text>}
        <View style={styles.codeBadge}>
          <Text style={styles.registrationCode}>{data.registrationCode}</Text>
        </View>
      </Animated.View>

      {/* Coordinates */}
      <Animated.View style={{ opacity: section1Opacity, transform: [{ translateY: section1Y }] }}>
        <LinearGradient colors={["rgba(20,20,50,0.8)", "rgba(10,10,30,0.9)"]} style={styles.section}>
          <Text style={styles.sectionTitle}>⊕ Coordinates (J2000)</Text>
          <View style={styles.coordRow}>
            <LinearGradient colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0.2)"]} style={styles.coordBox}>
              <Text style={styles.coordLabel}>RIGHT ASCENSION</Text>
              <Text style={styles.coordValue}>{raToHMS(data.star.ra)}</Text>
            </LinearGradient>
            <LinearGradient colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0.2)"]} style={styles.coordBox}>
              <Text style={styles.coordLabel}>DECLINATION</Text>
              <Text style={styles.coordValue}>{decToDMS(data.star.dec)}</Text>
            </LinearGradient>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Star details */}
      <Animated.View style={{ opacity: section2Opacity, transform: [{ translateY: section2Y }] }}>
        <LinearGradient colors={["rgba(20,20,50,0.6)", "rgba(10,10,30,0.8)"]} style={styles.section}>
          <Text style={styles.sectionTitle}>✦ Star Details</Text>
          <View style={styles.detailGrid}>
            {[
              { icon: "✦", label: "Magnitude", value: data.star.mag.toFixed(2) },
              { icon: "⟡", label: "Constellation", value: data.star.constellation ?? "—" },
              { icon: "⊛", label: "Type", value: data.star.isBinary ? "Binary Star ✨" : "Single Star" },
              { icon: "◎", label: "Spectral", value: data.star.spect ?? "—" },
              ...(data.star.dist ? [{ icon: "⬡", label: "Distance", value: `${(data.star.dist * 3.26).toFixed(0)} ly` }] : []),
              ...(data.star.properName ? [{ icon: "⭐", label: "Known As", value: data.star.properName }] : []),
            ].map(d => (
              <View key={d.label} style={styles.detailItem}>
                <Text style={styles.detailIcon}>{d.icon}</Text>
                <Text style={styles.detailLabel}>{d.label}</Text>
                <Text style={styles.detailValue}>{d.value}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Registration */}
      <Animated.View style={{ opacity: section3Opacity, transform: [{ translateY: section3Y }] }}>
        <LinearGradient colors={["rgba(255,215,0,0.06)", "rgba(10,10,30,0.8)"]} style={styles.section}>
          <Text style={styles.sectionTitle}>📜 Registration</Text>
          <View style={styles.detailGrid}>
            {[
              { icon: "🎉", label: "Occasion", value: data.occasion },
              { icon: "📅", label: "Registered", value: new Date(data.registeredAt).toLocaleDateString() },
              { icon: "📦", label: "Package", value: data.packageType },
            ].map(d => (
              <View key={d.label} style={styles.detailItem}>
                <Text style={styles.detailIcon}>{d.icon}</Text>
                <Text style={styles.detailLabel}>{d.label}</Text>
                <Text style={styles.detailValue}>{d.value}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>
      </Animated.View>

      {/* AR Button */}
      <Animated.View style={{ transform: [{ scale: Animated.multiply(btnScale, pulseAnim) }] }}>
        <TouchableOpacity
          style={styles.arButton}
          onPress={() => {
            playTap();
            navigation.navigate("ARFinder", {
              code: data.registrationCode,
              starName: data.starName,
              ra: data.star.ra,
              dec: data.star.dec,
            });
          }}
          activeOpacity={0.85}
        >
          <LinearGradient colors={["#FFD700", "#FFA500"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.arBtnGradient}>
            <Text style={styles.arBtnEmoji}>🔭</Text>
            <Text style={styles.arButtonText}>Find in Sky (AR Mode)</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      <Text style={styles.hint}>
        Point your phone at the sky in AR Mode to locate your star precisely.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  content: { padding: 20, paddingBottom: 40, alignItems: "center" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#060612", gap: 12 },
  loadingText: { color: "#9ca3af", fontSize: 14, marginTop: 8 },
  errorText: { color: "#f87171", fontSize: 15, textAlign: "center", padding: 24 },

  // Star visual
  starVisual: { width: 160, height: 160, alignItems: "center", justifyContent: "center", marginTop: 10, marginBottom: 10 },
  glowOuter: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: "#FFD700" },
  glowInner: { position: "absolute", width: 80, height: 80, borderRadius: 40, backgroundColor: "#FFD700" },
  starDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#FFD700", shadowColor: "#FFD700", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 20 },

  // Header
  header: { alignItems: "center", marginBottom: 20, width: "100%" },
  starName: { color: "#FFD700", fontSize: 28, fontWeight: "bold", textAlign: "center", marginBottom: 6 },
  dedicatedTo: { color: "#d1d5db", fontSize: 15, marginBottom: 8 },
  codeBadge: { backgroundColor: "rgba(255,215,0,0.08)", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(255,215,0,0.2)" },
  registrationCode: { color: "#FFD700", fontFamily: "monospace", fontSize: 13, letterSpacing: 2 },

  // Sections
  section: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    width: width - 40,
  },
  sectionTitle: { color: "#FFD700", fontWeight: "bold", fontSize: 14, marginBottom: 14, letterSpacing: 1 },
  coordRow: { flexDirection: "row", gap: 12 },
  coordBox: { flex: 1, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  coordLabel: { color: "#6b7280", fontSize: 9, marginBottom: 6, letterSpacing: 2, fontWeight: "bold" },
  coordValue: { color: "#fff", fontFamily: "monospace", fontSize: 15, fontWeight: "bold" },
  detailGrid: { gap: 10 },
  detailItem: { flexDirection: "row", alignItems: "center", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.04)", gap: 10 },
  detailIcon: { fontSize: 14, width: 22, textAlign: "center" },
  detailLabel: { color: "#6b7280", fontSize: 13, flex: 1 },
  detailValue: { color: "#e5e7eb", fontSize: 13, fontWeight: "bold", maxWidth: "50%", textAlign: "right" },

  // AR button
  arButton: { marginVertical: 20, borderRadius: 50, overflow: "hidden", elevation: 8, width: width - 40 },
  arBtnGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 18, gap: 10 },
  arBtnEmoji: { fontSize: 22 },
  arButtonText: { color: "#000", fontWeight: "bold", fontSize: 17 },
  hint: { color: "#4b5563", textAlign: "center", fontSize: 12, paddingHorizontal: 24 },
});
