// app/(tabs)/sky.tsx — Interactive Sky Map (embedded WebView)
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { API_BASE } from "@/config";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";
import { useStar } from "@/starContext";

export default function SkyScreen() {
  const { t } = useI18n();
  const { theme } = useTheme();
  const { data } = useStar();
  const webRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const skyUrl = data
    ? `${API_BASE}/embed/sky?ra=${data.star.ra}&dec=${data.star.dec}&name=${encodeURIComponent(data.starName)}`
    : `${API_BASE}/embed/sky`;

  const navigateToStar = () => {
    if (data && webRef.current) {
      webRef.current.postMessage(
        JSON.stringify({ type: "navigateToStar", ra: data.star.ra, dec: data.star.dec, fov: 15 })
      );
    }
  };

  if (error) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
        <View style={[s.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.divider }]}>
          <MaterialIcons name="auto-awesome" size={22} color={theme.accent} />
          <Text style={[s.headerTitle, { color: theme.text }]}>{t("sky.mapTitle").replace(/^[^\w]*/, "")}</Text>
        </View>
        <View style={s.errorContainer}>
          <MaterialIcons name="cloud-off" size={48} color={theme.textMuted} />
          <Text style={[s.errorText, { color: theme.text }]}>{t("sky.error")}</Text>
          <Text style={[s.errorSub, { color: theme.textSecondary }]}>{t("sky.errorSub")}</Text>
          <TouchableOpacity onPress={() => setError(false)} activeOpacity={0.85}>
            <LinearGradient colors={theme.gradient1} style={s.retryBtn}>
              <MaterialIcons name="refresh" size={18} color="#fff" />
              <Text style={s.retryText}>Réessayer</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: "#060612" }]} edges={["top"]}>
      {/* Header overlay */}
      <View style={[s.headerOverlay]}>
        <MaterialIcons name="auto-awesome" size={20} color="#FFD700" />
        <Text style={s.headerOverlayTitle}>{t("sky.mapTitle").replace(/^[^\w]*/, "")}</Text>
        <View style={{ flex: 1 }} />
        {data && (
          <TouchableOpacity onPress={navigateToStar} style={s.findBtn} activeOpacity={0.7}>
            <MaterialIcons name="my-location" size={16} color="#FFD700" />
            <Text style={s.findBtnText}>{t("sky.findStar")}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* WebView Sky Engine */}
      <View style={s.webviewContainer}>
        <WebView
          ref={webRef}
          source={{ uri: skyUrl }}
          style={s.webview}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          startInLoadingState={false}
          onLoadEnd={() => setLoading(false)}
          onError={() => setError(true)}
          onHttpError={() => setError(true)}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          setBuiltInZoomControls={false}
          setDisplayZoomControls={false}
          androidLayerType="hardware"
        />
        {loading && (
          <View style={s.loadingOverlay}>
            <ActivityIndicator size="large" color="#FFD700" />
            <Text style={s.loadingText}>{t("sky.loading")}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: "700" },

  headerOverlay: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: "rgba(6,6,18,0.85)",
    zIndex: 10,
  },
  headerOverlayTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },
  findBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(255,215,0,0.15)", borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: "rgba(255,215,0,0.3)",
  },
  findBtnText: { color: "#FFD700", fontSize: 12, fontWeight: "700" },

  webviewContainer: { flex: 1, backgroundColor: "#060612" },
  webview: { flex: 1, backgroundColor: "transparent" },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center", alignItems: "center",
    backgroundColor: "#060612",
  },
  loadingText: { color: "rgba(255,255,255,0.7)", fontSize: 13, marginTop: 12, letterSpacing: 1 },

  errorContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, padding: 32 },
  errorText: { fontSize: 18, fontWeight: "700" },
  errorSub: { fontSize: 14, textAlign: "center" },
  retryBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14, marginTop: 8 },
  retryText: { color: "#fff", fontSize: 14, fontWeight: "700" },
});
