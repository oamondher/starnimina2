// app/(tabs)/about.tsx — Menu tab with theme toggle (themed)
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import { Linking, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";
import { useStar } from "@/starContext";

export default function MenuTab() {
  const router = useRouter();
  const { t, cycleLang, lang } = useI18n();
  const { theme, toggleTheme, isDark } = useTheme();
  const { data, logout } = useStar();

  const langName = lang === "fr" ? "Français" : lang === "en" ? "English" : "العربية";

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.divider }]}>
        <MaterialIcons name="auto-awesome" size={22} color={theme.accent} />
        <Text style={[s.headerTitle, { color: theme.text }]}>Star4you</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <LinearGradient colors={theme.gradientPrimary} style={s.logoCircle}>
            <MaterialIcons name="auto-awesome" size={40} color="#fff" />
          </LinearGradient>
          <Text style={[s.appName, { color: theme.text }]}>Star4you</Text>
          <Text style={[s.tagline, { color: theme.textSecondary }]}>{t("about.registry")}</Text>
          <Text style={[s.version, { color: theme.textMuted }]}>VERSION 2.7.0</Text>
        </View>

        {/* Theme Toggle */}
        <View style={[s.section, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={s.menuRow}>
            <LinearGradient colors={theme.gradient1} style={s.menuIcon}>
              <MaterialIcons name={isDark ? "dark-mode" : "light-mode"} size={18} color="#fff" />
            </LinearGradient>
            <Text style={[s.menuLabel, { color: theme.text }]}>
              {isDark ? "Mode Sombre" : "Mode Clair"}
            </Text>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: theme.divider, true: theme.accent + "60" }}
              thumbColor={isDark ? theme.accent : "#fff"}
            />
          </View>
        </View>

        {/* Main Menu */}
        <Text style={[s.sectionLabel, { color: theme.textMuted }]}>MENU</Text>
        <View style={[s.section, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <MenuItem icon="language" label={`${t("about.lang")} (${langName})`} theme={theme} gradient={theme.gradient2} onPress={cycleLang} />
          <View style={[s.sep, { backgroundColor: theme.divider }]} />
          <MenuItem icon="lightbulb" label={t("about.facts")} theme={theme} gradient={theme.gradient3} onPress={() => router.push("/star-facts")} />
          <View style={[s.sep, { backgroundColor: theme.divider }]} />
          <MenuItem icon="mail" label={t("about.contact")} theme={theme} gradient={theme.gradient4} onPress={() => Linking.openURL("mailto:contact@starnomina.tn")} />
          <View style={[s.sep, { backgroundColor: theme.divider }]} />
          <MenuItem icon="gavel" label={t("about.terms")} theme={theme} gradient={theme.gradient1} onPress={() => router.push("/terms")} />
          <View style={[s.sep, { backgroundColor: theme.divider }]} />
          <MenuItem icon="verified-user" label={t("about.privacy")} theme={theme} gradient={theme.gradient2} onPress={() => router.push("/privacy")} />
        </View>

        {/* Gift CTA */}
        <View style={s.ctaWrap}>
          <TouchableOpacity onPress={() => Linking.openURL("https://starnomina.tn")} activeOpacity={0.85}>
            <LinearGradient colors={theme.gradient2} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.ctaBtn}>
              <MaterialIcons name="card-giftcard" size={20} color="#fff" />
              <Text style={s.ctaBtnText}>{t("about.gift")}</Text>
            </LinearGradient>
          </TouchableOpacity>
          <Text style={[s.ctaDesc, { color: theme.textMuted }]}>{t("about.giftDesc")}</Text>
        </View>

        {/* Logout */}
        {data && (
          <View style={s.logoutWrap}>
            <TouchableOpacity style={[s.logoutBtn, { borderColor: theme.danger + "40" }]} onPress={handleLogout}>
              <MaterialIcons name="logout" size={18} color={theme.danger} />
              <Text style={[s.logoutText, { color: theme.danger }]}>Déconnexion</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Footer */}
        <View style={s.footer}>
          <Text style={[s.footerText, { color: theme.textMuted }]}>{t("about.madeIn")}</Text>
          <Text style={[s.footerCopy, { color: theme.textMuted + "60" }]}>{t("app.copyright")}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({ icon, label, theme, gradient, onPress }: any) {
  return (
    <TouchableOpacity style={s.menuRow} onPress={onPress} activeOpacity={0.7}>
      <LinearGradient colors={gradient} style={s.menuIcon}>
        <MaterialIcons name={icon} size={18} color="#fff" />
      </LinearGradient>
      <Text style={[s.menuLabel, { color: theme.text }]}>{label}</Text>
      <MaterialIcons name="chevron-right" size={20} color={theme.textMuted} />
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },

  hero: { alignItems: "center", paddingTop: 36, paddingBottom: 28 },
  logoCircle: { width: 80, height: 80, borderRadius: 24, justifyContent: "center", alignItems: "center", marginBottom: 16 },
  appName: { fontSize: 26, fontWeight: "800", letterSpacing: -0.5 },
  tagline: { fontSize: 13, fontStyle: "italic", marginTop: 4 },
  version: { fontSize: 10, letterSpacing: 2, marginTop: 6, textTransform: "uppercase" },

  sectionLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1, marginHorizontal: 24, marginTop: 24, marginBottom: 10 },
  section: {
    marginHorizontal: 16, borderRadius: 18, borderWidth: 1, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  menuRow: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: "600" },
  sep: { height: 1, marginLeft: 66 },

  ctaWrap: { alignItems: "center", paddingTop: 32 },
  ctaBtn: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, paddingHorizontal: 32, paddingVertical: 15 },
  ctaBtnText: { fontSize: 15, fontWeight: "700", color: "#fff" },
  ctaDesc: { fontSize: 12, marginTop: 8 },

  logoutWrap: { alignItems: "center", paddingTop: 24 },
  logoutBtn: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  logoutText: { fontSize: 14, fontWeight: "700" },

  footer: { alignItems: "center", paddingVertical: 40, paddingHorizontal: 24 },
  footerText: { fontSize: 11, fontWeight: "500", letterSpacing: 0.5 },
  footerCopy: { fontSize: 10, marginTop: 4 },
});
