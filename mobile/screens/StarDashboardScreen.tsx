import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Easing,
  Dimensions,
  Alert,
  Linking,
  Platform,
  Switch,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { API_BASE } from "../config";
import { playSuccess, playTap, playTwinkle } from "../sounds";
import { COLORS, GRADIENTS, GLASS_CARD, GLASS_CARD_GOLD, FONTS } from "../theme";
import { isDemoCode, DEMO_LOOKUP_RESPONSE } from "../demoMode";
import {
  schedulePersonalizedNotifications,
  cancelPersonalizedNotifications,
  refreshNotificationsIfNeeded,
  TOTAL_MESSAGES,
  NotifUserData,
} from "../notifications";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "StarDashboard">;
  route: RouteProp<RootStackParamList, "StarDashboard">;
};

const { width: W } = Dimensions.get("window");
const DEG = Math.PI / 180;

/* ── Astronomical Helpers ── */
function raDecToAltAz(ra: number, dec: number, lat: number, lon: number, date: Date) {
  const J2000 = 2451545.0;
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - J2000) / 36525;
  const GMST = 6.697374558 + 2400.0513369 * T + 0.0000258622 * T * T;
  const LST = ((GMST + lon / 15) % 24 + 24) % 24;
  const HA = ((LST - ra + 24) % 24) * 15;
  const haRad = HA * DEG;
  const decRad = dec * DEG;
  const latRad = lat * DEG;
  const sinAlt = Math.sin(decRad) * Math.sin(latRad) + Math.cos(decRad) * Math.cos(latRad) * Math.cos(haRad);
  const alt = Math.asin(sinAlt) / DEG;
  const cosAz = (Math.sin(decRad) - Math.sin(latRad) * sinAlt) / (Math.cos(latRad) * Math.cos(Math.asin(sinAlt)));
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) / DEG;
  if (Math.sin(haRad) > 0) az = 360 - az;
  return { alt, az };
}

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

function compassLabel(az: number): string {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return dirs[Math.round(az / 22.5) % 16];
}

/** Estimate rise/set time by scanning forward */
function findNextRise(ra: number, dec: number, lat: number, lon: number): { rises: boolean; riseTime: Date | null; setTime: Date | null } {
  const now = new Date();
  let riseTime: Date | null = null;
  let setTime: Date | null = null;
  let prevAlt = raDecToAltAz(ra, dec, lat, lon, now).alt;

  for (let minutes = 10; minutes <= 24 * 60; minutes += 10) {
    const checkTime = new Date(now.getTime() + minutes * 60000);
    const { alt } = raDecToAltAz(ra, dec, lat, lon, checkTime);
    if (prevAlt <= 0 && alt > 0 && !riseTime) {
      riseTime = checkTime;
    }
    if (prevAlt > 0 && alt <= 0 && !setTime && riseTime) {
      setTime = checkTime;
    }
    prevAlt = alt;
  }
  return { rises: riseTime !== null, riseTime, setTime };
}

const COORD_EXPLANATIONS: Record<string, { title: string; text: string }> = {
  ra: {
    title: "Right Ascension (RA)",
    text: "Right Ascension is the celestial equivalent of longitude. It measures how far east a star is from the vernal equinox point, expressed in hours (0-24h). Think of it as the star's 'east-west address' on the celestial sphere.",
  },
  dec: {
    title: "Declination (Dec)",
    text: "Declination is the celestial equivalent of latitude. It measures how far north (+) or south (-) a star is from the celestial equator, expressed in degrees (±90°). Think of it as the star's 'north-south address' on the sky.",
  },
  alt: {
    title: "Altitude (Alt)",
    text: "Altitude is how high the star currently appears above your horizon, in degrees. 0° means it's on the horizon, 90° means it's directly overhead (zenith). Below 0° means the star is below the horizon and not visible.",
  },
  az: {
    title: "Azimuth (Az)",
    text: "Azimuth is the compass direction to look for the star, measured in degrees from North (0°/360°), going clockwise. East = 90°, South = 180°, West = 270°. It tells you which direction to face.",
  },
  mag: {
    title: "Apparent Magnitude",
    text: "Magnitude measures star brightness as seen from Earth. Lower = brighter. The brightest star Sirius is -1.46. Stars visible to the naked eye are up to about magnitude 6. Each step of 1 magnitude = 2.5× brightness difference.",
  },
  dist: {
    title: "Distance",
    text: "The distance to this star from Earth, measured in light-years. One light-year is about 9.46 trillion kilometers — the distance light travels in one year. This light left the star that many years ago!",
  },
};

