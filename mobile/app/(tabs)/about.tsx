/**
 * Star4you — Menu / Settings Tab (Luxury Minimal)
 *
 * Premium dark glass design. No clutter.
 * - Brand hero at top with breathing star
 * - Elegant menu items with subtle icons
 * - Language switcher as glass pill
 * - Luxury dark-mode toggle
 * - Logout at bottom
 */
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import StarFieldBg from "@/components/StarFieldBg";
import { StarOrb, GlassCard } from "@/components/UI";
import { DS, TYPE, SP, GLASS } from "@/design";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";
import { useStar } from "@/starContext";

export default function MenuTab() {
  const router = useRouter();
  const { t, cycleLang, lang } = useI18n();
  const { isDark, toggleTheme } = useTheme();
  const { data, logout } = useStar();

  const langName = lang === "fr" ? "Français" : lang === "en" ? "English" : "العربية";

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    logout();
    router.replace("/login");
  };

  const menuItems = [
    {
      icon: "book-open-page-variant-outline" as const,
      label: t("about.facts"),
      onPress: () => router.push("/star-facts"),
    },
    {
      icon: "translate" as const,
      label: t("about.lang"),
      right: langName,
      onPress: () => { cycleLang(); Haptics.selectionAsync().catch(() => {}); },
    },
    {
      icon: "email-outline" as const,
      label: t("about.contact"),
      onPress: () => Linking.openURL("mailto:contact@starnomina.com"),
    },
    {
      icon: "gift-outline" as const,
      label: t("about.gift"),
      desc: t("about.giftDesc"),
      onPress: () => Linking.openURL("https://starnomina.com"),
    },
    {
      icon: "file-document-outline" as const,
      label: t("about.terms"),
      onPress: () => router.push("/terms"),
    },
    {
      icon: "shield-lock-outline" as const,
      label: t("about.privacy"),
      onPress: () => router.push("/privacy"),
    },
  ];

  return (
    <View style={{ flex: 1 }}>
      <StarFieldBg starCount={40} showGlow={false}>
        <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
          <ScrollView
            contentContainerStyle={s.scroll}
            showsVerticalScrollIndicator={false}
          >
            {/* ═══ Brand Hero ═══ */}
            <Animated.View entering={FadeIn.delay(200).duration(800)} style={s.hero}>
              <StarOrb size={40} color={DS.gold} />
              <Text style={s.brandTitle}>
                STAR<Text style={{ color: DS.gold }}>4YOU</Text>
              </Text>
              <Text style={s.brandSub}>{t("about.registry")}</Text>
              <Text style={s.version}>VERSION 2.7.0</Text>
            </Animated.View>

            {/* ═══ Dark Mode Toggle ═══ */}
            <Animated.View entering={FadeInDown.delay(300).duration(600)}>
              <GlassCard style={s.toggleCard}>
                <View style={s.toggleRow}>
                  <View style={s.toggleLeft}>
                    <MaterialCommunityIcons
                      name={isDark ? "moon-waning-crescent" : "white-balance-sunny"}
                      size={20}
                      color={DS.gold}
                    />
                    <Text style={s.toggleLabel}>
                      {isDark ? "Dark Mode" : "Light Mode"}
                    </Text>
                  </View>
                  <Switch
                    value={isDark}
                    onValueChange={() => {
                      toggleTheme();
                      Haptics.selectionAsync().catch(() => {});
                    }}
                    trackColor={{ false: DS.textMuted, true: DS.goldDim }}
                    thumbColor={isDark ? DS.gold : DS.textSecondary}
                  />
                </View>
              </GlassCard>
            </Animated.View>

            {/* ═══ Menu Items ═══ */}
            <Animated.View entering={FadeInDown.delay(500).duration(600)} style={s.menuSection}>
              {menuItems.map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={[s.menuRow, i < menuItems.length - 1 && s.menuRowBorder]}
                  activeOpacity={0.7}
                  onPress={item.onPress}
                >
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={20}
                    color={DS.textMuted}
                  />
                  <View style={s.menuContent}>
                    <Text style={s.menuLabel}>{item.label}</Text>
                    {item.desc && <Text style={s.menuDesc}>{item.desc}</Text>}
                  </View>
                  {item.right ? (
                    <Text style={s.menuRight}>{item.right}</Text>
                  ) : (
                    <MaterialCommunityIcons name="chevron-right" size={18} color={DS.textDim} />
                  )}
                </TouchableOpacity>
              ))}
            </Animated.View>

            {/* ═══ Logout ═══ */}
            {data && (
              <Animated.View entering={FadeInDown.delay(700).duration(600)}>
                <TouchableOpacity style={s.logoutBtn} activeOpacity={0.7} onPress={handleLogout}>
                  <MaterialCommunityIcons name="logout" size={18} color={DS.rose} />
                  <Text style={s.logoutText}>{t("app.back")}</Text>
                </TouchableOpacity>
              </Animated.View>
            )}

            {/* ═══ Footer ═══ */}
            <Animated.View entering={FadeIn.delay(900).duration(600)} style={s.footer}>
              <Text style={s.footerMade}>{t("about.madeIn")}</Text>
              <Text style={s.footerCopy}>{t("app.copyright")}</Text>
            </Animated.View>

          </ScrollView>
        </SafeAreaView>
      </StarFieldBg>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: SP.xl, paddingBottom: 100 },

  /* Hero */
  hero: { alignItems: "center", paddingTop: SP.xxl, paddingBottom: SP.xl },
  brandTitle: {
    fontSize: 28, fontWeight: "200", letterSpacing: 6,
    color: DS.textPrimary, marginTop: SP.md,
  },
  brandSub: { ...TYPE.caption, marginTop: SP.xs, color: DS.textMuted },
  version: {
    ...TYPE.caption, fontSize: 9, marginTop: SP.sm,
    color: DS.textDim, letterSpacing: 3,
  },

  /* Toggle */
  toggleCard: { marginBottom: SP.lg, padding: SP.md },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toggleLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  toggleLabel: { color: DS.textPrimary, fontSize: 14, fontWeight: "500", letterSpacing: 0.3 },

  /* Menu */
  menuSection: {
    ...GLASS.base,
    padding: 0,
    overflow: "hidden",
    marginBottom: SP.lg,
  },
  menuRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingHorizontal: SP.lg, paddingVertical: 16,
  },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: DS.divider },
  menuContent: { flex: 1 },
  menuLabel: { color: DS.textPrimary, fontSize: 14, fontWeight: "400", letterSpacing: 0.3 },
  menuDesc: { color: DS.textMuted, fontSize: 11, marginTop: 2 },
  menuRight: { ...TYPE.caption, fontSize: 10, color: DS.gold },

  /* Logout */
  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 14, borderRadius: 16,
    backgroundColor: "rgba(251,113,133,0.06)",
    borderWidth: 1, borderColor: "rgba(251,113,133,0.15)",
    marginBottom: SP.xl,
  },
  logoutText: { color: DS.rose, fontSize: 14, fontWeight: "500", letterSpacing: 0.5 },

  /* Footer */
  footer: { alignItems: "center", paddingVertical: SP.lg },
  footerMade: { color: DS.textMuted, fontSize: 12 },
  footerCopy: { color: DS.textDim, fontSize: 10, marginTop: 4 },
});
