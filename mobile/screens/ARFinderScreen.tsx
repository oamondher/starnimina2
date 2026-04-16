import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Platform,
  ActivityIndicator,
  Animated,
  Easing,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Accelerometer } from "expo-sensors";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { playLockOn, playTwinkle } from "../sounds";
import { COLORS } from "../theme";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "ARFinder">;
  route: RouteProp<RootStackParamList, "ARFinder">;
};

const { width, height } = Dimensions.get("window");
const DEG = Math.PI / 180;

/**
 * Convert RA/Dec to azimuth/altitude for a given observer location and time.
 * Uses the standard spherical astronomy formula.
 */
function raDecToAltAz(
  ra: number,    // hours
  dec: number,   // degrees
  lat: number,   // degrees
  lon: number,   // degrees
  date: Date
): { alt: number; az: number } {
  const J2000 = 2451545.0;
  const JD = date.getTime() / 86400000 + 2440587.5;
  const T = (JD - J2000) / 36525;
  const GMST = 6.697374558 + 2400.0513369 * T + 0.0000258622 * T * T;
  const LST = ((GMST + lon / 15) % 24 + 24) % 24;
  const HA = (LST - ra + 24) % 24 * 15; // in degrees

  const haDeg = HA * DEG;
  const decRad = dec * DEG;
  const latRad = lat * DEG;

  const sinAlt = Math.sin(decRad) * Math.sin(latRad) + Math.cos(decRad) * Math.cos(latRad) * Math.cos(haDeg);
  const alt = Math.asin(sinAlt) / DEG;

  const cosAz = (Math.sin(decRad) - Math.sin(latRad) * sinAlt) / (Math.cos(latRad) * Math.cos(Math.asin(sinAlt)));
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) / DEG;
  if (Math.sin(haDeg) > 0) az = 360 - az;

  return { alt, az };
}

