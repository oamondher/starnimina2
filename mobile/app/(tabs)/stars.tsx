/**
 * StarNomina — Documents Tab (Premium Visual Cards)
 *
 * Real document previews from API with luxury gold accents.
 * Each document shows its actual rendered preview image.
 * Download as PDF or PNG image.
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewToken,
  ActivityIndicator,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import * as Sharing from "expo-sharing";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import StarFieldBg from "@/components/StarFieldBg";
import { GlowButton, LuxuryLoader, SectionLabel } from "@/components/UI";
import { DS, GRAD, TYPE, SP, GLASS, GLOW } from "@/design";
import { useI18n } from "@/i18n";
import { useStar } from "@/starContext";
import { API_BASE } from "@/config";

const { width: W } = Dimensions.get("window");
const CARD_W = W - SP.xl * 2;
const CARD_H = CARD_W * 1.35;

type DocType = "certificate" | "starmap" | "keepsakecard";

interface DocCard {
  id: DocType;
  icon: string;
  title: string;
  description: string;
  accent: string;
  accentDim: string;
  gradient: readonly [string, string];
}

export default function DocumentsTab() {
  const { t } = useI18n();
  const { data } = useStar();
  const [downloading, setDownloading] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const docs: DocCard[] = [
    {
      id: "certificate",
      icon: "certificate-outline",
      title: t("dl.certificate"),
      description: t("dl.realCert").replace(/[^\w\s]/g, "").trim(),
      accent: DS.gold,
      accentDim: DS.goldDim,
      gradient: GRAD.docCert,
    },
    {
      id: "starmap",
      icon: "map-outline",
      title: t("dl.starMap"),
      description: t("dl.realMap").replace(/[^\w\s]/g, "").trim(),
      accent: DS.blue,
      accentDim: DS.blueDim,
      gradient: GRAD.docMap,
    },
    {
      id: "keepsakecard",
      icon: "card-account-details-star-outline",
      title: t("dl.keepsakeCard").replace(/[^\w\s]/g, "").trim(),
      description: t("dl.keepsakeCard").replace(/[^\w\s]/g, "").trim(),
      accent: DS.violet,
      accentDim: DS.violetDim,
      gradient: GRAD.docCard,
    },
  ];

  /* ── Share document (NOT direct download) ── */
  const shareDocument = useCallback(async (docType: DocType) => {
    if (!data) return;
    setDownloading(docType);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    try {
      const { Paths, Directory, File: ExpoFile } = await import("expo-file-system");
      const url = `${API_BASE}/api/documents?code=${encodeURIComponent(data.registrationCode)}&type=${docType}`;
      const dir = new Directory(Paths.cache, "star4you-docs");
      dir.create({ idempotent: true });

      const downloaded = await ExpoFile.downloadFileAsync(url, dir);

      if (!downloaded.exists) throw new Error("Download failed");

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, {
          mimeType: "application/pdf",
          dialogTitle: `Star4you — ${docType}`,
          UTI: "com.adobe.pdf",
        });
      } else {
        Alert.alert("Star4you", t("dl.failed"));
      }
    } catch (err) {
      console.error("Share error:", err);
      Alert.alert("Star4you", t("dl.failed"));
    } finally {
      setDownloading(null);
    }
  }, [data, t]);

  const onViewableChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index != null) {
      setActiveIndex(viewableItems[0].index);
    }
  }).current;

  if (!data) {
    return (
      <View style={{ flex: 1, backgroundColor: DS.bg }}>
        <StarFieldBg starCount={40} showGlow={false}>
          <LuxuryLoader text={t("app.loading")} />
        </StarFieldBg>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <StarFieldBg starCount={60} showGlow={false}>
        <SafeAreaView style={{ flex: 1 }} edges={["top"]}>

          {/* Header */}
          <Animated.View entering={FadeIn.delay(200)} style={s.header}>
            <Text style={s.headerTitle}>{t("dl.title")}</Text>
            <Text style={s.headerSub}>
              {t("dl.subtitle").replace("{name}", data.starName)}
            </Text>
          </Animated.View>

          {/* Card Carousel */}
          <FlatList
            ref={flatListRef}
            data={docs}
            keyExtractor={(d) => d.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            snapToInterval={W}
            decelerationRate="fast"
            contentContainerStyle={{ paddingVertical: SP.lg }}
            onViewableItemsChanged={onViewableChanged}
            viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
            renderItem={({ item, index }) => (
              <DocumentCard
                doc={item}
                starName={data.starName}
                registrationCode={data.registrationCode}
                isDownloading={downloading === item.id}
                onShare={() => shareDocument(item.id)}
                index={index}
                t={t}
              />
            )}
          />

          {/* Pagination dots */}
          <View style={s.pagination}>
            {docs.map((_, i) => (
              <View
                key={i}
                style={[
                  s.dot,
                  i === activeIndex && { backgroundColor: DS.gold, width: 24 },
                ]}
              />
            ))}
          </View>

        </SafeAreaView>
      </StarFieldBg>
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   Document Card — Real Preview with Download Options
   ════════════════════════════════════════════════════════════ */

function DocumentCard({
  doc, starName, registrationCode, isDownloading, onShare, index, t,
}: {
  doc: DocCard;
  starName: string;
  registrationCode: string;
  isDownloading: boolean;
  onShare: () => void;
  index: number;
  t: (key: string) => string;
}) {
  /* ── Breathing glow on card ── */
  const glow = useSharedValue(0);
  React.useEffect(() => {
    glow.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      -1, true,
    );
  }, []);

  const glowStyle = useAnimatedStyle(() => ({
    shadowOpacity: interpolate(glow.value, [0, 1], [0.1, 0.3]),
    shadowRadius: interpolate(glow.value, [0, 1], [12, 28]),
  }));

  const previewUrl = `${API_BASE}/api/documents?code=${encodeURIComponent(registrationCode)}&type=${doc.id}&format=png`;

  return (
    <View style={s.cardContainer}>
      <Animated.View entering={FadeInDown.delay(200 + index * 150).duration(700)}>
        <Animated.View style={[s.card, { shadowColor: DS.gold }, glowStyle]}>
          <LinearGradient
            colors={doc.gradient}
            style={s.cardGradient}
          >
            {/* Top decorative gold line */}
            <View style={[s.cardTopLine, { backgroundColor: DS.gold }]} />

            {/* Real document preview image */}
            <View style={s.cardPreviewWrap}>
              <Image
                source={{ uri: previewUrl }}
                style={s.cardPreviewImage}
                resizeMode="contain"
              />
            </View>

            {/* Title */}
            <Text style={[s.cardTitle, { color: DS.gold }]}>{doc.title}</Text>

            {/* Star name */}
            <Text style={s.cardStarName}>{starName}</Text>

            {/* Code */}
            <Text style={s.cardCode}>{registrationCode}</Text>

            {/* Download/Share buttons */}
            <View style={s.cardActionsRow}>
              <TouchableOpacity
                style={s.cardActionBtn}
                activeOpacity={0.7}
                onPress={onShare}
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <ActivityIndicator size="small" color={DS.gold} />
                ) : (
                  <>
                    <MaterialCommunityIcons name="download" size={16} color={DS.gold} />
                    <Text style={s.cardActionText}>PDF</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={s.cardActionBtn}
                activeOpacity={0.7}
                onPress={onShare}
                disabled={isDownloading}
              >
                <MaterialCommunityIcons name="share-variant-outline" size={16} color={DS.gold} />
                <Text style={s.cardActionText}>{t("dl.share")}</Text>
              </TouchableOpacity>
            </View>

            {/* Bottom brand */}
            <Text style={s.cardBrand}>STARNOMINA · INTERNATIONAL STAR REGISTRY</Text>
          </LinearGradient>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  /* Header */
  header: { paddingHorizontal: SP.xl, paddingTop: SP.lg },
  headerTitle: {
    fontSize: 26, fontWeight: "200", letterSpacing: 3,
    color: DS.textPrimary,
  },
  headerSub: {
    ...TYPE.body, marginTop: SP.xs, fontSize: 13,
  },

  /* Pagination */
  pagination: {
    flexDirection: "row", justifyContent: "center", gap: 8,
    paddingBottom: SP.lg,
  },
  dot: {
    width: 8, height: 4, borderRadius: 2,
    backgroundColor: DS.textMuted,
  },

  /* Card Container */
  cardContainer: {
    width: W,
    paddingHorizontal: SP.xl,
    justifyContent: "center",
  },

  /* Card */
  card: {
    borderRadius: 24,
    overflow: "hidden",
    elevation: 12,
    borderWidth: 1,
    borderColor: DS.goldBorder,
    backgroundColor: DS.bgElevated,
  },
  cardGradient: {
    padding: SP.xl,
    alignItems: "center",
    minHeight: CARD_H,
    justifyContent: "center",
  },
  cardTopLine: {
    position: "absolute", top: 0, left: SP.xxl, right: SP.xxl,
    height: 2, borderRadius: 1, opacity: 0.6,
  },

  /* Preview image */
  cardPreviewWrap: {
    width: CARD_W - SP.xl * 2,
    height: CARD_H * 0.55,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: SP.lg,
    backgroundColor: "rgba(2,1,8,0.5)",
    borderWidth: 1,
    borderColor: DS.goldBorder,
  },
  cardPreviewImage: {
    width: "100%",
    height: "100%",
  },

  /* Typography */
  cardTitle: {
    fontSize: 12, fontWeight: "600", letterSpacing: 3,
    textTransform: "uppercase",
    marginBottom: SP.sm,
  },
  cardStarName: {
    fontSize: 22, fontWeight: "200", letterSpacing: 2,
    color: DS.textPrimary, marginBottom: SP.md, textAlign: "center",
  },
  cardCode: {
    ...TYPE.mono, fontSize: 11, letterSpacing: 2,
    color: DS.textMuted, marginBottom: SP.lg,
  },

  /* Action buttons row */
  cardActionsRow: {
    flexDirection: "row", gap: 12, marginBottom: SP.lg,
  },
  cardActionBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: 20, borderWidth: 1,
    borderColor: DS.goldBorder, backgroundColor: DS.goldSurface,
  },
  cardActionText: {
    fontSize: 12, fontWeight: "600", letterSpacing: 0.5, color: DS.gold,
  },

  /* Brand */
  cardBrand: {
    ...TYPE.caption, fontSize: 8, letterSpacing: 2,
    color: DS.textDim,
  },
});
