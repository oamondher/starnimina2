import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { COLORS, GRADIENTS, GLASS_CARD, GLASS_CARD_GOLD, FONTS } from "../theme";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "Star3DView">;
  route: RouteProp<RootStackParamList, "Star3DView">;
};

const { width: W, height: H } = Dimensions.get("window");

// Spectral type → color mapping
function spectToColor(spect: string | null): string {
  if (!spect) return "#ffffff";
  const s = spect.charAt(0).toUpperCase();
  switch (s) {
    case "O": return "#9bb0ff";
    case "B": return "#aabfff";
    case "A": return "#cad7ff";
    case "F": return "#f8f7ff";
    case "G": return "#fff4ea";
    case "K": return "#ffd2a1";
    case "M": return "#ffcc6f";
    default: return "#ffffff";
  }
}

// Generate orbit ring points
const RING_STARS = Array.from({ length: 60 }, (_, i) => {
  const angle = (i / 60) * Math.PI * 2;
  return { angle, size: Math.random() * 1.5 + 0.5, opacity: Math.random() * 0.5 + 0.3 };
});

// Background stars
const BG_STARS = Array.from({ length: 100 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  size: Math.random() * 2 + 0.5,
  opacity: Math.random() * 0.5 + 0.1,
  speed: Math.random() * 3000 + 2000,
}));

