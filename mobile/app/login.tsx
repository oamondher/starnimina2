// app/login.tsx — Code entry screen (pre-login, clean)
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";
import { useStar } from "@/starContext";

export default function LoginScreen() {
  const router = useRouter();
  const { t, cycleLang } = useI18n();
  const { theme } = useTheme();
  const { lookup, loading } = useStar();
  const [code, setCode] = useState("");

  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 800, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleLookup = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(t("app.error"), t("find.errorEmpty"));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Keyboard.dismiss();

    try {
      const found = await lookup(trimmed);
      if (found) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        Alert.alert(
          "DEBUG: Star Found",
          `Star data loaded. Tap OK to navigate to dashboard.`,
          [{ text: "OK", onPress: () => router.replace("/(tabs)") }],
        );
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        Alert.alert(t("app.error"), t("find.errorNotFound"));
      }
    } catch (e: any) {
      Alert.alert(t("app.error"), e?.message || "Connection error");
    }
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <MaterialIcons name="auto-awesome" size={22} color={theme.accent} />
          <Text style={[s.brand, { color: theme.text }]}>Star4you</Text>
        </View>
        <TouchableOpacity onPress={cycleLang} hitSlop={12}>
          <MaterialIcons name="language" size={22} color={theme.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={s.content}>
        <Animated.View style={{ opacity: fadeIn, transform: [{ translateY: slideUp }], alignItems: "center" }}>
          {/* Icon */}
          <LinearGradient colors={theme.gradient1} style={s.iconCircle}>
            <MaterialIcons name="auto-awesome" size={40} color="#fff" />
          </LinearGradient>

          <Text style={[s.title, { color: theme.text }]}>{t("find.title")}</Text>
          <Text style={[s.subtitle, { color: theme.textSecondary }]}>{t("find.subtitle")}</Text>

          {/* Input card */}
          <View style={[s.inputCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[s.inputLabel, { color: theme.accent }]}>{t("find.inputLabel")}</Text>
            <View style={[s.inputWrap, { backgroundColor: theme.inputBg, borderColor: theme.inputBorder }]}>
              <TextInput
                style={[s.input, { color: theme.inputText }]}
                value={code}
                onChangeText={setCode}
                placeholder={t("find.placeholder")}
                placeholderTextColor={theme.textMuted}
                autoCapitalize="characters"
                returnKeyType="search"
                onSubmitEditing={handleLookup}
              />
              <MaterialIcons name="auto-awesome" size={18} color={theme.accent} style={{ position: "absolute", right: 14 }} />
            </View>

            <TouchableOpacity onPress={handleLookup} disabled={loading} activeOpacity={0.85}>
              <LinearGradient
                colors={theme.gradient1}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[s.btn, loading && { opacity: 0.7 }]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <MaterialIcons name="search" size={18} color="#fff" />
                    <Text style={s.btnText}>{t("find.button")}</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* QR option */}
          <TouchableOpacity style={[s.qrCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <LinearGradient colors={theme.gradient2} style={s.qrIcon}>
              <MaterialIcons name="qr-code-scanner" size={22} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={[s.qrTitle, { color: theme.text }]}>{t("find.scanTitle")}</Text>
              <Text style={[s.qrDesc, { color: theme.textSecondary }]}>{t("find.scanDesc")}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={theme.textMuted} />
          </TouchableOpacity>

          {/* Hint */}
          <View style={[s.hint, { backgroundColor: theme.accentSoft, borderColor: theme.accent + "20" }]}>
            <MaterialIcons name="help-outline" size={18} color={theme.accent} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={[s.hintTitle, { color: theme.accent }]}>{t("find.hintTitle")}</Text>
              <Text style={[s.hintText, { color: theme.textSecondary }]}>{t("find.hintText")}</Text>
            </View>
          </View>
        </Animated.View>
      </View>

      {/* Footer */}
      <View style={s.footer}>
        <Text style={[s.footerText, { color: theme.textMuted }]}>{t("find.footer")}</Text>
        <TouchableOpacity onPress={() => require("react-native").Linking.openURL("https://starnomina.tn")}>
          <Text style={[s.footerLink, { color: theme.accent }]}>{t("find.footerLink")}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 24, paddingVertical: 14,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  brand: { fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },
  content: { flex: 1, justifyContent: "center", paddingHorizontal: 24 },

  iconCircle: {
    width: 80, height: 80, borderRadius: 28,
    justifyContent: "center", alignItems: "center", marginBottom: 24,
  },
  title: { fontSize: 26, fontWeight: "800", textAlign: "center" },
  subtitle: { fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20, paddingHorizontal: 20 },

  inputCard: {
    width: "100%", borderRadius: 20, padding: 20, marginTop: 28,
    borderWidth: 1,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 4,
  },
  inputLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 10 },
  inputWrap: { position: "relative", borderRadius: 14, borderWidth: 1 },
  input: { paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, fontWeight: "700", letterSpacing: 1 },
  btn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    borderRadius: 14, paddingVertical: 15, marginTop: 14, gap: 8,
  },
  btnText: { fontSize: 15, fontWeight: "700", color: "#fff" },

  qrCard: {
    flexDirection: "row", alignItems: "center", width: "100%",
    borderRadius: 16, padding: 16, marginTop: 16, gap: 14,
    borderWidth: 1,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
  },
  qrIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  qrTitle: { fontSize: 14, fontWeight: "700" },
  qrDesc: { fontSize: 12, marginTop: 2 },

  hint: {
    flexDirection: "row", width: "100%", borderRadius: 14, padding: 14, marginTop: 16,
    borderWidth: 1,
  },
  hintTitle: { fontSize: 12, fontWeight: "700", marginBottom: 2 },
  hintText: { fontSize: 11, lineHeight: 16 },

  footer: { alignItems: "center", paddingBottom: 16 },
  footerText: { fontSize: 12 },
  footerLink: { fontSize: 12, fontWeight: "700", marginTop: 4, textDecorationLine: "underline" },
});
