/**
 * Star4you — Login / Find Star Screen
 *
 * Fullscreen immersive cinematic experience:
 * - Animated starfield parallax background
 * - Central breathing star orb with concentric pulse rings
 * - Futuristic search bar with glow focus state
 * - "Find My Star" gold CTA with pulsing glow
 * - QR scan shortcut
 */
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import StarFieldBg from "@/components/StarFieldBg";
import { GlowButton, FuturisticInput, StarOrb } from "@/components/UI";
import { DS, TYPE, SP } from "@/design";
import { useI18n } from "@/i18n";
import { useStar } from "@/starContext";

const { width: W } = Dimensions.get("window");

export default function LoginScreen() {
  const router = useRouter();
  const { t, cycleLang, lang } = useI18n();
  const { lookup, loading } = useStar();
  const [code, setCode] = useState("");

  /* ── Pulsing rings around star orb ── */
  const ringPulse = useSharedValue(0);
  useEffect(() => {
    ringPulse.value = withRepeat(
      withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
      -1, true,
    );
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(ringPulse.value, [0, 1], [0.85, 1.15]) }],
    opacity: interpolate(ringPulse.value, [0, 1], [0.15, 0.4]),
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(ringPulse.value, [0, 1], [0.9, 1.25]) }],
    opacity: interpolate(ringPulse.value, [0, 1], [0.08, 0.2]),
  }));

  /* ── Lookup handler ── */
  const handleLookup = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(t("app.error"), t("find.errorEmpty"));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Keyboard.dismiss();

    const ok = await lookup(trimmed);
    if (ok) {
      router.replace("/(tabs)");
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert(t("app.error"), t("find.errorNotFound"));
    }
  };

  const langLabel = lang === "fr" ? "FR" : lang === "en" ? "EN" : "AR";

  return (
    <View style={{ flex: 1 }}>
      <StarFieldBg starCount={150} showGlow>
        <SafeAreaView style={s.safe} edges={["top", "bottom"]}>

          {/* Language pill */}
          <Animated.View entering={FadeIn.delay(600).duration(600)} style={s.langPill}>
            <TouchableOpacity
              onPress={() => { cycleLang(); Haptics.selectionAsync().catch(() => {}); }}
              style={s.langBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="language" size={16} color={DS.textSecondary} />
              <Text style={s.langText}>{langLabel}</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Central star orb with pulse rings */}
          <Animated.View entering={FadeIn.delay(200).duration(1000)} style={s.orbSection}>
            <Animated.View style={[s.ring, s.ring2, ring2Style]} />
            <Animated.View style={[s.ring, ringStyle]} />
            <StarOrb size={64} color={DS.gold} />
          </Animated.View>

          {/* Brand */}
          <Animated.View entering={FadeInDown.delay(400).duration(800)} style={s.brandSection}>
            <Text style={s.brandTitle}>
              STAR<Text style={{ color: DS.gold }}>4YOU</Text>
            </Text>
            <Text style={s.brandSub}>{t("about.registry")}</Text>
          </Animated.View>

          {/* Search */}
          <Animated.View entering={FadeInDown.delay(700).duration(800)} style={s.searchSection}>
            <FuturisticInput
              icon={<Ionicons name="search" size={18} color={DS.textMuted} />}
              placeholder={t("find.placeholder")}
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              returnKeyType="search"
              onSubmitEditing={handleLookup}
              containerStyle={s.searchInput}
            />

            <GlowButton
              label={t("find.button")}
              onPress={handleLookup}
              loading={loading}
              variant="gold"
              icon={<MaterialCommunityIcons name="star-shooting" size={18} color={DS.bgDeep} />}
              style={{ marginTop: SP.md }}
            />
          </Animated.View>

          {/* Bottom */}
          <Animated.View entering={FadeIn.delay(1100).duration(800)} style={s.bottomHint}>
            <TouchableOpacity style={s.scanBtn} activeOpacity={0.7}>
              <MaterialCommunityIcons name="qrcode-scan" size={20} color={DS.textSecondary} />
              <Text style={s.scanText}>{t("find.scanTitle")}</Text>
            </TouchableOpacity>

            <View style={s.footerDivider} />

            <Text style={s.footerText}>
              {t("find.footer")}{" "}
              <Text style={{ color: DS.gold }}>{t("find.footerLink")}</Text>
            </Text>
          </Animated.View>

        </SafeAreaView>
      </StarFieldBg>
    </View>
  );
}

const ORB_RING = 140;

const s = StyleSheet.create({
  safe: { flex: 1, justifyContent: "center", paddingHorizontal: SP.xl },
  langPill: { position: "absolute", top: 56, right: SP.xl, zIndex: 10 },
  langBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: DS.bgGlass, borderWidth: 1, borderColor: DS.bgGlassBorder,
  },
  langText: { ...TYPE.caption, color: DS.textSecondary, fontSize: 12, letterSpacing: 2 },
  orbSection: { alignItems: "center", justifyContent: "center", height: ORB_RING + 40, marginBottom: SP.lg },
  ring: {
    position: "absolute", width: ORB_RING, height: ORB_RING, borderRadius: ORB_RING / 2,
    borderWidth: 1, borderColor: DS.gold,
  },
  ring2: {
    width: ORB_RING + 40, height: ORB_RING + 40, borderRadius: (ORB_RING + 40) / 2,
    borderColor: "rgba(143,155,255,0.15)",
  },
  brandSection: { alignItems: "center", marginBottom: SP.xxl },
  brandTitle: { fontSize: 34, fontWeight: "200", letterSpacing: 8, color: DS.textPrimary },
  brandSub: { ...TYPE.caption, marginTop: SP.sm, color: DS.textMuted },
  searchSection: { marginBottom: SP.xxl },
  searchInput: { borderRadius: 999, height: 60, paddingHorizontal: 24 },
  bottomHint: { alignItems: "center", gap: 16 },
  scanBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20,
    backgroundColor: DS.bgGlass, borderWidth: 1, borderColor: DS.bgGlassBorder,
  },
  scanText: { color: DS.textSecondary, fontSize: 13, fontWeight: "500", letterSpacing: 0.5 },
  footerDivider: { width: 40, height: 1, backgroundColor: DS.divider },
  footerText: { ...TYPE.body, fontSize: 12, color: DS.textMuted, textAlign: "center" },
});
