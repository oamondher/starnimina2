/**
 * StarNomina — Star Dashboard (Home Tab)
 *
 * Sky-first immersive layout:
 * - Top 60%: live WebGL sky pointed at user's star
 * - Star name + constellation overlaid on sky
 * - Compact coord strip + visibility inline
 * - Quick actions row
 * - Registration info
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { GlassCard, LuxuryLoader, SectionLabel } from "@/components/UI";
import { DS, TYPE, SP, GLASS } from "@/design";
import { useI18n } from "@/i18n";
import { useStar } from "@/starContext";
import { API_BASE } from "@/config";

const { width: W, height: H } = Dimensions.get("window");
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
  return `${h}h${m}m${ss}s`;
}
function decToDMS(dec: number) {
  const sign = dec >= 0 ? "+" : "-", abs = Math.abs(dec), d = Math.floor(abs), m = Math.floor((abs - d) * 60);
  return `${sign}${d}°${m}'`;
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

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const pos = await Location.getCurrentPositionAsync({});
      setLoc({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    })();
  }, []);

  useEffect(() => {
    if (!data || !loc) return;
    const calc = () => setAltAz(raDecToAltAz(data.star.ra, data.star.dec, loc.lat, loc.lon, new Date()));
    calc();
    const interval = setInterval(calc, 5000);
    return () => clearInterval(interval);
  }, [data, loc]);

  if (!data) return <LuxuryLoader text={t("dash.loading")} />;

  const { star } = data;
  const isVisible = altAz && altAz.alt > 0;

  const actions = [
    { key: "sky", icon: "telescope", label: t("dash.skyView"), route: "/(tabs)/sky" },
    { key: "3d", icon: "star-face", label: t("dash.star3d"), route: "/star-3d" },
    { key: "docs", icon: "file-certificate-outline", label: t("dash.downloads"), route: "/(tabs)/stars" },
    { key: "story", icon: "book-open-variant", label: t("dash.starStory").replace("💫 ", ""), route: "/star-story" },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: DS.bgDeep }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }} showsVerticalScrollIndicator={false}>

        {/* ═══ SKY — takes 60% of screen ═══ */}
        <View style={s.skyHero}>
          <WebView
            source={{ uri: `${API_BASE}/embed/sky?ra=${star.ra}&dec=${star.dec}&name=${encodeURIComponent(data.starName)}` }}
            style={s.skyWeb}
            scrollEnabled={false}
            bounces={false}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            overScrollMode="never"
          />
          <LinearGradient
            colors={["transparent", "rgba(1,1,4,0.4)", DS.bgDeep]}
            locations={[0.5, 0.75, 1]}
            style={s.skyFade}
            pointerEvents="none"
          />
          {/* Star name overlaid */}
          <View style={s.nameOverlay} pointerEvents="box-none">
            <Text style={s.starName}>{data.starName}</Text>
            {data.dedicatedTo && (
              <Text style={s.dedicated}>{t("dash.dedicatedTo").replace("{name}", data.dedicatedTo)}</Text>
            )}
          </View>
          {/* Explore CTA */}
          <TouchableOpacity style={s.exploreCta} activeOpacity={0.8}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); router.push("/(tabs)/sky" as any); }}>
            <MaterialCommunityIcons name="star-four-points" size={12} color={DS.gold} />
            <Text style={s.exploreText}>Explorez le ciel</Text>
          </TouchableOpacity>
        </View>

        {/* ═══ Compact info strip: constellation + visibility + coords ═══ */}
        <Animated.View entering={FadeInDown.delay(200).duration(500)} style={s.infoStrip}>
          {/* Constellation + Visibility */}
          <View style={s.stripRow}>
            {star.constellation && (
              <View style={s.constellationChip}>
                <MaterialCommunityIcons name="zodiac-aquarius" size={13} color={DS.gold} />
                <Text style={s.chipText}>{star.constellation}</Text>
              </View>
            )}
            {altAz && (
              <View style={[s.visChip, isVisible && s.visChipActive]}>
                <MaterialCommunityIcons name={isVisible ? "eye-outline" : "eye-off-outline"} size={13} color={isVisible ? DS.gold : DS.textMuted} />
                <Text style={[s.chipText, { color: isVisible ? DS.gold : DS.textMuted }]}>
                  {isVisible ? `${altAz.alt.toFixed(0)}° ${compassLabel(altAz.az)}` : t("dash.notVisible")}
                </Text>
              </View>
            )}
          </View>
          {/* Coordinates — compact single row */}
          <View style={s.coordRow}>
            <CoordChip label="RA" value={raToHMS(star.ra)} />
            <CoordChip label="DEC" value={decToDMS(star.dec)} />
            <CoordChip label="MAG" value={star.mag.toFixed(2)} />
            <CoordChip label="DIST" value={star.dist ? `${star.dist.toFixed(0)}ly` : "—"} />
          </View>
        </Animated.View>

        {/* ═══ Quick Actions ═══ */}
        <Animated.View entering={FadeInDown.delay(400).duration(500)} style={s.section}>
          <SectionLabel text={t("home.quickActions")} />
          <View style={s.actionsRow}>
            {actions.map((a) => (
              <TouchableOpacity key={a.key} style={s.actionItem} activeOpacity={0.7}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); router.push(a.route as any); }}>
                <View style={s.actionOrb}>
                  <MaterialCommunityIcons name={a.icon as any} size={22} color={DS.gold} />
                </View>
                <Text style={s.actionLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* ═══ Registration ═══ */}
        <Animated.View entering={FadeInDown.delay(600).duration(500)} style={s.section}>
          <SectionLabel text={t("dash.registration").replace("📜 ", "")} />
          <GlassCard>
            <InfoLine label={t("dash.regDate")} value={new Date(data.dedicationDate).toLocaleDateString()} />
            <InfoLine label={t("dash.occasion")} value={data.occasion} />
            <InfoLine label={t("dash.package")} value={data.packageType} />
            {star.spect && <InfoLine label={t("dash.spectralType")} value={star.spect} />}
            <InfoLine label={t("dash.type")} value={star.isBinary ? t("dash.binaryStar") : t("dash.singleStar")} />
          </GlassCard>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function CoordChip({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.coordChip}>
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

const TAB_H = Platform.OS === "ios" ? 88 : 64;

const s = StyleSheet.create({
  /* Sky hero — 60% of screen */
  skyHero: { width: W, height: H * 0.6, backgroundColor: "#020108" },
  skyWeb: { flex: 1, backgroundColor: "#020108" },
  skyFade: { position: "absolute", bottom: 0, left: 0, right: 0, height: 140 },
  nameOverlay: { position: "absolute", bottom: 20, left: 0, right: 0, alignItems: "center" },
  starName: {
    fontSize: 34, fontWeight: "200", letterSpacing: 5, color: "#fff", textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.9)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 12,
  },
  dedicated: { fontSize: 13, color: "rgba(255,255,255,0.6)", marginTop: 4, fontStyle: "italic" },
  exploreCta: {
    position: "absolute", top: 48, alignSelf: "center",
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.6)", borderWidth: 1, borderColor: DS.goldBorder,
  },
  exploreText: { fontSize: 11, color: DS.gold, fontWeight: "500", letterSpacing: 0.5 },

  /* Compact info strip */
  infoStrip: { paddingHorizontal: SP.lg, marginTop: -8 },
  stripRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  constellationChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    backgroundColor: DS.goldSurface, borderWidth: 1, borderColor: DS.goldBorder,
  },
  visChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    backgroundColor: DS.bgGlass, borderWidth: 1, borderColor: DS.bgGlassBorder,
  },
  visChipActive: { backgroundColor: DS.goldSurface, borderColor: DS.goldBorder },
  chipText: { fontSize: 11, color: DS.gold, fontWeight: "600", letterSpacing: 0.5 },

  coordRow: { flexDirection: "row", gap: 6 },
  coordChip: {
    flex: 1, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 12,
    backgroundColor: DS.bgGlass, borderWidth: 1, borderColor: DS.bgGlassBorder,
    alignItems: "center",
  },
  coordLabel: { fontSize: 8, fontWeight: "600", letterSpacing: 1.5, color: DS.textMuted, marginBottom: 2, textTransform: "uppercase" },
  coordValue: { fontSize: 11, fontFamily: "monospace", color: DS.gold, fontWeight: "500" },

  /* Sections */
  section: { paddingHorizontal: SP.lg, marginTop: SP.lg },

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
