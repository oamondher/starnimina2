import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Dimensions, Animated, Easing, TouchableOpacity, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../../App";

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, "Star3DView">; route: RouteProp<RootStackParamList, "Star3DView">; };
const { width: W, height: H } = Dimensions.get("window");

function spectToColor(spect: string | null): string {
  if (!spect) return "#ffffff";
  const c: Record<string, string> = { O: "#9bb0ff", B: "#aabfff", A: "#cad7ff", F: "#f8f7ff", G: "#fff4ea", K: "#ffd2a1", M: "#ffcc6f" };
  return c[spect.charAt(0).toUpperCase()] ?? "#ffffff";
}

const RING = Array.from({ length: 60 }, (_, i) => ({ angle: (i / 60) * Math.PI * 2, size: Math.random() * 1.5 + 0.5, opacity: Math.random() * 0.5 + 0.3 }));
const BG = Array.from({ length: 100 }, () => ({ x: Math.random() * W, y: Math.random() * H, size: Math.random() * 2 + 0.5, opacity: Math.random() * 0.5 + 0.1, speed: Math.random() * 3000 + 2000 }));

function Twinkle({ star }: { star: (typeof BG)[0] }) {
  const a = useRef(new Animated.Value(star.opacity * 0.3)).current;
  useEffect(() => { Animated.loop(Animated.sequence([
    Animated.timing(a, { toValue: star.opacity, duration: star.speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    Animated.timing(a, { toValue: star.opacity * 0.2, duration: star.speed * 0.8, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
  ])).start(); }, []);
  return <Animated.View style={{ position: "absolute", left: star.x, top: star.y, width: star.size, height: star.size, borderRadius: star.size, backgroundColor: "#fff", opacity: a }} />;
}

export default function Star3DViewScreen({ navigation, route }: Props) {
  const { starName, registrationCode, registeredAt, ra, dec, mag, constellation, spect } = route.params;
  const starColor = spectToColor(spect);
  const formattedDate = new Date(registeredAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(0)).current;
  const starGlow = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const nameOpacity = useRef(new Animated.Value(0)).current;
  const nameY = useRef(new Animated.Value(30)).current;
  const infoOpacity = useRef(new Animated.Value(0)).current;
  const infoY = useRef(new Animated.Value(40)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(Animated.timing(rotateAnim, { toValue: 1, duration: 20000, easing: Easing.linear, useNativeDriver: true })).start();
    Animated.stagger(200, [
      Animated.spring(starScale, { toValue: 1, tension: 30, friction: 5, useNativeDriver: true }),
      Animated.timing(ringOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.parallel([Animated.timing(nameOpacity, { toValue: 1, duration: 600, useNativeDriver: true }), Animated.spring(nameY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true })]),
      Animated.parallel([Animated.timing(infoOpacity, { toValue: 1, duration: 600, useNativeDriver: true }), Animated.spring(infoY, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true })]),
    ]).start();
    Animated.loop(Animated.sequence([
      Animated.timing(starGlow, { toValue: 1, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(starGlow, { toValue: 0, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.08, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ])).start();
  }, []);

  const starSize = Math.max(40, 80 - mag * 10);

  return (
    <View style={st.container}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">{BG.map((s, i) => <Twinkle key={i} star={s} />)}</View>
      <LinearGradient colors={["transparent", "rgba(6,6,18,0.3)", "rgba(6,6,18,0.6)"]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <ScrollView contentContainerStyle={st.content} showsVerticalScrollIndicator={false}>
        <View style={st.starArea}>
          <Animated.View style={[st.orbitRing, { opacity: ringOpacity, transform: [{ rotateX: "70deg" }, { rotateZ: rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }]}>
            {RING.map((r, i) => { const x = Math.cos(r.angle) * 100, y = Math.sin(r.angle) * 100; return <View key={i} style={{ position: "absolute", left: 100 + x - r.size / 2, top: 100 + y - r.size / 2, width: r.size, height: r.size, borderRadius: r.size, backgroundColor: starColor, opacity: r.opacity * 0.5 }} />; })}
          </Animated.View>
          <Animated.View style={[st.starSphere, { transform: [{ scale: Animated.multiply(starScale, pulse) }] }]}>
            <Animated.View style={[st.farGlow, { backgroundColor: starColor, opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.03, 0.1] }), transform: [{ scale: starGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }] }]} />
            <Animated.View style={[st.medGlow, { backgroundColor: starColor, opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.3] }) }]} />
            <View style={[st.innerGlow, { backgroundColor: starColor }]} />
            <View style={[st.starCore, { width: starSize, height: starSize, borderRadius: starSize / 2, backgroundColor: starColor }]}><View style={st.highlight} /></View>
            <View style={[st.spikeH, { backgroundColor: starColor }]} />
            <View style={[st.spikeV, { backgroundColor: starColor }]} />
            <View style={[st.spikeD1, { backgroundColor: starColor }]} />
            <View style={[st.spikeD2, { backgroundColor: starColor }]} />
          </Animated.View>
        </View>

        <Animated.View style={[st.nameBlock, { opacity: nameOpacity, transform: [{ translateY: nameY }] }]}>
          <Text style={[st.starName, { textShadowColor: starColor }]}>{starName}</Text>
          <View style={st.nameDivider} />
          <Text style={st.regLabel}>STAR REGISTRY</Text>
        </Animated.View>

        <Animated.View style={[st.infoSection, { opacity: infoOpacity, transform: [{ translateY: infoY }] }]}>
          <LinearGradient colors={["rgba(255,215,0,0.06)", "rgba(255,215,0,0.02)"]} style={st.infoCard}><Text style={st.infoLabel}>REGISTRATION CODE</Text><Text style={st.infoVal}>{registrationCode}</Text></LinearGradient>
          <LinearGradient colors={["rgba(20,20,50,0.6)", "rgba(10,10,30,0.8)"]} style={st.infoCard}><Text style={st.infoLabel}>REGISTRATION DATE</Text><Text style={[st.infoVal, { color: "#e5e7eb" }]}>{formattedDate}</Text></LinearGradient>
          <View style={st.coordGrid}>
            <LinearGradient colors={["rgba(20,20,50,0.6)", "rgba(10,10,30,0.8)"]} style={[st.infoCard, { flex: 1 }]}><Text style={st.infoLabel}>RA</Text><Text style={[st.infoVal, { color: "#e5e7eb", fontSize: 14 }]}>{Math.floor(ra)}h {Math.floor((ra - Math.floor(ra)) * 60)}m</Text></LinearGradient>
            <LinearGradient colors={["rgba(20,20,50,0.6)", "rgba(10,10,30,0.8)"]} style={[st.infoCard, { flex: 1 }]}><Text style={st.infoLabel}>DEC</Text><Text style={[st.infoVal, { color: "#e5e7eb", fontSize: 14 }]}>{dec >= 0 ? "+" : ""}{dec.toFixed(2)}°</Text></LinearGradient>
          </View>
          <View style={st.coordGrid}>
            <LinearGradient colors={["rgba(20,20,50,0.6)", "rgba(10,10,30,0.8)"]} style={[st.infoCard, { flex: 1 }]}><Text style={st.infoLabel}>MAGNITUDE</Text><Text style={[st.infoVal, { color: "#e5e7eb" }]}>{mag.toFixed(2)}</Text></LinearGradient>
            <LinearGradient colors={["rgba(20,20,50,0.6)", "rgba(10,10,30,0.8)"]} style={[st.infoCard, { flex: 1 }]}><Text style={st.infoLabel}>CONSTELLATION</Text><Text style={[st.infoVal, { color: "#e5e7eb", fontSize: 14 }]}>{constellation ?? "—"}</Text></LinearGradient>
          </View>
          <LinearGradient colors={["rgba(20,20,50,0.4)", "rgba(10,10,30,0.6)"]} style={st.infoCard}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Text style={st.infoLabel}>STAR COLOR</Text><View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: starColor, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }} /><Text style={{ color: starColor, fontSize: 14, fontWeight: "bold" }}>{spect ?? "—"}</Text></View>
          </LinearGradient>
        </Animated.View>

        <View style={{ alignItems: "center", marginTop: 28, gap: 4 }}><Text style={{ color: "#FFD700", fontSize: 16, fontWeight: "bold", letterSpacing: 2 }}>⭐ Star4you</Text><Text style={{ color: "#4b5563", fontSize: 12 }}>star4you.tn</Text></View>
      </ScrollView>
      <TouchableOpacity style={st.backBtn} onPress={() => navigation.goBack()}><Text style={{ color: "#fff", fontSize: 18, fontWeight: "300" }}>✕</Text></TouchableOpacity>
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020210" },
  content: { alignItems: "center", paddingBottom: 40 },
  starArea: { width: W, height: 320, alignItems: "center", justifyContent: "center" },
  orbitRing: { position: "absolute", width: 200, height: 200 },
  starSphere: { width: 200, height: 200, alignItems: "center", justifyContent: "center" },
  farGlow: { position: "absolute", width: 200, height: 200, borderRadius: 100 },
  medGlow: { position: "absolute", width: 120, height: 120, borderRadius: 60 },
  innerGlow: { position: "absolute", width: 70, height: 70, borderRadius: 35, opacity: 0.4 },
  starCore: { shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 30, elevation: 10, overflow: "hidden" },
  highlight: { position: "absolute", top: "15%", left: "20%", width: "30%", height: "30%", borderRadius: 100, backgroundColor: "rgba(255,255,255,0.4)" },
  spikeH: { position: "absolute", width: 150, height: 1, opacity: 0.15 },
  spikeV: { position: "absolute", width: 1, height: 150, opacity: 0.15 },
  spikeD1: { position: "absolute", width: 100, height: 1, opacity: 0.08, transform: [{ rotate: "45deg" }] },
  spikeD2: { position: "absolute", width: 100, height: 1, opacity: 0.08, transform: [{ rotate: "-45deg" }] },
  nameBlock: { alignItems: "center", marginBottom: 28, paddingHorizontal: 20 },
  starName: { color: "#FFD700", fontSize: 32, fontWeight: "bold", letterSpacing: 2, textAlign: "center", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 20 },
  nameDivider: { width: 60, height: 1, backgroundColor: "rgba(255,215,0,0.3)", marginVertical: 10 },
  regLabel: { color: "rgba(255,215,0,0.5)", fontSize: 11, letterSpacing: 4, fontWeight: "bold" },
  infoSection: { width: W - 40, gap: 10 },
  infoCard: { borderRadius: 14, padding: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  infoLabel: { color: "#6b7280", fontSize: 9, letterSpacing: 2, fontWeight: "bold", marginBottom: 6 },
  infoVal: { color: "#FFD700", fontSize: 18, fontWeight: "bold", fontFamily: "monospace", letterSpacing: 2 },
  coordGrid: { flexDirection: "row", gap: 10 },
  backBtn: { position: "absolute", top: 50, right: 20, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", zIndex: 10 },
});
