import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator,
  Alert, ScrollView, KeyboardAvoidingView, Platform, Animated, Dimensions, Image, Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../App";
import { API_BASE } from "../config";

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, "FindStar"> };
const { width: W, height: H } = Dimensions.get("window");

function sr(seed: number) { const x = Math.sin(seed + 1) * 10000; return x - Math.floor(x); }

interface StarDot { x: number; y: number; size: number; opacity: number; twinkleSpeed: number; color: string; }

function generateStars(count: number, w: number, h: number): StarDot[] {
  const COLORS = ["rgba(200,210,255,", "rgba(255,245,230,", "rgba(255,210,160,", "rgba(255,180,140,", "rgba(230,235,255,"];
  const stars: StarDot[] = [];
  for (let i = 0; i < count; i++) {
    const b = sr(i * 7.3);
    const isBright = b < 0.08, isMed = b < 0.25;
    stars.push({
      x: sr(i * 3.7) * w, y: sr(i * 11.1) * h * 1.8,
      size: isBright ? 2 + sr(i * 2.1) * 1.5 : isMed ? 1.2 + sr(i * 5.3) * 0.8 : 0.5 + sr(i * 9.9) * 0.7,
      opacity: isBright ? 0.8 + sr(i * 4.1) * 0.2 : isMed ? 0.4 + sr(i * 6.2) * 0.3 : 0.15 + sr(i * 8.8) * 0.25,
      twinkleSpeed: 2000 + sr(i * 13.7) * 4000,
      color: COLORS[Math.floor(sr(i * 17.3) * COLORS.length)],
    });
  }
  return stars;
}

