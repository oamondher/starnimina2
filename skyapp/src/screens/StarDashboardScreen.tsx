import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
  Animated, Easing, Dimensions, Alert, Linking, Switch,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../../App";
import { API_BASE } from "../config";
import { playSuccess, playTap, playTwinkle } from "../sounds";

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, "StarDashboard">;
  route: RouteProp<RootStackParamList, "StarDashboard">;
};

const { width: W } = Dimensions.get("window");
const DEG = Math.PI / 180;

function raDecToAltAz(ra: number, dec: number, lat: number, lon: number, date: Date) {
  const J2000 = 2451545.0;
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - J2000) / 36525;
  const GMST = 6.697374558 + 2400.0513369 * T + 0.0000258622 * T * T;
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

function raToHMS(ra: number) { const h = Math.floor(ra); const m = Math.floor((ra - h) * 60); const s = Math.round(((ra - h) * 60 - m) * 60); return `${h}h ${m}m ${s}s`; }
function decToDMS(dec: number) { const sign = dec >= 0 ? "+" : "-"; const a = Math.abs(dec); const d = Math.floor(a); const m = Math.floor((a - d) * 60); const s = Math.round(((a - d) * 60 - m) * 60); return `${sign}${d}° ${m}' ${s}"`; }
function compassLabel(az: number) { const d = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"]; return d[Math.round(az / 22.5) % 16]; }

function findNextRise(ra: number, dec: number, lat: number, lon: number) {
  const now = new Date(); let riseTime: Date | null = null; let setTime: Date | null = null;
  let prevAlt = raDecToAltAz(ra, dec, lat, lon, now).alt;
  for (let min = 10; min <= 24 * 60; min += 10) {
    const t = new Date(now.getTime() + min * 60000);
    const { alt } = raDecToAltAz(ra, dec, lat, lon, t);
    if (prevAlt <= 0 && alt > 0 && !riseTime) riseTime = t;
    if (prevAlt > 0 && alt <= 0 && !setTime && riseTime) setTime = t;
    prevAlt = alt;
  }
  return { rises: riseTime !== null, riseTime, setTime };
}

const COORD_EXPLANATIONS: Record<string, { title: string; text: string }> = {
  ra: { title: "Right Ascension (RA)", text: "The celestial equivalent of longitude. Measures how far east a star is from the vernal equinox point in hours (0-24h)." },
  dec: { title: "Declination (Dec)", text: "The celestial equivalent of latitude. Measures how far north (+) or south (-) a star is from the celestial equator in degrees (±90°)." },
  alt: { title: "Altitude (Alt)", text: "How high the star appears above your horizon in degrees. 0° = horizon, 90° = directly overhead." },
  az: { title: "Azimuth (Az)", text: "The compass direction to look for the star. N=0°, E=90°, S=180°, W=270°." },
  mag: { title: "Apparent Magnitude", text: "Star brightness as seen from Earth. Lower = brighter. Sirius is -1.46. Naked-eye limit is ~6." },
  dist: { title: "Distance", text: "The distance to this star in light-years. One light-year ≈ 9.46 trillion km." },
};

type StarData = {
  registrationCode: string; starName: string; dedicatedTo?: string;
  dedicationDate: string; occasion: string; packageType: string; registeredAt: string;
  star: { ra: number; dec: number; mag: number; constellation: string | null; properName: string | null; spect: string | null; dist: number | null; isBinary: boolean; hipId: number | null; };
};

export default function StarDashboardScreen({ navigation, route }: Props) {
  const { code } = route.params;
  const [data, setData] = useState<StarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loc, setLoc] = useState<{ lat: number; lon: number } | null>(null);
  const [currentAltAz, setCurrentAltAz] = useState<{ alt: number; az: number } | null>(null);
  const [riseInfo, setRiseInfo] = useState<ReturnType<typeof findNextRise> | null>(null);
  const [notifyEnabled, setNotifyEnabled] = useState(false);

  const fadeIn = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(0)).current;
  const starGlow = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(30)).current;
  const sectionAnims = Array.from({ length: 6 }, () => ({ y: useRef(new Animated.Value(40)).current, opacity: useRef(new Animated.Value(0)).current }));
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    (async () => {
      try {
        const Location = await import("expo-location");
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          setLoc({ lat: p.coords.latitude, lon: p.coords.longitude });
        } else setLoc({ lat: 36.81, lon: 10.18 });
      } catch { setLoc({ lat: 36.81, lon: 10.18 }); }
    })();
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(code)}`).then(r => r.json()).then(d => {
      if (d.star) { setData(d); playSuccess(); runEntrance(); } else setError(d.error ?? "Not found");
    }).catch(() => setError("Connection error")).finally(() => setLoading(false));
  }, [code]);

  useEffect(() => {
    if (!data || !loc) return;
    const update = () => { setCurrentAltAz(raDecToAltAz(data.star.ra, data.star.dec, loc.lat, loc.lon, new Date())); setRiseInfo(findNextRise(data.star.ra, data.star.dec, loc.lat, loc.lon)); };
    update(); const iv = setInterval(update, 30000); return () => clearInterval(iv);
  }, [data, loc]);

  const runEntrance = () => {
    Animated.stagger(120, [
      Animated.spring(starScale, { toValue: 1, tension: 40, friction: 5, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(headerY, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
        Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
      ...sectionAnims.map(s => Animated.parallel([
        Animated.spring(s.y, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.timing(s.opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ])),
    ]).start();
    Animated.loop(Animated.sequence([
      Animated.timing(starGlow, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(starGlow, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1.05, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ])).start();
  };

  const showExplanation = (key: string) => { const i = COORD_EXPLANATIONS[key]; if (i) { playTap(); Alert.alert(i.title, i.text); } };

  const toggleNotifications = async (val: boolean) => {
    if (val) {
      try {
        const Notif = await import("expo-notifications");
        const { status } = await Notif.requestPermissionsAsync();
        if (status !== "granted") { Alert.alert("Notifications", "Enable notifications in settings."); return; }
        if (riseInfo?.riseTime && riseInfo.riseTime > new Date()) {
          await Notif.scheduleNotificationAsync({
            content: { title: "⭐ Your Star is Rising!", body: `${data?.starName} is now visible in your sky!`, sound: true },
            trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: riseInfo.riseTime },
          });
        }
        setNotifyEnabled(true); playSuccess();
        Alert.alert("Notifications On", "You'll be notified when your star rises.");
      } catch { Alert.alert("Error", "Could not set up notifications."); }
    } else {
      try { const Notif = await import("expo-notifications"); await Notif.cancelAllScheduledNotificationsAsync(); } catch {}
      setNotifyEnabled(false);
    }
  };

  if (loading) return <View style={s.centered}><Text style={{ fontSize: 56 }}>⭐</Text><ActivityIndicator color="#FFD700" size="large" /><Text style={s.loadingText}>Locating your star…</Text></View>;
  if (error || !data) return <View style={s.centered}><Text style={{ fontSize: 48 }}>🔍</Text><Text style={s.errorText}>⚠️ {error || "Could not load star data"}</Text></View>;

  const isVisible = currentAltAz ? currentAltAz.alt > 0 : false;
  const distLy = data.star.dist ? (data.star.dist * 3.26).toFixed(0) : null;

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Animated.View style={[s.starVisual, { transform: [{ scale: starScale }] }]}>
        <Animated.View style={[s.glowOuter, { opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.2] }), transform: [{ scale: starGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] }) }] }]} />
        <Animated.View style={[s.glowInner, { opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.4] }) }]} />
        <View style={s.starDot} />
      </Animated.View>

      <Animated.View style={[s.header, { opacity: fadeIn, transform: [{ translateY: headerY }] }]}>
        <Text style={s.starName}>{data.starName}</Text>
        {data.dedicatedTo && <Text style={s.dedicatedTo}>Dedicated to {data.dedicatedTo}</Text>}
        <View style={s.codeBadge}><Text style={s.registrationCode}>{data.registrationCode}</Text></View>
      </Animated.View>

      {/* Coordinates */}
      <Animated.View style={{ opacity: sectionAnims[0].opacity, transform: [{ translateY: sectionAnims[0].y }] }}>
        <LinearGradient colors={["rgba(20,20,50,0.8)", "rgba(10,10,30,0.9)"]} style={s.section}>
          <Text style={s.sectionTitle}>⊕ Star Coordinates</Text>
          <Text style={s.sectionHint}>Tap any coordinate to learn what it means</Text>
          <View style={s.coordRow}>
            <TouchableOpacity onPress={() => showExplanation("ra")} style={s.coordBoxTouch}><LinearGradient colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0.2)"]} style={s.coordBox}><Text style={s.coordLabel}>RIGHT ASCENSION ⓘ</Text><Text style={s.coordValue}>{raToHMS(data.star.ra)}</Text></LinearGradient></TouchableOpacity>
            <TouchableOpacity onPress={() => showExplanation("dec")} style={s.coordBoxTouch}><LinearGradient colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0.2)"]} style={s.coordBox}><Text style={s.coordLabel}>DECLINATION ⓘ</Text><Text style={s.coordValue}>{decToDMS(data.star.dec)}</Text></LinearGradient></TouchableOpacity>
          </View>
          {currentAltAz && <><Text style={[s.sectionHint, { marginTop: 12 }]}>Live position from your location</Text><View style={s.coordRow}>
            <TouchableOpacity onPress={() => showExplanation("alt")} style={s.coordBoxTouch}><LinearGradient colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0.2)"]} style={s.coordBox}><Text style={s.coordLabel}>ALTITUDE ⓘ</Text><Text style={[s.coordValue, { color: currentAltAz.alt > 0 ? "#4ade80" : "#f87171" }]}>{currentAltAz.alt.toFixed(1)}°</Text></LinearGradient></TouchableOpacity>
            <TouchableOpacity onPress={() => showExplanation("az")} style={s.coordBoxTouch}><LinearGradient colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0.2)"]} style={s.coordBox}><Text style={s.coordLabel}>AZIMUTH ⓘ</Text><Text style={s.coordValue}>{currentAltAz.az.toFixed(1)}°</Text><Text style={s.coordSub}>{compassLabel(currentAltAz.az)}</Text></LinearGradient></TouchableOpacity>
          </View></>}
        </LinearGradient>
      </Animated.View>

      {/* Registration */}
      <Animated.View style={{ opacity: sectionAnims[1].opacity, transform: [{ translateY: sectionAnims[1].y }] }}>
        <LinearGradient colors={["rgba(255,215,0,0.06)", "rgba(10,10,30,0.8)"]} style={s.section}>
          <Text style={s.sectionTitle}>📜 Registration</Text>
          <View style={s.infoGrid}>
            <InfoRow icon="📅" label="Date" value={new Date(data.registeredAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} />
            <InfoRow icon="🎉" label="Occasion" value={data.occasion} />
            <InfoRow icon="📦" label="Package" value={data.packageType} />
            <InfoRow icon="⟡" label="Constellation" value={data.star.constellation ?? "—"} />
            <InfoRow icon="⊛" label="Type" value={data.star.isBinary ? "Binary Star ✨" : "Single Star"} />
            <InfoRow icon="✦" label="Magnitude" value={data.star.mag.toFixed(2)} />
            {data.star.spect && <InfoRow icon="◎" label="Spectral" value={data.star.spect} />}
            {distLy && <InfoRow icon="⬡" label="Distance" value={`${distLy} ly`} />}
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Visibility */}
      <Animated.View style={{ opacity: sectionAnims[3].opacity, transform: [{ translateY: sectionAnims[3].y }] }}>
        <LinearGradient colors={isVisible ? ["rgba(20,50,20,0.5)", "rgba(10,30,10,0.8)"] : ["rgba(50,20,20,0.3)", "rgba(30,10,10,0.8)"]} style={s.section}>
          <Text style={s.sectionTitle}>{isVisible ? "🟢" : "🔴"} Tonight Visibility</Text>
          <View style={[s.visBadge, isVisible ? s.visBadgeG : s.visBadgeR]}><Text style={[s.visText, isVisible ? { color: "#4ade80" } : { color: "#f87171" }]}>{isVisible ? "✨ VISIBLE NOW" : "Not visible now"}</Text></View>
          {currentAltAz && <View style={{ marginTop: 8, gap: 4 }}>
            <Text style={s.visDetail}>Altitude: <Text style={{ color: "#fff", fontWeight: "bold" }}>{currentAltAz.alt.toFixed(1)}°</Text></Text>
            <Text style={s.visDetail}>Direction: <Text style={{ color: "#fff", fontWeight: "bold" }}>{compassLabel(currentAltAz.az)} ({currentAltAz.az.toFixed(0)}°)</Text></Text>
          </View>}
          {riseInfo?.riseTime && <Text style={s.visDetail}>🌅 Next rise: <Text style={{ color: "#4ade80", fontWeight: "bold" }}>{riseInfo.riseTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text></Text>}
        </LinearGradient>
      </Animated.View>

      {/* Notifications */}
      <Animated.View style={{ opacity: sectionAnims[4].opacity, transform: [{ translateY: sectionAnims[4].y }] }}>
        <LinearGradient colors={["rgba(99,102,241,0.1)", "rgba(10,10,30,0.8)"]} style={s.section}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}><Text style={s.sectionTitle}>🔔 Star Rise Alerts</Text><Text style={{ color: "#6b7280", fontSize: 12, marginTop: 4 }}>Get notified when your star rises.</Text></View>
            <Switch value={notifyEnabled} onValueChange={toggleNotifications} trackColor={{ false: "rgba(255,255,255,0.1)", true: "rgba(255,215,0,0.3)" }} thumbColor={notifyEnabled ? "#FFD700" : "#6b7280"} />
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Action buttons */}
      <Animated.View style={{ opacity: sectionAnims[5].opacity, transform: [{ translateY: sectionAnims[5].y }] }}>
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity style={s.actionBtn} onPress={() => { playTap(); navigation.navigate("SkyMap"); }} activeOpacity={0.85}>
            <LinearGradient colors={["#FFD700", "#FFA500"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.actionBtnG}>
              <Text style={{ fontSize: 28 }}>🔭</Text><View style={{ flex: 1 }}><Text style={s.actionBtnText}>Find in Sky</Text><Text style={s.actionBtnDesc}>Interactive star map</Text></View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
        <TouchableOpacity style={s.actionBtn} onPress={() => { playTwinkle(); navigation.navigate("Star3DView", { starName: data.starName, registrationCode: data.registrationCode, registeredAt: data.registeredAt, ra: data.star.ra, dec: data.star.dec, mag: data.star.mag, constellation: data.star.constellation, spect: data.star.spect }); }} activeOpacity={0.85}>
          <LinearGradient colors={["rgba(99,102,241,0.2)", "rgba(59,62,201,0.1)"]} style={s.actionBtnG}>
            <Text style={{ fontSize: 28 }}>🌐</Text><View style={{ flex: 1 }}><Text style={[s.actionBtnText, { color: "#a5b4fc" }]}>3D Star View</Text><Text style={s.actionBtnDesc}>See your star in 3D space</Text></View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      <TouchableOpacity style={s.siteUrl} onPress={() => Linking.openURL("https://star4you.tn")}><Text style={s.siteUrlText}>🌐 star4you.tn</Text></TouchableOpacity>
      <Text style={s.copyright}>© 2026 Star4you · International Star Registry</Text>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return <View style={s.infoRow}><Text style={{ fontSize: 14, width: 22, textAlign: "center" }}>{icon}</Text><Text style={s.infoLabel}>{label}</Text><Text style={s.infoValue}>{value}</Text></View>;
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  content: { padding: 20, paddingBottom: 40, alignItems: "center" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#060612", gap: 12 },
  loadingText: { color: "#9ca3af", fontSize: 14 },
  errorText: { color: "#f87171", fontSize: 15, textAlign: "center", padding: 24 },
  starVisual: { width: 140, height: 140, alignItems: "center", justifyContent: "center", marginTop: 10, marginBottom: 10 },
  glowOuter: { position: "absolute", width: 130, height: 130, borderRadius: 65, backgroundColor: "#FFD700" },
  glowInner: { position: "absolute", width: 70, height: 70, borderRadius: 35, backgroundColor: "#FFD700" },
  starDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#FFD700", shadowColor: "#FFD700", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 20 },
  header: { alignItems: "center", marginBottom: 20, width: "100%" },
  starName: { color: "#FFD700", fontSize: 28, fontWeight: "bold", textAlign: "center", marginBottom: 6 },
  dedicatedTo: { color: "#d1d5db", fontSize: 15, marginBottom: 8 },
  codeBadge: { backgroundColor: "rgba(255,215,0,0.08)", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(255,215,0,0.2)" },
  registrationCode: { color: "#FFD700", fontFamily: "monospace", fontSize: 13, letterSpacing: 2 },
  section: { borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", borderRadius: 18, padding: 18, marginBottom: 14, width: W - 40 },
  sectionTitle: { color: "#FFD700", fontWeight: "bold", fontSize: 14, marginBottom: 4, letterSpacing: 1 },
  sectionHint: { color: "#6b7280", fontSize: 10, marginBottom: 10 },
  coordRow: { flexDirection: "row", gap: 10, marginBottom: 4 },
  coordBoxTouch: { flex: 1 },
  coordBox: { borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  coordLabel: { color: "#6b7280", fontSize: 9, letterSpacing: 1.5, fontWeight: "bold", marginBottom: 6 },
  coordValue: { color: "#fff", fontFamily: "monospace", fontSize: 15, fontWeight: "bold" },
  coordSub: { color: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace", marginTop: 2 },
  infoGrid: { gap: 2 },
  infoRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.04)", gap: 10 },
  infoLabel: { color: "#6b7280", fontSize: 13, flex: 1 },
  infoValue: { color: "#e5e7eb", fontSize: 13, fontWeight: "bold", maxWidth: "50%", textAlign: "right" },
  visBadge: { alignSelf: "flex-start", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginVertical: 8 },
  visBadgeG: { backgroundColor: "rgba(74,222,128,0.15)", borderWidth: 1, borderColor: "rgba(74,222,128,0.3)" },
  visBadgeR: { backgroundColor: "rgba(248,113,113,0.1)", borderWidth: 1, borderColor: "rgba(248,113,113,0.2)" },
  visText: { fontSize: 14, fontWeight: "bold", letterSpacing: 1 },
  visDetail: { color: "#9ca3af", fontSize: 13, lineHeight: 20 },
  actionBtn: { marginBottom: 12, borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", elevation: 5, width: W - 40 },
  actionBtnG: { flexDirection: "row", alignItems: "center", paddingVertical: 18, paddingHorizontal: 20, gap: 14 },
  actionBtnText: { color: "#000", fontWeight: "bold", fontSize: 16 },
  actionBtnDesc: { color: "rgba(0,0,0,0.5)", fontSize: 11, marginTop: 2 },
  siteUrl: { marginTop: 16, paddingVertical: 10, paddingHorizontal: 24, borderRadius: 20, backgroundColor: "rgba(255,215,0,0.06)", borderWidth: 1, borderColor: "rgba(255,215,0,0.15)" },
  siteUrlText: { color: "#FFD700", fontSize: 14, fontWeight: "600" },
  copyright: { color: "#374151", fontSize: 11, marginTop: 12, textAlign: "center" },
});
