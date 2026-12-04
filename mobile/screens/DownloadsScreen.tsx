import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  ActivityIndicator,
  Platform,
  Linking,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import ViewShot from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import * as MediaLibrary from "expo-media-library";
import * as FileSystem from "expo-file-system";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { COLORS, GLASS_CARD, GLASS_CARD_GOLD, FONTS } from "../theme";
import { useI18n } from "../i18n";
import { API_BASE } from "../config";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "Downloads">;
  route: RouteProp<RootStackParamList, "Downloads">;
};

const { width: W } = Dimensions.get("window");
const CARD_W = W - 48;

function raToHMS(ra: number): string {
  const h = Math.floor(ra);
  const m = Math.floor((ra - h) * 60);
  const s = Math.round(((ra - h) * 60 - m) * 60);
  return `${h}h ${m}m ${s}s`;
}
function decToDMS(dec: number): string {
  const sign = dec >= 0 ? "+" : "-";
  const abs = Math.abs(dec);
  const d = Math.floor(abs);
  const m = Math.floor((abs - d) * 60);
  const s = Math.round(((abs - d) * 60 - m) * 60);
  return `${sign}${d}° ${m}' ${s}"`;
}

function spectToColor(spect: string | null): string {
  if (!spect) return "#ffffff";
  const s = spect.charAt(0).toUpperCase();
  switch (s) {
    case "O": return "#9bb0ff";
    case "B": return "#aabfff";
    case "A": return "#cad7ff";
    case "F": return "#f8f7ff";
    case "G": return "#fff4ea";
    case "K": return "#ffd2a1";
    case "M": return "#ffcc6f";
    default: return "#ffffff";
  }
}

/* ── Generate mini star field dots for backgrounds ── */
function generateMiniStars(count: number, w: number, h: number) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    const seed1 = Math.sin(i * 7.31 + 42) * 10000;
    const seed2 = Math.sin(i * 11.17 + 13) * 10000;
    const seed3 = Math.sin(i * 3.91 + 77) * 10000;
    stars.push({
      x: (seed1 - Math.floor(seed1)) * w,
      y: (seed2 - Math.floor(seed2)) * h,
      size: (seed3 - Math.floor(seed3)) * 2 + 0.3,
      opacity: (seed3 - Math.floor(seed3)) * 0.5 + 0.15,
    });
  }
  return stars;
}