export default function ARFinderScreen({ navigation, route }: Props) {
  const { starName, ra, dec } = route.params;
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [accelerometer, setAccelerometer] = useState({ x: 0, y: 0, z: -1 });
  const [starPos, setStarPos] = useState<{ alt: number; az: number } | null>(null);
  const [deviceAlt, setDeviceAlt] = useState(0);
  const [deviceAz, setDeviceAz] = useState(0);
  const [angularError, setAngularError] = useState<number | null>(null);
  const [wasClose, setWasClose] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Animations
  const reticleScale = useRef(new Animated.Value(0)).current;
  const reticlePulse = useRef(new Animated.Value(1)).current;
  const scanRotation = useRef(new Animated.Value(0)).current;
  const hudOpacity = useRef(new Animated.Value(0)).current;
  const hudSlide = useRef(new Animated.Value(-50)).current;
  const starLabelScale = useRef(new Animated.Value(0)).current;
  const lockGlow = useRef(new Animated.Value(0)).current;
  const compassPulse = useRef(new Animated.Value(1)).current;
  const ringExpand = useRef(new Animated.Value(0)).current;

  // Request camera & location permissions
  useEffect(() => {
    (async () => {
      if (!cameraPermission?.granted) await requestCameraPermission();
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setLocation({ lat: loc.coords.latitude, lon: loc.coords.longitude });
      } else {
        Alert.alert("Location Required", "Please enable location permissions to use AR mode.", [
          { text: "OK", onPress: () => navigation.goBack() },
        ]);
      }
    })();
  }, []);

  // Start animations when ready
  useEffect(() => {
    if (!location) return;
    playTwinkle();

    // Reticle entrance
    Animated.spring(reticleScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }).start();
    // HUD slide in
    Animated.parallel([
      Animated.timing(hudOpacity, { toValue: 1, duration: 600, delay: 300, useNativeDriver: true }),
      Animated.spring(hudSlide, { toValue: 0, tension: 50, friction: 8, delay: 300, useNativeDriver: true }),
    ]).start();
    // Star label pop
    Animated.spring(starLabelScale, { toValue: 1, tension: 60, friction: 5, delay: 500, useNativeDriver: true }).start();

    // Continuous scan rotation
    Animated.loop(
      Animated.timing(scanRotation, { toValue: 1, duration: 8000, easing: Easing.linear, useNativeDriver: true })
    ).start();

    // Reticle pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(reticlePulse, { toValue: 1.15, duration: 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(reticlePulse, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Compass pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(compassPulse, { toValue: 1.2, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(compassPulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, [location]);

  // Subscribe to accelerometer for device tilt estimation
  useEffect(() => {
    Accelerometer.setUpdateInterval(200);
    const sub = Accelerometer.addListener((data) => {
      setAccelerometer(data);
      // Estimate tilt: pitch from y/z ratio, rough altitude angle
      const pitch = Math.atan2(data.y, Math.sqrt(data.x * data.x + data.z * data.z)) / DEG;
      setDeviceAlt(pitch);
    });
    return () => sub.remove();
  }, []);

  // Update star position every second
  useEffect(() => {
    if (!location) return;
    const update = () => {
      const pos = raDecToAltAz(ra, dec, location.lat, location.lon, new Date());
      setStarPos(pos);
      const dAlt = Math.abs(pos.alt - deviceAlt);
      setAngularError(dAlt);

      // Lock-on effect when getting close
      const closeNow = dAlt < 5;
      if (closeNow && !wasClose) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        playLockOn();
        // Expanding ring animation
        ringExpand.setValue(0);
        lockGlow.setValue(0);
        Animated.parallel([
          Animated.timing(ringExpand, { toValue: 1, duration: 800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(lockGlow, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]).start();
        setWasClose(true);
      } else if (!closeNow) {
        setWasClose(false);
      }
    };
    update();
    timerRef.current = setInterval(update, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [location, deviceAlt, ra, dec, wasClose]);

  if (!cameraPermission?.granted) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#FFD700" size="large" />
        <Text style={styles.light}>Requesting camera permission…</Text>
      </View>
    );
  }

  if (!location) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#FFD700" size="large" />
        <Text style={styles.light}>Getting your location…</Text>
      </View>
    );
  }

  const isClose = angularError !== null && angularError < 5;

  return (
    <View style={styles.container}>
      <CameraView style={StyleSheet.absoluteFill} facing="back" />

      {/* Dark overlay */}
      <View style={styles.overlay} />

      {/* Animated scan ring */}
      <Animated.View
        style={[
          styles.scanRing,
          {
            transform: [
              { rotate: scanRotation.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) },
            ],
            opacity: 0.3,
          },
        ]}
      />

      {/* Grid lines */}
      <View style={styles.hLine} />
      <View style={styles.vLine} />

      {/* Lock-on expanding ring */}
      {isClose && (
        <Animated.View
          style={[
            styles.lockRing,
            {
              opacity: ringExpand.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
              transform: [{ scale: ringExpand.interpolate({ inputRange: [0, 1], outputRange: [1, 3] }) }],
            },
          ]}
        />
      )}

      {/* Target reticle with animation */}
      <Animated.View
        style={[
          styles.reticle,
          isClose && styles.reticleClose,
          {
            transform: [{ scale: Animated.multiply(reticleScale, reticlePulse) }],
          },
        ]}
      >
        <View style={[styles.reticleInner, isClose && styles.reticleInnerClose]} />
        <View style={[styles.reticleCorner, { top: -6, left: -6, borderRightWidth: 0, borderBottomWidth: 0 }, isClose && styles.cornerClose]} />
        <View style={[styles.reticleCorner, { top: -6, right: -6, borderLeftWidth: 0, borderBottomWidth: 0 }, isClose && styles.cornerClose]} />
        <View style={[styles.reticleCorner, { bottom: -6, left: -6, borderRightWidth: 0, borderTopWidth: 0 }, isClose && styles.cornerClose]} />
        <View style={[styles.reticleCorner, { bottom: -6, right: -6, borderLeftWidth: 0, borderTopWidth: 0 }, isClose && styles.cornerClose]} />
      </Animated.View>

      {/* Star label */}
      <Animated.View style={[styles.starLabel, { transform: [{ scale: starLabelScale }] }]}>
        <Text style={[styles.starLabelText, isClose && styles.starLabelClose]}>
          {isClose ? "✨ " : "⭐ "}{starName}
        </Text>
        {isClose && <Text style={styles.foundText}>STAR FOUND!</Text>}
      </Animated.View>

      {/* Top HUD */}
      <Animated.View style={[styles.hudTop, { opacity: hudOpacity, transform: [{ translateY: hudSlide }] }]}>
        <Text style={styles.hudCode}>{route.params.code}</Text>
        {starPos && (
          <>
            <View style={styles.hudCoords}>
              <View style={styles.hudCoordItem}>
                <Text style={styles.hudCoordLabel}>ALT</Text>
                <Text style={styles.hudCoordValue}>{starPos.alt.toFixed(1)}°</Text>
              </View>
              <View style={styles.hudCoordDivider} />
              <View style={styles.hudCoordItem}>
                <Text style={styles.hudCoordLabel}>AZ</Text>
                <Text style={styles.hudCoordValue}>{starPos.az.toFixed(1)}°</Text>
              </View>
            </View>
            {starPos.alt < 0 && (
              <View style={styles.warnBadge}>
                <Text style={styles.hudWarn}>⚠️ Below horizon</Text>
              </View>
            )}
          </>
        )}
      </Animated.View>

      {/* Compass */}
      {starPos && (
        <View style={styles.compassWrap}>
          <Animated.View
            style={[
              styles.compassArrow,
              {
                transform: [
                  { rotate: `${starPos.az.toFixed(0)}deg` },
                  { scale: compassPulse },
                ],
              },
            ]}
          >
            <Text style={styles.compassArrowText}>▲</Text>
          </Animated.View>
          <Text style={styles.compassLabel}>{starPos.az.toFixed(0)}° from North</Text>
        </View>
      )}

      {/* Accuracy badge */}
      {angularError !== null && (
        <View style={[styles.accuracyBadge, isClose ? styles.accuracyClose : styles.accuracyFar]}>
          <Text style={styles.accuracyText}>
            {isClose
              ? "🎯 Star locked! You're looking right at it!"
              : `↕ Aim ${Math.abs(angularError).toFixed(0)}° ${(starPos?.alt ?? 0) > deviceAlt ? "higher ⬆" : "lower ⬇"}`}
          </Text>
        </View>
      )}

      {/* Back button */}
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backBtnText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  centered: { flex: 1, backgroundColor: COLORS.spaceDark, alignItems: "center", justifyContent: "center", gap: 12 },
  light: { color: COLORS.textSecondary },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,10,0.15)" },

  // Scan ring
  scanRing: {
    position: "absolute",
    top: height / 2 - 100,
    left: width / 2 - 100,
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "rgba(255,184,0,0.3)",
    borderTopColor: COLORS.gold,
    borderRightColor: "transparent",
  },

  // Lock-on ring
  lockRing: {
    position: "absolute",
    top: height / 2 - 40,
    left: width / 2 - 40,
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: COLORS.emerald,
  },

  // Grid
  hLine: { position: "absolute", top: height / 2, left: 0, right: 0, height: 1, backgroundColor: "rgba(255,184,0,0.15)" },
  vLine: { position: "absolute", top: 0, bottom: 0, left: width / 2, width: 1, backgroundColor: "rgba(255,184,0,0.15)" },

  // Reticle
  reticle: {
    position: "absolute",
    top: height / 2 - 40,
    left: width / 2 - 40,
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  reticleClose: {
    borderColor: COLORS.emerald,
    shadowColor: COLORS.emerald,
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 10,
  },
  reticleInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.gold },
  reticleInnerClose: { backgroundColor: COLORS.emerald, width: 14, height: 14, borderRadius: 7 },
  reticleCorner: {
    position: "absolute",
    width: 20,
    height: 20,
    borderColor: COLORS.gold,
    borderWidth: 2,
  },
  cornerClose: { borderColor: COLORS.emerald },

  // Star label
  starLabel: {
    position: "absolute",
    top: height / 2 + 55,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.85)",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,184,0,0.3)",
    alignItems: "center",
  },
  starLabelText: { color: COLORS.gold, fontWeight: "800", fontSize: 16, letterSpacing: 0.5 },
  starLabelClose: { color: COLORS.emerald },
  foundText: { color: COLORS.emerald, fontSize: 10, fontWeight: "bold", letterSpacing: 3, marginTop: 3 },

  // HUD
  hudTop: {
    position: "absolute",
    top: Platform.OS === "ios" ? 100 : 60,
    left: 16,
    right: 16,
    backgroundColor: "rgba(5,7,10,0.80)",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,184,0,0.12)",
  },
  hudCode: { color: COLORS.gold, fontFamily: "monospace", fontSize: 12, textAlign: "center", marginBottom: 10, letterSpacing: 3 },
  hudCoords: { flexDirection: "row", justifyContent: "center", gap: 24, alignItems: "center" },
  hudCoordItem: { alignItems: "center" },
  hudCoordLabel: { color: COLORS.textMuted, fontSize: 9, fontWeight: "bold", letterSpacing: 2 },
  hudCoordValue: { color: "#fff", fontSize: 20, fontWeight: "800", fontFamily: "monospace" },
  hudCoordDivider: { width: 1, height: 30, backgroundColor: "rgba(255,255,255,0.1)" },
  hudInfo: { color: "#d1d5db", fontSize: 11, textAlign: "center" },
  warnBadge: { backgroundColor: "rgba(251,113,133,0.12)", borderRadius: 10, paddingVertical: 5, paddingHorizontal: 12, marginTop: 10, alignSelf: "center" },
  hudWarn: { color: COLORS.rose, fontSize: 11, textAlign: "center", fontWeight: "600" },

  // Compass
  compassWrap: {
    position: "absolute",
    bottom: 130,
    alignSelf: "center",
    alignItems: "center",
    gap: 6,
  },
  compassArrow: { width: 50, height: 50, alignItems: "center", justifyContent: "center" },
  compassArrowText: { color: COLORS.gold, fontSize: 28, textShadowColor: "rgba(255,184,0,0.5)", textShadowRadius: 12 },
  compassLabel: { color: COLORS.textSecondary, fontSize: 12, textAlign: "center", fontWeight: "500" },

  // Accuracy
  accuracyBadge: {
    position: "absolute",
    bottom: 60,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 28,
    borderWidth: 1,
  },
  accuracyClose: { backgroundColor: "rgba(52,211,153,0.12)", borderColor: "rgba(52,211,153,0.4)" },
  accuracyFar: { backgroundColor: "rgba(255,184,0,0.08)", borderColor: "rgba(255,184,0,0.25)" },
  accuracyText: { color: "#fff", fontSize: 14, fontWeight: "800" },

  // Back
  backBtn: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 20,
    right: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(5,7,10,0.8)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  backBtnText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});
