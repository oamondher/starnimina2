// app/(tabs)/lookup.tsx – Star Lookup screen (UniTN search design adapted)
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState, useRef, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { API_BASE } from "@/config";
import { useI18n } from "@/i18n";
import { isDemoCode, DEMO_LOOKUP_RESPONSE } from "@/demoMode";
import AsyncStorage from "@react-native-async-storage/async-storage";

const C = {
  primary: "#05070A",
  primaryContainer: "#0D1117",
  gold: "#FFB800",
  goldSurface: "rgba(255,184,0,0.08)",
  goldBorder: "rgba(255,184,0,0.20)",
  surface: "#0A0E17",
  surfaceLow: "#111827",
  surfaceHigh: "#1F2937",
  surfaceLowest: "#060612",
  surfaceCard: "rgba(255,255,255,0.06)",
  surfaceCardBorder: "rgba(255,255,255,0.10)",
  onSurface: "#E5E7EB",
  onSurfaceVariant: "#9CA3AF",
  outlineVariant: "#374151",
  emerald: "#34D399",
  rose: "#FB7185",
};

const SAVED_STARS_KEY = "star4you_saved_stars";

export default function LookupScreen() {
  const router = useRouter();
  const { t, cycleLang, lang } = useI18n();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [recentCodes, setRecentCodes] = useState<string[]>([]);

  // Animations
  const fadeIn = useRef(new Animated.Value(0)).current;
  const inputScale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(inputScale, { toValue: 1, friction: 6, useNativeDriver: true }),
    ]).start();
    loadRecentCodes();
  }, []);

  const loadRecentCodes = async () => {
    try {
      const raw = await AsyncStorage.getItem(SAVED_STARS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecentCodes(parsed.slice(0, 5));
      }
    } catch {}
  };

  const saveCode = async (c: string) => {
    try {
      const raw = await AsyncStorage.getItem(SAVED_STARS_KEY);
      let codes: string[] = raw ? JSON.parse(raw) : [];
      codes = [c, ...codes.filter((x) => x !== c)].slice(0, 10);
      await AsyncStorage.setItem(SAVED_STARS_KEY, JSON.stringify(codes));
    } catch {}
  };

  const handleLookup = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(t("app.error"), t("find.errorEmpty"));
      return;
    }

    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    try {
      // Demo mode
      if (isDemoCode(trimmed)) {
        await saveCode(DEMO_LOOKUP_RESPONSE.registrationCode);
        setLoading(false);
        router.push({ pathname: "/star/[code]", params: { code: DEMO_LOOKUP_RESPONSE.registrationCode } });
        return;
      }

      const res = await fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json();

      if (data.star) {
        await saveCode(data.registrationCode);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        router.push({ pathname: "/star/[code]", params: { code: data.registrationCode } });
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        Alert.alert(t("app.error"), t("find.errorNotFound"));
      }
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert(t("app.error"), t("find.errorConnection"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <MaterialIcons name="auto-awesome" size={24} color={C.gold} />
          <Text style={s.brand}>Star4you</Text>
        </View>
        <TouchableOpacity onPress={cycleLang}>
          <MaterialIcons name="language" size={24} color="rgba(255,255,255,0.5)" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Title */}
        <Animated.View style={[s.titleSection, { opacity: fadeIn }]}>
          <Text style={s.pageTitle}>{t("find.title")} ✦</Text>
          <Text style={s.subtitle}>{t("find.subtitle")}</Text>
        </Animated.View>

        {/* Search Input */}
        <Animated.View style={[s.searchWrap, { transform: [{ scale: inputScale }] }]}>
          <Text style={s.inputLabel}>{t("find.inputLabel")}</Text>
          <View style={s.searchBar}>
            <MaterialIcons name="star" size={20} color={C.gold} />
            <TextInput
              style={s.searchInput}
              placeholder={t("find.placeholder")}
              placeholderTextColor="rgba(156,163,175,0.5)"
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              autoCorrect={false}
              onSubmitEditing={handleLookup}
              returnKeyType="search"
            />
            {code.length > 0 && (
              <TouchableOpacity onPress={() => setCode("")}>
                <MaterialIcons name="close" size={20} color={C.onSurfaceVariant} />
              </TouchableOpacity>
            )}
          </View>

          {/* Search button */}
          <TouchableOpacity
            style={[s.searchBtn, loading && s.searchBtnDisabled]}
            onPress={handleLookup}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={C.primary} size="small" />
            ) : (
              <>
                <MaterialIcons name="search" size={20} color={C.primary} />
                <Text style={s.searchBtnText}>{t("find.button")}</Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>

        {/* QR Scanner Option */}
        <View style={s.optionsRow}>
          <TouchableOpacity style={s.optionCard} activeOpacity={0.85}>
            <View style={s.optionIcon}>
              <MaterialIcons name="qr-code-scanner" size={24} color={C.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.optionTitle}>{t("find.scanTitle")}</Text>
              <Text style={s.optionDesc}>{t("find.scanDesc")}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={C.outlineVariant} />
          </TouchableOpacity>

          <TouchableOpacity
            style={s.optionCard}
            activeOpacity={0.85}
            onPress={() => router.push("/star-facts")}
          >
            <View style={[s.optionIcon, { backgroundColor: "rgba(167,139,250,0.08)" }]}>
              <MaterialIcons name="explore" size={24} color="#A78BFA" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.optionTitle}>{t("find.exploreTitle")}</Text>
              <Text style={s.optionDesc}>{t("find.exploreDesc")}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={C.outlineVariant} />
          </TouchableOpacity>
        </View>

        {/* Hint */}
        <View style={s.hintCard}>
          <MaterialIcons name="info-outline" size={20} color={C.gold} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.hintTitle}>{t("find.hintTitle")}</Text>
            <Text style={s.hintText}>{t("find.hintText")}</Text>
          </View>
        </View>

        {/* Recent lookups */}
        {recentCodes.length > 0 && (
          <>
            <View style={s.recentHeader}>
              <Text style={s.recentTitle}>Recherches récentes</Text>
            </View>
            {recentCodes.map((c) => (
              <TouchableOpacity
                key={c}
                style={s.recentItem}
                onPress={() => {
                  setCode(c);
                  router.push({ pathname: "/star/[code]", params: { code: c } });
                }}
              >
                <MaterialIcons name="history" size={18} color={C.onSurfaceVariant} />
                <Text style={s.recentCode}>{c}</Text>
                <MaterialIcons name="chevron-right" size={18} color={C.outlineVariant} />
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* Footer */}
        <View style={s.footer}>
          <Text style={s.footerText}>{t("find.footer")}</Text>
          <Text style={s.footerLink}>{t("find.footerLink")}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.primary },
  header: {
    backgroundColor: C.primaryContainer,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  brand: { color: C.gold, fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  scroll: { flex: 1 },

  titleSection: { paddingHorizontal: 24, paddingTop: 28, paddingBottom: 8 },
  pageTitle: { fontSize: 24, fontWeight: "800", color: C.onSurface, marginBottom: 8 },
  subtitle: { fontSize: 14, color: C.onSurfaceVariant, lineHeight: 20 },

  searchWrap: { paddingHorizontal: 24, paddingTop: 24, gap: 12 },
  inputLabel: {
    fontSize: 10, fontWeight: "700", color: C.gold,
    textTransform: "uppercase", letterSpacing: 1,
  },
  searchBar: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: C.surfaceLow, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, gap: 12,
    borderWidth: 1, borderColor: C.goldBorder,
  },
  searchInput: { flex: 1, fontSize: 16, color: C.onSurface, fontWeight: "600", letterSpacing: 1 },
  searchBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: C.gold, borderRadius: 12, paddingVertical: 14, gap: 8,
  },
  searchBtnDisabled: { opacity: 0.6 },
  searchBtnText: { fontSize: 16, fontWeight: "700", color: C.primary },

  optionsRow: { paddingHorizontal: 24, paddingTop: 24, gap: 12 },
  optionCard: {
    backgroundColor: C.surfaceLow, borderRadius: 16, padding: 16,
    flexDirection: "row", alignItems: "center", gap: 16,
    borderWidth: 1, borderColor: C.surfaceCardBorder,
  },
  optionIcon: {
    width: 48, height: 48, borderRadius: 12,
    backgroundColor: C.goldSurface, justifyContent: "center", alignItems: "center",
  },
  optionTitle: { fontSize: 14, fontWeight: "700", color: C.onSurface },
  optionDesc: { fontSize: 12, color: C.onSurfaceVariant, marginTop: 2 },

  hintCard: {
    marginHorizontal: 24, marginTop: 24,
    backgroundColor: C.goldSurface, borderRadius: 16, padding: 16,
    flexDirection: "row", alignItems: "flex-start",
    borderWidth: 1, borderColor: C.goldBorder,
  },
  hintTitle: { fontSize: 13, fontWeight: "700", color: C.gold, marginBottom: 4 },
  hintText: { fontSize: 12, color: C.onSurfaceVariant, lineHeight: 18 },

  recentHeader: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 8 },
  recentTitle: { fontSize: 14, fontWeight: "700", color: C.onSurfaceVariant },
  recentItem: {
    flexDirection: "row", alignItems: "center", gap: 12,
    marginHorizontal: 24, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.04)",
  },
  recentCode: { flex: 1, fontSize: 14, fontWeight: "600", color: C.onSurface, letterSpacing: 0.5 },

  footer: { alignItems: "center", paddingVertical: 40, paddingHorizontal: 24 },
  footerText: { fontSize: 12, color: C.onSurfaceVariant },
  footerLink: { fontSize: 12, fontWeight: "700", color: C.gold, marginTop: 4 },
});
