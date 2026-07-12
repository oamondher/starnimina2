/**
 * Star4you — Sky View Tab (Cinematic WebGL wrapper)
 *
 * Full-screen WebView of the Three.js sky engine with a
 * floating glass HUD overlay at top/bottom. Premium feel.
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as Haptics from "expo-haptics";
import { API_BASE } from "@/config";
import { useI18n } from "@/i18n";
import { useStar } from "@/starContext";
import StarFieldBg from "@/components/StarFieldBg";
import { GlowButton, LuxuryLoader } from "@/components/UI";
import { DS, TYPE, SP, GLASS } from "@/design";

export default function SkyScreen() {
  const { t } = useI18n();
  const { data } = useStar();
  const webRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const skyUrl = data
    ? `${API_BASE}/embed/sky?ra=${data.star.ra}&dec=${data.star.dec}&name=${encodeURIComponent(data.starName)}`
    : `${API_BASE}/embed/sky`;

  const navigateToStar = () => {
    if (data && webRef.current) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      webRef.current.postMessage(
        JSON.stringify({ type: "navigateToStar", ra: data.star.ra, dec: data.star.dec, fov: 15 }),
      );
    }
  };

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: DS.bg }}>
        <StarFieldBg starCount={60} showGlow={false}>
          <View style={s.errorWrap}>
            <MaterialCommunityIcons name="cloud-off-outline" size={48} color={DS.textMuted} />
            <Text style={s.errorTitle}>{t("sky.error")}</Text>
            <Text style={s.errorSub}>{t("sky.errorSub")}</Text>
            <GlowButton
              label={t("app.retry")}
              onPress={() => setError(false)}
              variant="glass"
              style={{ marginTop: SP.lg }}
            />
          </View>
        </StarFieldBg>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: DS.bg }}>
      {/* WebView */}
      <WebView
        ref={webRef}
        source={{ uri: skyUrl }}
        style={{ flex: 1, backgroundColor: DS.bg }}
        onLoadEnd={() => setLoading(false)}
        onError={() => setError(true)}
        allowsInlineMediaPlayback
        javaScriptEnabled
        domStorageEnabled
        scalesPageToFit={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        setBuiltInZoomControls={false}
      />

      {/* Loading overlay */}
      {loading && (
        <View style={s.loadingOverlay}>
          <LuxuryLoader text={t("sky.loading")} />
        </View>
      )}

      {/* Bottom: Find My Star button */}
      {data && !loading && (
        <SafeAreaView style={s.bottomHud} edges={["bottom"]} pointerEvents="box-none">
          <Animated.View entering={FadeInDown.delay(500)}>
            <TouchableOpacity
              style={s.findStarBtn}
              activeOpacity={0.8}
              onPress={navigateToStar}
            >
              <MaterialCommunityIcons name="star-shooting" size={18} color={DS.gold} />
              <Text style={s.findStarText}>{t("sky.findStar")}</Text>
            </TouchableOpacity>
          </Animated.View>
        </SafeAreaView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  /* Error */
  errorWrap: { flex: 1, justifyContent: "center", alignItems: "center", padding: SP.xl },
  errorTitle: { ...TYPE.title, marginTop: SP.lg, fontSize: 20 },
  errorSub: { ...TYPE.body, marginTop: SP.sm, textAlign: "center" },

  /* Loading */
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: DS.bg,
    justifyContent: "center",
    alignItems: "center",
  },

  /* Bottom HUD */
  bottomHud: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center" },
  findStarBtn: {
    ...GLASS.gold,
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 24, paddingVertical: 14,
    borderRadius: 28,
    marginBottom: SP.md,
    shadowColor: DS.gold, shadowOpacity: 0.2, shadowRadius: 16, elevation: 6,
  },
  findStarText: { color: DS.gold, fontSize: 14, fontWeight: "600", letterSpacing: 0.5 },
});