type StarData = {
  registrationCode: string;
  starName: string;
  dedicatedTo?: string;
  dedicationDate: string;
  occasion: string;
  packageType: string;
  registeredAt: string;
  star: {
    ra: number;
    dec: number;
    mag: number;
    constellation: string | null;
    properName: string | null;
    spect: string | null;
    dist: number | null;
    isBinary: boolean;
    hipId: number | null;
  };
};

export default function StarDashboardScreen({ navigation, route }: Props) {
  const { code } = route.params;
  const [data, setData] = useState<StarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loc, setLoc] = useState<{ lat: number; lon: number } | null>(null);
  const [currentAltAz, setCurrentAltAz] = useState<{ alt: number; az: number } | null>(null);
  const [riseInfo, setRiseInfo] = useState<{ rises: boolean; riseTime: Date | null; setTime: Date | null } | null>(null);
  const [notifyEnabled, setNotifyEnabled] = useState(false);

  // Animations
  const fadeIn = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(0)).current;
  const starGlow = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(30)).current;
  const sectionAnims = Array.from({ length: 6 }, () => ({
    y: useRef(new Animated.Value(40)).current,
    opacity: useRef(new Animated.Value(0)).current,
  }));
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Get location
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setLoc({ lat: position.coords.latitude, lon: position.coords.longitude });
      } else {
        setLoc({ lat: 36.81, lon: 10.18 }); // Fallback: Tunis
      }
    })();
  }, []);

  // Fetch star data
  useEffect(() => {
    // Demo mode — use local mock data
    if (isDemoCode(code)) {
      setData(DEMO_LOOKUP_RESPONSE as any);
      playSuccess();
      runEntranceAnimations();
      setLoading(false);
      return;
    }
    fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(code)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.star) {
          setData(d);
          playSuccess();
          runEntranceAnimations();
        } else {
          setError(d.error ?? "Not found");
        }
      })
      .catch(() => setError("Connection error"))
      .finally(() => setLoading(false));
  }, [code]);

  // Update position every 30s
  useEffect(() => {
    if (!data || !loc) return;
    const update = () => {
      const pos = raDecToAltAz(data.star.ra, data.star.dec, loc.lat, loc.lon, new Date());
      setCurrentAltAz(pos);
      setRiseInfo(findNextRise(data.star.ra, data.star.dec, loc.lat, loc.lon));
    };
    update();
    const iv = setInterval(update, 30000);
    return () => clearInterval(iv);
  }, [data, loc]);

  const runEntranceAnimations = () => {
    Animated.stagger(120, [
      Animated.spring(starScale, { toValue: 1, tension: 40, friction: 5, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(headerY, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
        Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
      ...sectionAnims.map((s) =>
        Animated.parallel([
          Animated.spring(s.y, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
          Animated.timing(s.opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
        ])
      ),
    ]).start();

    // Continuous glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(starGlow, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(starGlow, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  };

  const showCoordExplanation = (key: string) => {
    const info = COORD_EXPLANATIONS[key];
    if (info) {
      playTap();
      Alert.alert(info.title, info.text);
    }
  };

  // Auto-refresh notifications on screen mount
  useEffect(() => {
    refreshNotificationsIfNeeded().catch(() => {});
  }, []);

  const toggleNotifications = async (val: boolean) => {
    if (val) {
      if (!data) return;
      try {
        const userData: NotifUserData = {
          name: data.dedicatedTo || data.starName,
          starName: data.starName,
          constellation: data.star.constellation || "le ciel",
          code: data.registrationCode,
          enabled: true,
        };
        const count = await schedulePersonalizedNotifications(userData);
        setNotifyEnabled(true);
        playSuccess();
        Alert.alert(
          "🔔 Notifications activées !",
          `${data.dedicatedTo || data.starName}, tu recevras ${count} messages personnalisés sur les 14 prochains jours.\n\n💪 Motivation · 🤗 Support · 🌟 Info étoile · 💭 Sagesse · et plus...`,
        );
      } catch (e: any) {
        if (e?.message === "PERMISSION_DENIED") {
          Alert.alert("Notifications", "Active les notifications dans les paramètres de ton téléphone.");
        }
      }
    } else {
      await cancelPersonalizedNotifications();
      setNotifyEnabled(false);
      Alert.alert("Notifications désactivées", "Tu ne recevras plus de messages. Tu peux les réactiver à tout moment.");
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text style={{ fontSize: 56 }}>⭐</Text>
        <ActivityIndicator color="#FFD700" size="large" />
        <Text style={styles.loadingText}>Locating your star in the cosmos…</Text>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.centered}>
        <Text style={{ fontSize: 48, marginBottom: 12 }}>🔍</Text>
        <Text style={styles.errorText}>⚠️ {error || "Could not load star data"}</Text>
      </View>
    );
  }

  const isVisible = currentAltAz ? currentAltAz.alt > 0 : false;
  const distLy = data.star.dist ? (data.star.dist * 3.26).toFixed(0) : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Deep space gradient background */}
      <LinearGradient
        colors={[COLORS.spaceDark, COLORS.spaceMid, COLORS.spaceDeep]}
        style={[StyleSheet.absoluteFill, { zIndex: -1 }]}
      />

      {/* Star visual */}
      <Animated.View style={[styles.starVisual, { transform: [{ scale: starScale }] }]}>
        <Animated.View
          style={[
            styles.glowOuter,
            {
              opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.2] }),
              transform: [{ scale: starGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] }) }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.glowInner,
            { opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.4] }) },
          ]}
        />
        <View style={styles.starDot} />
      </Animated.View>

      {/* Star Name — TOP */}
      <Animated.View style={[styles.header, { opacity: fadeIn, transform: [{ translateY: headerY }] }]}>
        <Text style={styles.starName}>{data.starName}</Text>
        {data.dedicatedTo && <Text style={styles.dedicatedTo}>Dedicated to {data.dedicatedTo}</Text>}
        <View style={styles.codeBadge}>
          <Text style={styles.registrationCode}>{data.registrationCode}</Text>
        </View>
      </Animated.View>

      {/* ═══ SECTION 1: Coordinates ═══ */}
      <Animated.View style={{ opacity: sectionAnims[0].opacity, transform: [{ translateY: sectionAnims[0].y }] }}>
        <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={styles.section}>
          <Text style={styles.sectionTitle}>⊕ Star Coordinates</Text>
          <Text style={styles.sectionHint}>Tap any coordinate to learn what it means</Text>
          <View style={styles.coordRow}>
            <TouchableOpacity onPress={() => showCoordExplanation("ra")} style={styles.coordBoxTouch} activeOpacity={0.7}>
              <LinearGradient colors={[COLORS.surfaceGlass, COLORS.surfaceGlass]} style={styles.coordBox}>
                <Text style={styles.coordLabel}>RIGHT ASCENSION ⓘ</Text>
                <Text style={styles.coordValue}>{raToHMS(data.star.ra)}</Text>
                <Text style={styles.coordSub}>{data.star.ra.toFixed(4)}h</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => showCoordExplanation("dec")} style={styles.coordBoxTouch} activeOpacity={0.7}>
              <LinearGradient colors={[COLORS.surfaceGlass, COLORS.surfaceGlass]} style={styles.coordBox}>
                <Text style={styles.coordLabel}>DECLINATION ⓘ</Text>
                <Text style={styles.coordValue}>{decToDMS(data.star.dec)}</Text>
                <Text style={styles.coordSub}>{data.star.dec.toFixed(4)}°</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Live Alt/Az */}
          {currentAltAz && (
            <>
              <Text style={[styles.sectionHint, { marginTop: 12 }]}>Live position from your location</Text>
              <View style={styles.coordRow}>
                <TouchableOpacity onPress={() => showCoordExplanation("alt")} style={styles.coordBoxTouch} activeOpacity={0.7}>
                  <LinearGradient colors={[COLORS.surfaceGlass, COLORS.surfaceGlass]} style={styles.coordBox}>
                    <Text style={styles.coordLabel}>ALTITUDE ⓘ</Text>
                    <Text style={[styles.coordValue, { color: currentAltAz.alt > 0 ? COLORS.emerald : COLORS.rose }]}>
                      {currentAltAz.alt.toFixed(1)}°
                    </Text>
                    <Text style={styles.coordSub}>{currentAltAz.alt > 0 ? "Above horizon" : "Below horizon"}</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => showCoordExplanation("az")} style={styles.coordBoxTouch} activeOpacity={0.7}>
                  <LinearGradient colors={[COLORS.surfaceGlass, COLORS.surfaceGlass]} style={styles.coordBox}>
                    <Text style={styles.coordLabel}>AZIMUTH ⓘ</Text>
                    <Text style={styles.coordValue}>{currentAltAz.az.toFixed(1)}°</Text>
                    <Text style={styles.coordSub}>{compassLabel(currentAltAz.az)}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </>
          )}
        </LinearGradient>
      </Animated.View>

      {/* ═══ SECTION 2: Registration Info ═══ */}
      <Animated.View style={{ opacity: sectionAnims[1].opacity, transform: [{ translateY: sectionAnims[1].y }] }}>
        <LinearGradient colors={[COLORS.goldSurface, COLORS.spaceDark]} style={styles.section}>
          <Text style={styles.sectionTitle}>📜 Registration</Text>
          <View style={styles.infoGrid}>
            <InfoRow icon="📅" label="Registration Date" value={new Date(data.registeredAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} />
            <InfoRow icon="🎉" label="Occasion" value={data.occasion} />
            <InfoRow icon="📦" label="Package" value={data.packageType} />
            <InfoRow icon="⟡" label="Constellation" value={data.star.constellation ?? "—"} />
            <InfoRow icon="⊛" label="Type" value={data.star.isBinary ? "Binary Star ✨" : "Single Star"} />
            <TouchableOpacity onPress={() => showCoordExplanation("mag")} activeOpacity={0.7}>
              <InfoRow icon="✦" label="Magnitude ⓘ" value={data.star.mag.toFixed(2)} />
            </TouchableOpacity>
            {data.star.spect && <InfoRow icon="◎" label="Spectral Type" value={data.star.spect} />}
            {distLy && (
              <TouchableOpacity onPress={() => showCoordExplanation("dist")} activeOpacity={0.7}>
                <InfoRow icon="⬡" label="Distance ⓘ" value={`${distLy} light-years`} />
              </TouchableOpacity>
            )}
          </View>
        </LinearGradient>
      </Animated.View>

      {/* ═══ SECTION 3: Your Location ═══ */}
      <Animated.View style={{ opacity: sectionAnims[2].opacity, transform: [{ translateY: sectionAnims[2].y }] }}>
        <LinearGradient colors={[COLORS.emeraldSurface, COLORS.spaceDark]} style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Your Location</Text>
          {loc ? (
            <View style={styles.infoGrid}>
              <InfoRow icon="🌍" label="Latitude" value={`${loc.lat.toFixed(4)}°`} />
              <InfoRow icon="🌍" label="Longitude" value={`${loc.lon.toFixed(4)}°`} />
            </View>
          ) : (
            <Text style={styles.infoText}>Getting location…</Text>
          )}
        </LinearGradient>
      </Animated.View>

      {/* ═══ SECTION 4: Tonight Visibility ═══ */}
      <Animated.View style={{ opacity: sectionAnims[3].opacity, transform: [{ translateY: sectionAnims[3].y }] }}>
        <LinearGradient
          colors={isVisible ? [COLORS.emeraldSurface, COLORS.spaceDark] : [COLORS.roseSurface, COLORS.spaceDark]}
          style={styles.section}
        >
          <Text style={styles.sectionTitle}>{isVisible ? "🟢" : "🔴"} Tonight Visibility</Text>

          <View style={[styles.visibilityBadge, isVisible ? styles.visibleBadge : styles.notVisibleBadge]}>
            <Text style={[styles.visibilityText, isVisible ? styles.visibleText : styles.notVisibleText]}>
              {isVisible ? "✨ VISIBLE NOW" : "Not visible right now"}
            </Text>
          </View>

          {currentAltAz && (
            <View style={styles.visibilityDetails}>
              <Text style={styles.visDetailText}>
                Current altitude: <Text style={{ color: "#fff", fontWeight: "bold" }}>{currentAltAz.alt.toFixed(1)}°</Text>
              </Text>
              <Text style={styles.visDetailText}>
                Direction: <Text style={{ color: "#fff", fontWeight: "bold" }}>{compassLabel(currentAltAz.az)} ({currentAltAz.az.toFixed(0)}°)</Text>
              </Text>
              {isVisible && (
                <Text style={styles.visDetailText}>
                  💡 Look towards <Text style={{ color: COLORS.gold, fontWeight: "bold" }}>{compassLabel(currentAltAz.az)}</Text>, about <Text style={{ color: COLORS.gold, fontWeight: "bold" }}>{currentAltAz.alt.toFixed(0)}°</Text> above the horizon.
                </Text>
              )}
            </View>
          )}

          {riseInfo && (
            <View style={styles.riseInfo}>
              {riseInfo.riseTime && (
                <Text style={styles.riseText}>
                  🌅 Next rise: <Text style={{ color: COLORS.emerald, fontWeight: "bold" }}>
                    {riseInfo.riseTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </Text>
                </Text>
              )}
              {riseInfo.setTime && (
                <Text style={styles.riseText}>
                  🌇 Sets at: <Text style={{ color: COLORS.rose, fontWeight: "bold" }}>
                    {riseInfo.setTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </Text>
                </Text>
              )}
            </View>
          )}
        </LinearGradient>
      </Animated.View>

      {/* ═══ SECTION 5: Personalized Notifications ═══ */}
      <Animated.View style={{ opacity: sectionAnims[4].opacity, transform: [{ translateY: sectionAnims[4].y }] }}>
        <LinearGradient colors={[COLORS.lavenderSurface, "rgba(10,10,30,0.8)"]} style={styles.section}>
          <View style={styles.notifyRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>🔔 Messages Personnalisés</Text>
              <Text style={styles.notifyDesc}>
                {data?.dedicatedTo || data?.starName} recevra des messages de motivation, support, infos sur son étoile et plus.
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
                {["💪 Motivation", "🤗 Support", "🎉 Joie", "🌟 Étoile", "🔭 Astro", "💭 Sagesse"].map(tag => (
                  <View key={tag} style={{ backgroundColor: "rgba(167,139,250,0.15)", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                    <Text style={{ color: COLORS.lavender, fontSize: 10, fontWeight: "600" }}>{tag}</Text>
                  </View>
                ))}
              </View>
              <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 6 }}>
                {TOTAL_MESSAGES} messages uniques · 2-3 par jour · 14 jours
              </Text>
            </View>
            <Switch
              value={notifyEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: "rgba(255,255,255,0.1)", true: COLORS.lavenderSurface }}
              thumbColor={notifyEnabled ? COLORS.lavender : COLORS.textMuted}
            />
          </View>
        </LinearGradient>
      </Animated.View>

      {/* ═══ REGISTRATION CERTIFICATE ═══ */}
      <Animated.View style={{ opacity: sectionAnims[5].opacity, transform: [{ translateY: sectionAnims[5].y }] }}>
        <View style={styles.certSection}>
          <View style={styles.certHeader}>
            <Text style={styles.certTitle}>📜 CERTIFICATE</Text>
            <View style={styles.certBadge}>
              <Text style={styles.certBadgeText}>✓ SAVED</Text>
            </View>
          </View>
          <View style={styles.certDivider} />
          <View style={styles.certRow}>
            <Text style={styles.certLabel}>Star Name</Text>
            <Text style={styles.certValue}>{data.starName}</Text>
          </View>
          <View style={styles.certRow}>
            <Text style={styles.certLabel}>Code</Text>
            <Text style={styles.certValue}>{data.registrationCode}</Text>
          </View>
          <View style={styles.certRow}>
            <Text style={styles.certLabel}>Coordinates</Text>
            <Text style={styles.certValue}>{raToHMS(data.star.ra)} / {decToDMS(data.star.dec)}</Text>
          </View>
          <View style={styles.certRow}>
            <Text style={styles.certLabel}>Registered</Text>
            <Text style={styles.certValue}>{new Date(data.registeredAt).toLocaleDateString()}</Text>
          </View>
          <View style={styles.certDivider} />
          <Text style={{ color: COLORS.textMuted, fontSize: 10, textAlign: "center", letterSpacing: 1, marginTop: 4 }}>
            INTERNATIONAL STAR REGISTRY · STAR4YOU.TN
          </Text>
        </View>
      </Animated.View>

      {/* ═══ ACTION BUTTONS ═══ */}
      <Animated.View style={{ opacity: sectionAnims[5].opacity, transform: [{ translateY: sectionAnims[5].y }] }}>
        {/* Sky View / AR Finder */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              playTap();
              navigation.navigate("SkyView", {
                highlightRa: data.star.ra,
                highlightDec: data.star.dec,
                highlightName: data.starName,
              });
            }}
            activeOpacity={0.85}
          >
            <LinearGradient colors={[COLORS.gold, COLORS.goldLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.actionBtnGradient}>
              <Text style={styles.actionBtnEmoji}>🔭</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.actionBtnText}>Find in Sky</Text>
                <Text style={styles.actionBtnDesc}>Point your phone and follow the guide</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* 3D View */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            playTwinkle();
            navigation.navigate("Star3DView", {
              starName: data.starName,
              registrationCode: data.registrationCode,
              registeredAt: data.registeredAt,
              ra: data.star.ra,
              dec: data.star.dec,
              mag: data.star.mag,
              constellation: data.star.constellation,
              spect: data.star.spect,
            });
          }}
          activeOpacity={0.85}
        >
          <LinearGradient colors={[COLORS.lavenderSurface, "rgba(59,62,201,0.05)"]} style={styles.actionBtnGradient}>
            <Text style={styles.actionBtnEmoji}>🌐</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionBtnText, { color: COLORS.lavender }]}>3D Star View</Text>
              <Text style={styles.actionBtnDesc}>See your star in 3D space</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* AR Finder */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            playTap();
            navigation.navigate("ARFinder", {
              code: data.registrationCode,
              starName: data.starName,
              ra: data.star.ra,
              dec: data.star.dec,
            });
          }}
          activeOpacity={0.85}
        >
          <LinearGradient colors={[COLORS.emeraldSurface, "rgba(16,185,129,0.03)"]} style={styles.actionBtnGradient}>
            <Text style={styles.actionBtnEmoji}>📷</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionBtnText, { color: COLORS.emerald }]}>AR Camera Mode</Text>
              <Text style={styles.actionBtnDesc}>Use camera to locate your star</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Downloads — Certificate, Map, Card */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            playTap();
            navigation.navigate("Downloads", {
              starName: data.starName,
              registrationCode: data.registrationCode,
              registeredAt: data.registeredAt,
              ra: data.star.ra,
              dec: data.star.dec,
              mag: data.star.mag,
              constellation: data.star.constellation,
              spect: data.star.spect,
              dedicatedTo: data.dedicatedTo,
            });
          }}
          activeOpacity={0.85}
        >
          <LinearGradient colors={[COLORS.goldSurface, "rgba(255,184,0,0.03)"]} style={styles.actionBtnGradient}>
            <Text style={styles.actionBtnEmoji}>📥</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionBtnText, { color: COLORS.gold }]}>Downloads</Text>
              <Text style={styles.actionBtnDesc}>Certificate, Star Map & Star Card</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Star Facts */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            playTap();
            navigation.navigate("StarFacts");
          }}
          activeOpacity={0.85}
        >
          <LinearGradient colors={["rgba(232,121,249,0.08)", "rgba(232,121,249,0.02)"]} style={styles.actionBtnGradient}>
            <Text style={styles.actionBtnEmoji}>💡</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionBtnText, { color: "#E879F9" }]}>Star Facts & Guide</Text>
              <Text style={styles.actionBtnDesc}>Daily facts & constellation guide</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      {/* Site URL */}
      <TouchableOpacity
        style={styles.siteUrl}
        onPress={() => Linking.openURL("https://star4you.tn")}
        activeOpacity={0.7}
      >
        <Text style={styles.siteUrlText}>🌐 star4you.tn</Text>
      </TouchableOpacity>

      <Text style={styles.copyright}>© 2026 Star4you · International Star Registry</Text>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.spaceDark },
  content: { padding: 20, paddingBottom: 40, alignItems: "center" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.spaceDark, gap: 12 },
  loadingText: { color: COLORS.textSecondary, fontSize: 14, marginTop: 8 },
  errorText: { color: COLORS.rose, fontSize: 15, textAlign: "center", padding: 24 },

  // Star visual
  starVisual: { width: 140, height: 140, alignItems: "center", justifyContent: "center", marginTop: 10, marginBottom: 10 },
  glowOuter: { position: "absolute", width: 130, height: 130, borderRadius: 65, backgroundColor: COLORS.gold },
  glowInner: { position: "absolute", width: 70, height: 70, borderRadius: 35, backgroundColor: COLORS.gold },
  starDot: {
    width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.gold,
    shadowColor: COLORS.gold, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 20,
  },

  // Header
  header: { alignItems: "center", marginBottom: 20, width: "100%" },
  starName: { color: COLORS.gold, fontSize: 28, fontWeight: "bold", textAlign: "center", marginBottom: 6, letterSpacing: 2.5 },
  dedicatedTo: { color: COLORS.textPrimary, fontSize: 15, marginBottom: 8 },
  codeBadge: {
    ...GLASS_CARD_GOLD, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 6,
  },
  registrationCode: { color: COLORS.gold, fontFamily: FONTS.mono, fontSize: 13, letterSpacing: 2 },

  // Sections – glassmorphism
  section: {
    ...GLASS_CARD,
    padding: 18, marginBottom: 14, width: W - 40,
  },
  sectionTitle: { color: COLORS.gold, fontWeight: "bold", fontSize: 13, marginBottom: 4, letterSpacing: 2 },
  sectionHint: { color: COLORS.textMuted, fontSize: 10, marginBottom: 10, letterSpacing: 0.5 },

  // Coordinates
  coordRow: { flexDirection: "row", gap: 10, marginBottom: 4 },
  coordBoxTouch: { flex: 1 },
  coordBox: {
    borderRadius: 12, padding: 14,
    backgroundColor: COLORS.surfaceGlass,
    borderWidth: 1, borderColor: COLORS.surfaceGlassBorder,
  },
  coordLabel: { color: COLORS.textMuted, fontSize: 9, marginBottom: 6, letterSpacing: 1.5, fontWeight: "bold" },
  coordValue: { color: COLORS.white, fontFamily: FONTS.mono, fontSize: 15, fontWeight: "bold" },
  coordSub: { color: COLORS.textDim, fontSize: 10, fontFamily: FONTS.mono, marginTop: 2 },

  // Info grid
  infoGrid: { gap: 2 },
  infoRow: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 8, borderBottomWidth: 1,
    borderBottomColor: COLORS.dividerLight, gap: 10,
  },
  infoIcon: { fontSize: 14, width: 22, textAlign: "center" },
  infoLabel: { color: COLORS.textMuted, fontSize: 13, flex: 1 },
  infoValue: { color: COLORS.textPrimary, fontSize: 13, fontWeight: "bold", fontFamily: FONTS.mono, maxWidth: "50%", textAlign: "right" },
  infoText: { color: COLORS.textMuted, fontSize: 13 },

  // Visibility
  visibilityBadge: {
    alignSelf: "flex-start", paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 20, marginVertical: 8,
  },
  visibleBadge: { backgroundColor: COLORS.emeraldSurface, borderWidth: 1, borderColor: COLORS.emeraldDim },
  notVisibleBadge: { backgroundColor: COLORS.roseSurface, borderWidth: 1, borderColor: "rgba(251,113,133,0.2)" },
  visibilityText: { fontSize: 14, fontWeight: "bold", letterSpacing: 1 },
  visibleText: { color: COLORS.emerald },
  notVisibleText: { color: COLORS.rose },
  visibilityDetails: { marginTop: 8, gap: 4 },
  visDetailText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },
  riseInfo: { marginTop: 10, gap: 4 },
  riseText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },

  // Notification – lavender accent
  notifyRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  notifyDesc: { color: COLORS.textMuted, fontSize: 12, marginTop: 4, lineHeight: 18 },

  // Registration Certificate
  certSection: {
    borderWidth: 2, borderColor: COLORS.goldBorder, borderRadius: 18,
    padding: 20, marginBottom: 14, width: W - 40,
    backgroundColor: COLORS.goldSurface,
  },
  certHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  certTitle: { color: COLORS.gold, fontSize: 14, fontWeight: "bold", letterSpacing: 2 },
  certBadge: {
    backgroundColor: COLORS.goldVeryDim, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: COLORS.goldBorder,
  },
  certBadgeText: { color: COLORS.gold, fontSize: 10, fontWeight: "bold", letterSpacing: 2 },
  certDivider: { width: "100%", height: 1, backgroundColor: COLORS.goldBorder, marginVertical: 10 },
  certRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  certLabel: { color: COLORS.textMuted, fontSize: 12 },
  certValue: { color: COLORS.gold, fontSize: 12, fontWeight: "bold", fontFamily: FONTS.mono, letterSpacing: 1 },

  // Action buttons
  actionBtn: {
    marginBottom: 12, overflow: "hidden",
    ...GLASS_CARD,
    elevation: 5, width: W - 40,
  },
  actionBtnGradient: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 18, paddingHorizontal: 20, gap: 14,
  },
  actionBtnEmoji: { fontSize: 28 },
  actionBtnText: { color: COLORS.spaceDark, fontWeight: "bold", fontSize: 16 },
  actionBtnDesc: { color: "rgba(0,0,0,0.5)", fontSize: 11, marginTop: 2 },

  // Footer
  siteUrl: {
    marginTop: 16, paddingVertical: 10, paddingHorizontal: 24,
    borderRadius: 20, backgroundColor: COLORS.goldSurface,
    borderWidth: 1, borderColor: COLORS.goldBorder,
  },
  siteUrlText: { color: COLORS.gold, fontSize: 14, fontWeight: "600" },
  copyright: { color: COLORS.textMuted, fontSize: 11, marginTop: 12, textAlign: "center" },
});