export default function DownloadsScreen({ navigation, route }: Props) {
  const { starName, registrationCode, registeredAt, ra, dec, mag, constellation, spect, dedicatedTo } = route.params;
  const { t } = useI18n();

  const certRef = useRef<ViewShot>(null);
  const cardRef = useRef<ViewShot>(null);
  const mapRef = useRef<ViewShot>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null);

  /** Download a PDF from the API, save to device, then share */
  const downloadAndSavePdf = async (type: string, label: string) => {
    setDownloadingPdf(type);
    try {
      const url = `${API_BASE}/api/documents?code=${encodeURIComponent(registrationCode)}&type=${type}`;
      const ext = "pdf";
      const filename = `${starName.replace(/\s+/g, "_")}_${type}.${ext}`;
      const fileUri = FileSystem.documentDirectory + filename;

      // Download with retry
      let result: FileSystem.FileSystemDownloadResult | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          result = await FileSystem.downloadAsync(url, fileUri);
          if (result.status === 200) break;
          result = null;
        } catch {
          if (attempt === 2) throw new Error("Download failed after 3 attempts");
        }
      }

      if (!result || result.status !== 200) {
        throw new Error(`Server returned ${result?.status ?? "no response"}`);
      }

      // Share the file (this lets user save to Files, send via WhatsApp, etc.)
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(result.uri, {
          mimeType: "application/pdf",
          dialogTitle: `${label} — ${starName}`,
          UTI: "com.adobe.pdf",
        });
      } else {
        // Fallback: open in browser
        await Linking.openURL(url);
      }

      Alert.alert("✓ " + t("dl.saved"), `${label} ${t("dl.saved")}`);
    } catch (err) {
      console.log("PDF download error:", err);
      // Fallback to opening in browser if download fails
      try {
        const url = `${API_BASE}/api/documents?code=${encodeURIComponent(registrationCode)}&type=${type}`;
        await Linking.openURL(url);
      } catch {
        Alert.alert(t("app.error"), "Could not download PDF. Check your connection.");
      }
    } finally {
      setDownloadingPdf(null);
    }
  };

  const formattedDate = new Date(registeredAt).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });
  const starColor = spectToColor(spect);
  const distLy = mag > 0 ? null : null; // simplified

  const miniStars = generateMiniStars(60, CARD_W, 540);
  const mapStars = generateMiniStars(120, CARD_W, CARD_W);

  const captureAndSave = async (ref: React.RefObject<ViewShot | null>, filename: string) => {
    try {
      setSaving(filename);
      const uri = await (ref.current as any)?.capture?.();
      if (!uri) throw new Error("Capture failed");

      // Request permission
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        // Fallback: share
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: `Save ${filename}` });
        } else {
          Alert.alert("Permission required", "Enable photo library access to save images.");
        }
        return;
      }

      // Save to gallery
      const asset = await MediaLibrary.createAssetAsync(uri);
      let album = await MediaLibrary.getAlbumAsync("Star4you");
      if (!album) {
        await MediaLibrary.createAlbumAsync("Star4you", asset, false);
      } else {
        await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
      }

      Alert.alert(t("dl.saved"), `${filename} ${t("dl.saved")}`);
    } catch (err) {
      console.log("Save error:", err);
      Alert.alert(t("app.error"), "Could not save image. Try sharing instead.");
    } finally {
      setSaving(null);
    }
  };

  const shareImage = async (ref: React.RefObject<ViewShot | null>, filename: string) => {
    try {
      setSaving(filename);
      const uri = await (ref.current as any)?.capture?.();
      if (!uri) throw new Error("Capture failed");
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: `Share ${filename}` });
      } else {
        Alert.alert("Sharing not available", "Sharing is not supported on this device.");
      }
    } catch (err) {
      Alert.alert("Error", "Could not share image.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={[COLORS.spaceDark, COLORS.spaceMid, COLORS.spaceDeep]} style={[StyleSheet.absoluteFill, { zIndex: -1 }]} />

      <Text style={styles.pageTitle}><Ionicons name="download-outline" size={24} color={COLORS.gold} /> {t("dl.title")}</Text>
      <Text style={styles.pageSubtitle}>{t("dash.downloadsDesc")}</Text>

      {/* ═══ REAL PDF DOWNLOADS ═══ */}
      <View style={{ width: CARD_W, marginBottom: 24 }}>
        <Text style={styles.sectionLabel}><Ionicons name="document-text-outline" size={14} color={COLORS.gold} /> {t("dl.realCert")}</Text>
        <TouchableOpacity
          style={[styles.saveBtn, { borderRadius: 14, marginBottom: 12 }]}
          onPress={() => downloadAndSavePdf("certificate", t("dl.realCert"))}
          disabled={!!downloadingPdf}
        >
          <LinearGradient colors={[COLORS.gold, COLORS.goldLight]} style={[styles.saveBtnGrad, { borderRadius: 14 }]}>
            {downloadingPdf === "certificate" ? <ActivityIndicator color="#000" size="small" /> : (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="cloud-download-outline" size={18} color="#000" />
                <Text style={styles.saveBtnText}>{t("dl.downloadPdf")}</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.sectionLabel}><MaterialCommunityIcons name="map-legend" size={14} color={COLORS.gold} /> {t("dl.realMap")}</Text>
        <TouchableOpacity
          style={[styles.saveBtn, { borderRadius: 14, marginBottom: 12 }]}
          onPress={() => downloadAndSavePdf("starmap", t("dl.realMap"))}
          disabled={!!downloadingPdf}
        >
          <LinearGradient colors={[COLORS.gold, COLORS.goldLight]} style={[styles.saveBtnGrad, { borderRadius: 14 }]}>
            {downloadingPdf === "starmap" ? <ActivityIndicator color="#000" size="small" /> : (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="cloud-download-outline" size={18} color="#000" />
                <Text style={styles.saveBtnText}>{t("dl.downloadPdf")}</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.sectionLabel}><Ionicons name="card-outline" size={14} color={COLORS.gold} /> {t("dl.keepsakeCard")}</Text>
        <TouchableOpacity
          style={[styles.saveBtn, { borderRadius: 14, marginBottom: 12 }]}
          onPress={() => downloadAndSavePdf("keepsakecard", t("dl.keepsakeCard"))}
          disabled={!!downloadingPdf}
        >
          <LinearGradient colors={[COLORS.gold, COLORS.goldLight]} style={[styles.saveBtnGrad, { borderRadius: 14 }]}>
            {downloadingPdf === "keepsakecard" ? <ActivityIndicator color="#000" size="small" /> : (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="cloud-download-outline" size={18} color="#000" />
                <Text style={styles.saveBtnText}>{t("dl.downloadPdf")}</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* ═══════════════════ CERTIFICATE ═══════════════════ */}
      <Text style={styles.sectionLabel}><Ionicons name="ribbon-outline" size={14} color={COLORS.gold} /> {t("dl.certificate").toUpperCase()}</Text>
      <ViewShot ref={certRef} options={{ format: "png", quality: 1 }}>
        <LinearGradient colors={["#0a0a1a", "#080818", "#060614"]} style={styles.certCard}>
          {/* Mini stars background */}
          {miniStars.map((s, i) => (
            <View key={i} style={{ position: "absolute", left: s.x, top: s.y, width: s.size, height: s.size, borderRadius: s.size, backgroundColor: "#fff", opacity: s.opacity }} />
          ))}

          {/* Gold border */}
          <View style={styles.certBorder}>
            <Text style={styles.certOrg}>★ INTERNATIONAL STAR REGISTRY ★</Text>
            <View style={styles.certDivider} />

            <Text style={styles.certLabel}>CERTIFICATE OF STAR REGISTRATION</Text>

            <View style={styles.certStarVisual}>
              <View style={[styles.certGlow, { backgroundColor: starColor }]} />
              <View style={[styles.certStarDot, { backgroundColor: starColor }]} />
            </View>

            <Text style={styles.certStarName}>{starName}</Text>
            {dedicatedTo && <Text style={styles.certDedication}>Dedicated to {dedicatedTo}</Text>}

            <View style={styles.certDivider} />

            <View style={styles.certInfoGrid}>
              <View style={styles.certInfoRow}>
                <Text style={styles.certInfoLabel}>Registration Code</Text>
                <Text style={styles.certInfoValue}>{registrationCode}</Text>
              </View>
              <View style={styles.certInfoRow}>
                <Text style={styles.certInfoLabel}>Coordinates</Text>
                <Text style={styles.certInfoValue}>{raToHMS(ra)} / {decToDMS(dec)}</Text>
              </View>
              <View style={styles.certInfoRow}>
                <Text style={styles.certInfoLabel}>Constellation</Text>
                <Text style={styles.certInfoValue}>{constellation ?? "—"}</Text>
              </View>
              <View style={styles.certInfoRow}>
                <Text style={styles.certInfoLabel}>Magnitude</Text>
                <Text style={styles.certInfoValue}>{mag.toFixed(2)}</Text>
              </View>
              <View style={styles.certInfoRow}>
                <Text style={styles.certInfoLabel}>Registration Date</Text>
                <Text style={styles.certInfoValue}>{formattedDate}</Text>
              </View>
            </View>

            <View style={styles.certDivider} />
            <Text style={styles.certFooter}>starnomina.com · © 2026 Star4you</Text>
          </View>
        </LinearGradient>
      </ViewShot>
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.saveBtn} onPress={() => captureAndSave(certRef, t("dl.certificate"))} disabled={!!saving}>
          <LinearGradient colors={[COLORS.gold, COLORS.goldLight]} style={styles.saveBtnGrad}>
            {saving === t("dl.certificate") ? <ActivityIndicator color="#000" size="small" /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="save-outline" size={16} color="#000" /><Text style={styles.saveBtnText}>{t("dl.save")}</Text></View>}
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareBtn} onPress={() => shareImage(certRef, t("dl.certificate"))} disabled={!!saving}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={16} color={COLORS.textPrimary} /><Text style={styles.shareBtnText}>{t("dl.share")}</Text></View>
        </TouchableOpacity>
      </View>

      {/* ═══════════════════ STAR MAP ═══════════════════ */}
      <Text style={[styles.sectionLabel, { marginTop: 32 }]}><MaterialCommunityIcons name="map-outline" size={14} color={COLORS.gold} /> {t("dl.starMap").toUpperCase()}</Text>
      <ViewShot ref={mapRef} options={{ format: "png", quality: 1 }}>
        <LinearGradient colors={["#05070e", "#080c18", "#06091a"]} style={styles.mapCard}>
          {/* Star field */}
          {mapStars.map((s, i) => (
            <View key={i} style={{ position: "absolute", left: s.x, top: s.y, width: s.size, height: s.size, borderRadius: s.size, backgroundColor: "#fff", opacity: s.opacity }} />
          ))}

          {/* Grid lines */}
          {[0.25, 0.5, 0.75].map((frac) => (
            <React.Fragment key={frac}>
              <View style={{ position: "absolute", left: CARD_W * frac, top: 0, width: 1, height: CARD_W, backgroundColor: "rgba(255,255,255,0.04)" }} />
              <View style={{ position: "absolute", left: 0, top: CARD_W * frac, width: CARD_W, height: 1, backgroundColor: "rgba(255,255,255,0.04)" }} />
            </React.Fragment>
          ))}

          {/* Concentric circles */}
          {[60, 120, 180].map((r) => (
            <View key={r} style={{ position: "absolute", left: CARD_W / 2 - r, top: CARD_W / 2 - r, width: r * 2, height: r * 2, borderRadius: r, borderWidth: 1, borderColor: "rgba(255,255,255,0.04)" }} />
          ))}

          {/* Your star */}
          <View style={[styles.mapYourStar, { left: CARD_W / 2 - 8, top: CARD_W / 2 - 8 }]}>
            <View style={[styles.mapStarGlow, { backgroundColor: starColor }]} />
            <View style={[styles.mapStarDot, { backgroundColor: starColor }]} />
          </View>

          {/* Crosshair */}
          <View style={{ position: "absolute", left: CARD_W / 2 - 12, top: CARD_W / 2, width: 24, height: 1, backgroundColor: COLORS.gold, opacity: 0.5 }} />
          <View style={{ position: "absolute", left: CARD_W / 2, top: CARD_W / 2 - 12, width: 1, height: 24, backgroundColor: COLORS.gold, opacity: 0.5 }} />

          {/* Label */}
          <View style={styles.mapLabel}>
            <Text style={styles.mapStarName}>{starName}</Text>
            <Text style={styles.mapCoords}>{raToHMS(ra)} / {decToDMS(dec)}</Text>
          </View>

          {/* Compass */}
          <Text style={styles.mapN}>N</Text>
          <Text style={styles.mapS}>S</Text>
          <Text style={styles.mapE}>E</Text>
          <Text style={styles.mapW}>W</Text>

          {/* Constellation label */}
          <View style={styles.mapConstBadge}>
            <Text style={styles.mapConstText}>{constellation ?? "—"}</Text>
          </View>

          {/* Corner marks */}
          <View style={[styles.mapCorner, { top: 8, left: 8, borderTopWidth: 2, borderLeftWidth: 2 }]} />
          <View style={[styles.mapCorner, { top: 8, right: 8, borderTopWidth: 2, borderRightWidth: 2 }]} />
          <View style={[styles.mapCorner, { bottom: 8, left: 8, borderBottomWidth: 2, borderLeftWidth: 2 }]} />
          <View style={[styles.mapCorner, { bottom: 8, right: 8, borderBottomWidth: 2, borderRightWidth: 2 }]} />

          {/* Footer */}
          <View style={styles.mapFooter}>
            <Text style={styles.mapFooterText}>⭐ Star4you · starnomina.com</Text>
          </View>
        </LinearGradient>
      </ViewShot>
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.saveBtn} onPress={() => captureAndSave(mapRef, t("dl.starMap"))} disabled={!!saving}>
          <LinearGradient colors={[COLORS.gold, COLORS.goldLight]} style={styles.saveBtnGrad}>
            {saving === t("dl.starMap") ? <ActivityIndicator color="#000" size="small" /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="save-outline" size={16} color="#000" /><Text style={styles.saveBtnText}>{t("dl.save")}</Text></View>}
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareBtn} onPress={() => shareImage(mapRef, t("dl.starMap"))} disabled={!!saving}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={16} color={COLORS.textPrimary} /><Text style={styles.shareBtnText}>{t("dl.share")}</Text></View>
        </TouchableOpacity>
      </View>

      {/* ═══════════════════ STAR CARD ═══════════════════ */}
      <Text style={[styles.sectionLabel, { marginTop: 32 }]}><Ionicons name="card-outline" size={14} color={COLORS.gold} /> {t("dl.starCard").toUpperCase()}</Text>
      <ViewShot ref={cardRef} options={{ format: "png", quality: 1 }}>
        <LinearGradient colors={["#0d0d2b", "#0a0b20", "#070816"]} style={styles.socialCard}>
          {/* Background stars */}
          {generateMiniStars(40, CARD_W, 300).map((s, i) => (
            <View key={i} style={{ position: "absolute", left: s.x, top: s.y, width: s.size, height: s.size, borderRadius: s.size, backgroundColor: "#fff", opacity: s.opacity }} />
          ))}

          {/* Star glow */}
          <View style={styles.socialStarArea}>
            <View style={[styles.socialGlow, { backgroundColor: starColor }]} />
            <View style={[styles.socialStarDot, { backgroundColor: starColor, shadowColor: starColor }]} />
          </View>

          <Text style={styles.socialStarName}>{starName}</Text>
          {dedicatedTo && <Text style={styles.socialDedication}>For {dedicatedTo}</Text>}

          <View style={styles.socialDivider} />

          <View style={styles.socialInfoRow}>
            <View style={styles.socialInfoItem}>
              <Text style={styles.socialInfoLabel}>CONSTELLATION</Text>
              <Text style={styles.socialInfoValue}>{constellation ?? "—"}</Text>
            </View>
            <View style={styles.socialInfoItem}>
              <Text style={styles.socialInfoLabel}>MAGNITUDE</Text>
              <Text style={styles.socialInfoValue}>{mag.toFixed(2)}</Text>
            </View>
          </View>

          <View style={styles.socialInfoRow}>
            <View style={styles.socialInfoItem}>
              <Text style={styles.socialInfoLabel}>RA</Text>
              <Text style={styles.socialInfoValue}>{raToHMS(ra)}</Text>
            </View>
            <View style={styles.socialInfoItem}>
              <Text style={styles.socialInfoLabel}>DEC</Text>
              <Text style={styles.socialInfoValue}>{decToDMS(dec)}</Text>
            </View>
          </View>

          <View style={styles.socialDivider} />

          <View style={styles.socialFooter}>
            <Text style={styles.socialCode}>{registrationCode}</Text>
            <Text style={styles.socialBrand}>⭐ Star4you</Text>
          </View>
        </LinearGradient>
      </ViewShot>
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.saveBtn} onPress={() => captureAndSave(cardRef, t("dl.starCard"))} disabled={!!saving}>
          <LinearGradient colors={[COLORS.gold, COLORS.goldLight]} style={styles.saveBtnGrad}>
            {saving === t("dl.starCard") ? <ActivityIndicator color="#000" size="small" /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="save-outline" size={16} color="#000" /><Text style={styles.saveBtnText}>{t("dl.save")}</Text></View>}
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareBtn} onPress={() => shareImage(cardRef, t("dl.starCard"))} disabled={!!saving}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={16} color={COLORS.textPrimary} /><Text style={styles.shareBtnText}>{t("dl.share")}</Text></View>
        </TouchableOpacity>
      </View>

      {/* Back */}
      <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
        <Text style={styles.backLinkText}>← {t("app.back")}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.spaceDark },
  content: { padding: 24, paddingBottom: 50, alignItems: "center" },

  pageTitle: { color: COLORS.gold, fontSize: 26, fontWeight: "bold", letterSpacing: 2, marginBottom: 4 },
  pageSubtitle: { color: COLORS.textSecondary, fontSize: 13, marginBottom: 24, textAlign: "center" },

  sectionLabel: { color: COLORS.gold, fontSize: 12, fontWeight: "bold", letterSpacing: 3, alignSelf: "flex-start", marginBottom: 12 },

  /* ── Certificate ── */
  certCard: { width: CARD_W, borderRadius: 16, overflow: "hidden", padding: 3 },
  certBorder: {
    borderWidth: 2, borderColor: COLORS.goldBorder, borderRadius: 14,
    padding: 24, alignItems: "center",
  },
  certOrg: { color: COLORS.goldDim, fontSize: 10, letterSpacing: 4, fontWeight: "bold", marginBottom: 12 },
  certLabel: { color: COLORS.gold, fontSize: 16, fontWeight: "bold", letterSpacing: 3, textAlign: "center", marginBottom: 16 },
  certDivider: { width: "80%", height: 1, backgroundColor: COLORS.goldBorder, marginVertical: 14 },
  certStarVisual: { width: 60, height: 60, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  certGlow: { position: "absolute", width: 50, height: 50, borderRadius: 25, opacity: 0.2 },
  certStarDot: { width: 16, height: 16, borderRadius: 8, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 15, elevation: 6 },
  certStarName: { color: COLORS.gold, fontSize: 28, fontWeight: "bold", letterSpacing: 3, textAlign: "center" },
  certDedication: { color: COLORS.textSecondary, fontSize: 13, fontStyle: "italic", marginTop: 4 },
  certInfoGrid: { width: "100%", gap: 8 },
  certInfoRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  certInfoLabel: { color: COLORS.textMuted, fontSize: 11, letterSpacing: 1 },
  certInfoValue: { color: COLORS.textPrimary, fontSize: 11, fontFamily: FONTS.mono, fontWeight: "bold", letterSpacing: 1 },
  certFooter: { color: COLORS.textMuted, fontSize: 9, letterSpacing: 2, marginTop: 4 },

  /* ── Star Map ── */
  mapCard: { width: CARD_W, height: CARD_W, borderRadius: 16, overflow: "hidden" },
  mapYourStar: { position: "absolute", width: 16, height: 16, alignItems: "center", justifyContent: "center" },
  mapStarGlow: { position: "absolute", width: 16, height: 16, borderRadius: 8, opacity: 0.4 },
  mapStarDot: { width: 6, height: 6, borderRadius: 3, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 8, elevation: 4 },
  mapLabel: { position: "absolute", left: CARD_W / 2 + 14, top: CARD_W / 2 - 20 },
  mapStarName: { color: COLORS.gold, fontSize: 14, fontWeight: "bold", letterSpacing: 1 },
  mapCoords: { color: COLORS.textMuted, fontSize: 9, fontFamily: FONTS.mono, letterSpacing: 1, marginTop: 2 },
  mapN: { position: "absolute", top: 12, left: CARD_W / 2 - 4, color: COLORS.textMuted, fontSize: 10, fontWeight: "bold" },
  mapS: { position: "absolute", bottom: 32, left: CARD_W / 2 - 3, color: COLORS.textMuted, fontSize: 10, fontWeight: "bold" },
  mapE: { position: "absolute", right: 12, top: CARD_W / 2 - 6, color: COLORS.textMuted, fontSize: 10, fontWeight: "bold" },
  mapW: { position: "absolute", left: 12, top: CARD_W / 2 - 6, color: COLORS.textMuted, fontSize: 10, fontWeight: "bold" },
  mapConstBadge: { position: "absolute", top: 14, right: 14, backgroundColor: COLORS.goldSurface, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: COLORS.goldBorder },
  mapConstText: { color: COLORS.gold, fontSize: 9, fontWeight: "bold", letterSpacing: 2 },
  mapCorner: { position: "absolute", width: 16, height: 16, borderColor: COLORS.goldBorder },
  mapFooter: { position: "absolute", bottom: 10, left: 0, right: 0, alignItems: "center" },
  mapFooterText: { color: COLORS.textMuted, fontSize: 9, letterSpacing: 2 },

  /* ── Social Card ── */
  socialCard: { width: CARD_W, borderRadius: 16, overflow: "hidden", padding: 24, alignItems: "center" },
  socialStarArea: { width: 80, height: 80, alignItems: "center", justifyContent: "center", marginBottom: 16, marginTop: 8 },
  socialGlow: { position: "absolute", width: 70, height: 70, borderRadius: 35, opacity: 0.2 },
  socialStarDot: { width: 20, height: 20, borderRadius: 10, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 20, elevation: 8 },
  socialStarName: { color: COLORS.gold, fontSize: 26, fontWeight: "bold", letterSpacing: 3, textAlign: "center" },
  socialDedication: { color: COLORS.textSecondary, fontSize: 13, fontStyle: "italic", marginTop: 4 },
  socialDivider: { width: 60, height: 1, backgroundColor: COLORS.goldBorder, marginVertical: 16 },
  socialInfoRow: { flexDirection: "row", width: "100%", justifyContent: "space-around", marginBottom: 12 },
  socialInfoItem: { alignItems: "center" },
  socialInfoLabel: { color: COLORS.textMuted, fontSize: 8, letterSpacing: 2, fontWeight: "bold", marginBottom: 4 },
  socialInfoValue: { color: COLORS.textPrimary, fontSize: 13, fontWeight: "bold", fontFamily: FONTS.mono },
  socialFooter: { alignItems: "center", gap: 4 },
  socialCode: { color: COLORS.goldDim, fontSize: 11, fontFamily: FONTS.mono, letterSpacing: 2 },
  socialBrand: { color: COLORS.gold, fontSize: 14, fontWeight: "bold", letterSpacing: 2 },

  /* ── Action buttons ── */
  btnRow: { flexDirection: "row", gap: 10, marginTop: 12, marginBottom: 8 },
  saveBtn: { flex: 1, borderRadius: 30, overflow: "hidden", elevation: 4 },
  saveBtnGrad: { paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  saveBtnText: { color: COLORS.spaceDark, fontWeight: "bold", fontSize: 13 },
  shareBtn: {
    flex: 0.6, borderRadius: 30, borderWidth: 1, borderColor: COLORS.surfaceGlassBorder,
    backgroundColor: COLORS.surfaceGlass, alignItems: "center", justifyContent: "center",
    paddingVertical: 14,
  },
  shareBtnText: { color: COLORS.textPrimary, fontWeight: "600", fontSize: 13 },

  backLink: { marginTop: 24 },
  backLinkText: { color: COLORS.goldDim, fontSize: 14 },
});
