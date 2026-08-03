/**
 * StarNomina — Premium Login Screen
 *
 * Full-screen premium background image with overlaid
 * code entry form. Matches the luxury mockup.
 */
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  ImageBackground,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInUp } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { GlowButton, FuturisticInput } from "@/components/UI";
import { DS, TYPE, SP } from "@/design";
import { useI18n } from "@/i18n";
import { useStar } from "@/starContext";

const { width: W, height: H } = Dimensions.get("window");
const loginBg = require("@/assets/login-bg.png");

export default function LoginScreen() {
  const router = useRouter();
  const { t, cycleLang, lang } = useI18n();
  const { lookup, loading } = useStar();
  const [code, setCode] = useState("");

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
    <ImageBackground source={loginBg} style={s.bg} resizeMode="cover">
      {/* Dark overlay for form readability */}
      <LinearGradient
        colors={["rgba(0,0,0,0.0)", "rgba(0,0,0,0.3)", "rgba(0,0,0,0.85)"]}
        locations={[0, 0.4, 0.75]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Language pill */}
        <Animated.View entering={FadeIn.delay(600).duration(600)} style={s.langPill}>
          <TouchableOpacity
            onPress={() => { cycleLang(); Haptics.selectionAsync().catch(() => {}); }}
            style={s.langBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="language" size={16} color={DS.gold} />
            <Text style={s.langText}>{langLabel}</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Spacer — let the background image breathe */}
        <View style={{ height: H * 0.52 }} />

        {/* ═══ Form Section ═══ */}
        <Animated.View entering={FadeInUp.delay(300).duration(800)} style={s.formSection}>
          {/* Code input */}
          <FuturisticInput
            icon={<MaterialCommunityIcons name="star-four-points" size={18} color={DS.gold} />}
            placeholder="SR-2026-XXXXXX"
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            returnKeyType="search"
            onSubmitEditing={handleLookup}
            containerStyle={s.input}
          />

          {/* Main CTA — gold gradient */}
          <GlowButton
            label={t("find.button")}
            onPress={handleLookup}
            loading={loading}
            variant="gold"
            icon={<MaterialCommunityIcons name="star-shooting" size={18} color={DS.bgDeep} />}
            style={{ marginTop: SP.md }}
          />

          {/* QR Code button */}
          <TouchableOpacity style={s.scanBtn} activeOpacity={0.7}>
            <MaterialCommunityIcons name="qrcode-scan" size={20} color={DS.textPrimary} />
            <Text style={s.scanText}>{t("find.scanTitle")}</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* ═══ Locked Feature Preview ═══ */}
        <Animated.View entering={FadeInDown.delay(800).duration(700)} style={s.previewSection}>
          <View style={s.previewCard}>
            <View style={s.previewGrid}>
              <PreviewItem icon="star-four-points" label="Mon Étoile" />
              <PreviewItem icon="treasure-chest" label="Ma Capsule" />
              <PreviewItem icon="file-certificate-outline" label="Mon Certificat" />
              <PreviewItem icon="weather-night" label="Sky View" />
            </View>
          </View>
          <Text style={s.unlockText}>✦ Déverrouillez votre univers.</Text>
        </Animated.View>
      </ScrollView>
    </ImageBackground>
  );
}

function PreviewItem({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={s.previewItem}>
      <View style={s.previewIconWrap}>
        <MaterialCommunityIcons name={icon as any} size={28} color={DS.gold} />
      </View>
      <Text style={s.previewLabel}>{label}</Text>
      <MaterialCommunityIcons name="lock" size={12} color={DS.gold} style={{ marginTop: 4 }} />
    </View>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, width: W, height: H },
  scroll: { flexGrow: 1, paddingHorizontal: SP.xl, paddingBottom: 40 },

  /* Language */
  langPill: { position: "absolute", top: 56, right: SP.xl, zIndex: 10 },
  langBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.4)", borderWidth: 1, borderColor: DS.goldBorder,
  },
  langText: { fontSize: 12, letterSpacing: 2, color: DS.gold, fontWeight: "600" },

  /* Form */
  formSection: { marginBottom: SP.xl },
  input: { borderRadius: 999, height: 60, paddingHorizontal: 24 },

  /* QR scan */
  scanBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    marginTop: SP.md, paddingVertical: 16, borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.10)",
  },
  scanText: { color: DS.textPrimary, fontSize: 14, fontWeight: "500", letterSpacing: 0.5 },

  /* Preview grid */
  previewSection: { alignItems: "center", marginTop: SP.lg },
  previewCard: {
    width: "100%", padding: 20, borderRadius: 20,
    backgroundColor: "rgba(207,174,93,0.04)",
    borderWidth: 1, borderColor: DS.goldBorder,
  },
  previewGrid: { flexDirection: "row", justifyContent: "space-around" },
  previewItem: { alignItems: "center", width: (W - SP.xl * 2 - 40) / 4 },
  previewIconWrap: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: "rgba(207,174,93,0.08)",
    borderWidth: 1, borderColor: DS.goldBorder,
    alignItems: "center", justifyContent: "center",
    marginBottom: 8,
  },
  previewLabel: { fontSize: 10, color: DS.gold, fontWeight: "600", letterSpacing: 0.3, textAlign: "center" },
  unlockText: { fontSize: 12, color: DS.textMuted, marginTop: 16, letterSpacing: 1 },
});
