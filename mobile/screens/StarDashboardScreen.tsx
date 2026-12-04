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
import { WebView } from "react-native-webview";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import * as Haptics from "expo-haptics";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { API_BASE } from "../config";
import { playSuccess, playTap, playTwinkle } from "../sounds";
import { COLORS, GRADIENTS, GLASS_CARD, GLASS_CARD_GOLD, NEO_GLASS, NEO_GLASS_GOLD, FONTS, SHADOWS } from "../theme";
import { useI18n } from "../i18n";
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

const { width: W, height: H } = Dimensions.get("window");
const DEG = Math.PI / 180;
const SKY_COLLAPSED_HEIGHT = H * 0.38;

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

function findNextRise(ra: number, dec: number, lat: number, lon: number): { rises: boolean; riseTime: Date | null; setTime: Date | null } {
  const now = new Date();
  let riseTime: Date | null = null;
  let setTime: Date | null = null;
  let prevAlt = raDecToAltAz(ra, dec, lat, lon, now).alt;

  for (let minutes = 10; minutes <= 24 * 60; minutes += 10) {
    const checkTime = new Date(now.getTime() + minutes * 60000);
    const { alt } = raDecToAltAz(ra, dec, lat, lon, checkTime);
    if (prevAlt <= 0 && alt > 0 && !riseTime) riseTime = checkTime;
    if (prevAlt > 0 && alt <= 0 && !setTime && riseTime) setTime = checkTime;
    prevAlt = alt;
  }
  return { rises: riseTime !== null, riseTime, setTime };
}

