/**
 * Collection — Premium Document Gallery
 * Real certificate/starmap preview images from API.
 * Download as PDF or save as image.
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState, useCallback } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Sharing from "expo-sharing";
import * as Haptics from "expo-haptics";
import StarFieldBg from "@/components/StarFieldBg";
import { GlassCard, LuxuryLoader, SectionLabel } from "@/components/UI";
import { DS, GRAD, SP, TYPE } from "@/design";
import { useStar } from "@/starContext";
import { API_BASE } from "@/config";

const { width: W } = Dimensions.get("window");
const CARD_W = W - 60;

type DocType = "certificate" | "starmap" | "keepsakecard";

const DOCS: { key: DocType; title: string; desc: string }[] = [
  { key: "certificate", title: "Certificat Officiel", desc: "Votre certificat de nomination" },
  { key: "starmap", title: "Carte du Ciel", desc: "Position exacte de votre étoile" },
  { key: "keepsakecard", title: "Carte Souvenir", desc: "Carte premium à conserver" },
];

export default function CollectionScreen() {
  const { data } = useStar();
  const [activeIndex, setActiveIndex] = useState(0);
  const [downloading, setDownloading] = useState<string | null>(null);

  const downloadDocument = useCallback(async (docType: DocType, format: "pdf" | "png") => {
    if (!data) return;
    setDownloading(`${docType}-${format}`);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    try {
      const { Paths, Directory, File: ExpoFile } = await import("expo-file-system");
      const url = `${API_BASE}/api/documents?code=${encodeURIComponent(data.registrationCode)}&type=${docType}&format=${format}`;
      const ext = format === "png" ? "png" : "pdf";
      const dir = new Directory(Paths.cache, "starnomina-docs");
      dir.create({ idempotent: true });

      const downloaded = await ExpoFile.downloadFileAsync(url, dir);

      if (!downloaded.exists) throw new Error("Download failed");

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, {
          mimeType: format === "png" ? "image/png" : "application/pdf",
          dialogTitle: `StarNomina — ${docType}`,
        });
      } else {
        Alert.alert("StarNomina", "Téléchargement réussi");
      }
    } catch (err) {
      console.error("Download error:", err);
      Alert.alert("StarNomina", "Échec du téléchargement");
    } finally {
      setDownloading(null);
    }
  }, [data]);

  if (!data) return <LuxuryLoader text="Chargement..." />;

  return (
    <View style={{ flex: 1 }}>
      <StarFieldBg starCount={50} showGlow={false}>
        <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
          <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
            {/* Header */}
            <Animated.View entering={FadeIn.duration(600)} style={s.header}>
              <Text style={s.title}>Mes Documents</Text>
            </Animated.View>

            {/* Document Cards — horizontal scroll with real previews */}
            <Animated.View entering={FadeInDown.delay(200).duration(600)}>
              <FlatList
                horizontal
                data={DOCS}
                keyExtractor={d => d.key}
                showsHorizontalScrollIndicator={false}
                snapToInterval={CARD_W + 16}
                decelerationRate="fast"
                contentContainerStyle={{ paddingHorizontal: 30 }}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / (CARD_W + 16));
                  setActiveIndex(idx);
                }}
                renderItem={({ item }) => (
                  <View style={[s.docCard, { width: CARD_W, marginRight: 16 }]}>
                    {/* Real preview image from API */}
                    <View style={s.previewArea}>
                      <Image
                        source={{ uri: `${API_BASE}/api/documents?code=${encodeURIComponent(data.registrationCode)}&type=${item.key}&format=png` }}
                        style={s.previewImage}
                        resizeMode="contain"
                      />
                    </View>

                    {/* Star info */}
                    <View style={s.docInfo}>
                      <Text style={s.docStarName}>{data.starName}</Text>
                      <Text style={s.docConstellation}>{data.star.constellation ?? "—"}</Text>
                      <Text style={s.docDate}>Nommée le {new Date(data.dedicationDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</Text>
                      <Text style={s.docCode}>ID: {data.registrationCode}</Text>
                    </View>

                    {/* Download Actions — PDF & Image */}
                    <View style={s.docActions}>
                      <TouchableOpacity
                        style={s.actionBtn}
                        onPress={() => downloadDocument(item.key, "pdf")}
                        disabled={downloading === `${item.key}-pdf`}
                      >
                        {downloading === `${item.key}-pdf` ? (
                          <ActivityIndicator size="small" color={DS.gold} />
                        ) : (
                          <>
                            <MaterialCommunityIcons name="file-pdf-box" size={18} color={DS.gold} />
                            <Text style={s.actionText}>PDF</Text>
                          </>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={s.actionBtn}
                        onPress={() => downloadDocument(item.key, "png")}
                        disabled={downloading === `${item.key}-png`}
                      >
                        {downloading === `${item.key}-png` ? (
                          <ActivityIndicator size="small" color={DS.gold} />
                        ) : (
                          <>
                            <MaterialCommunityIcons name="image-outline" size={18} color={DS.gold} />
                            <Text style={s.actionText}>Image</Text>
                          </>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={s.actionBtn}
                        onPress={() => downloadDocument(item.key, "pdf")}
                        disabled={!!downloading}
                      >
                        <MaterialCommunityIcons name="share-variant" size={18} color={DS.gold} />
                        <Text style={s.actionText}>Partager</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              />
            </Animated.View>

            {/* Pagination dots */}
            <View style={s.dots}>
              {DOCS.map((_, i) => (
                <View key={i} style={[s.dot, i === activeIndex && s.dotActive]} />
              ))}
            </View>

            {/* Star details section */}
            <Animated.View entering={FadeInDown.delay(500).duration(600)} style={{ marginTop: 24 }}>
              <SectionLabel text="INFORMATIONS" />
              <GlassCard>
                <InfoRow icon="star-four-points" label="Étoile" value={data.starName} />
                <InfoRow icon="zodiac-aquarius" label="Constellation" value={data.star.constellation ?? "—"} />
                <InfoRow icon="calendar" label="Date de nomination" value={new Date(data.dedicationDate).toLocaleDateString("fr-FR")} />
                <InfoRow icon="barcode" label="Code" value={data.registrationCode} mono />
              </GlassCard>
            </Animated.View>

            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </StarFieldBg>
    </View>
  );
}

function InfoRow({ icon, label, value, mono }: { icon: string; label: string; value: string; mono?: boolean }) {
  return (
    <View style={s.infoRow}>
      <MaterialCommunityIcons name={icon as any} size={16} color={DS.gold} />
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={[s.infoValue, mono && { fontFamily: "SpaceMono_400Regular" }]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { paddingTop: 16, paddingBottom: 100 },
  header: { marginBottom: 20, paddingHorizontal: 24 },
  title: { fontSize: 26, fontWeight: "300", color: DS.textPrimary, letterSpacing: 1.5 },
  docCard: {
    borderRadius: 20, overflow: "hidden",
    borderWidth: 1, borderColor: DS.goldBorder,
    backgroundColor: DS.bgElevated,
  },
  previewArea: {
    height: 300, justifyContent: "center", alignItems: "center",
    backgroundColor: "rgba(2,1,8,0.8)",
  },
  previewImage: {
    width: "92%", height: "90%", borderRadius: 8,
  },
  docInfo: { padding: 20, gap: 4 },
  docStarName: { fontSize: 20, fontWeight: "300", color: DS.textPrimary, letterSpacing: 1 },
  docConstellation: { fontSize: 13, color: DS.gold, fontWeight: "500" },
  docDate: { fontSize: 12, color: DS.textSecondary },
  docCode: { fontSize: 11, color: DS.textMuted, fontFamily: "monospace", marginTop: 4, letterSpacing: 1 },
  docActions: { flexDirection: "row", gap: 10, paddingHorizontal: 20, paddingBottom: 20 },
  actionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 12, borderRadius: 12,
    backgroundColor: DS.goldSurface,
    borderWidth: 1, borderColor: DS.goldBorder,
  },
  actionText: { fontSize: 11, color: DS.gold, fontWeight: "600", letterSpacing: 0.5 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 16 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: DS.textMuted },
  dotActive: { backgroundColor: DS.gold, width: 20, borderRadius: 10 },
  infoRow: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: DS.divider,
  },
  infoLabel: { fontSize: 12, color: DS.textSecondary, flex: 1 },
  infoValue: { fontSize: 13, color: DS.textPrimary, fontWeight: "500" },
});
