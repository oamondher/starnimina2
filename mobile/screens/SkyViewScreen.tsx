import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Modal,
  ScrollView,
  Animated,
  Easing,
  StatusBar,
  Platform,
} from "react-native";
import { Magnetometer, Accelerometer } from "expo-sensors";
import * as Location from "expo-location";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { SKY_CATALOG, CatalogStar } from "../skyCatalog";
import { playTap, playSuccess, playTwinkle } from "../sounds";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "SkyView">;
  route: { params?: { highlightRa?: number; highlightDec?: number; highlightName?: string } };
};

const { width: W, height: H } = Dimensions.get("window");
const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const FOV = 90; // field of view in degrees
const FOV_RAD = FOV * DEG;
const HALF_FOV = FOV / 2;

/* ══════════════════════════════════════════════════════
   Astronomical helpers
   ══════════════════════════════════════════════════════ */

/** Convert RA/Dec → Altitude/Azimuth for a given observer */
function raDecToAltAz(
  ra: number, dec: number, lat: number, lon: number, date: Date,
): { alt: number; az: number } {
  const J2000 = 2451545.0;
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - J2000) / 36525;
  const GMST = 6.697374558 + 2400.0513369 * T + 0.0000258622 * T * T;
  const LST = ((GMST + lon / 15) % 24 + 24) % 24;
  const HA = ((LST - ra + 24) % 24) * 15;

  const haRad = HA * DEG;
  const decRad = dec * DEG;
  const latRad = lat * DEG;

  const sinAlt =
    Math.sin(decRad) * Math.sin(latRad) +
    Math.cos(decRad) * Math.cos(latRad) * Math.cos(haRad);
  const alt = Math.asin(sinAlt) * RAD;

  const cosAz =
    (Math.sin(decRad) - Math.sin(latRad) * sinAlt) /
    (Math.cos(latRad) * Math.cos(alt * DEG));
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) * RAD;
  if (Math.sin(haRad) > 0) az = 360 - az;

  return { alt, az };
}

/** RA h → hh mm ss */
function raToHMS(ra: number): string {
  const h = Math.floor(ra);
  const m = Math.floor((ra - h) * 60);
  const s = ((ra - h - m / 60) * 3600).toFixed(1);
  return `${h}h ${m}m ${s}s`;
}

/** Dec ° → ±dd° mm′ ss″ */
function decToDMS(dec: number): string {
  const sign = dec >= 0 ? "+" : "-";
  const d = Math.abs(dec);
  const deg = Math.floor(d);
  const min = Math.floor((d - deg) * 60);
  const sec = ((d - deg - min / 60) * 3600).toFixed(0);
  return `${sign}${deg}° ${min}′ ${sec}″`;
}

/** Angular distance between two Az/Alt positions */
function angDist(az1: number, alt1: number, az2: number, alt2: number): number {
  const dAz = (az2 - az1) * DEG;
  const a1 = alt1 * DEG;
  const a2 = alt2 * DEG;
  return Math.acos(
    Math.max(-1, Math.min(1,
      Math.sin(a1) * Math.sin(a2) + Math.cos(a1) * Math.cos(a2) * Math.cos(dAz),
    )),
  ) * RAD;
}

/** LPF (low-pass filter) for smooth sensor values */
function lpf(prev: number, next: number, alpha: number): number {
  return prev + alpha * (next - prev);
}

/** Handle compass wrap-around for smooth filtering */
function lpfAngle(prev: number, next: number, alpha: number): number {
  let diff = next - prev;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return ((prev + alpha * diff) % 360 + 360) % 360;
}

/* compass direction label */
function compassLabel(az: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(az / 45) % 8];
}

/* ══════════════════════════════════════════════════════
   Component
   ══════════════════════════════════════════════════════ */

interface VisibleStar extends CatalogStar {
  screenX: number;
  screenY: number;
  alt: number;
  az: number;
  displaySize: number;
}

