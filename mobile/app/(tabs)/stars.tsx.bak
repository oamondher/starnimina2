// app/(tabs)/stars.tsx — Downloads tab (themed, robust PDF downloads)
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Sharing from "expo-sharing";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";
import { useStar } from "@/starContext";
import { API_BASE } from "@/config";

export default function DownloadsTab() {
  const { t } = useI18n();
  const { theme } = useTheme();
  const { data } = useStar();
  const [downloading, setDownloading] = useState<string | null>(null);

  const docs = [
    { id: "certificate", icon: "description" as const, label: t("dl.certificate"), desc: t("dl.realCert").replace("📄 ", ""), gradient: theme.gradient1 },
    { id: "starmap", icon: "map" as const, label: t("dl.starMap"), desc: t("dl.realMap").replace("🗺️ ", ""), gradient: theme.gradient3 },
    { id: "keepsakecard", icon: "card-giftcard" as const, label: t("dl.keepsakeCard"), desc: t("dl.keepsakeCard").replace(/^[^\w]*/, ""), gradient: theme.gradient2 },
  ];

  const downloadDoc = async (docType: string) => {
    if (!data) return;
    setDownloading(docType);
    try {
      const { Paths, Directory, File: ExpoFile } = await import("expo-file-system");
      const url = `${API_BASE}/api/documents?code=${encodeURIComponent(data.registrationCode)}&type=${docType}`;
      const filename = `Star4you_${docType}_${data.registrationCode}.pdf`;
      const dir = new Directory(Paths.cache, "star4you-downloads");
      dir.create({ idempotent: true });

      const downloaded = await ExpoFile.downloadFileAsync(url, dir);

      if (!downloaded.exists) {
        throw new Error("Download failed");
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, {
          mimeType: "application/pdf",
          dialogTitle: filename,
        });
      } else {
        Alert.alert("✓", t("dl.saved"));
      }
    } catch (e: any) {
      Alert.alert(t("app.error"), t("dl.failed"));
    } finally {
      setDownloading(null);
    }
  };

  if (!data) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]}>
        <View style={s.center}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.divider }]}>
        <MaterialIcons name="auto-awesome" size={22} color={theme.accent} />
        <Text style={[s.headerTitle, { color: theme.text }]}>{t("dl.title")}</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <Text style={[s.subtitle, { color: theme.textSecondary }]}>
          {t("dl.subtitle", { name: data.starName })}
        </Text>

        {docs.map((doc) => (
          <TouchableOpacity
            key={doc.id}
            style={[s.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            onPress={() => downloadDoc(doc.id)}
            disabled={downloading === doc.id}
            activeOpacity={0.85}
          >
            <LinearGradient colors={doc.gradient} style={s.cardIcon}>
              <MaterialIcons name={doc.icon} size={26} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={[s.cardLabel, { color: theme.text }]}>{doc.label}</Text>
              <Text style={[s.cardDesc, { color: theme.textSecondary }]}>{doc.desc}</Text>
              <Text style={[s.cardMeta, { color: theme.textMuted }]}>PDF · {data.registrationCode}</Text>
            </View>
            {downloading === doc.id ? (
              <ActivityIndicator size="small" color={theme.accent} />
            ) : (
              <LinearGradient colors={doc.gradient} style={s.dlBtn}>
                <MaterialIcons name="download" size={20} color="#fff" />
              </LinearGradient>
            )}
          </TouchableOpacity>
        ))}

        {/* Info card */}
        <View style={[s.infoCard, { backgroundColor: theme.infoSoft, borderColor: theme.info + "30" }]}>
          <MaterialIcons name="info-outline" size={18} color={theme.info} />
          <Text style={[s.infoText, { color: theme.info }]}>
            {t("dl.pdfSection")}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 24, paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 24 },
  card: {
    flexDirection: "row", alignItems: "center", gap: 16,
    borderRadius: 18, padding: 18, marginBottom: 16,
    borderWidth: 1,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  cardIcon: { width: 56, height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  cardLabel: { fontSize: 16, fontWeight: "700" },
  cardDesc: { fontSize: 12, marginTop: 2 },
  cardMeta: { fontSize: 11, marginTop: 4 },
  dlBtn: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  infoCard: {
    flexDirection: "row", gap: 10, alignItems: "center",
    borderRadius: 14, padding: 14, marginTop: 8,
    borderWidth: 1,
  },
  infoText: { fontSize: 13, fontWeight: "600", flex: 1 },
});
