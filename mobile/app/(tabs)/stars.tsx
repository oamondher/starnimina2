/**
 * Star4you — Documents Tab (Premium Visual Cards)
 *
 * NO list of PDFs. Each document is a luxury visual collectible card:
 * - Certificate (gold accent)
 * - Star Map (blue accent)
 * - Keepsake Card (violet accent)
 *
 * Swipe between cards. Tap → share via WhatsApp/other apps.
 * Download triggers sharing sheet, NOT direct PDF save.
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewToken,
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
import { GlowButton, StarOrb, LuxuryLoader, SectionLabel } from "@/components/UI";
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
   Document Card — Premium Collectible Visual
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

  return (
    <View style={s.cardContainer}>
      <Animated.View entering={FadeInDown.delay(200 + index * 150).duration(700)}>
        <Animated.View style={[s.card, { shadowColor: doc.accent }, glowStyle]}>
          <LinearGradient
            colors={doc.gradient}
            style={s.cardGradient}
          >
            {/* Top decorative line */}
            <View style={[s.cardTopLine, { backgroundColor: doc.accent }]} />

            {/* Icon orb */}
            <View style={[s.cardIconOrb, { backgroundColor: `${doc.accent}15`, borderColor: `${doc.accent}30` }]}>
              <MaterialCommunityIcons name={doc.icon as any} size={36} color={doc.accent} />
            </View>

            {/* Title */}
            <Text style={[s.cardTitle, { color: doc.accent }]}>{doc.title}</Text>

            {/* Star name */}
            <Text style={s.cardStarName}>{starName}</Text>

            {/* Divider */}
            <View style={s.cardDivider}>
              <View style={[s.cardDividerLine, { backgroundColor: `${doc.accent}20` }]} />
              <StarOrb size={8} color={doc.accent} />
              <View style={[s.cardDividerLine, { backgroundColor: `${doc.accent}20` }]} />
            </View>

            {/* Code */}
            <Text style={s.cardCode}>{registrationCode}</Text>

            {/* Description */}
            <Text style={s.cardDesc}>{doc.description}</Text>

            {/* Share button */}
            <TouchableOpacity
              style={[s.shareBtn, { borderColor: `${doc.accent}30`, backgroundColor: `${doc.accent}08` }]}
              activeOpacity={0.7}
              onPress={onShare}
              disabled={isDownloading}
            >
              <MaterialCommunityIcons
                name={isDownloading ? "loading" : "share-variant-outline"}
                size={18}
                color={doc.accent}
              />
              <Text style={[s.shareBtnText, { color: doc.accent }]}>
                {isDownloading ? t("dl.downloading") : t("dl.share")}
              </Text>
            </TouchableOpacity>

            {/* Bottom brand */}
            <Text style={s.cardBrand}>STAR4YOU · INTERNATIONAL STAR REGISTRY</Text>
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
    borderColor: DS.bgGlassBorder,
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
    height: 2, borderRadius: 1, opacity: 0.4,
  },

  /* Icon orb */
  cardIconOrb: {
    width: 80, height: 80, borderRadius: 40,
    borderWidth: 1, alignItems: "center", justifyContent: "center",
    marginBottom: SP.lg,
  },

  /* Typography */
  cardTitle: {
    fontSize: 12, fontWeight: "600", letterSpacing: 3,
    textTransform: "uppercase",
    marginBottom: SP.sm,
  },
  cardStarName: {
    fontSize: 24, fontWeight: "200", letterSpacing: 2,
    color: DS.textPrimary, marginBottom: SP.md, textAlign: "center",
  },
  cardDivider: {
    flexDirection: "row", alignItems: "center", gap: 12,
    marginBottom: SP.md,
  },
  cardDividerLine: { flex: 1, height: 1 },
  cardCode: {
    ...TYPE.mono, fontSize: 11, letterSpacing: 2,
    color: DS.textMuted, marginBottom: SP.md,
  },
  cardDesc: {
    ...TYPE.body, fontSize: 12, textAlign: "center",
    marginBottom: SP.xl, lineHeight: 18,
  },

  /* Share button */
  shareBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 24, paddingVertical: 12,
    borderRadius: 24, borderWidth: 1,
    marginBottom: SP.lg,
  },
  shareBtnText: {
    fontSize: 13, fontWeight: "600", letterSpacing: 0.5,
  },

  /* Brand */
  cardBrand: {
    ...TYPE.caption, fontSize: 8, letterSpacing: 2,
    color: DS.textDim,
  },
});
