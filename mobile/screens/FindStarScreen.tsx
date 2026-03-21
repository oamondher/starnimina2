import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
  Image,
  Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { API_BASE } from "../config";
import { COLORS, GRADIENTS, GLASS_CARD, GLASS_CARD_GOLD, FONTS } from "../theme";
import { isDemoCode, DEMO_CODE } from "../demoMode";

type Props = { navigation: StackNavigationProp<RootStackParamList, "FindStar"> };

const { width: W, height: H } = Dimensions.get("window");

/* ── Deterministic random  ── */
function seededRng(seed: number) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

/* ── Star catalog — bright + faint ── */
interface StarDot {
  x: number; y: number; size: number; opacity: number;
  twinkleSpeed: number; color: string;
}

function generateStars(count: number, w: number, h: number): StarDot[] {
  const COLORS = [
    "rgba(200,210,255,", // blue-white (A/B type)
    "rgba(255,245,230,", // warm white (F/G type)
    "rgba(255,210,160,", // gold (K type)
    "rgba(255,180,140,", // orange-red (M type)
    "rgba(230,235,255,", // cool white
  ];
  const stars: StarDot[] = [];
  for (let i = 0; i < count; i++) {
    const brightness = seededRng(i * 7.3);
    // some bright, mostly faint
    const isBright = brightness < 0.08;
    const isMedium = brightness < 0.25;
    stars.push({
      x: seededRng(i * 3.7) * w,
      y: seededRng(i * 11.1) * h * 1.8, // taller than screen for scrolling
      size: isBright ? 2.0 + seededRng(i * 2.1) * 1.5
          : isMedium ? 1.2 + seededRng(i * 5.3) * 0.8
          : 0.5 + seededRng(i * 9.9) * 0.7,
      opacity: isBright ? 0.8 + seededRng(i * 4.1) * 0.2
             : isMedium ? 0.4 + seededRng(i * 6.2) * 0.3
             : 0.15 + seededRng(i * 8.8) * 0.25,
      twinkleSpeed: 2000 + seededRng(i * 13.7) * 4000,
      color: COLORS[Math.floor(seededRng(i * 17.3) * COLORS.length)],
    });
  }
  return stars;
}

/* ── Twinkling star component ── */
const TwinklingStar = React.memo(({ star }: { star: StarDot }) => {
  const anim = useRef(new Animated.Value(star.opacity)).current;

  useEffect(() => {
    const twinkle = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: star.opacity * 0.3,
          duration: star.twinkleSpeed,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: star.opacity,
          duration: star.twinkleSpeed,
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
      style={{
        position: "absolute",
        left: star.x,
        top: star.y,
        width: star.size,
        height: star.size,
        borderRadius: star.size / 2,
        backgroundColor: star.color + "1)",
        opacity: anim,
        // glow for bright stars
        ...(star.size > 2 ? {
          shadowColor: star.color + "1)",
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.8,
          shadowRadius: 4,
        } : {}),
      }}
    />
  );
});

/* ── Shooting star component ── */
const ShootingStar = React.memo(({ delay }: { delay: number }) => {
  const pos = useRef(new Animated.ValueXY({ x: -50, y: -50 })).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shoot = () => {
      const startX = Math.random() * W * 0.6 + W * 0.2;
      const startY = Math.random() * H * 0.3;
      const endX = startX + 120 + Math.random() * 100;
      const endY = startY + 80 + Math.random() * 60;
      pos.setValue({ x: startX, y: startY });

      Animated.sequence([
        Animated.delay(delay + Math.random() * 8000),
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0.9, duration: 100, useNativeDriver: true }),
          Animated.timing(pos, {
            toValue: { x: endX, y: endY },
            duration: 600,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.delay(6000 + Math.random() * 12000),
      ]).start(() => shoot());
    };
    shoot();
    return () => { pos.stopAnimation(); opacity.stopAnimation(); };
  }, []);

  return (
    <Animated.View
      style={{
        position: "absolute",
        width: 40,
        height: 1.5,
        backgroundColor: "#fff",
        borderRadius: 1,
        opacity,
        transform: [
          { translateX: pos.x },
          { translateY: pos.y },
          { rotate: "35deg" },
        ],
        shadowColor: "#fff",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 6,
      }}
    />
  );
});

