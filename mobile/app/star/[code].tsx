// app/star/[code].tsx — Star Profile screen (lookup result)
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Sharing from "expo-sharing";
import { API_BASE } from "@/config";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";

function raToHMS(ra: number) { const h = Math.floor(ra), m = Math.floor((ra - h) * 60), ss = Math.round(((ra - h) * 60 - m) * 60); return `${h}h ${m}m ${ss}s`; }
function decToDMS(dec: number) { const sign = dec >= 0 ? "+" : "-", abs = Math.abs(dec), d = Math.floor(abs), m = Math.floor((abs - d) * 60), ss = Math.round(((abs - d) * 60 - m) * 60); return `${sign}${d}° ${m}' ${ss}"`; }

interface StarData {
  starName: string;
  dedicatedTo?: string;
  occasion: string;
  registrationCode: string;
  registeredAt: string;
  packageType: string;
  message?: string;
  star: {
    ra: number;
    dec: number;
    mag: number;
    constellation?: string;
    dist?: number;
    spect?: string;
    isBinary?: boolean;
  };
}

export default function StarProfileScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const { theme } = useTheme();
  const [data, setData] = useState<StarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(code)}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, [code]);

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
      if (!downloaded.exists) throw new Error("Download failed");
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

  if (loading) {
    return (
      <View style={[s.center, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={[s.center, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
        <MaterialIcons name="error-outline" size={48} color={theme.textMuted} />
        <Text style={[s.errorText, { color: theme.text }]}>Star not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: theme.accent, marginTop: 12, fontWeight: "600" }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const dateStr = new Date(data.registeredAt).toLocaleDateString(
    lang === "ar" ? "ar-TN" : lang === "en" ? "en-US" : "fr-FR",
    { year: "numeric", month: "long", day: "numeric" }
  );
  const distLy = data.star.dist ? (data.star.dist * 3.26).toFixed(0) : null;

  const docs = [
    { id: "certificate", icon: "description" as const, label: t("dl.certificate"), gradient: theme.gradient1 },
    { id: "starmap", icon: "map" as const, label: t("dl.starMap"), gradient: theme.gradient3 },
    { id: "keepsakecard", icon: "card-giftcard" as const, label: t("dl.keepsakeCard"), gradient: theme.gradient2 },
  ];

  return (
    <View style={[s.container, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: theme.divider }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[s.headerTitle, { color: theme.text }]} numberOfLines={1}>{data.starName}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.heroWrap}>
          <LinearGradient colors={["#0F172A", "#1E1B4B", "#312E81"]} style={s.heroBg}>
            <MaterialIcons name="auto-awesome" size={48} color="#FFD700" />
            <Text style={s.heroName}>{data.starName}</Text>
            {data.dedicatedTo && <Text style={s.heroDedicated}>{t("dash.dedicatedTo", { name: data.dedicatedTo })}</Text>}
          </LinearGradient>
        </View>

        {/* Details */}
        <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <DetailRow icon="star" label={t("dash.constellation")} value={data.star.constellation || "—"} theme={theme} gradient={theme.gradient1} />
          <DetailRow icon="brightness-7" label={t("dash.magnitude")} value={data.star.mag.toFixed(2)} theme={theme} gradient={theme.gradient2} />
          <DetailRow icon="explore" label={t("dash.ra")} value={raToHMS(data.star.ra)} theme={theme} gradient={theme.gradient3} />
          <DetailRow icon="my-location" label={t("dash.dec")} value={decToDMS(data.star.dec)} theme={theme} gradient={theme.gradient4} />
          {distLy && <DetailRow icon="flight" label={t("dash.distance")} value={t("dash.lightYears", { n: distLy })} theme={theme} gradient={theme.gradient1} />}
          <DetailRow icon="calendar-today" label={t("dash.regDate")} value={dateStr} theme={theme} gradient={theme.gradient2} />
          <DetailRow icon="celebration" label={t("dash.occasion")} value={data.occasion} theme={theme} gradient={theme.gradient3} />
        </View>

        {/* Downloads */}
        <Text style={[s.sectionTitle, { color: theme.text }]}>{t("dl.title")}</Text>
        {docs.map((doc) => (
          <TouchableOpacity
            key={doc.id}
            style={[s.dlCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            onPress={() => downloadDoc(doc.id)}
            disabled={downloading === doc.id}
            activeOpacity={0.85}
          >
            <LinearGradient colors={doc.gradient} style={s.dlIcon}>
              <MaterialIcons name={doc.icon} size={22} color="#fff" />
            </LinearGradient>
            <Text style={[s.dlLabel, { color: theme.text }]}>{doc.label}</Text>
            <View style={{ flex: 1 }} />
            {downloading === doc.id ? (
              <ActivityIndicator size="small" color={theme.accent} />
            ) : (
              <LinearGradient colors={doc.gradient} style={s.dlBtn}>
                <MaterialIcons name="download" size={18} color="#fff" />
              </LinearGradient>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function DetailRow({ icon, label, value, theme, gradient }: any) {
  return (
    <View style={s.detailRow}>
      <LinearGradient colors={gradient} style={s.detailIcon}>
        <MaterialIcons name={icon} size={14} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <Text style={[s.detailLabel, { color: theme.textMuted }]}>{label}</Text>
        <Text style={[s.detailValue, { color: theme.text }]}>{value}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: "700", flex: 1, textAlign: "center" },
  errorText: { fontSize: 16, fontWeight: "600" },

  heroWrap: { marginBottom: 20 },
  heroBg: { borderRadius: 20, padding: 32, alignItems: "center", gap: 10 },
  heroName: { color: "#FFD700", fontSize: 24, fontWeight: "800", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 10 },
  heroDedicated: { color: "rgba(255,255,255,0.7)", fontSize: 13 },

  card: { borderRadius: 18, borderWidth: 1, overflow: "hidden", marginBottom: 24 },
  detailRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  detailIcon: { width: 30, height: 30, borderRadius: 8, justifyContent: "center", alignItems: "center" },
  detailLabel: { fontSize: 10, fontWeight: "600", letterSpacing: 0.3 },
  detailValue: { fontSize: 14, fontWeight: "700", marginTop: 1 },

  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  dlCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1,
  },
  dlIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  dlLabel: { fontSize: 14, fontWeight: "700" },
  dlBtn: { width: 36, height: 36, borderRadius: 10, justifyContent: "center", alignItems: "center" },
});
