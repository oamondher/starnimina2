import React, { useState, useEffect, useRef } from "react";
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
  Easing,
  Dimensions,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { API_BASE } from "../config";
import { playTap, playSuccess, playError, playWhoosh } from "../sounds";

type Props = { navigation: StackNavigationProp<RootStackParamList, "FindStar"> };

const { width: W } = Dimensions.get("window");

// Reduced to 8 particles for performance
const PARTICLES = Array.from({ length: 8 }, (_, i) => ({
  x: Math.random() * W,
  y: Math.random() * 900,
  size: Math.random() * 2.5 + 0.8,
  speed: Math.random() * 4000 + 3000,
}));

function FloatingParticle({ p }: { p: (typeof PARTICLES)[0] }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: p.speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: p.speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: p.x,
        top: p.y,
        width: p.size,
        height: p.size,
        borderRadius: p.size,
        backgroundColor: "rgba(255,215,0,0.4)",
        opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.6] }),
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -20] }) }],
      }}
    />
  );
}

export default function FindStarScreen({ navigation }: Props) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [CameraModule, setCameraModule] = useState<any>(null);

  // Animations
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const titleY = useRef(new Animated.Value(-30)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const inputScale = useRef(new Animated.Value(0.9)).current;
  const inputOpacity = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(0)).current;
  const scanBtnScale = useRef(new Animated.Value(0)).current;
  const exploreBtnY = useRef(new Animated.Value(40)).current;
  const exploreBtnOpacity = useRef(new Animated.Value(0)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(120, [
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(titleY, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(inputScale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(inputOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.spring(btnScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
      Animated.spring(scanBtnScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(exploreBtnY, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true }),
        Animated.timing(exploreBtnOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    ]).start();

    // Scanning line animation
    Animated.loop(
      Animated.timing(scanLineAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const handleLookup = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      playError();
      Alert.alert("Enter Code", "Please enter your star registration code or scan the QR code on your certificate.");
      return;
    }
    playTap();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        playError();
        Alert.alert("Not Found", data.error ?? "Star not found in registry. Check your registration code.");
        return;
      }
      playSuccess();
      navigation.navigate("StarDashboard", { code: trimmed });
    } catch {
      playError();
      Alert.alert("Connection Error", "Could not reach the Star4you registry. Please check your internet.");
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    try {
      // Lazy-load camera module only when user taps scan
      const camModule = await import("expo-camera");
      const { status } = await camModule.Camera.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Camera Required", "Please enable camera permissions to scan your certificate.");
        return;
      }
      setCameraModule(camModule);
      playTap();
      setShowScanner(true);
    } catch (err) {
      Alert.alert("Camera Error", "Could not access the camera. Please try entering the code manually.");
    }
  };

  const onBarCodeScanned = (data: string) => {
    setShowScanner(false);
    setCameraModule(null);
    // Extract code from QR data (could be URL or direct code)
    let scannedCode = data;
    if (data.includes("code=")) {
      const match = data.match(/code=([^&]+)/);
      if (match) scannedCode = match[1];
    } else if (data.includes("SR-")) {
      const match = data.match(/(SR-\d{4}-[A-Z0-9]+)/);
      if (match) scannedCode = match[1];
    }
    playSuccess();
    setCode(scannedCode);
    // Auto-lookup
    setLoading(true);
    fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(scannedCode.toUpperCase())}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.star) {
          navigation.navigate("StarDashboard", { code: scannedCode.toUpperCase() });
        } else {
          playError();
          Alert.alert("Not Found", "This code was not found in our registry.");
        }
      })
      .catch(() => {
        playError();
        Alert.alert("Connection Error", "Could not reach the Star4you registry.");
      })
      .finally(() => setLoading(false));
  };

  // QR Scanner modal — camera loaded lazily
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
          <Text style={styles.scannerText}>Point at the QR code on your certificate</Text>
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
      {/* Floating particles */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {PARTICLES.map((p, i) => (
          <FloatingParticle key={i} p={p} />
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
          <Image
            source={require("../assets/logo4you.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Title */}
        <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleY }] }}>
          <Text style={styles.title}>Find Your Star</Text>
          <Text style={styles.subtitle}>
            Enter the registration code from your certificate{"\n"}or scan the QR code to locate your star.
          </Text>
        </Animated.View>

        {/* Code input */}
        <Animated.View style={[styles.inputWrap, { opacity: inputOpacity, transform: [{ scale: inputScale }] }]}>
          <LinearGradient
            colors={["rgba(255,215,0,0.06)", "rgba(255,215,0,0.02)"]}
            style={styles.inputContainer}
          >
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
            {/* Scan line */}
            <Animated.View
              style={[
                styles.scanLine,
                {
                  transform: [
                    {
                      translateX: scanLineAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-W, W],
                      }),
                    },
                  ],
                },
              ]}
            />
          </LinearGradient>
        </Animated.View>

        {/* Find button */}
        <Animated.View style={{ transform: [{ scale: btnScale }] }}>
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLookup}
            disabled={loading}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={loading ? ["#9ca3af", "#6b7280"] : ["#FFD700", "#FFA500"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.buttonText}>🔭 Find My Star</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Scan QR button */}
        <Animated.View style={{ transform: [{ scale: scanBtnScale }] }}>
          <TouchableOpacity
            style={styles.scanButton}
            onPress={handleScan}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={["rgba(99,102,241,0.15)", "rgba(99,102,241,0.05)"]}
              style={styles.scanBtnGradient}
            >
              <Text style={styles.scanBtnEmoji}>📷</Text>
              <View>
                <Text style={styles.scanBtnTitle}>Scan Certificate QR Code</Text>
                <Text style={styles.scanBtnDesc}>Use your camera to scan the code</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Explore as visitor */}
        <Animated.View style={{ opacity: exploreBtnOpacity, transform: [{ translateY: exploreBtnY }] }}>
          <View style={styles.explorerSection}>
            <View style={styles.explorerDivider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>EXPLORE</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.exploreButton}
              onPress={() => {
                playWhoosh();
                navigation.navigate("SkyView");
              }}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={["#0a0a3e", "#0d1b4e"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.exploreBtnGradient}
              >
                <Text style={styles.exploreBtnEmoji}>🌌</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exploreBtnTitle}>Explore the Sky</Text>
                  <Text style={styles.exploreBtnDesc}>
                    Point your phone at the sky as a visitor
                  </Text>
                </View>
                <Text style={styles.exploreBtnArrow}>→</Text>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.visitorHint}>
              No registration code? Explore the sky freely and discover thousands of stars.
            </Text>
          </View>
        </Animated.View>

        {/* Hint card */}
        <LinearGradient
          colors={["rgba(255,215,0,0.06)", "rgba(255,215,0,0.02)"]}
          style={styles.hint}
        >
          <Text style={styles.hintTitle}>📋 Where is my code?</Text>
          <Text style={styles.hintText}>
            Your registration code is printed on your star certificate and included in your confirmation email.{"\n\n"}
            Format: <Text style={styles.hintCode}>SR-YYYY-XXXXXX</Text>
          </Text>
        </LinearGradient>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have a star yet?</Text>
          <Text style={styles.footerLink}>🌟 Visit star4you.tn</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },

  // Scanner
  scannerContainer: { flex: 1, backgroundColor: "#000" },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderRadius: 8,
  },
  scannerCorner: {
    position: "absolute",
    width: 40,
    height: 40,
    borderColor: "#FFD700",
  },
  scannerText: {
    color: "#fff",
    fontSize: 14,
    marginTop: 24,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  scannerCloseBtn: {
    marginTop: 32,
    paddingVertical: 12,
    paddingHorizontal: 32,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  scannerCloseText: { color: "#fff", fontSize: 15, fontWeight: "600" },

  // Logo
  logoWrap: { alignItems: "center", marginBottom: 24 },
  logoImage: { width: 90, height: 60 },

  // Title
  title: {
    color: "#FFD700",
    fontSize: 30,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
    letterSpacing: 1,
  },
  subtitle: {
    color: "#9ca3af",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 28,
  },

  // Input
  inputWrap: { marginBottom: 16 },
  inputContainer: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.15)",
    overflow: "hidden",
  },
  inputLabel: {
    color: "#6b7280",
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: "bold",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "rgba(0,0,0,0.3)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: "#fff",
    fontSize: 20,
    letterSpacing: 3,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    textAlign: "center",
  },
  scanLine: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 100,
    height: 2,
    backgroundColor: "rgba(255,215,0,0.4)",
    borderRadius: 1,
  },

  // Buttons
  button: { marginBottom: 16, borderRadius: 50, overflow: "hidden", elevation: 6 },
  buttonDisabled: { opacity: 0.7 },
  buttonGradient: { paddingVertical: 18, alignItems: "center", justifyContent: "center" },
  buttonText: { color: "#000", fontWeight: "bold", fontSize: 17 },

  divider: { flexDirection: "row", alignItems: "center", marginVertical: 16, gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.08)" },
  dividerText: { color: "#4b5563", fontSize: 11, letterSpacing: 4, fontWeight: "bold" },

  scanButton: {
    marginBottom: 8,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.2)",
  },
  scanBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 18,
    paddingHorizontal: 20,
    gap: 14,
  },
  scanBtnEmoji: { fontSize: 28 },
  scanBtnTitle: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  scanBtnDesc: { color: "rgba(160,160,210,0.6)", fontSize: 12, marginTop: 2 },

  // Explorer section
  explorerSection: { marginTop: 16 },
  explorerDivider: { flexDirection: "row", alignItems: "center", marginBottom: 16, gap: 12 },

  exploreButton: {
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(100,100,255,0.2)",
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
  exploreBtnTitle: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  exploreBtnDesc: { color: "rgba(180,180,255,0.5)", fontSize: 12, marginTop: 2 },
  exploreBtnArrow: { color: "rgba(180,180,255,0.5)", fontSize: 20 },

  visitorHint: {
    color: "#4b5563",
    fontSize: 12,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 18,
  },

  // Hint
  hint: {
    borderRadius: 18,
    padding: 18,
    marginTop: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.1)",
  },
  hintTitle: { color: "#FFD700", fontWeight: "bold", marginBottom: 8, fontSize: 14 },
  hintText: { color: "#6b7280", fontSize: 13, lineHeight: 20 },
  hintCode: {
    color: "#FFD700",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "bold",
  },

  // Footer
  footer: { alignItems: "center", marginTop: 8, gap: 6 },
  footerText: { color: "#4b5563", fontSize: 13 },
  footerLink: { color: "#FFD700", fontSize: 14, fontWeight: "600" },
});
