// app/(tabs)/index.tsx — Star Dashboard (post-login, themed)
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";
import { useStar } from "@/starContext";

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
function raToHMS(ra: number) { const h = Math.floor(ra), m = Math.floor((ra - h) * 60), ss = Math.round(((ra - h) * 60 - m) * 60); return `${h}h ${m}m ${ss}s`; }
function decToDMS(dec: number) { const sign = dec >= 0 ? "+" : "-", abs = Math.abs(dec), d = Math.floor(abs), m = Math.floor((abs - d) * 60), ss = Math.round(((abs - d) * 60 - m) * 60); return `${sign}${d}° ${m}' ${ss}"`; }
function compassLabel(az: number) { return ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"][Math.round(az / 22.5) % 16]; }

function InfoRow({ icon, label, value, theme, gradient, valueColor }: any) {
  return (
    <View style={s.row}>
      <LinearGradient colors={gradient} style={s.rowIconBg}>
        <MaterialIcons name={icon} size={16} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={[s.rowLabel, { color: theme.textMuted }]}>{label}</Text>
        <Text style={[s.rowValue, { color: valueColor || theme.text }]}>{value}</Text>
      </View>
    </View>
  );
}
function Sep({ theme }: any) { return <View style={[s.sep, { backgroundColor: theme.divider }]} />; }

export default function DashboardScreen() {
  const router = useRouter();
  const { t, lang } = useI18n();
  const { theme } = useTheme();
  const { data } = useStar();
  const [loc, setLoc] = useState<{ lat: number; lon: number } | null>(null);
  const [altAz, setAltAz] = useState<{ alt: number; az: number } | null>(null);
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, []);

  useEffect(() => {
    if (!data) return;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        const p = status === "granted"
          ? await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
          : null;
        setLoc(p ? { lat: p.coords.latitude, lon: p.coords.longitude } : { lat: 36.81, lon: 10.18 });
      } catch {
        setLoc({ lat: 36.81, lon: 10.18 });
      }
    })();
  }, [data]);

  useEffect(() => {
    if (!data || !loc) return;
    const update = () => setAltAz(raDecToAltAz(data.star.ra, data.star.dec, loc.lat, loc.lon, new Date()));
    update();
    const iv = setInterval(update, 30000);
    return () => clearInterval(iv);
  }, [data, loc]);

  if (!data) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]}>
        <View style={s.center}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text style={[s.loadingText, { color: theme.textSecondary }]}>{t("dash.loading")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isVisible = altAz ? altAz.alt > 0 : false;
  const distLy = data.star.dist ? (data.star.dist * 3.26).toFixed(0) : null;
  const dateStr = new Date(data.registeredAt).toLocaleDateString(lang === "ar" ? "ar-TN" : lang === "en" ? "en-US" : "fr-FR", { year: "numeric", month: "long", day: "numeric" });

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <Animated.ScrollView style={{ opacity: fadeIn }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Star Hero — static gradient (no WebView) */}
        <View style={s.heroWrap}>
          <LinearGradient
            colors={["#0F172A", "#1E293B", theme.bg]}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={s.heroStarCenter}>
            <MaterialIcons name="auto-awesome" size={48} color="#FFD700" />
          </View>
          <LinearGradient colors={["transparent", theme.bg]} style={s.heroFade} />
          <View style={s.heroOverlay}>
            <Text style={s.heroName}>{data.starName}</Text>
            {data.dedicatedTo ? <Text style={s.heroDedicated}>{t("dash.dedicatedTo", { name: data.dedicatedTo })}</Text> : null}
            <View style={[s.visBadge, { backgroundColor: isVisible ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)" }]}>
              <View style={[s.visDot, { backgroundColor: isVisible ? "#10B981" : "#EF4444" }]} />
              <Text style={[s.visLabel, { color: isVisible ? "#10B981" : "#EF4444" }]}>
                {isVisible ? t("dash.visibleNow") : t("dash.notVisible")}
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={s.actionsRow}>
          <TouchableOpacity
            style={[s.actionBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            onPress={() => router.push({ pathname: "/star-3d", params: { starName: data.starName, registrationCode: data.registrationCode, registeredAt: data.registeredAt, constellation: data.star.constellation || "", dedicatedTo: data.dedicatedTo || "" } })}
          >
            <LinearGradient colors={theme.gradient2} style={s.actionIcon}>
              <MaterialIcons name="3d-rotation" size={18} color="#fff" />
            </LinearGradient>
            <Text style={[s.actionLabel, { color: theme.text }]}>{t("dash.star3d")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.actionBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            onPress={() => router.push({ pathname: "/star-story", params: { starName: data.starName, registrationCode: data.registrationCode, registeredAt: data.registeredAt, constellation: data.star.constellation || "", dedicatedTo: data.dedicatedTo || "", dist: String(data.star.dist || 0) } })}
          >
            <LinearGradient colors={theme.gradient3} style={s.actionIcon}>
              <MaterialIcons name="auto-stories" size={18} color="#fff" />
            </LinearGradient>
            <Text style={[s.actionLabel, { color: theme.text }]}>{t("dash.starStory").replace("💫 ", "")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.actionBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            onPress={() => router.push("/star-facts")}
          >
            <LinearGradient colors={theme.gradient4} style={s.actionIcon}>
              <MaterialIcons name="lightbulb" size={18} color="#fff" />
            </LinearGradient>
            <Text style={[s.actionLabel, { color: theme.text }]}>{t("dash.starFacts").split(" ")[0]}</Text>
          </TouchableOpacity>
        </View>

        {/* Star Details */}
        <Text style={[s.sectionTitle, { color: theme.text }]}>{t("dash.coordinates").replace("⊕ ", "")}</Text>
        <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <InfoRow icon="star" label={t("dash.constellation")} value={data.star.constellation || "—"} theme={theme} gradient={theme.gradient1} />
          <Sep theme={theme} />
          <InfoRow icon="brightness-7" label={t("dash.magnitude")} value={data.star.mag.toFixed(2)} theme={theme} gradient={theme.gradient2} />
          <Sep theme={theme} />
          <InfoRow icon="explore" label={t("dash.ra")} value={raToHMS(data.star.ra)} theme={theme} gradient={theme.gradient3} />
          <Sep theme={theme} />
          <InfoRow icon="my-location" label={t("dash.dec")} value={decToDMS(data.star.dec)} theme={theme} gradient={theme.gradient4} />
          {distLy && (<><Sep theme={theme} /><InfoRow icon="flight" label={t("dash.distance")} value={t("dash.lightYears", { n: distLy })} theme={theme} gradient={theme.gradient1} /></>)}
          {data.star.spect && (<><Sep theme={theme} /><InfoRow icon="science" label={t("dash.spectralType")} value={data.star.spect} theme={theme} gradient={theme.gradient2} /></>)}
          <Sep theme={theme} />
          <InfoRow icon="auto-awesome" label={t("dash.type")} value={data.star.isBinary ? t("dash.binaryStar") : t("dash.singleStar")} theme={theme} gradient={theme.gradient3} />
        </View>

        {/* Registration */}
        <Text style={[s.sectionTitle, { color: theme.text }]}>{t("dash.registration").replace("📜 ", "")}</Text>
        <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <InfoRow icon="calendar-today" label={t("dash.regDate")} value={dateStr} theme={theme} gradient={theme.gradient1} />
          <Sep theme={theme} />
          <InfoRow icon="celebration" label={t("dash.occasion")} value={data.occasion} theme={theme} gradient={theme.gradient2} />
          <Sep theme={theme} />
          <InfoRow icon="inventory-2" label={t("dash.package")} value={data.packageType} theme={theme} gradient={theme.gradient3} />
          <Sep theme={theme} />
          <InfoRow icon="tag" label="Code" value={data.registrationCode} theme={theme} gradient={theme.gradient4} />
        </View>

        {/* Live Position */}
        {altAz && (
          <>
            <Text style={[s.sectionTitle, { color: theme.text }]}>{t("dash.livePos")}</Text>
            <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              <InfoRow icon="north" label={t("dash.alt")} value={`${altAz.alt.toFixed(1)}°`} theme={theme} gradient={isVisible ? theme.gradient3 : theme.gradient4} valueColor={isVisible ? theme.success : theme.danger} />
              <Sep theme={theme} />
              <InfoRow icon="compass-calibration" label={t("dash.az")} value={`${altAz.az.toFixed(1)}° (${compassLabel(altAz.az)})`} theme={theme} gradient={theme.gradient1} />
              {loc && (<><Sep theme={theme} /><InfoRow icon="place" label={t("dash.yourLocation").replace("📍 ", "")} value={`${loc.lat.toFixed(3)}°, ${loc.lon.toFixed(3)}°`} theme={theme} gradient={theme.gradient2} /></>)}
            </View>
            {isVisible && (
              <View style={[s.tipCard, { backgroundColor: theme.successSoft, borderColor: theme.success + "30" }]}>
                <MaterialIcons name="tips-and-updates" size={18} color={theme.success} />
                <Text style={[s.tipText, { color: theme.success }]}>
                  {t("dash.lookTowards", { dir: compassLabel(altAz.az), alt: altAz.alt.toFixed(0) })}
                </Text>
              </View>
            )}
          </>
        )}
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { fontSize: 14 },

  heroWrap: { height: 260, position: "relative" },
  heroStarCenter: { ...StyleSheet.absoluteFillObject, justifyContent: "center", alignItems: "center" },
  heroFade: { position: "absolute", bottom: 0, left: 0, right: 0, height: 100 },
  heroOverlay: { position: "absolute", bottom: 16, left: 20, right: 20 },
  heroName: { fontSize: 24, fontWeight: "800", color: "#fff", textShadowColor: "rgba(0,0,0,0.7)", textShadowRadius: 10, textShadowOffset: { width: 0, height: 2 } },
  heroDedicated: { fontSize: 13, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  visBadge: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginTop: 8 },
  visDot: { width: 8, height: 8, borderRadius: 4 },
  visLabel: { fontSize: 11, fontWeight: "700" },

  actionsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, marginTop: 16 },
  actionBtn: { flex: 1, alignItems: "center", paddingVertical: 14, borderRadius: 16, borderWidth: 1, gap: 8, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  actionIcon: { width: 36, height: 36, borderRadius: 11, justifyContent: "center", alignItems: "center" },
  actionLabel: { fontSize: 11, fontWeight: "700", textAlign: "center" },

  sectionTitle: { fontSize: 16, fontWeight: "700", marginHorizontal: 20, marginTop: 24, marginBottom: 10 },
  card: { marginHorizontal: 16, borderRadius: 18, borderWidth: 1, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  row: { flexDirection: "row", alignItems: "center", padding: 16 },
  rowIconBg: { width: 34, height: 34, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  rowLabel: { fontSize: 11, fontWeight: "600", letterSpacing: 0.3 },
  rowValue: { fontSize: 14, fontWeight: "700", marginTop: 2 },
  sep: { height: 1, marginLeft: 64 },

  tipCard: { flexDirection: "row", marginHorizontal: 16, marginTop: 12, borderRadius: 14, padding: 14, borderWidth: 1, gap: 10, alignItems: "center" },
  tipText: { fontSize: 13, fontWeight: "600", lineHeight: 20, flex: 1 },
});
