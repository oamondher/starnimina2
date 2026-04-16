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
import * as Haptics from "expo-haptics";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { API_BASE } from "../config";
import { COLORS, GRADIENTS, GLASS_CARD, GLASS_CARD_GOLD, NEO_GLASS, NEO_GLASS_GOLD, FONTS, SHADOWS } from "../theme";
import { useI18n } from "../i18n";

type Props = { navigation: StackNavigationProp<RootStackParamList, "FindStar"> };

const { width: W, height: H } = Dimensions.get("window");

/* ── Deterministic random ── */
function seededRng(seed: number) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

/* ── Star catalog — 200+ stars with spectral colors ── */
interface StarDot {
  x: number; y: number; size: number; opacity: number;
  twinkleSpeed: number; color: string;
}

function generateStars(count: number, w: number, h: number): StarDot[] {
  const STAR_COLORS = [
    "rgba(155,176,255,",  // O/B type — blue
    "rgba(200,215,255,",  // A type — blue-white
    "rgba(248,247,255,",  // F type — white
    "rgba(255,244,232,",  // G type — yellow-white
    "rgba(255,210,160,",  // K type — gold
    "rgba(255,180,140,",  // M type — orange-red
    "rgba(230,235,255,",  // cool white
  ];
  const stars: StarDot[] = [];
  for (let i = 0; i < count; i++) {
    const brightness = seededRng(i * 7.3);
    const isBright = brightness < 0.06;
    const isMedium = brightness < 0.22;
    stars.push({
      x: seededRng(i * 3.7) * w,
      y: seededRng(i * 11.1) * h * 2,
      size: isBright ? 2.2 + seededRng(i * 2.1) * 1.8
          : isMedium ? 1.0 + seededRng(i * 5.3) * 1.0
          : 0.4 + seededRng(i * 9.9) * 0.6,
      opacity: isBright ? 0.85 + seededRng(i * 4.1) * 0.15
             : isMedium ? 0.35 + seededRng(i * 6.2) * 0.35
             : 0.1 + seededRng(i * 8.8) * 0.2,
      twinkleSpeed: 2000 + seededRng(i * 13.7) * 5000,
      color: STAR_COLORS[Math.floor(seededRng(i * 17.3) * STAR_COLORS.length)],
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
          toValue: star.opacity * 0.25,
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
        ...(star.size > 2 ? {
          shadowColor: star.color + "1)",
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.9,
          shadowRadius: 6,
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

/* ── Star field background with 200+ stars ── */
const StarFieldBackground = React.memo(() => {
  const stars = useMemo(() => generateStars(200, W, H * 2), []);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((s, i) => (
        <TwinklingStar key={i} star={s} />
      ))}
      <ShootingStar delay={3000} />
      <ShootingStar delay={9000} />
    </View>
  );
});

export default function FindStarScreen({ navigation }: Props) {
  const { t, cycleLang, lang } = useI18n();
  const isAr = lang === "ar";
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [CameraModule, setCameraModule] = useState<any>(null);

  // Entrance animations
  const fadeIn = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(30)).current;
  const inputScale = useRef(new Animated.Value(0.95)).current;
  const auroraGlow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.spring(titleY, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true }),
      Animated.spring(inputScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
    ]).start();

    // Subtle aurora pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(auroraGlow, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(auroraGlow, { toValue: 0, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handleLookup = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert(t("app.error"), t("find.errorEmpty"));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert(t("app.error"), data.error ?? t("find.errorNotFound"));
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.navigate("StarDashboard", { code: trimmed });
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t("app.error"), t("find.errorConnection"));
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
          Alert.alert(t("app.error"), t("find.errorNotFound"));
        }
      })
      .catch(() => Alert.alert(t("app.error"), t("find.errorConnection")))
      .finally(() => setLoading(false));
  };

  // QR Scanner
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
          <Text style={styles.scannerText}>{t("find.scanDesc")}</Text>
          <TouchableOpacity
            style={styles.scannerCloseBtn}
            onPress={() => { setShowScanner(false); setCameraModule(null); }}
          >
            <Text style={styles.scannerCloseText}>✕ {t("app.back")}</Text>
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
      {/* Deep space gradient */}
      <LinearGradient
        colors={[COLORS.spaceDark, "#080C15", COLORS.spaceMid, "#070B14", COLORS.spaceDeep]}
        locations={[0, 0.15, 0.4, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Aurora glow overlay */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.auroraGlow,
          {
            opacity: auroraGlow.interpolate({ inputRange: [0, 1], outputRange: [0.04, 0.12] }),
          },
        ]}
      />

      {/* 200+ twinkling stars + shooting stars */}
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

          {/* Language switcher */}
          <TouchableOpacity
            onPress={() => { Haptics.selectionAsync(); cycleLang(); }}
            style={styles.langBtn}
          >
            <Text style={styles.langBtnText}>{t("lang.switch")}</Text>
          </TouchableOpacity>

          {/* Title */}
          <Animated.View style={{ transform: [{ translateY: titleY }] }}>
            <Text style={[styles.title, isAr && styles.titleAr]}>{t("find.title")}</Text>
            <Text style={[styles.subtitle, isAr && styles.subtitleAr]}>{t("find.subtitle")}</Text>
          </Animated.View>

          {/* Code input — modern neo-glass */}
          <Animated.View style={[styles.inputWrap, { transform: [{ scale: inputScale }] }]}>
            <Text style={styles.inputLabel}>{t("find.inputLabel")}</Text>
            <View style={styles.inputContainer}>
              <TextInput
                value={code}
                onChangeText={(text) => {
                  setCode(text);
                  if (text.length > 0 && text.length % 3 === 0) {
                    Haptics.selectionAsync();
                  }
                }}
                placeholder={t("find.placeholder")}
                placeholderTextColor="rgba(255,255,255,0.15)"
                style={[styles.input, isAr && { textAlign: "center" }]}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={14}
                onSubmitEditing={handleLookup}
              />
              {/* Shimmer accent line */}
              <LinearGradient
                colors={["transparent", "rgba(255,184,0,0.3)", "transparent"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.inputShimmer}
              />
            </View>
          </Animated.View>

          {/* Find button */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLookup}
            disabled={loading}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={loading ? [COLORS.textSecondary, COLORS.textMuted] : [...GRADIENTS.goldBtn] as string[]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.buttonGradient}
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.buttonText}>🔭  {t("find.button")}</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Scan QR — neo-glass lavender */}
          <TouchableOpacity style={styles.scanButton} onPress={handleScan} activeOpacity={0.85}>
            <Text style={styles.scanBtnEmoji}>📷</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.scanBtnTitle}>{t("find.scanTitle")}</Text>
              <Text style={styles.scanBtnDesc}>{t("find.scanDesc")}</Text>
            </View>
            <Text style={styles.scanBtnArrow}>›</Text>
          </TouchableOpacity>

          {/* Hint — neo-glass gold */}
          <View style={styles.hint}>
            <Text style={styles.hintTitle}>{t("find.hintTitle")}</Text>
            <Text style={styles.hintText}>
              {t("find.hintText")}{"\n"}
              Format: <Text style={styles.hintCode}>SR-YYYY-XXXXXX</Text>
            </Text>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>{t("find.footer")}</Text>
            <Text style={styles.footerLink}>✦ {t("find.footerLink")}</Text>
          </View>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.spaceDark },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },

  // Aurora glow
  auroraGlow: {
    position: "absolute",
    top: -H * 0.1,
    left: -W * 0.2,
    width: W * 1.4,
    height: H * 0.6,
    borderRadius: W,
    backgroundColor: COLORS.aurora1,
  },

  // Scanner
  scannerContainer: { flex: 1, backgroundColor: "#000" },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  scannerFrame: { width: 250, height: 250, borderRadius: 12 },
  scannerCorner: { position: "absolute", width: 40, height: 40, borderColor: COLORS.gold },
  scannerText: { color: COLORS.white, fontSize: 14, marginTop: 24, textAlign: "center" },
  scannerCloseBtn: {
    marginTop: 32, paddingVertical: 12, paddingHorizontal: 32,
    ...NEO_GLASS, borderRadius: 30,
  },
  scannerCloseText: { color: COLORS.white, fontSize: 15, fontWeight: "600" },

  // Logo
  logoWrap: { alignItems: "center", marginBottom: 24 },
  logoImage: { width: 90, height: 60 },

  // Language
  langBtn: {
    alignSelf: "flex-end",
    marginTop: -10,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    ...NEO_GLASS,
  },
  langBtnText: { color: COLORS.gold, fontSize: 13, fontWeight: "600" },

  // Title
  title: {
    color: COLORS.gold,
    fontSize: 30,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 10,
    letterSpacing: 2,
    textShadowColor: "rgba(255,184,0,0.3)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  titleAr: {
    fontSize: 32,
    letterSpacing: 0,
    lineHeight: 48,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 28,
  },
  subtitleAr: {
    fontSize: 15,
    lineHeight: 24,
  },

  // Input — neo-glass
  inputWrap: {
    ...NEO_GLASS_GOLD,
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
  inputContainer: {
    position: "relative",
  },
  input: {
    backgroundColor: "rgba(0,0,0,0.4)",
    borderWidth: 1,
    borderColor: "rgba(255,184,0,0.12)",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 18,
    color: COLORS.white,
    fontSize: 22,
    letterSpacing: 3,
    fontFamily: FONTS.mono,
    textAlign: "center",
  },
  inputShimmer: {
    position: "absolute",
    bottom: 0,
    left: 20,
    right: 20,
    height: 1,
    borderRadius: 1,
  },

  // Buttons
  button: {
    marginBottom: 16,
    borderRadius: 50,
    overflow: "hidden",
    ...SHADOWS.heavy,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonGradient: { paddingVertical: 18, alignItems: "center", justifyContent: "center" },
  buttonText: { color: COLORS.spaceDark, fontSize: 17, fontWeight: "800", letterSpacing: 1 },

  divider: { flexDirection: "row", alignItems: "center", marginVertical: 16, gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.divider },
  dividerText: { fontFamily: FONTS.mono, color: COLORS.textMuted, fontSize: 10, letterSpacing: 4 },

  scanButton: {
    ...NEO_GLASS,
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
  scanBtnArrow: { color: COLORS.lavenderDim, fontSize: 24, fontWeight: "300" },

  // Hint
  hint: {
    ...NEO_GLASS_GOLD,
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