export default function SkyViewScreen({ navigation, route }: Props) {
  // Highlight target star (from StarDashboard)
  const highlightRa = route.params?.highlightRa;
  const highlightDec = route.params?.highlightDec;
  const highlightName = route.params?.highlightName;
  const hasTarget = highlightRa !== undefined && highlightDec !== undefined;

  // Sensor state
  const [loc, setLoc] = useState<{ lat: number; lon: number } | null>(null);
  const [deviceAz, setDeviceAz] = useState(0);
  const [deviceAlt, setDeviceAlt] = useState(45);
  const [ready, setReady] = useState(false);
  const [selectedStar, setSelectedStar] = useState<VisibleStar | null>(null);
  const [targetLocked, setTargetLocked] = useState(false);

  // Target guide animation
  const targetPulse = useRef(new Animated.Value(1)).current;
  const targetGlow = useRef(new Animated.Value(0)).current;

  // Smoothed sensor refs
  const azRef = useRef(0);
  const altRef = useRef(45);
  const frameRef = useRef(0);

  // Animations
  const fadeIn = useRef(new Animated.Value(0)).current;
  const hudSlide = useRef(new Animated.Value(30)).current;
  const compassRotation = useRef(new Animated.Value(0)).current;
  const starModalScale = useRef(new Animated.Value(0)).current;
  const starModalOpacity = useRef(new Animated.Value(0)).current;

  /* ── Permissions ── */
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          setLoc({ lat: position.coords.latitude, lon: position.coords.longitude });
        } else {
          // Fallback: Tunis
          setLoc({ lat: 36.81, lon: 10.18 });
        }
      } catch (err) {
        console.warn("Location error:", err);
        // Fallback: Tunis
        setLoc({ lat: 36.81, lon: 10.18 });
      }
    })();
  }, []);

  /* ── Sensor subscriptions ── */
  useEffect(() => {
    if (!loc) return;

    let magSub: any = null;
    let accSub: any = null;
    let loop: ReturnType<typeof setInterval> | null = null;

    const startSensors = async () => {
      try {
        // Check sensor availability first
        const magAvail = await Magnetometer.isAvailableAsync().catch(() => false);
        const accAvail = await Accelerometer.isAvailableAsync().catch(() => false);

        if (magAvail) {
          Magnetometer.setUpdateInterval(50);
          magSub = Magnetometer.addListener((data) => {
            let heading = Math.atan2(data.y, data.x) * RAD;
            heading = (heading + 360) % 360;
            azRef.current = lpfAngle(azRef.current, heading, 0.15);
          });
        }

        if (accAvail) {
          Accelerometer.setUpdateInterval(50);
          accSub = Accelerometer.addListener((data) => {
            const pitch = Math.atan2(data.y, Math.sqrt(data.x * data.x + data.z * data.z)) * RAD;
            altRef.current = lpf(altRef.current, pitch, 0.15);
          });
        }

        // Animation loop to push smoothed values into state at ~30fps
        loop = setInterval(() => {
          setDeviceAz(azRef.current);
          setDeviceAlt(altRef.current);
        }, 33);

        setReady(true);
        playTwinkle();

        // Entrance animations
        Animated.parallel([
          Animated.timing(fadeIn, { toValue: 1, duration: 800, useNativeDriver: true }),
          Animated.spring(hudSlide, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        ]).start();
      } catch (err) {
        console.warn("Sensor init error:", err);
        // Still show the sky view even without sensors
        setReady(true);
        Animated.timing(fadeIn, { toValue: 1, duration: 800, useNativeDriver: true }).start();
      }
    };

    startSensors();

    return () => {
      if (magSub) magSub.remove();
      if (accSub) accSub.remove();
      if (loop) clearInterval(loop);
    };
  }, [loc]);

  /* ── Target star guide pulse animation ── */
  useEffect(() => {
    if (!hasTarget) return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(targetPulse, { toValue: 1.3, duration: 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(targetPulse, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(targetGlow, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(targetGlow, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, [hasTarget]);

  /* ── Compute target star position ── */
  const targetInfo = useMemo(() => {
    if (!hasTarget || !loc) return null;
    const now = new Date();
    const { alt, az } = raDecToAltAz(highlightRa!, highlightDec!, loc.lat, loc.lon, now);

    let dAz = az - deviceAz;
    if (dAz > 180) dAz -= 360;
    if (dAz < -180) dAz += 360;
    const dAlt = alt - deviceAlt;

    const screenX = W / 2 + (dAz / HALF_FOV) * (W / 2);
    const screenY = H / 2 - (dAlt / HALF_FOV) * (H / 2);
    const dist = angDist(deviceAz, deviceAlt, az, alt);
    const onScreen = screenX > -50 && screenX < W + 50 && screenY > -50 && screenY < H + 50;

    // Direction guidance
    let guidance = "";
    if (dist > 5) {
      const parts: string[] = [];
      if (dAlt > 10) parts.push("UP ↑");
      else if (dAlt < -10) parts.push("DOWN ↓");
      if (dAz > 10) parts.push("RIGHT →");
      else if (dAz < -10) parts.push("LEFT ←");
      guidance = parts.join(" · ") || "Almost there…";
    } else {
      guidance = "⭐ STAR FOUND!";
    }

    return { alt, az, screenX, screenY, dist, onScreen, guidance };
  }, [hasTarget, loc, deviceAz, deviceAlt, highlightRa, highlightDec]);

  // Track lock-on
  useEffect(() => {
    if (targetInfo && targetInfo.dist < 5 && !targetLocked) {
      setTargetLocked(true);
      playSuccess();
    } else if (targetInfo && targetInfo.dist >= 10) {
      setTargetLocked(false);
    }
  }, [targetInfo?.dist, targetLocked]);

  /* ── Compute visible stars ── */
  const visibleStars = useMemo(() => {
    if (!loc) return [];
    const now = new Date();
    const result: VisibleStar[] = [];

    for (const star of SKY_CATALOG) {
      const { alt, az } = raDecToAltAz(star.ra, star.dec, loc.lat, loc.lon, now);
      if (alt < -5) continue; // below horizon

      const dist = angDist(deviceAz, deviceAlt, az, alt);
      if (dist > HALF_FOV * 1.2) continue; // outside FOV with margin

      // Project onto screen
      let dAz = az - deviceAz;
      if (dAz > 180) dAz -= 360;
      if (dAz < -180) dAz += 360;
      const dAlt = alt - deviceAlt;

      const screenX = W / 2 + (dAz / HALF_FOV) * (W / 2);
      const screenY = H / 2 - (dAlt / HALF_FOV) * (H / 2);

      // Size based on magnitude (brighter = bigger)
      const magClamped = Math.max(-1.5, Math.min(5, star.mag));
      const displaySize = Math.max(2, 10 - magClamped * 1.5);

      result.push({ ...star, screenX, screenY, alt, az, displaySize });
    }

    return result;
  }, [loc, deviceAz, deviceAlt]);

  /* ── Star tap handler ── */
  const handleStarTap = useCallback((star: VisibleStar) => {
    playTap();
    setSelectedStar(star);
    starModalScale.setValue(0.5);
    starModalOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(starModalScale, { toValue: 1, tension: 80, friction: 8, useNativeDriver: true }),
      Animated.timing(starModalOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
  }, []);

  const closeModal = useCallback(() => {
    Animated.parallel([
      Animated.timing(starModalScale, { toValue: 0.8, duration: 150, useNativeDriver: true }),
      Animated.timing(starModalOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => setSelectedStar(null));
  }, []);

  /* ── Loading ── */
  if (!loc || !ready) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <Animated.View style={[styles.loadingContent]}>
          <View style={styles.spinnerOuter}>
            <View style={styles.spinnerInner} />
          </View>
          <Text style={styles.loadingText}>Calibrating sensors…</Text>
          <Text style={styles.loadingSubtext}>Point your phone at the sky</Text>
        </Animated.View>
      </View>
    );
  }

  const compassDir = compassLabel(deviceAz);

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* Deep space background */}
      <LinearGradient
        colors={["#020210", "#060620", "#0a0a30", "#060615"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {/* Subtle grid lines */}
      <View style={styles.gridContainer} pointerEvents="none">
        {[0.25, 0.5, 0.75].map((f) => (
          <View key={`h${f}`} style={[styles.gridLine, styles.gridH, { top: H * f }]} />
        ))}
        {[0.25, 0.5, 0.75].map((f) => (
          <View key={`v${f}`} style={[styles.gridLine, styles.gridV, { left: W * f }]} />
        ))}
      </View>

      {/* Horizon line */}
      {deviceAlt < HALF_FOV && deviceAlt > -HALF_FOV && (
        <View
          style={[
            styles.horizonLine,
            { top: H / 2 + (deviceAlt / HALF_FOV) * (H / 2) },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.horizonLabel}>─ HORIZON ─</Text>
        </View>
      )}

      {/* ★ Stars ★ */}
      {visibleStars.map((star) => {
        const inBounds =
          star.screenX > -20 && star.screenX < W + 20 &&
          star.screenY > -20 && star.screenY < H + 20;
        if (!inBounds) return null;

        const bright = star.mag < 1.5;
        const veryBright = star.mag < 0.5;

        return (
          <TouchableOpacity
            key={star.id}
            activeOpacity={0.7}
            onPress={() => handleStarTap(star)}
            style={[
              styles.starTouchable,
              {
                left: star.screenX - 20,
                top: star.screenY - 20,
              },
            ]}
          >
            {/* Outer glow for bright stars */}
            {bright && (
              <View
                style={[
                  styles.starGlow,
                  {
                    width: star.displaySize * (veryBright ? 6 : 4),
                    height: star.displaySize * (veryBright ? 6 : 4),
                    borderRadius: star.displaySize * 3,
                    backgroundColor: star.color,
                    opacity: veryBright ? 0.15 : 0.08,
                    left: 20 - (star.displaySize * (veryBright ? 3 : 2)),
                    top: 20 - (star.displaySize * (veryBright ? 3 : 2)),
                  },
                ]}
              />
            )}
            {/* Diffraction spikes for very bright stars */}
            {veryBright && (
              <>
                <View
                  style={[
                    styles.spike,
                    styles.spikeH,
                    {
                      width: star.displaySize * 5,
                      left: 20 - star.displaySize * 2.5,
                      top: 19.5,
                      backgroundColor: star.color,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.spike,
                    styles.spikeV,
                    {
                      height: star.displaySize * 5,
                      top: 20 - star.displaySize * 2.5,
                      left: 19.5,
                      backgroundColor: star.color,
                    },
                  ]}
                />
              </>
            )}
            {/* Star dot */}
            <View
              style={[
                styles.starDot,
                {
                  width: star.displaySize,
                  height: star.displaySize,
                  borderRadius: star.displaySize / 2,
                  backgroundColor: star.color,
                  left: 20 - star.displaySize / 2,
                  top: 20 - star.displaySize / 2,
                  shadowColor: star.color,
                  shadowRadius: star.displaySize * 2,
                },
              ]}
            />
            {/* Label for bright stars */}
            {star.mag < 2.0 && (
              <Text
                style={[
                  styles.starLabel,
                  {
                    left: 20 + star.displaySize / 2 + 4,
                    top: 20 - 7,
                    color: star.color,
                  },
                ]}
                numberOfLines={1}
              >
                {star.name}
              </Text>
            )}
          </TouchableOpacity>
        );
      })}

      {/* ═══ HUD Overlays ═══ */}
      <Animated.View
        style={[styles.hudTop, { opacity: fadeIn, transform: [{ translateY: hudSlide }] }]}
        pointerEvents="box-none"
      >
        {/* Compass */}
        <View style={styles.compassContainer}>
          <LinearGradient
            colors={["rgba(0,0,0,0.6)", "rgba(0,0,0,0.3)"]}
            style={styles.compassBg}
          >
            <Text style={styles.compassDir}>{compassDir}</Text>
            <Text style={styles.compassDeg}>{Math.round(deviceAz)}°</Text>
          </LinearGradient>
        </View>

        {/* Back button */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => { playTap(); navigation.goBack(); }}
        >
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Bottom HUD */}
      <Animated.View
        style={[styles.hudBottom, { opacity: fadeIn }]}
        pointerEvents="none"
      >
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.7)"]}
          style={styles.hudBottomGrad}
        >
          <View style={styles.hudRow}>
            <View style={styles.hudItem}>
              <Text style={styles.hudLabel}>ALT</Text>
              <Text style={styles.hudValue}>{Math.round(deviceAlt)}°</Text>
            </View>
            <View style={styles.hudDivider} />
            <View style={styles.hudItem}>
              <Text style={styles.hudLabel}>VISIBLE</Text>
              <Text style={styles.hudValue}>{visibleStars.length}</Text>
            </View>
            <View style={styles.hudDivider} />
            <View style={styles.hudItem}>
              <Text style={styles.hudLabel}>FOV</Text>
              <Text style={styles.hudValue}>{FOV}°</Text>
            </View>
          </View>
          <Text style={styles.hudHint}>Point at the sky · Tap a star for details</Text>
        </LinearGradient>
      </Animated.View>

      {/* Crosshair */}
      <View style={styles.crosshair} pointerEvents="none">
        <View style={[styles.crosshairLine, styles.crosshairH]} />
        <View style={[styles.crosshairLine, styles.crosshairV]} />
        <View style={styles.crosshairDot} />
      </View>

      {/* ═══ Target Star Guide ═══ */}
      {hasTarget && targetInfo && (
        <>
          {/* Target reticle on screen */}
          {targetInfo.onScreen && (
            <View
              style={[
                styles.targetContainer,
                { left: targetInfo.screenX - 35, top: targetInfo.screenY - 35 },
              ]}
              pointerEvents="none"
            >
              {/* Outer pulse ring */}
              <Animated.View
                style={[
                  styles.targetOuterRing,
                  {
                    borderColor: targetLocked ? "#4ade80" : "#FFD700",
                    transform: [{ scale: targetPulse }],
                    opacity: targetGlow.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.7] }),
                  },
                ]}
              />
              {/* Inner circle */}
              <View
                style={[
                  styles.targetInnerCircle,
                  { borderColor: targetLocked ? "#4ade80" : "#FFD700" },
                ]}
              />
              {/* Center dot */}
              <View
                style={[
                  styles.targetDot,
                  { backgroundColor: targetLocked ? "#4ade80" : "#FFD700" },
                ]}
              />
              {/* Corner marks */}
              <View style={[styles.targetCorner, { top: -4, left: -4, borderTopWidth: 2, borderLeftWidth: 2, borderColor: targetLocked ? "#4ade80" : "#FFD700" }]} />
              <View style={[styles.targetCorner, { top: -4, right: -4, borderTopWidth: 2, borderRightWidth: 2, borderColor: targetLocked ? "#4ade80" : "#FFD700" }]} />
              <View style={[styles.targetCorner, { bottom: -4, left: -4, borderBottomWidth: 2, borderLeftWidth: 2, borderColor: targetLocked ? "#4ade80" : "#FFD700" }]} />
              <View style={[styles.targetCorner, { bottom: -4, right: -4, borderBottomWidth: 2, borderRightWidth: 2, borderColor: targetLocked ? "#4ade80" : "#FFD700" }]} />
              {/* Star name label */}
              <Text style={[styles.targetLabel, { color: targetLocked ? "#4ade80" : "#FFD700" }]}>
                {highlightName ?? "Your Star"}
              </Text>
            </View>
          )}

          {/* Direction guide overlay */}
          <View style={styles.guideOverlay} pointerEvents="none">
            <LinearGradient
              colors={["rgba(0,0,0,0.7)", "rgba(0,0,0,0.4)", "transparent"]}
              style={styles.guideGradient}
            >
              <Text style={styles.guideStarName}>🔭 {highlightName ?? "Your Star"}</Text>
              <Text style={[styles.guideDirection, { color: targetLocked ? "#4ade80" : "#FFD700" }]}>
                {targetInfo.guidance}
              </Text>
              <Text style={styles.guideDistance}>
                {targetInfo.dist < 5
                  ? "✨ Star is in your view!"
                  : `${targetInfo.dist.toFixed(0)}° away · Alt: ${targetInfo.alt.toFixed(1)}° · Az: ${targetInfo.az.toFixed(0)}°`}
              </Text>
              {targetInfo.alt < 0 && (
                <Text style={styles.guideBelowHorizon}>
                  ⚠️ Star is below the horizon right now
                </Text>
              )}
            </LinearGradient>
          </View>
        </>
      )}

      {/* ═══ Star Detail Modal ═══ */}
      {selectedStar && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={closeModal}
          />
          <Animated.View
            style={[
              styles.modalCard,
              {
                opacity: starModalOpacity,
                transform: [{ scale: starModalScale }],
              },
            ]}
          >
            <LinearGradient
              colors={["#0c0c28", "#08081a"]}
              style={styles.modalGradient}
            >
              {/* Header */}
              <View style={styles.modalHeader}>
                <View style={styles.modalStarIcon}>
                  <Text style={styles.modalStarEmoji}>✦</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalName}>{selectedStar.name}</Text>
                  <Text style={styles.modalConstellation}>{selectedStar.constellation}</Text>
                </View>
                <TouchableOpacity onPress={closeModal} style={styles.modalCloseBtn}>
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                {/* Coordinates section */}
                <Text style={styles.sectionTitle}>⌖ COORDINATES</Text>
                <View style={styles.coordGrid}>
                  <View style={styles.coordBox}>
                    <Text style={styles.coordLabel}>Right Ascension</Text>
                    <Text style={styles.coordValue}>{raToHMS(selectedStar.ra)}</Text>
                    <Text style={styles.coordSub}>{selectedStar.ra.toFixed(4)}h</Text>
                  </View>
                  <View style={styles.coordBox}>
                    <Text style={styles.coordLabel}>Declination</Text>
                    <Text style={styles.coordValue}>{decToDMS(selectedStar.dec)}</Text>
                    <Text style={styles.coordSub}>{selectedStar.dec.toFixed(4)}°</Text>
                  </View>
                </View>

                {/* Alt/Az */}
                <View style={styles.coordGrid}>
                  <View style={styles.coordBox}>
                    <Text style={styles.coordLabel}>Altitude</Text>
                    <Text style={styles.coordValue}>{selectedStar.alt.toFixed(1)}°</Text>
                  </View>
                  <View style={styles.coordBox}>
                    <Text style={styles.coordLabel}>Azimuth</Text>
                    <Text style={styles.coordValue}>{selectedStar.az.toFixed(1)}°</Text>
                  </View>
                </View>

                {/* Properties section */}
                <Text style={styles.sectionTitle}>◈ PROPERTIES</Text>
                <View style={styles.propList}>
                  <PropRow label="Magnitude" value={selectedStar.mag.toFixed(2)} />
                  <PropRow label="Spectral Type" value={selectedStar.spect} />
                  {selectedStar.dist > 0 && (
                    <PropRow label="Distance" value={`${selectedStar.dist.toFixed(1)} pc`} />
                  )}
                  {selectedStar.dist > 0 && (
                    <PropRow
                      label="Light-years"
                      value={`${(selectedStar.dist * 3.2616).toFixed(0)} ly`}
                    />
                  )}
                  <PropRow label="Constellation" value={selectedStar.constellation} />
                </View>

                {/* Color indicator */}
                <View style={styles.colorRow}>
                  <Text style={styles.colorLabel}>Star Color</Text>
                  <View style={[styles.colorSwatch, { backgroundColor: selectedStar.color }]} />
                  <Text style={[styles.colorText, { color: selectedStar.color }]}>
                    {selectedStar.spect}
                  </Text>
                </View>
              </ScrollView>
            </LinearGradient>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

/* ── Small helper component ── */
function PropRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.propRow}>
      <Text style={styles.propLabel}>{label}</Text>
      <Text style={styles.propValue}>{value}</Text>
    </View>
  );
}

/* ══════════════════════════════════════════════════════
   Styles
   ══════════════════════════════════════════════════════ */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020210",
  },

  /* ── Loading ── */
  loadingContainer: {
    flex: 1,
    backgroundColor: "#020210",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingContent: { alignItems: "center" },
  spinnerOuter: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "rgba(255,215,0,0.3)",
    borderTopColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  spinnerInner: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: "rgba(255,215,0,0.15)",
    borderBottomColor: "rgba(255,215,0,0.6)",
  },
  loadingText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 1,
  },
  loadingSubtext: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 12,
    marginTop: 8,
    letterSpacing: 0.5,
  },

  /* ── Grid ── */
  gridContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLine: {
    position: "absolute",
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  gridH: { left: 0, right: 0, height: 1 },
  gridV: { top: 0, bottom: 0, width: 1 },

  /* ── Horizon ── */
  horizonLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,120,50,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  horizonLabel: {
    color: "rgba(255,120,50,0.5)",
    fontSize: 9,
    letterSpacing: 4,
    position: "absolute",
    top: -14,
  },

  /* ── Stars ── */
  starTouchable: {
    position: "absolute",
    width: 40,
    height: 40,
  },
  starGlow: {
    position: "absolute",
  },
  starDot: {
    position: "absolute",
    shadowOpacity: 1,
    shadowOffset: { width: 0, height: 0 },
    elevation: 3,
  },
  spike: {
    position: "absolute",
    opacity: 0.15,
  },
  spikeH: { height: 1 },
  spikeV: { width: 1 },
  starLabel: {
    position: "absolute",
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 0.5,
    opacity: 0.8,
    width: 100,
  },

  /* ── Crosshair ── */
  crosshair: {
    position: "absolute",
    left: W / 2 - 15,
    top: H / 2 - 15,
    width: 30,
    height: 30,
  },
  crosshairLine: {
    position: "absolute",
    backgroundColor: "rgba(255,215,0,0.25)",
  },
  crosshairH: {
    left: 0,
    right: 0,
    top: 14.5,
    height: 1,
  },
  crosshairV: {
    top: 0,
    bottom: 0,
    left: 14.5,
    width: 1,
  },
  crosshairDot: {
    position: "absolute",
    left: 13,
    top: 13,
    width: 4,
    height: 4,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.5)",
  },

  /* ── HUD Top ── */
  hudTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingTop: Platform.OS === "android" ? 35 : 50,
    paddingHorizontal: 16,
  },
  compassContainer: {
    borderRadius: 20,
    overflow: "hidden",
  },
  compassBg: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  compassDir: {
    color: "#FFD700",
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  compassDeg: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 13,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  backText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "300",
  },

  /* ── HUD Bottom ── */
  hudBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  hudBottomGrad: {
    paddingBottom: Platform.OS === "android" ? 20 : 40,
    paddingTop: 40,
    paddingHorizontal: 24,
  },
  hudRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  hudItem: { alignItems: "center", minWidth: 70 },
  hudLabel: {
    color: "rgba(255,215,0,0.6)",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 2,
  },
  hudValue: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
  },
  hudDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginHorizontal: 20,
  },
  hudHint: {
    color: "rgba(255,255,255,0.3)",
    fontSize: 11,
    textAlign: "center",
    letterSpacing: 0.5,
  },

  /* ── Star Modal ── */
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalCard: {
    position: "absolute",
    bottom: 40,
    left: 16,
    right: 16,
    maxHeight: H * 0.55,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.15)",
    shadowColor: "#FFD700",
    shadowOpacity: 0.15,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  modalGradient: {
    flex: 1,
    borderRadius: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  modalStarIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,215,0,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalStarEmoji: {
    fontSize: 20,
    color: "#FFD700",
  },
  modalName: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  modalConstellation: {
    color: "rgba(255,215,0,0.6)",
    fontSize: 12,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCloseText: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 16,
  },
  modalScroll: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  /* ── Sections ── */
  sectionTitle: {
    color: "rgba(255,215,0,0.5)",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 3,
    marginTop: 16,
    marginBottom: 10,
  },
  coordGrid: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  coordBox: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 10,
    padding: 10,
  },
  coordLabel: {
    color: "rgba(255,255,255,0.35)",
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  coordValue: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
  },
  coordSub: {
    color: "rgba(255,255,255,0.25)",
    fontSize: 10,
    fontVariant: ["tabular-nums"],
    marginTop: 2,
  },

  /* ── Properties ── */
  propList: {
    gap: 2,
  },
  propRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.03)",
  },
  propLabel: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 13,
  },
  propValue: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },

  /* ── Color row ── */
  colorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
    marginBottom: 20,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 10,
  },
  colorLabel: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 12,
    flex: 1,
  },
  colorSwatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  colorText: {
    fontSize: 13,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },

  /* ── Target Star Guide ── */
  targetContainer: {
    position: "absolute",
    width: 70,
    height: 70,
    alignItems: "center",
    justifyContent: "center",
  },
  targetOuterRing: {
    position: "absolute",
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
  },
  targetInnerCircle: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  targetDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    shadowColor: "#FFD700",
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 5,
  },
  targetCorner: {
    position: "absolute",
    width: 14,
    height: 14,
  },
  targetLabel: {
    position: "absolute",
    top: 78,
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
    textAlign: "center",
    width: 140,
    left: -35,
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  guideOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  guideGradient: {
    paddingTop: Platform.OS === "android" ? 80 : 100,
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  guideStarName: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 6,
  },
  guideDirection: {
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 4,
  },
  guideDistance: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 11,
    letterSpacing: 0.5,
  },
  guideBelowHorizon: {
    color: "#f87171",
    fontSize: 12,
    marginTop: 6,
    fontWeight: "600",
  },
});
