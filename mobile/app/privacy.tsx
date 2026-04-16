// app/privacy.tsx — Privacy Policy (in-app WebView)
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { API_BASE } from "@/config";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";

export default function PrivacyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);

  return (
    <View style={[s.container, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
      <View style={[s.header, { borderBottomColor: theme.divider }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[s.headerTitle, { color: theme.text }]}>{t("about.privacy")}</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={{ flex: 1 }}>
        <WebView
          source={{ uri: `${API_BASE}/privacy` }}
          style={{ flex: 1, backgroundColor: "transparent" }}
          javaScriptEnabled
          domStorageEnabled
          startInLoadingState={false}
          onLoadEnd={() => setLoading(false)}
          scrollEnabled
        />
        {loading && (
          <View style={s.loadingOverlay}>
            <ActivityIndicator size="large" color={theme.accent} />
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center", alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
});
