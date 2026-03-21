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
import { COLORS, GRADIENTS, GLASS_CARD, FONTS, NEBULA_PATCHES } from "../theme";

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

  // Reticle ring rotation animation
  const reticleRotation = useRef(new Animated.Value(0)).current;

  // Twinkle animation for very bright stars (mag < 0.5)
  const twinkleAnim = useRef(new Animated.Value(1)).current;

  /* ── Start reticle + twinkle animations once ── */
  useEffect(() => {
    // Reticle outer ring slow spin
    Animated.loop(
      Animated.timing(reticleRotation, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
    // Twinkle pulse for very bright stars
    Animated.loop(
      Animated.sequence([
        Animated.timing(twinkleAnim, {
          toValue: 0.5,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(twinkleAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  /* ── Permissions ── */
  useEffect(() => {
    (async () => {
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
    })();
  }, []);

  /* ── Sensor subscriptions ── */
  useEffect(() => {
    if (!loc) return;

    Magnetometer.setUpdateInterval(50);
    Accelerometer.setUpdateInterval(50);

    const magSub = Magnetometer.addListener((data) => {
      // Compute heading from magnetometer
      let heading = Math.atan2(data.y, data.x) * RAD;
      heading = (heading + 360) % 360;
      // Smooth it
      azRef.current = lpfAngle(azRef.current, heading, 0.15);
    });

    const accSub = Accelerometer.addListener((data) => {
      // Pitch from accelerometer → device tilt up
      const pitch = Math.atan2(data.y, Math.sqrt(data.x * data.x + data.z * data.z)) * RAD;
      altRef.current = lpf(altRef.current, pitch, 0.15);
    });

    // Animation loop to push smoothed values into state at ~30fps
    const loop = setInterval(() => {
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

    return () => {
      magSub.remove();
      accSub.remove();
      clearInterval(loop);
    };
  }, [loc]);

  /* ── Target star guide pulse animation ── */
  useEffect(() => {
    if (!hasTarget) return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(targetPulse, {
          toValue: 1.3,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(targetPulse, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(targetGlow, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(targetGlow, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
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
      Animated.spring(starModalScale, {
        toValue: 1,
        tension: 80,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(starModalOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const closeModal = useCallback(() => {
    Animated.parallel([
      Animated.timing(starModalScale, {
        toValue: 0.8,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(starModalOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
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

  // Reticle rotation interpolation
  const reticleSpin = reticleRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* ══════ Deep space background ══════ */}
      <LinearGradient
        colors={[...GRADIENTS.skyView]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {/* Nebula patches */}
      {NEBULA_PATCHES.map((patch, i) => (
        <View
          key={`neb${i}`}
          pointerEvents="none"
          style={{
            position: "absolute",
            left: patch.x * W,
            top: patch.y * H,
            width: patch.w * W,
            height: patch.h * H,
            borderRadius: (patch.h * H) / 2,
            backgroundColor: patch.color,
            opacity: patch.opacity,
          }}
        />
      ))}

      {/* ══════ Scope rings (replaces grid) ══════ */}
      <View style={styles.gridContainer} pointerEvents="none">
        {/* Very subtle grid lines */}
        {[0.25, 0.5, 0.75].map((f) => (
          <View key={`h${f}`} style={[styles.gridLine, styles.gridH, { top: H * f }]} />
        ))}
        {[0.25, 0.5, 0.75].map((f) => (
          <View key={`v${f}`} style={[styles.gridLine, styles.gridV, { left: W * f }]} />
        ))}
        {/* Concentric scope circles */}
        <View
          style={[
            styles.scopeRing,
            {
              width: 200,
              height: 200,
              borderRadius: 100,
              left: W / 2 - 100,
              top: H / 2 - 100,
            },
          ]}
        />
        <View
          style={[
            styles.scopeRing,
            {
              width: 400,
              height: 400,
              borderRadius: 200,
              left: W / 2 - 200,
              top: H / 2 - 200,
            },
          ]}
        />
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

        // Glow sizes
        const farGlowSize = star.displaySize * (veryBright ? 8 : bright ? 5 : 3);
        const innerGlowSize = star.displaySize * (veryBright ? 4 : bright ? 3 : 1.8);
        const spikeLen = star.displaySize * (veryBright ? 7 : 5);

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
            {/* Far outer glow – large, very low opacity */}
            <View
              style={{
                position: "absolute",
                width: farGlowSize,
                height: farGlowSize,
                borderRadius: farGlowSize / 2,
                backgroundColor: star.color,
                opacity: veryBright ? 0.1 : bright ? 0.06 : 0.04,
                left: 20 - farGlowSize / 2,
                top: 20 - farGlowSize / 2,
              }}
            />
            {/* Inner glow – medium size, slightly more opacity */}
            {bright && (
              <View
                style={{
                  position: "absolute",
                  width: innerGlowSize,
                  height: innerGlowSize,
                  borderRadius: innerGlowSize / 2,
                  backgroundColor: star.color,
                  opacity: veryBright ? 0.2 : 0.12,
                  left: 20 - innerGlowSize / 2,
                  top: 20 - innerGlowSize / 2,
                }}
              />
            )}
            {/* Diffraction spikes for bright stars (mag < 1.5) — H, V, diag45, diag-45 */}
            {bright && (
              <>
                {/* Horizontal spike */}
                <View
                  style={[
                    styles.spike,
                    {
                      width: spikeLen,
                      height: 1,
                      left: 20 - spikeLen / 2,
                      top: 19.5,
                      backgroundColor: star.color,
                      opacity: veryBright ? 0.25 : 0.12,
                    },
                  ]}
                />
                {/* Vertical spike */}
                <View
                  style={[
                    styles.spike,
                    {
                      height: spikeLen,
                      width: 1,
                      top: 20 - spikeLen / 2,
                      left: 19.5,
                      backgroundColor: star.color,
                      opacity: veryBright ? 0.25 : 0.12,
                    },
                  ]}
                />
                {/* Diagonal 45° spike */}
                <View
                  style={[
                    styles.spike,
                    {
                      width: spikeLen * 0.7,
                      height: 1,
                      left: 20 - (spikeLen * 0.7) / 2,
                      top: 19.5,
                      backgroundColor: star.color,
                      opacity: veryBright ? 0.15 : 0.07,
                      transform: [{ rotate: "45deg" }],
                    },
                  ]}
                />
                {/* Diagonal -45° spike */}
                <View
                  style={[
                    styles.spike,
                    {
                      width: spikeLen * 0.7,
                      height: 1,
                      left: 20 - (spikeLen * 0.7) / 2,
                      top: 19.5,
                      backgroundColor: star.color,
                      opacity: veryBright ? 0.15 : 0.07,
                      transform: [{ rotate: "-45deg" }],
                    },
                  ]}
                />
              </>
            )}
            {/* Core dot — sharp bright center, with twinkle for very bright */}
            {veryBright ? (
              <Animated.View
                style={{
                  position: "absolute",
                  width: star.displaySize,
                  height: star.displaySize,
                  borderRadius: star.displaySize / 2,
                  backgroundColor: star.color,
                  left: 20 - star.displaySize / 2,
                  top: 20 - star.displaySize / 2,
                  shadowColor: star.color,
                  shadowRadius: star.displaySize * 2,
                  shadowOpacity: 1,
                  shadowOffset: { width: 0, height: 0 },
                  elevation: 3,
                  opacity: twinkleAnim,
                }}
              />
            ) : (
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
            )}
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
        {/* Compass – glassmorphism */}
        <View style={styles.compassContainer}>
          <View style={styles.compassBg}>
            <Text style={styles.compassDir}>{compassDir}</Text>
            <Text style={styles.compassDeg}>{Math.round(deviceAz)}°</Text>
          </View>
        </View>

        {/* Back button */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            playTap();
            navigation.goBack();
          }}
        >
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Bottom HUD – Telemetry Bar */}
      <Animated.View
        style={[styles.hudBottom, { opacity: fadeIn }]}
        pointerEvents="none"
      >
        <LinearGradient
          colors={[...GRADIENTS.hudFade]}
          style={styles.hudBottomGrad}
        >
          <View style={styles.hudRow}>
            <View style={styles.hudItem}>
              <Text style={styles.hudLabel}>ALTITUDE</Text>
              <Text style={styles.hudValue}>{Math.round(deviceAlt)}°</Text>
            </View>
            <View style={styles.hudDivider} />
            <View style={styles.hudItem}>
              <Text style={styles.hudLabel}>VISIBLE</Text>
              <Text style={styles.hudValue}>{visibleStars.length}</Text>
            </View>
            <View style={styles.hudDivider} />
            <View style={styles.hudItem}>
              <Text style={styles.hudLabel}>FIELD OF VIEW</Text>
              <Text style={styles.hudValue}>{FOV}°</Text>
            </View>
          </View>
          <Text style={styles.hudHint}>Point at the sky · Tap a star for details</Text>
        </LinearGradient>
      </Animated.View>

      {/* ══════ Reticle – Gold Targeting Ring ══════ */}
      <View style={styles.reticleContainer} pointerEvents="none">
        {/* Rotating outer arc segments (4 arcs mimicking dashed circle) */}
        <Animated.View
          style={[styles.reticleOuter, { transform: [{ rotate: reticleSpin }] }]}
        >
          {/* Top arc */}
          <View style={[styles.reticleArc, styles.reticleArcTop]} />
          {/* Right arc */}
          <View style={[styles.reticleArc, styles.reticleArcRight]} />
          {/* Bottom arc */}
          <View style={[styles.reticleArc, styles.reticleArcBottom]} />
          {/* Left arc */}
          <View style={[styles.reticleArc, styles.reticleArcLeft]} />
        </Animated.View>
        {/* Inner crosshair – thin lines */}
        <View style={styles.reticleCrosshairH} />
        <View style={styles.reticleCrosshairV} />
        {/* Center dot */}
        <View style={styles.reticleDot} />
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
                    borderColor: targetLocked ? "#4ade80" : COLORS.gold,
                    transform: [{ scale: targetPulse }],
                    opacity: targetGlow.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.3, 0.7],
                    }),
                  },
                ]}
              />
              {/* Inner circle */}
              <View
                style={[
                  styles.targetInnerCircle,
                  { borderColor: targetLocked ? "#4ade80" : COLORS.gold },
                ]}
              />
              {/* Center dot */}
              <View
                style={[
                  styles.targetDot,
                  { backgroundColor: targetLocked ? "#4ade80" : COLORS.gold },
                ]}
              />
              {/* Corner marks */}
              <View
                style={[
                  styles.targetCorner,
                  {
                    top: -4,
                    left: -4,
                    borderTopWidth: 2,
                    borderLeftWidth: 2,
                    borderColor: targetLocked ? "#4ade80" : COLORS.gold,
                  },
                ]}
              />
              <View
                style={[
                  styles.targetCorner,
                  {
                    top: -4,
                    right: -4,
                    borderTopWidth: 2,
                    borderRightWidth: 2,
                    borderColor: targetLocked ? "#4ade80" : COLORS.gold,
                  },
                ]}
              />
              <View
                style={[
                  styles.targetCorner,
                  {
                    bottom: -4,
                    left: -4,
                    borderBottomWidth: 2,
                    borderLeftWidth: 2,
                    borderColor: targetLocked ? "#4ade80" : COLORS.gold,
                  },
                ]}
              />
              <View
                style={[
                  styles.targetCorner,
                  {
                    bottom: -4,
                    right: -4,
                    borderBottomWidth: 2,
                    borderRightWidth: 2,
                    borderColor: targetLocked ? "#4ade80" : COLORS.gold,
                  },
                ]}
              />
              {/* Star name label */}
              <Text
                style={[
                  styles.targetLabel,
                  { color: targetLocked ? "#4ade80" : COLORS.gold },
                ]}
              >
                {highlightName ?? "Your Star"}
              </Text>
            </View>
          )}

          {/* Direction guide overlay – glassmorphism gradient */}
          <View style={styles.guideOverlay} pointerEvents="none">
            <LinearGradient
              colors={["rgba(13,17,23,0.85)", "rgba(13,17,23,0.5)", "transparent"]}
              style={styles.guideGradient}
            >
              <Text style={styles.guideStarName}>
                🔭 {highlightName ?? "Your Star"}
              </Text>
              <Text
                style={[
                  styles.guideDirection,
                  { color: targetLocked ? "#4ade80" : COLORS.gold },
                ]}
              >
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

      {/* ═══ Star Detail Modal – Glassmorphism Bottom Sheet ═══ */}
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
            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalStarIcon}>
                <Text style={styles.modalStarEmoji}>✦</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalName}>{selectedStar.name}</Text>
                <Text style={styles.modalConstellation}>
                  {selectedStar.constellation}
                </Text>
              </View>
              <TouchableOpacity onPress={closeModal} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScroll}
              showsVerticalScrollIndicator={false}
            >
              {/* Coordinates section */}
              <Text style={styles.sectionTitle}>⌖ COORDINATES</Text>
              <View style={styles.coordGrid}>
                <View style={styles.coordBox}>
                  <Text style={styles.coordLabel}>Right Ascension</Text>
                  <Text style={styles.coordValue}>
                    {raToHMS(selectedStar.ra)}
                  </Text>
                  <Text style={styles.coordSub}>
                    {selectedStar.ra.toFixed(4)}h
                  </Text>
                </View>
                <View style={styles.coordBox}>
                  <Text style={styles.coordLabel}>Declination</Text>
                  <Text style={styles.coordValue}>
                    {decToDMS(selectedStar.dec)}
                  </Text>
                  <Text style={styles.coordSub}>
                    {selectedStar.dec.toFixed(4)}°
                  </Text>
                </View>
              </View>

              {/* Alt/Az */}
              <View style={styles.coordGrid}>
                <View style={styles.coordBox}>
                  <Text style={styles.coordLabel}>Altitude</Text>
                  <Text style={styles.coordValue}>
                    {selectedStar.alt.toFixed(1)}°
                  </Text>
                </View>
                <View style={styles.coordBox}>
                  <Text style={styles.coordLabel}>Azimuth</Text>
                  <Text style={styles.coordValue}>
                    {selectedStar.az.toFixed(1)}°
                  </Text>
                </View>
              </View>

              {/* Properties section */}
              <Text style={styles.sectionTitle}>◈ PROPERTIES</Text>
              <View style={styles.propList}>
                <PropRow label="Magnitude" value={selectedStar.mag.toFixed(2)} />
                <PropRow label="Spectral Type" value={selectedStar.spect} />
                {selectedStar.dist > 0 && (
                  <PropRow
                    label="Distance"
                    value={`${selectedStar.dist.toFixed(1)} pc`}
                  />
                )}
                {selectedStar.dist > 0 && (
                  <PropRow
                    label="Light-years"
                    value={`${(selectedStar.dist * 3.2616).toFixed(0)} ly`}
                  />
                )}
                <PropRow label="Constellation" value={selectedStar.constellation} />
              </View>

              {/* Color indicator with glow shadow */}
              <View style={styles.colorRow}>
                <Text style={styles.colorLabel}>Star Color</Text>
                <View
                  style={[
                    styles.colorSwatch,
                    {
                      backgroundColor: selectedStar.color,
                      shadowColor: selectedStar.color,
                      shadowOpacity: 0.9,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 0 },
                      elevation: 6,
                    },
                  ]}
                />
                <Text style={[styles.colorText, { color: selectedStar.color }]}>
                  {selectedStar.spect}
                </Text>
              </View>
            </ScrollView>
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
    backgroundColor: COLORS.spaceDark,
  },

  /* ── Loading ── */
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.spaceDark,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingContent: { alignItems: "center" },
  spinnerOuter: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: COLORS.goldVeryDim,
    borderTopColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  spinnerInner: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: "rgba(255,184,0,0.12)",
    borderBottomColor: COLORS.goldDim,
  },
  loadingText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 1,
  },
  loadingSubtext: {
    color: COLORS.textDim,
    fontSize: 12,
    marginTop: 8,
    letterSpacing: 0.5,
  },

  /* ── Grid / Scope Rings ── */
  gridContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLine: {
    position: "absolute",
    backgroundColor: "rgba(255,255,255,0.015)",
  },
  gridH: { left: 0, right: 0, height: 1 },
  gridV: { top: 0, bottom: 0, width: 1 },
  scopeRing: {
    position: "absolute",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.025)",
  },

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
  starDot: {
    position: "absolute",
    shadowOpacity: 1,
    shadowOffset: { width: 0, height: 0 },
    elevation: 3,
  },
  spike: {
    position: "absolute",
  },
  starLabel: {
    position: "absolute",
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 0.5,
    opacity: 0.8,
    width: 100,
  },

  /* ── Reticle (Targeting Ring) ── */
  reticleContainer: {
    position: "absolute",
    left: W / 2 - 30,
    top: H / 2 - 30,
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  reticleOuter: {
    position: "absolute",
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  reticleArc: {
    position: "absolute",
    borderColor: COLORS.gold,
  },
  reticleArcTop: {
    top: 0,
    left: 20,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.gold,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    width: 20,
    height: 10,
  },
  reticleArcRight: {
    top: 20,
    right: 0,
    borderRightWidth: 1.5,
    borderRightColor: COLORS.gold,
    borderTopRightRadius: 30,
    borderBottomRightRadius: 30,
    width: 10,
    height: 20,
  },
  reticleArcBottom: {
    bottom: 0,
    left: 20,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.gold,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    width: 20,
    height: 10,
  },
  reticleArcLeft: {
    top: 20,
    left: 0,
    borderLeftWidth: 1.5,
    borderLeftColor: COLORS.gold,
    borderTopLeftRadius: 30,
    borderBottomLeftRadius: 30,
    width: 10,
    height: 20,
  },
  reticleCrosshairH: {
    position: "absolute",
    width: 30,
    height: 0.5,
    backgroundColor: "rgba(255,184,0,0.35)",
  },
  reticleCrosshairV: {
    position: "absolute",
    height: 30,
    width: 0.5,
    backgroundColor: "rgba(255,184,0,0.35)",
  },
  reticleDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: COLORS.gold,
    opacity: 0.9,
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
    backgroundColor: COLORS.surfaceGlass,
    borderWidth: 1,
    borderColor: COLORS.surfaceGlassBorder,
    borderRadius: 20,
  },
  compassDir: {
    color: COLORS.gold,
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  compassDeg: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "500",
    fontFamily: FONTS.mono,
    fontVariant: ["tabular-nums"],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceGlass,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.surfaceGlassBorder,
  },
  backText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: "300",
  },

  /* ── HUD Bottom – Telemetry Bar ── */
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
    borderTopWidth: 0.5,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  hudRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  hudItem: {
    alignItems: "center",
    flex: 1,
  },
  hudLabel: {
    color: COLORS.goldDim,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 4,
  },
  hudValue: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "bold",
    fontFamily: FONTS.mono,
    fontVariant: ["tabular-nums"],
  },
  hudDivider: {
    width: 0.5,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  hudHint: {
    color: COLORS.textDim,
    fontSize: 11,
    textAlign: "center",
    letterSpacing: 0.5,
  },

  /* ── Star Modal – Glassmorphism Bottom Sheet ── */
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
    backgroundColor: "rgba(13,17,23,0.85)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    shadowColor: COLORS.gold,
    shadowOpacity: 0.12,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  modalStarIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.goldSurface,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  modalStarEmoji: {
    fontSize: 20,
    color: COLORS.gold,
  },
  modalName: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  modalConstellation: {
    color: COLORS.goldDim,
    fontSize: 12,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceGlass,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCloseText: {
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  modalScroll: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  /* ── Sections ── */
  sectionTitle: {
    color: COLORS.gold,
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
    backgroundColor: COLORS.surfaceGlass,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.surfaceGlassBorder,
  },
  coordLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  coordValue: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "bold",
    fontFamily: FONTS.mono,
    fontVariant: ["tabular-nums"],
  },
  coordSub: {
    color: COLORS.textDim,
    fontSize: 10,
    fontFamily: FONTS.mono,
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
    borderBottomColor: COLORS.dividerLight,
  },
  propLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  propValue: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "600",
    fontFamily: FONTS.mono,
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
    backgroundColor: COLORS.surfaceGlass,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.surfaceGlassBorder,
  },
  colorLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    flex: 1,
  },
  colorSwatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  colorText: {
    fontSize: 13,
    fontWeight: "bold",
    fontFamily: FONTS.mono,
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
    shadowColor: COLORS.gold,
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
    color: COLORS.white,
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
    color: COLORS.textSecondary,
    fontSize: 11,
    fontFamily: FONTS.mono,
    letterSpacing: 0.5,
  },
  guideBelowHorizon: {
    color: COLORS.rose,
    fontSize: 12,
    marginTop: 6,
    fontWeight: "600",
  },
});