/* ── Star field background ── */
const StarFieldBackground = React.memo(() => {
  const stars = useMemo(() => generateStars(50, W, H * 1.8), []);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((s, i) => (
        <TwinklingStar key={i} star={s} />
      ))}
      <ShootingStar delay={4000} />
    </View>
  );
});

export default function FindStarScreen({ navigation }: Props) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [CameraModule, setCameraModule] = useState<any>(null);

  // Simple fade-in
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleLookup = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      Alert.alert("Enter Code", "Please enter your star registration code.");
      return;
    }
    // Demo mode — bypass API
    if (isDemoCode(trimmed)) {
      navigation.navigate("StarDashboard", { code: DEMO_CODE });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        Alert.alert("Not Found", data.error ?? "Star not found. Check your code.");
        return;
      }
      navigation.navigate("StarDashboard", { code: trimmed });
    } catch {
      Alert.alert("Connection Error", "Could not reach Star4you. Check your internet.");
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    try {
      const camModule = await import("expo-camera");
      const { status } = await camModule.Camera.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Camera Required", "Enable camera to scan your certificate.");
        return;
      }
      setCameraModule(camModule);
      setShowScanner(true);
    } catch {
      Alert.alert("Camera Error", "Could not open camera. Enter the code manually.");
    }
  };

  const onBarCodeScanned = (data: string) => {
    setShowScanner(false);
    setCameraModule(null);
    let scannedCode = data;
    if (data.includes("code=")) {
      const match = data.match(/code=([^&]+)/);
      if (match) scannedCode = match[1];
    } else if (data.includes("SR-")) {
      const match = data.match(/(SR-\d{4}-[A-Z0-9]+)/);
      if (match) scannedCode = match[1];
    }
    setCode(scannedCode);
    setLoading(true);
    fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(scannedCode.toUpperCase())}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.star) {
          navigation.navigate("StarDashboard", { code: scannedCode.toUpperCase() });
        } else {
          Alert.alert("Not Found", "This code was not found.");
        }
      })
      .catch(() => Alert.alert("Connection Error", "Could not reach Star4you."))
      .finally(() => setLoading(false));
  };

  // QR Scanner — only when user taps
  if (showScanner && CameraModule) {
    const { CameraView } = CameraModule;
    return (
      <View style={styles.scannerContainer}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={(result: any) => {
            if (result.data) onBarCodeScanned(result.data);
          }}
        />
        <View style={styles.scannerOverlay}>
          <View style={styles.scannerFrame}>
            <View style={[styles.scannerCorner, { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 }]} />
            <View style={[styles.scannerCorner, { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 }]} />
            <View style={[styles.scannerCorner, { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 }]} />
            <View style={[styles.scannerCorner, { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 }]} />
          </View>
          <Text style={styles.scannerText}>Point at QR code on your certificate</Text>
          <TouchableOpacity
            style={styles.scannerCloseBtn}
            onPress={() => { setShowScanner(false); setCameraModule(null); }}
          >
            <Text style={styles.scannerCloseText}>✕ Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Sky gradient */}
      <LinearGradient
        colors={[COLORS.spaceDark, "#080C15", COLORS.spaceMid, "#070B14", COLORS.spaceDeep]}
        locations={[0, 0.15, 0.4, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Twinkling stars + shooting stars */}
      <StarFieldBackground />

      <Animated.View style={{ flex: 1, opacity: fadeIn }}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={styles.logoWrap}>
            <Image
              source={require("../assets/logo4you.png")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>

          {/* Title */}
          <Text style={styles.title}>Find Your Star</Text>
          <Text style={styles.subtitle}>
            Enter the registration code from your certificate{"\n"}or scan the QR code.
          </Text>

          {/* Code input */}
          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>REGISTRATION CODE</Text>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="SR-2026-XXXXXX"
              placeholderTextColor="#4b5563"
              style={styles.input}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={14}
              onSubmitEditing={handleLookup}
            />
          </View>

          {/* Find button */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLookup}
            disabled={loading}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={loading ? [COLORS.textSecondary, COLORS.textMuted] : [...GRADIENTS.goldBtn]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.buttonText}>🔭  Find My Star</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Scan QR */}
          <TouchableOpacity style={styles.scanButton} onPress={handleScan} activeOpacity={0.85}>
            <Text style={styles.scanBtnEmoji}>📷</Text>
            <View>
              <Text style={styles.scanBtnTitle}>Scan Certificate QR Code</Text>
              <Text style={styles.scanBtnDesc}>Use your camera to scan</Text>
            </View>
          </TouchableOpacity>

          {/* Explore divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>EXPLORE</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Explore the sky */}
          <TouchableOpacity
            style={styles.exploreButton}
            onPress={() => navigation.navigate("SkyView")}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={[COLORS.spaceMid, COLORS.spaceDeep]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.exploreBtnGradient}
            >
              <Text style={styles.exploreBtnEmoji}>🌌</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.exploreBtnTitle}>Explore the Sky</Text>
                <Text style={styles.exploreBtnDesc}>Point your phone at the sky</Text>
              </View>
              <Text style={styles.exploreBtnArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Explore Famous Stars — available to everyone */}
          <TouchableOpacity
            style={[styles.exploreButton, { marginTop: 12 }]}
            onPress={() => navigation.navigate("Explore")}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={[COLORS.goldSurface, "rgba(255,184,0,0.02)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.exploreBtnGradient}
            >
              <Text style={styles.exploreBtnEmoji}>✨</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.exploreBtnTitle}>Explore Famous Stars</Text>
                <Text style={styles.exploreBtnDesc}>Sirius, Polaris, Betelgeuse & more — no code needed</Text>
              </View>
              <Text style={styles.exploreBtnArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Star Facts & Constellation Guide — available to everyone */}
          <TouchableOpacity
            style={[styles.exploreButton, { marginTop: 12 }]}
            onPress={() => navigation.navigate("StarFacts")}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={["rgba(232,121,249,0.08)", "rgba(232,121,249,0.02)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.exploreBtnGradient}
            >
              <Text style={styles.exploreBtnEmoji}>💡</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.exploreBtnTitle}>Star Facts & Guide</Text>
                <Text style={styles.exploreBtnDesc}>Daily facts & constellation guide</Text>
              </View>
              <Text style={styles.exploreBtnArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Demo code hint */}
          <View style={[styles.hint, { marginTop: 24, borderColor: COLORS.lavenderBorder, backgroundColor: COLORS.lavenderSurface }]}>
            <Text style={[styles.hintTitle, { color: COLORS.lavender }]}>🧪 Demo Mode</Text>
            <Text style={styles.hintText}>
              Want to try the full experience? Enter the code:{"\n"}
              <Text style={[styles.hintCode, { color: COLORS.lavender }]}>DEMO-2026</Text>
            </Text>
          </View>

          {/* Hint */}
          <View style={styles.hint}>
            <Text style={styles.hintTitle}>📋 Where is my code?</Text>
            <Text style={styles.hintText}>
              Your code is on your star certificate and in your confirmation email.{"\n"}
              Format: <Text style={styles.hintCode}>SR-YYYY-XXXXXX</Text>
            </Text>
          </View>

          {/* Footer */}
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
  container: { flex: 1, backgroundColor: COLORS.spaceDark },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },

  // Scanner
  scannerContainer: { flex: 1, backgroundColor: "#000" },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  scannerFrame: { width: 250, height: 250, borderRadius: 8 },
  scannerCorner: { position: "absolute", width: 40, height: 40, borderColor: COLORS.gold },
  scannerText: { color: COLORS.white, fontSize: 14, marginTop: 24, textAlign: "center" },
  scannerCloseBtn: {
    marginTop: 32, paddingVertical: 12, paddingHorizontal: 32,
    backgroundColor: COLORS.surfaceGlass, borderRadius: 30,
    borderWidth: 1, borderColor: COLORS.surfaceGlassBorder,
  },
  scannerCloseText: { color: COLORS.white, fontSize: 15, fontWeight: "600" },

  // Logo
  logoWrap: { alignItems: "center", marginBottom: 24 },
  logoImage: { width: 90, height: 60 },

  // Title
  title: {
    color: COLORS.gold,
    fontSize: 30,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
    letterSpacing: 2,
    textShadowColor: COLORS.goldDim,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 28,
  },

  // Input
  inputWrap: {
    ...GLASS_CARD_GOLD,
    marginBottom: 16,
    padding: 18,
  },
  inputLabel: {
    fontFamily: FONTS.mono,
    color: COLORS.textMuted,
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: 8,
    fontWeight: "bold",
  },
  input: {
    backgroundColor: "rgba(0,0,0,0.3)",
    borderWidth: 1,
    borderColor: COLORS.surfaceGlassBorder,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: COLORS.white,
    fontSize: 20,
    letterSpacing: 3,
    fontFamily: FONTS.mono,
    textAlign: "center",
  },

  // Buttons
  button: { marginBottom: 16, borderRadius: 50, overflow: "hidden", elevation: 6 },
  buttonDisabled: { opacity: 0.7 },
  buttonGradient: { paddingVertical: 18, alignItems: "center", justifyContent: "center" },
  buttonText: { color: COLORS.spaceDark, fontSize: 17, fontWeight: "bold", letterSpacing: 1 },

  divider: { flexDirection: "row", alignItems: "center", marginVertical: 16, gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.divider },
  dividerText: { fontFamily: FONTS.mono, color: COLORS.textMuted, fontSize: 10, letterSpacing: 4 },

  scanButton: {
    ...GLASS_CARD,
    marginBottom: 8,
    overflow: "hidden",
    borderColor: COLORS.lavenderBorder,
    backgroundColor: COLORS.lavenderSurface,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 18,
    paddingHorizontal: 20,
    gap: 14,
  },
  scanBtnEmoji: { fontSize: 28 },
  scanBtnTitle: { color: COLORS.white, fontSize: 15, fontWeight: "600" },
  scanBtnDesc: { color: COLORS.lavenderDim, fontSize: 12, marginTop: 2 },

  exploreButton: {
    ...GLASS_CARD,
    overflow: "hidden",
    borderColor: COLORS.lavenderBorder,
    elevation: 5,
  },
  exploreBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 20,
    gap: 14,
  },
  exploreBtnEmoji: { fontSize: 32 },
  exploreBtnTitle: { color: COLORS.white, fontSize: 16, fontWeight: "600" },
  exploreBtnDesc: { color: COLORS.lavenderDim, fontSize: 12, marginTop: 2 },
  exploreBtnArrow: { color: COLORS.lavenderDim, fontSize: 20 },

  // Hint
  hint: {
    ...GLASS_CARD_GOLD,
    padding: 18,
    marginTop: 24,
    marginBottom: 16,
  },
  hintTitle: { color: COLORS.gold, marginBottom: 8, fontSize: 14, fontWeight: "bold" },
  hintText: { color: COLORS.textMuted, fontSize: 13, lineHeight: 20 },
  hintCode: { fontFamily: FONTS.mono, color: COLORS.gold },

  // Footer
  footer: { alignItems: "center", marginTop: 8, gap: 6 },
  footerText: { color: COLORS.textMuted, fontSize: 13 },
  footerLink: { color: COLORS.gold, fontSize: 14, fontWeight: "bold" },
});
