// app/downloads.tsx — Downloads screen (standalone, themed)
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Sharing from "expo-sharing";
import { API_BASE } from "@/config";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";
import { useStar } from "@/starContext";

export default function DownloadsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { theme } = useTheme();
  const { data } = useStar();
  const params = useLocalSearchParams<{ registrationCode: string; starName: string }>();
  const code = data?.registrationCode || params.registrationCode || "";
  const name = data?.starName || params.starName || "";
  const [downloading, setDownloading] = useState<string | null>(null);

  const docs = [
    { id: "certificate", icon: "description" as const, label: t("dl.certificate"), gradient: theme.gradient1 },
    { id: "starmap", icon: "map" as const, label: t("dl.starMap"), gradient: theme.gradient3 },
    { id: "keepsakecard", icon: "card-giftcard" as const, label: t("dl.keepsakeCard"), gradient: theme.gradient2 },
  ];

  const downloadDoc = async (docType: string) => {
    if (!code) return;
    setDownloading(docType);
    try {
      const { Paths, Directory, File: ExpoFile } = await import("expo-file-system");
      const url = `${API_BASE}/api/documents?code=${encodeURIComponent(code)}&type=${docType}`;
      const filename = `Star4you_${docType}_${code}.pdf`;
      const dir = new Directory(Paths.cache, "star4you-downloads");
      dir.create({ idempotent: true });

      const downloaded = await ExpoFile.downloadFileAsync(url, dir);

      if (!downloaded.exists) {
        throw new Error("Download failed");
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, { mimeType: "application/pdf", dialogTitle: filename });
      } else {
        Alert.alert("✓", t("dl.saved"));
      }
    } catch {
      Alert.alert(t("app.error"), t("dl.failed"));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <View style={[s.container, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
      <View style={[s.header, { borderBottomColor: theme.divider }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[s.headerTitle, { color: theme.text }]}>{t("dl.title")}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={[s.subtitle, { color: theme.textSecondary }]}>
          {t("dl.subtitle", { name: name || "votre étoile" })}
        </Text>

        {docs.map((doc) => (
          <Pressable
            key={doc.id}
            style={[s.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            onPress={() => downloadDoc(doc.id)}
            disabled={downloading === doc.id}
          >
            <LinearGradient colors={doc.gradient} style={s.cardIcon}>
              <MaterialIcons name={doc.icon} size={28} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={[s.cardLabel, { color: theme.text }]}>{doc.label}</Text>
              <Text style={[s.cardSub, { color: theme.textSecondary }]}>PDF · {t("dl.save")}</Text>
            </View>
            {downloading === doc.id ? (
              <ActivityIndicator size="small" color={theme.accent} />
            ) : (
              <MaterialIcons name="download" size={24} color={theme.accent} />
            )}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  content: { padding: 24, paddingBottom: 40 },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 24 },
  card: {
    borderRadius: 18, padding: 18,
    flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 16,
    borderWidth: 1,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  cardIcon: { width: 56, height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  cardLabel: { fontSize: 15, fontWeight: "700" },
  cardSub: { fontSize: 12, marginTop: 4 },
});
