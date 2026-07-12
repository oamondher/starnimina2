/**
 * Star4you — Star Dashboard (Home Tab)
 *
 * Immersive post-login screen. The user's star is the hero:
 * - Central breathing star orb with name
 * - Constellation & coordinates in elegant glass panels
 * - Real-time altitude/azimuth from GPS
 * - Quick-action orbs: Sky View, AR, 3D, Documents
 * - All overlaid on animated starfield
 */
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import StarFieldBg from "@/components/StarFieldBg";
import { StarOrb, GlassCard, LuxuryLoader, SectionLabel } from "@/components/UI";
import { DS, GRAD, TYPE, SP, GLOW, GLASS } from "@/design";
import { useI18n } from "@/i18n";
import { useStar } from "@/starContext";

const { width: W } = Dimensions.get("window");
const DEG = Math.PI / 180;

function raDecToAltAz(ra: number, dec: number, lat: number, lon: number, date: Date) {
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - 2451545.0) / 36525;
  const GMST = 6.697374558 + 2400.0513369 * T;
  const LST = ((GMST + lon / 15) % 24 + 24) % 24;
  const HA = ((LST - ra + 24) % 24) * 15;
  const haRad = HA * DEG, decRad = dec * DEG, latRad = lat * DEG;
  const sinAlt = Math.sin(decRad) * Math.sin(latRad) + Math.cos(decRad) * Math.cos(latRad) * Math.cos(haRad);
  const alt = Math.asin(sinAlt) / DEG;
  const cosAz = (Math.sin(decRad) - Math.sin(latRad) * sinAlt) / (Math.cos(latRad) * Math.cos(Math.asin(sinAlt)));
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) / DEG;
  if (Math.sin(haRad) > 0) az = 360 - az;
  return { alt, az };
}

function raToHMS(ra: number) {
  const h = Math.floor(ra), m = Math.floor((ra - h) * 60), ss = Math.round(((ra - h) * 60 - m) * 60);
  return `${h}h ${m}m ${ss}s`;
}
function decToDMS(dec: number) {
  const sign = dec >= 0 ? "+" : "-", abs = Math.abs(dec), d = Math.floor(abs), m = Math.floor((abs - d) * 60), ss = Math.round(((abs - d) * 60 - m) * 60);
  return `${sign}${d}° ${m}' ${ss}"`;
}
function compassLabel(az: number) {
  return ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"][Math.round(az / 22.5) % 16];
}