const TwinklingStar = React.memo(({ star }: { star: StarDot }) => {
  const anim = useRef(new Animated.Value(star.opacity)).current;
  useEffect(() => {
    const t = Animated.loop(Animated.sequence([
      Animated.timing(anim, { toValue: star.opacity * 0.3, duration: star.twinkleSpeed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(anim, { toValue: star.opacity, duration: star.twinkleSpeed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    t.start();
    return () => t.stop();
  }, []);
  return (
    <Animated.View style={{
      position: "absolute", left: star.x, top: star.y, width: star.size, height: star.size,
      borderRadius: star.size / 2, backgroundColor: star.color + "1)", opacity: anim,
      ...(star.size > 2 ? { shadowColor: star.color + "1)", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 4 } : {}),
    }} />
  );
});

const ShootingStar = React.memo(({ delay }: { delay: number }) => {
  const pos = useRef(new Animated.ValueXY({ x: -50, y: -50 })).current;
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const shoot = () => {
      const sx = Math.random() * W * 0.6 + W * 0.2, sy = Math.random() * H * 0.3;
      pos.setValue({ x: sx, y: sy });
      Animated.sequence([
        Animated.delay(delay + Math.random() * 8000),
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0.9, duration: 100, useNativeDriver: true }),
          Animated.timing(pos, { toValue: { x: sx + 120, y: sy + 80 }, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]),
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.delay(6000 + Math.random() * 12000),
      ]).start(() => shoot());
    };
    shoot();
    return () => { pos.stopAnimation(); opacity.stopAnimation(); };
  }, []);
  return (
    <Animated.View style={{
      position: "absolute", width: 40, height: 1.5, backgroundColor: "#fff", borderRadius: 1, opacity,
      transform: [{ translateX: pos.x }, { translateY: pos.y }, { rotate: "35deg" }],
      shadowColor: "#fff", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 6,
    }} />
  );
});

const StarFieldBG = React.memo(() => {
  const stars = useMemo(() => generateStars(120, W, H * 1.8), []);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((s, i) => <TwinklingStar key={i} star={s} />)}
      <ShootingStar delay={2000} />
      <ShootingStar delay={9000} />
    </View>
  );
});

export default function FindStarScreen({ navigation }: Props) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [CameraModule, setCameraModule] = useState<any>(null);
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, { toValue: 1, duration: 800, useNativeDriver: true }).start();
  }, []);

  const handleLookup = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) { Alert.alert("Enter Code", "Please enter your star registration code."); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) { Alert.alert("Not Found", data.error ?? "Star not found."); return; }
      navigation.navigate("StarDashboard", { code: trimmed });
    } catch { Alert.alert("Connection Error", "Could not reach Star4you."); }
    finally { setLoading(false); }
  };

  const handleScan = async () => {
    try {
      const camModule = await import("expo-camera");
      const { status } = await camModule.Camera.requestCameraPermissionsAsync();
      if (status !== "granted") { Alert.alert("Camera Required", "Enable camera to scan your certificate."); return; }
      setCameraModule(camModule);
      setShowScanner(true);
    } catch { Alert.alert("Camera Error", "Could not open camera. Enter the code manually."); }
  };

  const onBarCodeScanned = (data: string) => {
    setShowScanner(false); setCameraModule(null);
    let scannedCode = data;
    if (data.includes("code=")) { const m = data.match(/code=([^&]+)/); if (m) scannedCode = m[1]; }
    else if (data.includes("SR-")) { const m = data.match(/(SR-\d{4}-[A-Z0-9]+)/); if (m) scannedCode = m[1]; }
    setCode(scannedCode);
    setLoading(true);
    fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(scannedCode.toUpperCase())}`)
      .then(r => r.json())
      .then(d => { if (d.star) navigation.navigate("StarDashboard", { code: scannedCode.toUpperCase() }); else Alert.alert("Not Found", "This code was not found."); })
      .catch(() => Alert.alert("Connection Error", "Could not reach Star4you."))
      .finally(() => setLoading(false));
  };

  if (showScanner && CameraModule) {
    const { CameraView } = CameraModule;
    return (
      <View style={styles.scannerContainer}>
        <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={(result: any) => { if (result.data) onBarCodeScanned(result.data); }} />
        <View style={styles.scannerOverlay}>
          <View style={styles.scannerFrame}>
            <View style={[styles.scannerCorner, { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 }]} />
            <View style={[styles.scannerCorner, { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 }]} />
            <View style={[styles.scannerCorner, { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 }]} />
            <View style={[styles.scannerCorner, { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 }]} />
          </View>
          <Text style={styles.scannerText}>Point at QR code on your certificate</Text>
          <TouchableOpacity style={styles.scannerCloseBtn} onPress={() => { setShowScanner(false); setCameraModule(null); }}>
            <Text style={styles.scannerCloseText}>✕ Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <LinearGradient colors={["#010209", "#040818", "#030612", "#02040c", "#060a14"]} locations={[0, 0.15, 0.4, 0.7, 1]} style={StyleSheet.absoluteFill} />
      <StarFieldBG />
      <Animated.View style={{ flex: 1, opacity: fadeIn }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.logoWrap}>
            <Image source={require("../../assets/logo4you.png")} style={styles.logoImage} resizeMode="contain" />
          </View>
          <Text style={styles.title}>Find Your Star</Text>
          <Text style={styles.subtitle}>Enter the registration code from your certificate{"\n"}or scan the QR code.</Text>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>REGISTRATION CODE</Text>
            <TextInput value={code} onChangeText={setCode} placeholder="SR-2026-XXXXXX" placeholderTextColor="#4b5563"
              style={styles.input} autoCapitalize="characters" autoCorrect={false} maxLength={14} onSubmitEditing={handleLookup} />
          </View>

          <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} onPress={handleLookup} disabled={loading} activeOpacity={0.85}>
            <LinearGradient colors={loading ? ["#9ca3af", "#6b7280"] : ["#FFD700", "#FFA500"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.buttonGradient}>
              {loading ? <ActivityIndicator color="#000" /> : <Text style={styles.buttonText}>🔭  Find My Star</Text>}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>OR</Text><View style={styles.dividerLine} /></View>

          <TouchableOpacity style={styles.scanButton} onPress={handleScan} activeOpacity={0.85}>
            <Text style={styles.scanBtnEmoji}>📷</Text>
            <View><Text style={styles.scanBtnTitle}>Scan Certificate QR Code</Text><Text style={styles.scanBtnDesc}>Use your camera to scan</Text></View>
          </TouchableOpacity>

          <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>EXPLORE</Text><View style={styles.dividerLine} /></View>

          <TouchableOpacity style={styles.exploreButton} onPress={() => navigation.navigate("SkyMap")} activeOpacity={0.85}>
            <LinearGradient colors={["#0a0a3e", "#0d1b4e"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.exploreBtnGradient}>
              <Text style={styles.exploreBtnEmoji}>🌌</Text>
              <View style={{ flex: 1 }}><Text style={styles.exploreBtnTitle}>Explore the Sky</Text><Text style={styles.exploreBtnDesc}>Interactive star map with real stars</Text></View>
              <Text style={styles.exploreBtnArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exploreButton2} onPress={() => navigation.navigate("Explore")} activeOpacity={0.85}>
            <LinearGradient colors={["rgba(255,215,0,0.06)", "rgba(255,215,0,0.02)"]} style={styles.exploreBtnGradient}>
              <Text style={styles.exploreBtnEmoji}>✨</Text>
              <View style={{ flex: 1 }}><Text style={styles.exploreBtnTitle}>Famous Stars</Text><Text style={styles.exploreBtnDesc}>Browse 8 famous stars without a code</Text></View>
              <Text style={styles.exploreBtnArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.hint}>
            <Text style={styles.hintTitle}>📋 Where is my code?</Text>
            <Text style={styles.hintText}>Your code is on your star certificate and in your confirmation email.{"\n"}Format: <Text style={styles.hintCode}>SR-YYYY-XXXXXX</Text></Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have a star yet?</Text>
            <Text style={styles.footerLink}>🌟 Visit star4you.tn</Text>
          </View>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  scannerContainer: { flex: 1, backgroundColor: "#000" },
  scannerOverlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.5)" },
  scannerFrame: { width: 250, height: 250, borderRadius: 8 },
  scannerCorner: { position: "absolute", width: 40, height: 40, borderColor: "#FFD700" },
  scannerText: { color: "#fff", fontSize: 14, marginTop: 24, textAlign: "center" },
  scannerCloseBtn: { marginTop: 32, paddingVertical: 12, paddingHorizontal: 32, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 30, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  scannerCloseText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  logoWrap: { alignItems: "center", marginBottom: 24 },
  logoImage: { width: 90, height: 60 },
  title: { fontFamily: "Playfair-Bold", color: "#FFD700", fontSize: 30, textAlign: "center", marginBottom: 10, letterSpacing: 1 },
  subtitle: { fontFamily: "Playfair-Regular", color: "#9ca3af", fontSize: 14, lineHeight: 21, textAlign: "center", marginBottom: 28 },
  inputWrap: { marginBottom: 16, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: "rgba(255,215,0,0.15)", backgroundColor: "rgba(255,215,0,0.03)" },
  inputLabel: { fontFamily: "SpaceMono", color: "#6b7280", fontSize: 10, letterSpacing: 2, marginBottom: 8 },
  input: { backgroundColor: "rgba(0,0,0,0.3)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", borderRadius: 12, paddingHorizontal: 18, paddingVertical: 16, color: "#fff", fontSize: 20, letterSpacing: 3, fontFamily: "SpaceMono", textAlign: "center" },
  button: { marginBottom: 16, borderRadius: 50, overflow: "hidden", elevation: 6 },
  buttonDisabled: { opacity: 0.7 },
  buttonGradient: { paddingVertical: 18, alignItems: "center", justifyContent: "center" },
  buttonText: { fontFamily: "Playfair-SemiBold", color: "#000", fontSize: 17 },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 16, gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.08)" },
  dividerText: { fontFamily: "SpaceMono", color: "#4b5563", fontSize: 10, letterSpacing: 4 },
  scanButton: { marginBottom: 8, borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: "rgba(99,102,241,0.2)", backgroundColor: "rgba(99,102,241,0.06)", flexDirection: "row", alignItems: "center", paddingVertical: 18, paddingHorizontal: 20, gap: 14 },
  scanBtnEmoji: { fontSize: 28 },
  scanBtnTitle: { fontFamily: "Playfair-SemiBold", color: "#fff", fontSize: 15 },
  scanBtnDesc: { color: "rgba(160,160,210,0.6)", fontSize: 12, marginTop: 2 },
  exploreButton: { borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: "rgba(100,100,255,0.2)", elevation: 5, marginBottom: 10 },
  exploreButton2: { borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,215,0,0.15)", elevation: 3 },
  exploreBtnGradient: { flexDirection: "row", alignItems: "center", paddingVertical: 20, paddingHorizontal: 20, gap: 14 },
  exploreBtnEmoji: { fontSize: 32 },
  exploreBtnTitle: { fontFamily: "Playfair-SemiBold", color: "#fff", fontSize: 16 },
  exploreBtnDesc: { color: "rgba(180,180,255,0.5)", fontSize: 12, marginTop: 2 },
  exploreBtnArrow: { color: "rgba(180,180,255,0.5)", fontSize: 20 },
  hint: { borderRadius: 18, padding: 18, marginTop: 24, marginBottom: 16, borderWidth: 1, borderColor: "rgba(255,215,0,0.1)", backgroundColor: "rgba(255,215,0,0.03)" },
  hintTitle: { fontFamily: "Playfair-SemiBold", color: "#FFD700", marginBottom: 8, fontSize: 14 },
  hintText: { color: "#6b7280", fontSize: 13, lineHeight: 20 },
  hintCode: { fontFamily: "SpaceMono", color: "#FFD700" },
  footer: { alignItems: "center", marginTop: 8, gap: 6 },
  footerText: { color: "#4b5563", fontSize: 13 },
  footerLink: { fontFamily: "Playfair-SemiBold", color: "#FFD700", fontSize: 14 },
});