function TwinkleStar({ star }: { star: (typeof BG_STARS)[0] }) {
  const anim = useRef(new Animated.Value(star.opacity * 0.3)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: star.opacity, duration: star.speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(anim, { toValue: star.opacity * 0.2, duration: star.speed * 0.8, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View
      style={{
        position: "absolute", left: star.x, top: star.y,
        width: star.size, height: star.size, borderRadius: star.size,
        backgroundColor: "#fff", opacity: anim,
      }}
    />
  );
}

export default function Star3DViewScreen({ navigation, route }: Props) {
  const {
    starName,
    registrationCode,
    registeredAt,
    ra,
    dec,
    mag,
    constellation,
    spect,
  } = route.params;

  const starColor = spectToColor(spect ?? null);
  const formattedDate = new Date(registeredAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Animations
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(0)).current;
  const starGlow = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const nameOpacity = useRef(new Animated.Value(0)).current;
  const nameY = useRef(new Animated.Value(30)).current;
  const infoOpacity = useRef(new Animated.Value(0)).current;
  const infoY = useRef(new Animated.Value(40)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;

  // Corona layers (multiple animated rings)
  const corona1Scale = useRef(new Animated.Value(1)).current;
  const corona1Opacity = useRef(new Animated.Value(0)).current;
  const corona2Scale = useRef(new Animated.Value(1)).current;
  const corona2Opacity = useRef(new Animated.Value(0)).current;
  const corona3Scale = useRef(new Animated.Value(1)).current;
  const corona3Opacity = useRef(new Animated.Value(0)).current;
  const corona4Scale = useRef(new Animated.Value(1)).current;
  const corona4Opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Continuous rotation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 20000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Entrance
    Animated.stagger(200, [
      Animated.spring(starScale, { toValue: 1, tension: 30, friction: 5, useNativeDriver: true }),
      Animated.timing(ringOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(nameOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(nameY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(infoOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(infoY, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true }),
      ]),
    ]).start();

    // Glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(starGlow, { toValue: 1, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(starGlow, { toValue: 0, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Corona rings – staggered expanding / fading rings
    const coronaRing = (scaleAnim: Animated.Value, opacityAnim: Animated.Value, delay: number) => {
      const animate = () => {
        scaleAnim.setValue(1);
        opacityAnim.setValue(0);
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(scaleAnim, { toValue: 2.6, duration: 3000, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.sequence([
              Animated.timing(opacityAnim, { toValue: 0.35, duration: 600, easing: Easing.out(Easing.sin), useNativeDriver: true }),
              Animated.timing(opacityAnim, { toValue: 0, duration: 2400, easing: Easing.in(Easing.sin), useNativeDriver: true }),
            ]),
          ]),
        ]).start(() => animate());
      };
      animate();
    };
    coronaRing(corona1Scale, corona1Opacity, 0);
    coronaRing(corona2Scale, corona2Opacity, 750);
    coronaRing(corona3Scale, corona3Opacity, 1500);
    coronaRing(corona4Scale, corona4Opacity, 2250);
  }, []);

  const starSize = Math.max(40, 80 - mag * 10);

  return (
    <View style={styles.container}>
      {/* Background stars */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {BG_STARS.map((s, i) => (
          <TwinkleStar key={i} star={s} />
        ))}
      </View>

      {/* Gradient overlays */}
      <LinearGradient
        colors={["transparent", "rgba(6,6,18,0.3)", "rgba(6,6,18,0.6)"]}
        style={[StyleSheet.absoluteFill]}
        pointerEvents="none"
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 3D Star sphere area */}
        <View style={styles.starArea}>
          {/* Orbit ring */}
          <Animated.View
            style={[
              styles.orbitRing,
              {
                opacity: ringOpacity,
                transform: [
                  { rotateX: "70deg" },
                  {
                    rotateZ: rotateAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0deg", "360deg"],
                    }),
                  },
                ],
              },
            ]}
          >
            {RING_STARS.map((star, i) => {
              const x = Math.cos(star.angle) * 100;
              const y = Math.sin(star.angle) * 100;
              return (
                <View
                  key={i}
                  style={{
                    position: "absolute",
                    left: 100 + x - star.size / 2,
                    top: 100 + y - star.size / 2,
                    width: star.size,
                    height: star.size,
                    borderRadius: star.size,
                    backgroundColor: starColor,
                    opacity: star.opacity * 0.5,
                  }}
                />
              );
            })}
          </Animated.View>

          {/* Corona layers */}
          {[
            { scale: corona1Scale, opacity: corona1Opacity },
            { scale: corona2Scale, opacity: corona2Opacity },
            { scale: corona3Scale, opacity: corona3Opacity },
            { scale: corona4Scale, opacity: corona4Opacity },
          ].map((c, i) => (
            <Animated.View
              key={`corona-${i}`}
              style={{
                position: "absolute",
                width: 100,
                height: 100,
                borderRadius: 50,
                borderWidth: 1.5,
                borderColor: starColor,
                opacity: c.opacity,
                transform: [{ scale: c.scale }],
              }}
            />
          ))}

          {/* Main star */}
          <Animated.View
            style={[
              styles.starSphere,
              {
                transform: [{ scale: Animated.multiply(starScale, pulse) }],
              },
            ]}
          >
            {/* Far glow */}
            <Animated.View
              style={[
                styles.farGlow,
                {
                  backgroundColor: starColor,
                  opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.03, 0.1] }),
                  transform: [{ scale: starGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
                },
              ]}
            />

            {/* Medium glow */}
            <Animated.View
              style={[
                styles.medGlow,
                {
                  backgroundColor: starColor,
                  opacity: starGlow.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.3] }),
                },
              ]}
            />

            {/* Inner glow */}
            <View style={[styles.innerGlow, { backgroundColor: starColor }]} />

            {/* Core */}
            <View style={[styles.starCore, { width: starSize, height: starSize, borderRadius: starSize / 2, backgroundColor: starColor }]}>
              {/* Highlight */}
              <View style={styles.starHighlight} />
            </View>

            {/* Diffraction spikes */}
            <View style={[styles.spikeH, { backgroundColor: starColor }]} />
            <View style={[styles.spikeV, { backgroundColor: starColor }]} />
            <View style={[styles.spikeDiag1, { backgroundColor: starColor }]} />
            <View style={[styles.spikeDiag2, { backgroundColor: starColor }]} />
          </Animated.View>
        </View>

        {/* Star name */}
        <Animated.View style={[styles.nameBlock, { opacity: nameOpacity, transform: [{ translateY: nameY }] }]}>
          <Text style={[styles.starName, { textShadowColor: starColor }]}>{starName}</Text>
          <View style={styles.nameDivider} />
          <Text style={styles.registrationLabel}>STAR REGISTRY</Text>
        </Animated.View>

        {/* Info cards */}
        <Animated.View style={[styles.infoSection, { opacity: infoOpacity, transform: [{ translateY: infoY }] }]}>
          {/* Registration Code */}
          <LinearGradient colors={[COLORS.goldSurface, "rgba(255,184,0,0.02)"]} style={styles.infoCard}>
            <Text style={styles.infoCardLabel}>REGISTRATION CODE</Text>
            <Text style={styles.infoCardValue}>{registrationCode}</Text>
          </LinearGradient>

          {/* Date */}
          <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={styles.infoCard}>
            <Text style={styles.infoCardLabel}>REGISTRATION DATE</Text>
            <Text style={[styles.infoCardValue, { color: COLORS.textPrimary }]}>{formattedDate}</Text>
          </LinearGradient>

          {/* Coordinates */}
          <View style={styles.coordGrid}>
            <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={[styles.infoCard, { flex: 1 }]}>
              <Text style={styles.infoCardLabel}>RA</Text>
              <Text style={[styles.infoCardValue, { color: COLORS.textPrimary, fontSize: 14 }]}>
                {Math.floor(ra)}h {Math.floor((ra - Math.floor(ra)) * 60)}m
              </Text>
            </LinearGradient>
            <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={[styles.infoCard, { flex: 1 }]}>
              <Text style={styles.infoCardLabel}>DEC</Text>
              <Text style={[styles.infoCardValue, { color: COLORS.textPrimary, fontSize: 14 }]}>
                {dec >= 0 ? "+" : ""}{dec.toFixed(2)}°
              </Text>
            </LinearGradient>
          </View>

          {/* More details */}
          <View style={styles.coordGrid}>
            <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={[styles.infoCard, { flex: 1 }]}>
              <Text style={styles.infoCardLabel}>MAGNITUDE</Text>
              <Text style={[styles.infoCardValue, { color: COLORS.textPrimary, fontSize: 16 }]}>{mag.toFixed(2)}</Text>
            </LinearGradient>
            <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={[styles.infoCard, { flex: 1 }]}>
              <Text style={styles.infoCardLabel}>CONSTELLATION</Text>
              <Text style={[styles.infoCardValue, { color: COLORS.textPrimary, fontSize: 14 }]}>{constellation ?? "—"}</Text>
            </LinearGradient>
          </View>

          {/* Color */}
          <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={styles.infoCard}>
            <View style={styles.colorRow}>
              <Text style={styles.infoCardLabel}>STAR COLOR</Text>
              <View style={[styles.colorDot, { backgroundColor: starColor, shadowColor: starColor, shadowOpacity: 0.8, shadowRadius: 6, elevation: 4 }]} />
              <Text style={[styles.colorSpect, { color: starColor }]}>{spect ?? "—"}</Text>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Footer brand */}
        <View style={styles.footer}>
          <Text style={styles.footerBrand}>⭐ Star4you</Text>
          <Text style={styles.footerUrl}>star4you.tn</Text>
        </View>
      </ScrollView>

      {/* Back button */}
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.spaceDark },
  content: { alignItems: "center", paddingBottom: 40 },

  // Star area
  starArea: {
    width: W,
    height: 320,
    alignItems: "center",
    justifyContent: "center",
  },
  orbitRing: {
    position: "absolute",
    width: 200,
    height: 200,
  },
  starSphere: {
    width: 200,
    height: 200,
    alignItems: "center",
    justifyContent: "center",
  },
  farGlow: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  medGlow: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  innerGlow: {
    position: "absolute",
    width: 70,
    height: 70,
    borderRadius: 35,
    opacity: 0.4,
  },
  starCore: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 10,
    overflow: "hidden",
  },
  starHighlight: {
    position: "absolute",
    top: "15%",
    left: "20%",
    width: "30%",
    height: "30%",
    borderRadius: 100,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  spikeH: {
    position: "absolute",
    width: 150,
    height: 1,
    opacity: 0.15,
  },
  spikeV: {
    position: "absolute",
    width: 1,
    height: 150,
    opacity: 0.15,
  },
  spikeDiag1: {
    position: "absolute",
    width: 100,
    height: 1,
    opacity: 0.08,
    transform: [{ rotate: "45deg" }],
  },
  spikeDiag2: {
    position: "absolute",
    width: 100,
    height: 1,
    opacity: 0.08,
    transform: [{ rotate: "-45deg" }],
  },

  // Name
  nameBlock: { alignItems: "center", marginBottom: 28, paddingHorizontal: 20 },
  starName: {
    color: COLORS.gold,
    fontSize: 32,
    fontWeight: "bold",
    letterSpacing: 2.5,
    textAlign: "center",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 25,
  },
  nameDivider: {
    width: 60,
    height: 1,
    backgroundColor: COLORS.goldBorder,
    marginVertical: 10,
  },
  registrationLabel: {
    color: COLORS.goldDim,
    fontSize: 11,
    letterSpacing: 4,
    fontWeight: "bold",
  },

  // Info
  infoSection: { width: W - 40, gap: 10 },
  infoCard: {
    ...GLASS_CARD,
    padding: 16,
  },
  infoCardLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: "bold",
    marginBottom: 6,
  },
  infoCardValue: {
    color: COLORS.gold,
    fontSize: 18,
    fontWeight: "bold",
    fontFamily: FONTS.mono,
    letterSpacing: 2,
  },
  coordGrid: {
    flexDirection: "row",
    gap: 10,
  },
  colorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  colorSpect: {
    fontSize: 14,
    fontWeight: "bold",
    letterSpacing: 1,
  },

  // Footer
  footer: { alignItems: "center", marginTop: 28, gap: 4 },
  footerBrand: { color: COLORS.gold, fontSize: 16, fontWeight: "bold", letterSpacing: 2 },
  footerUrl: { color: COLORS.textMuted, fontSize: 12 },

  // Back button
  backBtn: {
    position: "absolute",
    top: 50,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceGlass,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.surfaceGlassBorder,
    zIndex: 10,
  },
  backText: { color: COLORS.white, fontSize: 18, fontWeight: "300" },
});