export default function DashboardScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { data } = useStar();
  const [loc, setLoc] = useState<{ lat: number; lon: number } | null>(null);
  const [altAz, setAltAz] = useState<{ alt: number; az: number } | null>(null);

  /* ── Location ── */
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const pos = await Location.getCurrentPositionAsync({});
      setLoc({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    })();
  }, []);

  /* ── Real-time alt/az ── */
  useEffect(() => {
    if (!data || !loc) return;
    const interval = setInterval(() => {
      setAltAz(raDecToAltAz(data.star.ra, data.star.dec, loc.lat, loc.lon, new Date()));
    }, 5000);
    setAltAz(raDecToAltAz(data.star.ra, data.star.dec, loc.lat, loc.lon, new Date()));
    return () => clearInterval(interval);
  }, [data, loc]);

  /* ── Breathing ring ── */
  const ringPulse = useSharedValue(0);
  useEffect(() => {
    ringPulse.value = withRepeat(
      withTiming(1, { duration: 5000, easing: Easing.inOut(Easing.sin) }),
      -1, true,
    );
  }, []);
  const ringAnim = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(ringPulse.value, [0, 1], [0.9, 1.1]) }],
    opacity: interpolate(ringPulse.value, [0, 1], [0.12, 0.35]),
  }));

  if (!data) return <LuxuryLoader text={t("dash.loading")} />;

  const { star } = data;
  const isVisible = altAz && altAz.alt > 0;

  /* ── Quick Actions ── */
  const actions = [
    { key: "sky", icon: "telescope", label: t("dash.skyView"), route: "/(tabs)/sky" },
    { key: "3d", icon: "star-face", label: t("dash.star3d"), route: "/star-3d" },
    { key: "docs", icon: "file-certificate-outline", label: t("dash.downloads"), route: "/(tabs)/stars" },
    { key: "story", icon: "book-open-variant", label: t("dash.starStory").replace("💫 ", ""), route: "/star-story" },
  ];

  return (
    <View style={{ flex: 1 }}>
      <StarFieldBg starCount={80} showGlow={false}>
        <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
          <ScrollView
            contentContainerStyle={s.scroll}
            showsVerticalScrollIndicator={false}
          >
            {/* ═══ Hero: Star Orb ═══ */}
            <Animated.View entering={FadeIn.delay(200).duration(1000)} style={s.heroSection}>
              <Animated.View style={[s.heroRing, ringAnim]} />
              <StarOrb size={80} color={DS.gold} />
              <Text style={s.starName}>{data.starName}</Text>
              {data.dedicatedTo && (
                <Text style={s.dedicatedTo}>
                  {t("dash.dedicatedTo").replace("{name}", data.dedicatedTo)}
                </Text>
              )}
              {star.constellation && (
                <View style={s.constellationPill}>
                  <MaterialCommunityIcons name="zodiac-aquarius" size={14} color={DS.gold} />
                  <Text style={s.constellationText}>{star.constellation}</Text>
                </View>
              )}
            </Animated.View>

            {/* ═══ Visibility Banner ═══ */}
            {altAz && (
              <Animated.View entering={FadeInDown.delay(400).duration(600)}>
                <GlassCard variant={isVisible ? "gold" : "base"} style={s.visibilityCard}>
                  <View style={s.visRow}>
                    <MaterialCommunityIcons
                      name={isVisible ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      color={isVisible ? DS.gold : DS.textMuted}
                    />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[s.visTitle, isVisible && { color: DS.gold }]}>
                        {isVisible ? t("dash.visibleNow") : t("dash.notVisible")}
                      </Text>
                      <Text style={s.visDetail}>
                        {altAz.alt.toFixed(1)}° {compassLabel(altAz.az)} ({altAz.az.toFixed(0)}°)
                      </Text>
                    </View>
                  </View>
                </GlassCard>
              </Animated.View>
            )}

            {/* ═══ Coordinates ═══ */}
            <Animated.View entering={FadeInDown.delay(600).duration(600)} style={s.section}>
              <SectionLabel text={t("dash.coordinates").replace("⊕ ", "")} />
              <View style={s.coordGrid}>
                <CoordItem label={t("dash.ra")} value={raToHMS(star.ra)} />
                <CoordItem label={t("dash.dec")} value={decToDMS(star.dec)} />
                <CoordItem label={t("dash.magnitude")} value={star.mag.toFixed(2)} />
                <CoordItem label={t("dash.distance")} value={star.dist ? `${star.dist.toFixed(0)} ly` : "—"} />
              </View>
            </Animated.View>

            {/* ═══ Quick Actions ═══ */}
            <Animated.View entering={FadeInDown.delay(800).duration(600)} style={s.section}>
              <SectionLabel text={t("home.quickActions")} />
              <View style={s.actionsRow}>
                {actions.map((a) => (
                  <TouchableOpacity
                    key={a.key}
                    style={s.actionItem}
                    activeOpacity={0.7}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      router.push(a.route as any);
                    }}
                  >
                    <View style={s.actionOrb}>
                      <MaterialCommunityIcons name={a.icon as any} size={22} color={DS.gold} />
                    </View>
                    <Text style={s.actionLabel}>{a.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Animated.View>

            {/* ═══ Registration Info ═══ */}
            <Animated.View entering={FadeInDown.delay(1000).duration(600)} style={s.section}>
              <SectionLabel text={t("dash.registration").replace("📜 ", "")} />
              <GlassCard>
                <InfoLine label={t("dash.regDate")} value={new Date(data.dedicationDate).toLocaleDateString()} />
                <InfoLine label={t("dash.occasion")} value={data.occasion} />
                <InfoLine label={t("dash.package")} value={data.packageType} />
                {star.spect && <InfoLine label={t("dash.spectralType")} value={star.spect} />}
                <InfoLine
                  label={t("dash.type")}
                  value={star.isBinary ? t("dash.binaryStar") : t("dash.singleStar")}
                />
              </GlassCard>
            </Animated.View>

            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </StarFieldBg>
    </View>
  );
}

/* ── Sub-components ── */

function CoordItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.coordItem}>
      <Text style={s.coordLabel}>{label}</Text>
      <Text style={s.coordValue}>{value}</Text>
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.infoLine}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue}>{value}</Text>
    </View>
  );
}