const COORD_EXPLANATIONS: Record<string, { title: string; text: string }> = {
  ra: {
    title: "Right Ascension (RA)",
    text: "Right Ascension is the celestial equivalent of longitude. It measures how far east a star is from the vernal equinox point, expressed in hours (0-24h).",
  },
  dec: {
    title: "Declination (Dec)",
    text: "Declination is the celestial equivalent of latitude. It measures how far north (+) or south (-) a star is from the celestial equator, expressed in degrees (±90°).",
  },
  alt: {
    title: "Altitude (Alt)",
    text: "Altitude is how high the star currently appears above your horizon, in degrees. 0° = horizon, 90° = overhead (zenith). Below 0° = not visible.",
  },
  az: {
    title: "Azimuth (Az)",
    text: "Azimuth is the compass direction to look for the star, measured in degrees from North (0°/360°). East = 90°, South = 180°, West = 270°.",
  },
  mag: {
    title: "Apparent Magnitude",
    text: "Magnitude measures star brightness. Lower = brighter. The brightest star Sirius is -1.46. Naked eye limit is about magnitude 6.",
  },
  dist: {
    title: "Distance",
    text: "The distance to this star from Earth in light-years. One light-year ≈ 9.46 trillion km. This light left the star that many years ago!",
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
  const { t, lang } = useI18n();
  const [data, setData] = useState<StarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loc, setLoc] = useState<{ lat: number; lon: number } | null>(null);
  const [currentAltAz, setCurrentAltAz] = useState<{ alt: number; az: number } | null>(null);
  const [riseInfo, setRiseInfo] = useState<{ rises: boolean; riseTime: Date | null; setTime: Date | null } | null>(null);
  const [notifyEnabled, setNotifyEnabled] = useState(false);
  const [skyExpanded, setSkyExpanded] = useState(false);
  const [skyLoading, setSkyLoading] = useState(true);

  const webViewRef = useRef<WebView>(null);

  // Animations
  const fadeIn = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(0)).current;
  const starGlow = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(30)).current;
  const skyHeightAnim = useRef(new Animated.Value(SKY_COLLAPSED_HEIGHT)).current;
  const menuOpacity = useRef(new Animated.Value(1)).current;
  const sectionAnims = Array.from({ length: 6 }, () => ({
    y: useRef(new Animated.Value(40)).current,
    opacity: useRef(new Animated.Value(0)).current,
  }));
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Build the embed URL for the sky
  const skyEmbedUrl = data
    ? `${API_BASE}/embed/sky?ra=${data.star.ra}&dec=${data.star.dec}&name=${encodeURIComponent(data.starName)}`
    : null;

  // Get location
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setLoc({ lat: position.coords.latitude, lon: position.coords.longitude });
      } else {
        setLoc({ lat: 36.81, lon: 10.18 });
      }
    })();
  }, []);

  // Fetch star data
  useEffect(() => {
    fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(code)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.star) {
          setData(d);
          playSuccess();
          runEntranceAnimations();
        } else {
          setError(d.error ?? t("dash.notFound"));
        }
      })
      .catch(() => setError(t("find.errorConnection")))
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

    Animated.loop(
      Animated.sequence([
        Animated.timing(starGlow, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(starGlow, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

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
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      playTap();
      Alert.alert(info.title, info.text);
    }
  };

  // Toggle sky expand/collapse
  const toggleSky = () => {
    if (skyExpanded) {
      // Collapse
      Animated.parallel([
        Animated.spring(skyHeightAnim, { toValue: SKY_COLLAPSED_HEIGHT, friction: 12, tension: 60, useNativeDriver: false }),
        Animated.timing(menuOpacity, { toValue: 1, duration: 300, useNativeDriver: false }),
      ]).start();
    } else {
      // Expand
      Animated.parallel([
        Animated.spring(skyHeightAnim, { toValue: H, friction: 12, tension: 60, useNativeDriver: false }),
        Animated.timing(menuOpacity, { toValue: 0, duration: 200, useNativeDriver: false }),
      ]).start();
    }
    setSkyExpanded(!skyExpanded);
  };

  // Auto-refresh notifications on screen mount
  useEffect(() => {
    refreshNotificationsIfNeeded().catch(() => {});
  }, []);

  const toggleNotifications = async (val: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          t("dash.notifyEnabled"),
          t("dash.notifyEnabledMsg", { count: String(count) }),
        );
      } catch (e: any) {
        if (e?.message === "PERMISSION_DENIED") {
          Alert.alert(t("dash.notifications"), t("dash.notifyPermission"));
        }
      }
    } else {
      await cancelPersonalizedNotifications();
      setNotifyEnabled(false);
      Alert.alert(t("dash.notifyDisabled"), t("dash.notifyDisabledMsg"));
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <LinearGradient colors={[COLORS.spaceDark, COLORS.spaceMid, COLORS.spaceDeep]} style={StyleSheet.absoluteFill} />
        <Text style={{ fontSize: 56 }}>✦</Text>
        <ActivityIndicator color={COLORS.gold} size="large" style={{ marginTop: 12 }} />
        <Text style={styles.loadingText}>{t("dash.loading")}</Text>
        <Text style={{ color: COLORS.textDim, fontSize: 11, marginTop: 4 }}>Star4you</Text>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.centered}>
        <Text style={{ fontSize: 48, marginBottom: 12 }}>🔍</Text>
        <Text style={styles.errorText}>⚠️ {error || t("dash.notFound")}</Text>
      </View>
    );
  }

  const isVisible = currentAltAz ? currentAltAz.alt > 0 : false;
  const distLy = data.star.dist ? (data.star.dist * 3.26).toFixed(0) : null;

  return (
    <View style={styles.container}>
      {/* Deep space gradient background */}
      <LinearGradient
        colors={[COLORS.spaceDark, COLORS.spaceMid, COLORS.spaceDeep]}
        style={[StyleSheet.absoluteFill, { zIndex: -1 }]}
      />

      {/* ═══ SKY VIEW — Embedded at top ═══ */}
      <Animated.View style={[styles.skyContainer, { height: skyHeightAnim }]}>
        {skyEmbedUrl && (
          <WebView
            ref={webViewRef}
            source={{ uri: skyEmbedUrl }}
            style={styles.skyWebView}
            onLoadEnd={() => setTimeout(() => setSkyLoading(false), 3000)}
            onError={() => setSkyLoading(false)}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            androidLayerType="hardware"
            allowsFullscreenVideo={false}
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            originWhitelist={["https://*", "http://*"]}
            scalesPageToFit={false}
            injectedJavaScript={`
              const meta = document.createElement('meta');
              meta.setAttribute('name', 'viewport');
              meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
              document.head.appendChild(meta);
              document.body.style.touchAction = 'none';
              document.body.style.overflow = 'hidden';
              document.body.style.margin = '0';
              document.body.style.padding = '0';
              document.documentElement.style.overflow = 'hidden';
              true;
            `}
          />
        )}

        {/* Sky loading overlay */}
        {skyLoading && (
          <View style={styles.skyLoadingOverlay}>
            <ActivityIndicator size="small" color={COLORS.gold} />
            <Text style={styles.skyLoadingText}>{t("sky.loading")}</Text>
          </View>
        )}

        {/* Star name banner on sky */}
        <View style={styles.skyStarBanner}>
          <Ionicons name="star" size={14} color={COLORS.gold} />
          <Text style={styles.skyStarBannerText}>{data.starName}</Text>
        </View>

        {/* Expand / Collapse toggle */}
        <TouchableOpacity
          style={[styles.skyToggleBtn, skyExpanded && styles.skyToggleBtnExpanded]}
          onPress={toggleSky}
          activeOpacity={0.8}
        >
          <Text style={styles.skyToggleText}>
            {skyExpanded ? "▼ Menu" : "▲ " + t("dash.skyView")}
          </Text>
        </TouchableOpacity>

        {/* Back button (only when expanded) */}
        {skyExpanded && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Text style={styles.backArrow}>{"←"}</Text>
          </TouchableOpacity>
        )}
      </Animated.View>

      {/* ═══ MENU SECTIONS ═══ */}
      <Animated.View style={[styles.menuContainer, { opacity: menuOpacity }]}>
        {!skyExpanded && (
          <ScrollView
            style={styles.menuScroll}
            contentContainerStyle={styles.menuContent}
            showsVerticalScrollIndicator={false}
          >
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

            {/* Star Name */}
            <Animated.View style={[styles.header, { opacity: fadeIn, transform: [{ translateY: headerY }] }]}>
              <Text style={styles.starName}>{data.starName}</Text>
              {data.dedicatedTo && <Text style={styles.dedicatedTo}>{t("dash.dedicatedTo", { name: data.dedicatedTo })}</Text>}
              <View style={styles.codeBadge}>
                <Text style={styles.registrationCode}>{data.registrationCode}</Text>
              </View>
            </Animated.View>

            {/* ═══ SECTION 1: Coordinates ═══ */}
            <Animated.View style={{ opacity: sectionAnims[0].opacity, transform: [{ translateY: sectionAnims[0].y }] }}>
              <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={styles.section}>
                <Text style={styles.sectionTitle}>{t("dash.coordinates")}</Text>
                <Text style={styles.sectionHint}>{t("dash.coordHint")}</Text>
                <View style={styles.coordRow}>
                  <TouchableOpacity onPress={() => showCoordExplanation("ra")} style={styles.coordBoxTouch} activeOpacity={0.7}>
                    <LinearGradient colors={[COLORS.surfaceGlass, COLORS.surfaceGlass]} style={styles.coordBox}>
                      <Text style={styles.coordLabel}>{t("dash.ra")} ⓘ</Text>
                      <Text style={styles.coordValue}>{raToHMS(data.star.ra)}</Text>
                      <Text style={styles.coordSub}>{data.star.ra.toFixed(4)}h</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => showCoordExplanation("dec")} style={styles.coordBoxTouch} activeOpacity={0.7}>
                    <LinearGradient colors={[COLORS.surfaceGlass, COLORS.surfaceGlass]} style={styles.coordBox}>
                      <Text style={styles.coordLabel}>{t("dash.dec")} ⓘ</Text>
                      <Text style={styles.coordValue}>{decToDMS(data.star.dec)}</Text>
                      <Text style={styles.coordSub}>{data.star.dec.toFixed(4)}°</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>

                {currentAltAz && (
                  <>
                    <Text style={[styles.sectionHint, { marginTop: 12 }]}>{t("dash.livePos")}</Text>
                    <View style={styles.coordRow}>
                      <TouchableOpacity onPress={() => showCoordExplanation("alt")} style={styles.coordBoxTouch} activeOpacity={0.7}>
                        <LinearGradient colors={[COLORS.surfaceGlass, COLORS.surfaceGlass]} style={styles.coordBox}>
                          <Text style={styles.coordLabel}>{t("dash.alt")} ⓘ</Text>
                          <Text style={[styles.coordValue, { color: currentAltAz.alt > 0 ? COLORS.emerald : COLORS.rose }]}>
                            {currentAltAz.alt.toFixed(1)}°
                          </Text>
                          <Text style={styles.coordSub}>{currentAltAz.alt > 0 ? t("dash.aboveHorizon") : t("dash.belowHorizon")}</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => showCoordExplanation("az")} style={styles.coordBoxTouch} activeOpacity={0.7}>
                        <LinearGradient colors={[COLORS.surfaceGlass, COLORS.surfaceGlass]} style={styles.coordBox}>
                          <Text style={styles.coordLabel}>{t("dash.az")} ⓘ</Text>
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
                <Text style={styles.sectionTitle}>{t("dash.registration")}</Text>
                <View style={styles.infoGrid}>
                  <InfoRow icon="📅" label={t("dash.regDate")} value={new Date(data.registeredAt).toLocaleDateString(lang === "ar" ? "ar-TN" : lang === "en" ? "en-US" : "fr-FR", { year: "numeric", month: "long", day: "numeric" })} />
                  <InfoRow icon="🎉" label={t("dash.occasion")} value={data.occasion} />
                  <InfoRow icon="📦" label={t("dash.package")} value={data.packageType} />
                  <InfoRow icon="⟡" label={t("dash.constellation")} value={data.star.constellation ?? "—"} />
                  <InfoRow icon="⊛" label={t("dash.type")} value={data.star.isBinary ? t("dash.binaryStar") : t("dash.singleStar")} />
                  <TouchableOpacity onPress={() => showCoordExplanation("mag")} activeOpacity={0.7}>
                    <InfoRow icon="✦" label={`${t("dash.magnitude")} ⓘ`} value={data.star.mag.toFixed(2)} />
                  </TouchableOpacity>
                  {data.star.spect && <InfoRow icon="◎" label={t("dash.spectralType")} value={data.star.spect} />}
                  {distLy && (
                    <TouchableOpacity onPress={() => showCoordExplanation("dist")} activeOpacity={0.7}>
                      <InfoRow icon="⬡" label={`${t("dash.distance")} ⓘ`} value={t("dash.lightYears", { n: distLy })} />
                    </TouchableOpacity>
                  )}
                </View>
              </LinearGradient>
            </Animated.View>

            {/* ═══ SECTION 3: Your Location ═══ */}
            <Animated.View style={{ opacity: sectionAnims[2].opacity, transform: [{ translateY: sectionAnims[2].y }] }}>
              <LinearGradient colors={[COLORS.emeraldSurface, COLORS.spaceDark]} style={styles.section}>
                <Text style={styles.sectionTitle}>{t("dash.yourLocation")}</Text>
                {loc ? (
                  <View style={styles.infoGrid}>
                    <InfoRow icon="🌍" label={t("dash.latitude")} value={`${loc.lat.toFixed(4)}°`} />
                    <InfoRow icon="🌍" label={t("dash.longitude")} value={`${loc.lon.toFixed(4)}°`} />
                  </View>
                ) : (
                  <Text style={styles.infoText}>{t("dash.gettingLocation")}</Text>
                )}
              </LinearGradient>
            </Animated.View>

            {/* ═══ SECTION 4: Tonight Visibility ═══ */}
            <Animated.View style={{ opacity: sectionAnims[3].opacity, transform: [{ translateY: sectionAnims[3].y }] }}>
              <LinearGradient
                colors={isVisible ? [COLORS.emeraldSurface, COLORS.spaceDark] : [COLORS.roseSurface, COLORS.spaceDark]}
                style={styles.section}
              >
                <Text style={styles.sectionTitle}>{isVisible ? "🟢" : "🔴"} {t("dash.visibility")}</Text>
                <View style={[styles.visibilityBadge, isVisible ? styles.visibleBadge : styles.notVisibleBadge]}>
                  <Text style={[styles.visibilityText, isVisible ? styles.visibleText : styles.notVisibleText]}>
                    {isVisible ? t("dash.visibleNow") : t("dash.notVisible")}
                  </Text>
                </View>

                {currentAltAz && (
                  <View style={styles.visibilityDetails}>
                    <Text style={styles.visDetailText}>
                      {t("dash.currentAlt")} <Text style={{ color: "#fff", fontWeight: "bold" }}>{currentAltAz.alt.toFixed(1)}°</Text>
                    </Text>
                    <Text style={styles.visDetailText}>
                      {t("dash.direction")} <Text style={{ color: "#fff", fontWeight: "bold" }}>{compassLabel(currentAltAz.az)} ({currentAltAz.az.toFixed(0)}°)</Text>
                    </Text>
                    {isVisible && (
                      <Text style={styles.visDetailText}>
                        {t("dash.lookTowards", { dir: compassLabel(currentAltAz.az), alt: currentAltAz.alt.toFixed(0) })}
                      </Text>
                    )}
                  </View>
                )}

                {riseInfo && (
                  <View style={styles.riseInfo}>
                    {riseInfo.riseTime && (
                      <Text style={styles.riseText}>
                        {t("dash.nextRise")} <Text style={{ color: COLORS.emerald, fontWeight: "bold" }}>
                          {riseInfo.riseTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </Text>
                      </Text>
                    )}
                    {riseInfo.setTime && (
                      <Text style={styles.riseText}>
                        {t("dash.setsAt")} <Text style={{ color: COLORS.rose, fontWeight: "bold" }}>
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
                    <Text style={styles.sectionTitle}>{t("dash.notifications")}</Text>
                    <Text style={styles.notifyDesc}>
                      {t("dash.notifyDesc2")}
                    </Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
                      {["☀️ " + t("dash.tagMorning"), "🌙 " + t("dash.tagEvening"), "💪 " + t("dash.tagMotivation"), "🌟 " + t("dash.tagStar"), "💭 " + t("dash.tagWisdom")].map(tag => (
                        <View key={tag} style={{ backgroundColor: "rgba(167,139,250,0.15)", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                          <Text style={{ color: COLORS.lavender, fontSize: 10, fontWeight: "600" }}>{tag}</Text>
                        </View>
                      ))}
                    </View>
                    <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 6 }}>
                      {t("dash.notifyStats", { n: String(TOTAL_MESSAGES) })}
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
                  <Text style={styles.certTitle}>{t("dash.certificate")}</Text>
                  <View style={styles.certBadge}>
                    <Text style={styles.certBadgeText}>{t("dash.certSaved")}</Text>
                  </View>
                </View>
                <View style={styles.certDivider} />
                <View style={styles.certRow}>
                  <Text style={styles.certLabel}>{t("dash.certStarName")}</Text>
                  <Text style={styles.certValue}>{data.starName}</Text>
                </View>
                <View style={styles.certRow}>
                  <Text style={styles.certLabel}>{t("dash.certCode")}</Text>
                  <Text style={styles.certValue}>{data.registrationCode}</Text>
                </View>
                <View style={styles.certRow}>
                  <Text style={styles.certLabel}>{t("dash.certCoords")}</Text>
                  <Text style={styles.certValue}>{raToHMS(data.star.ra)} / {decToDMS(data.star.dec)}</Text>
                </View>
                <View style={styles.certRow}>
                  <Text style={styles.certLabel}>{t("dash.certDate")}</Text>
                  <Text style={styles.certValue}>{new Date(data.registeredAt).toLocaleDateString()}</Text>
                </View>
                <View style={styles.certDivider} />
                <Text style={{ color: COLORS.textMuted, fontSize: 10, textAlign: "center", letterSpacing: 1, marginTop: 4 }}>
                  {t("dash.certFooter")}
                </Text>
              </View>
            </Animated.View>

            {/* ═══ ACTION BUTTONS ═══ */}
            <Animated.View style={{ opacity: sectionAnims[5].opacity, transform: [{ translateY: sectionAnims[5].y }] }}>
              {/* 3D View */}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
                    dedicatedTo: data.dedicatedTo,
                  });
                }}
                activeOpacity={0.85}
              >
                <LinearGradient colors={[COLORS.lavenderSurface, "rgba(59,62,201,0.05)"]} style={styles.actionBtnGradient}>
                  <Ionicons name="globe-outline" size={28} color={COLORS.lavender} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.actionBtnText, { color: COLORS.lavender }]}>{t("dash.star3d")}</Text>
                    <Text style={styles.actionBtnDesc}>{t("dash.star3dDesc")}</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* AR Finder */}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
                  <Ionicons name="scan-outline" size={28} color={COLORS.emerald} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.actionBtnText, { color: COLORS.emerald }]}>{t("dash.arCamera")}</Text>
                    <Text style={styles.actionBtnDesc}>{t("dash.arCameraDesc")}</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* Downloads */}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
                  <Ionicons name="cloud-download-outline" size={28} color={COLORS.gold} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.actionBtnText, { color: COLORS.gold }]}>{t("dash.downloads")}</Text>
                    <Text style={styles.actionBtnDesc}>{t("dash.downloadsDesc")}</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* Star Facts */}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  playTap();
                  navigation.navigate("StarFacts");
                }}
                activeOpacity={0.85}
              >
                <LinearGradient colors={["rgba(232,121,249,0.08)", "rgba(232,121,249,0.02)"]} style={styles.actionBtnGradient}>
                  <Ionicons name="bulb-outline" size={28} color="#E879F9" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.actionBtnText, { color: "#E879F9" }]}>{t("dash.starFacts")}</Text>
                    <Text style={styles.actionBtnDesc}>{t("dash.starFactsDesc")}</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* Star Story */}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  playTwinkle();
                  navigation.navigate("StarStory", {
                    starName: data.starName,
                    constellation: data.star.constellation,
                    registeredAt: data.registeredAt,
                    dist: data.star.dist,
                  });
                }}
                activeOpacity={0.85}
              >
                <LinearGradient colors={["rgba(251,191,36,0.08)", "rgba(251,191,36,0.02)"]} style={styles.actionBtnGradient}>
                  <MaterialCommunityIcons name="book-open-page-variant-outline" size={28} color={COLORS.gold} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.actionBtnText, { color: COLORS.gold }]}>{t("dash.starStory")}</Text>
                    <Text style={styles.actionBtnDesc}>{t("dash.starStoryDesc")}</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* Site URL */}
            <TouchableOpacity
              style={styles.siteUrl}
              onPress={() => Linking.openURL("https://starnomina.com")}
              activeOpacity={0.7}
            >
              <Text style={styles.siteUrlText}>🌐 starnomina.com</Text>
            </TouchableOpacity>

            <Text style={styles.copyright}>{t("app.copyright")}</Text>
          </ScrollView>
        )}
      </Animated.View>
    </View>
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
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.spaceDark, gap: 12 },
  loadingText: { color: COLORS.textSecondary, fontSize: 14, marginTop: 8 },
  errorText: { color: COLORS.rose, fontSize: 15, textAlign: "center", padding: 24 },

  // ── Sky container ──
  skyContainer: {
    width: W,
    backgroundColor: "#060612",
    overflow: "hidden",
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  skyWebView: {
    flex: 1,
    backgroundColor: "#060612",
  },
  skyLoadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#060612",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  skyLoadingText: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    marginTop: 8,
  },
  skyStarBanner: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 36,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.3)",
    zIndex: 20,
  },
  skyStarBannerText: {
    color: COLORS.gold,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  skyToggleBtn: {
    position: "absolute",
    bottom: 8,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.65)",
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.25)",
    zIndex: 20,
  },
  skyToggleBtnExpanded: {
    bottom: 30,
  },
  skyToggleText: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  backButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 36,
    left: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  backArrow: {
    color: "#fff",
    fontSize: 18,
  },

  // ── Menu ──
  menuContainer: { flex: 1 },
  menuScroll: { flex: 1 },
  menuContent: { padding: 20, paddingBottom: 40, alignItems: "center" },

  // Star visual
  starVisual: { width: 100, height: 100, alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 6 },
  glowOuter: { position: "absolute", width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.gold },
  glowInner: { position: "absolute", width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.gold },
  starDot: {
    width: 18, height: 18, borderRadius: 9, backgroundColor: COLORS.gold,
    shadowColor: COLORS.gold, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 20,
  },

  // Header
  header: { alignItems: "center", marginBottom: 16, width: "100%" },
  starName: { color: COLORS.gold, fontSize: 26, fontWeight: "800", textAlign: "center", marginBottom: 4, letterSpacing: 3, textShadowColor: "rgba(255,184,0,0.3)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 20 },
  dedicatedTo: { color: COLORS.textPrimary, fontSize: 14, marginBottom: 6 },
  codeBadge: {
    ...NEO_GLASS_GOLD, borderRadius: 24,
    paddingHorizontal: 18, paddingVertical: 6,
  },
  registrationCode: { color: COLORS.gold, fontFamily: FONTS.mono, fontSize: 12, letterSpacing: 2 },

  // Sections
  section: {
    ...NEO_GLASS,
    padding: 16, marginBottom: 12, width: W - 40,
  },
  sectionTitle: { color: COLORS.gold, fontWeight: "800", fontSize: 12, marginBottom: 4, letterSpacing: 2 },
  sectionHint: { color: COLORS.textMuted, fontSize: 10, marginBottom: 10, letterSpacing: 0.5 },

  // Coordinates
  coordRow: { flexDirection: "row", gap: 10, marginBottom: 4 },
  coordBoxTouch: { flex: 1 },
  coordBox: {
    borderRadius: 12, padding: 12,
    backgroundColor: COLORS.surfaceGlass,
    borderWidth: 1, borderColor: COLORS.surfaceGlassBorder,
  },
  coordLabel: { color: COLORS.textMuted, fontSize: 9, marginBottom: 4, letterSpacing: 1.5, fontWeight: "bold" },
  coordValue: { color: COLORS.white, fontFamily: FONTS.mono, fontSize: 14, fontWeight: "bold" },
  coordSub: { color: COLORS.textDim, fontSize: 9, fontFamily: FONTS.mono, marginTop: 2 },

  // Info grid
  infoGrid: { gap: 2 },
  infoRow: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 7, borderBottomWidth: 1,
    borderBottomColor: COLORS.dividerLight, gap: 10,
  },
  infoIcon: { fontSize: 13, width: 22, textAlign: "center" },
  infoLabel: { color: COLORS.textMuted, fontSize: 12, flex: 1 },
  infoValue: { color: COLORS.textPrimary, fontSize: 12, fontWeight: "bold", fontFamily: FONTS.mono, maxWidth: "50%", textAlign: "right" },
  infoText: { color: COLORS.textMuted, fontSize: 12 },

  // Visibility
  visibilityBadge: {
    alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 20, marginVertical: 6,
  },
  visibleBadge: { backgroundColor: COLORS.emeraldSurface, borderWidth: 1, borderColor: COLORS.emeraldDim },
  notVisibleBadge: { backgroundColor: COLORS.roseSurface, borderWidth: 1, borderColor: "rgba(251,113,133,0.2)" },
  visibilityText: { fontSize: 13, fontWeight: "bold", letterSpacing: 1 },
  visibleText: { color: COLORS.emerald },
  notVisibleText: { color: COLORS.rose },
  visibilityDetails: { marginTop: 6, gap: 3 },
  visDetailText: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18 },
  riseInfo: { marginTop: 8, gap: 3 },
  riseText: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18 },

  // Notification
  notifyRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  notifyDesc: { color: COLORS.textMuted, fontSize: 11, marginTop: 4, lineHeight: 16 },

  // Registration Certificate
  certSection: {
    borderWidth: 2, borderColor: COLORS.goldBorder, borderRadius: 22,
    padding: 20, marginBottom: 12, width: W - 40,
    backgroundColor: COLORS.goldSurface,
  },
  certHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  certTitle: { color: COLORS.gold, fontSize: 13, fontWeight: "800", letterSpacing: 2 },
  certBadge: {
    backgroundColor: COLORS.goldVeryDim, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: COLORS.goldBorder,
  },
  certBadgeText: { color: COLORS.gold, fontSize: 10, fontWeight: "bold", letterSpacing: 2 },
  certDivider: { width: "100%", height: 1, backgroundColor: COLORS.goldBorder, marginVertical: 8 },
  certRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  certLabel: { color: COLORS.textMuted, fontSize: 11 },
  certValue: { color: COLORS.gold, fontSize: 11, fontWeight: "bold", fontFamily: FONTS.mono, letterSpacing: 1 },

  // Action buttons — modern neo-glass
  actionBtn: {
    marginBottom: 10, overflow: "hidden",
    ...NEO_GLASS,
    ...SHADOWS.card, width: W - 40,
  },
  actionBtnGradient: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 18, paddingHorizontal: 18, gap: 12,
  },
  actionBtnEmoji: { fontSize: 28 },
  actionBtnText: { color: COLORS.spaceDark, fontWeight: "800", fontSize: 15 },
  actionBtnDesc: { color: "rgba(255,255,255,0.35)", fontSize: 11, marginTop: 2 },

  // Footer
  siteUrl: {
    marginTop: 14, paddingVertical: 8, paddingHorizontal: 22,
    borderRadius: 20, backgroundColor: COLORS.goldSurface,
    borderWidth: 1, borderColor: COLORS.goldBorder,
  },
  siteUrlText: { color: COLORS.gold, fontSize: 13, fontWeight: "600" },
  copyright: { color: COLORS.textMuted, fontSize: 10, marginTop: 10, textAlign: "center" },
});