/* ── Styles ── */

const HERO_RING = 160;

const s = StyleSheet.create({
  scroll: { paddingHorizontal: SP.lg, paddingBottom: 100 },

  /* Hero */
  heroSection: { alignItems: "center", paddingTop: SP.xxl, paddingBottom: SP.xl },
  heroRing: {
    position: "absolute", top: SP.xxl - 10,
    width: HERO_RING, height: HERO_RING, borderRadius: HERO_RING / 2,
    borderWidth: 1, borderColor: DS.goldDim,
  },
  starName: {
    marginTop: SP.lg, fontSize: 28, fontWeight: "200", letterSpacing: 4,
    color: DS.textPrimary, textAlign: "center",
  },
  dedicatedTo: {
    marginTop: SP.xs, fontSize: 14, fontWeight: "400", letterSpacing: 0.5,
    color: DS.textSecondary,
  },
  constellationPill: {
    flexDirection: "row", alignItems: "center", gap: 6, marginTop: SP.md,
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    backgroundColor: DS.goldSurface, borderWidth: 1, borderColor: DS.goldBorder,
  },
  constellationText: { color: DS.gold, fontSize: 12, fontWeight: "600", letterSpacing: 1 },

  /* Visibility */
  visibilityCard: { marginBottom: SP.lg },
  visRow: { flexDirection: "row", alignItems: "center" },
  visTitle: { color: DS.textPrimary, fontSize: 14, fontWeight: "600", letterSpacing: 0.5 },
  visDetail: { ...TYPE.mono, marginTop: 2, fontSize: 12 },

  /* Coordinates */
  section: { marginBottom: SP.lg },
  coordGrid: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm },
  coordItem: {
    width: (W - SP.lg * 2 - SP.sm) / 2, ...GLASS.base,
    padding: SP.md, borderRadius: 16,
  },
  coordLabel: { ...TYPE.caption, fontSize: 9, marginBottom: 4 },
  coordValue: { ...TYPE.mono, color: DS.blue, fontSize: 14 },

  /* Actions */
  actionsRow: { flexDirection: "row", justifyContent: "space-between" },
  actionItem: { alignItems: "center", width: (W - SP.lg * 2) / 4 },
  actionOrb: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: DS.goldSurface, borderWidth: 1, borderColor: DS.goldBorder,
    alignItems: "center", justifyContent: "center",
    shadowColor: DS.gold, shadowOpacity: 0.15, shadowRadius: 12, elevation: 4,
  },
  actionLabel: { ...TYPE.caption, fontSize: 9, marginTop: 8, textAlign: "center", color: DS.textSecondary },

  /* Info */
  infoLine: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: DS.divider,
  },
  infoLabel: { color: DS.textMuted, fontSize: 13, fontWeight: "400" },
  infoValue: { color: DS.textPrimary, fontSize: 13, fontWeight: "500", letterSpacing: 0.3 },
});
