import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { DEMO_STARS, DemoStar } from "../demoStars";
import { playTap, playTwinkle } from "../sounds";
import { COLORS, GRADIENTS, GLASS_CARD, FONTS } from "../theme";

type Props = { navigation: StackNavigationProp<RootStackParamList, "Explore"> };

const { width } = Dimensions.get("window");

// Star color based on spectral type
function starColor(spect: string): string {
  const first = spect.charAt(0).toUpperCase();
  switch (first) {
    case "O": return "#9bb0ff";
    case "B": return "#aabfff";
    case "A": return "#cad7ff";
    case "F": return "#f8f7ff";
    case "G": return "#fff4ea";
    case "K": return "#ffd2a1";
    case "M": return "#ffcc6f";
    default: return "#fff";
  }
}

function magToSize(mag: number): number {
  return Math.max(6, 32 - mag * 8);
}

function StarCard({ star, index, navigation }: { star: DemoStar; index: number; navigation: Props["navigation"] }) {
  const slideAnim = useRef(new Animated.Value(60)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const twinkle = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    // Staggered entrance
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        delay: index * 120,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 120,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        delay: index * 120,
        useNativeDriver: true,
      }),
    ]).start();

    // Star twinkle
    Animated.loop(
      Animated.sequence([
        Animated.timing(twinkle, {
          toValue: 1,
          duration: 1500 + index * 300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(twinkle, {
          toValue: 0.3,
          duration: 1500 + index * 300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const color = starColor(star.spect);
  const size = magToSize(star.mag);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
      }}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => {
          playTap();
          navigation.navigate("DemoDetail", { starId: star.id });
        }}
      >
        <LinearGradient
          colors={[COLORS.surfaceGlass, COLORS.spaceDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          {/* Star glow */}
          <View style={styles.starVisual}>
            <Animated.View
              style={[
                styles.starGlow,
                {
                  width: size * 2.5,
                  height: size * 2.5,
                  borderRadius: size * 1.25,
                  backgroundColor: color,
                  opacity: twinkle.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.1, 0.3],
                  }),
                },
              ]}
            />
            <Animated.View
              style={[
                styles.starCore,
                {
                  width: size,
                  height: size,
                  borderRadius: size / 2,
                  backgroundColor: color,
                  opacity: twinkle,
                  shadowColor: color,
                  shadowRadius: size,
                  shadowOpacity: 0.8,
                },
              ]}
            />
          </View>

          {/* Info */}
          <View style={styles.cardInfo}>
            <Text style={[styles.cardName, { color }]}>{star.name}</Text>
            <Text style={styles.cardProper}>{star.properName}</Text>
            <View style={styles.cardMeta}>
              <Text style={styles.cardMetaText}>🌌 {star.constellation}</Text>
              <Text style={styles.cardMetaText}>✦ {star.mag.toFixed(2)}</Text>
              <Text style={styles.cardMetaText}>📏 {(star.dist * 3.26).toFixed(0)} ly</Text>
            </View>
          </View>

          {/* Arrow */}
          <Text style={styles.cardArrow}>›</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function ExploreScreen({ navigation }: Props) {
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-30)).current;

  useEffect(() => {
    playTwinkle();
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(headerY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerOpacity, transform: [{ translateY: headerY }] }]}>
        <Text style={styles.headerEmoji}>🌟</Text>
        <Text style={styles.headerTitle}>Explore the Stars</Text>
        <Text style={styles.headerSubtitle}>
          No registration code needed! Tap any star to learn about it and find it in the sky using AR.
        </Text>
      </Animated.View>

      {/* Tip */}
      <View style={styles.tip}>
        <Text style={styles.tipText}>💡 Tap a star to see its details, fun facts, and find it in augmented reality!</Text>
      </View>

      {/* Star list */}
      <View style={styles.starList}>
        {DEMO_STARS.map((star, idx) => (
          <StarCard key={star.id} star={star} index={idx} navigation={navigation} />
        ))}
      </View>

      {/* Upsell */}
      <LinearGradient
        colors={[COLORS.goldSurface, "rgba(255,184,0,0.02)"]}
        style={styles.upsell}
      >
        <Text style={styles.upsellEmoji}>⭐</Text>
        <Text style={styles.upsellTitle}>Want your own star?</Text>
        <Text style={styles.upsellText}>
          Name a real star in the night sky! Get a personalized certificate, constellation map, and AR tracking.
        </Text>
        <TouchableOpacity style={styles.upsellBtn} onPress={() => playTap()}>
          <Text style={styles.upsellBtnText}>Visit star4you.tn →</Text>
        </TouchableOpacity>
      </LinearGradient>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.spaceDark },
  content: { paddingBottom: 40 },

  header: { alignItems: "center", paddingTop: 20, paddingHorizontal: 24, paddingBottom: 20 },
  headerEmoji: { fontSize: 48, marginBottom: 8 },
  headerTitle: { color: COLORS.gold, fontSize: 26, fontWeight: "bold", textAlign: "center", marginBottom: 8, letterSpacing: 1 },
  headerSubtitle: { color: COLORS.textSecondary, fontSize: 14, textAlign: "center", lineHeight: 21 },

  tip: {
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: COLORS.lavenderSurface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.lavenderBorder,
  },
  tipText: { color: COLORS.lavender, fontSize: 13, textAlign: "center", lineHeight: 19 },

  starList: { paddingHorizontal: 16, gap: 12 },

  card: {
    ...GLASS_CARD,
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
    overflow: "hidden",
  },

  starVisual: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  starGlow: { position: "absolute" },
  starCore: {
    shadowOffset: { width: 0, height: 0 },
  },

  cardInfo: { flex: 1, gap: 3 },
  cardName: { fontSize: 18, fontWeight: "bold", letterSpacing: 0.5 },
  cardProper: { color: COLORS.textMuted, fontSize: 12, fontStyle: "italic" },
  cardMeta: { flexDirection: "row", gap: 10, marginTop: 4 },
  cardMetaText: { color: COLORS.textSecondary, fontSize: 11, fontFamily: FONTS.mono },
  cardArrow: { color: COLORS.textMuted, fontSize: 28, fontWeight: "300" },

  upsell: {
    marginHorizontal: 16,
    marginTop: 28,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  upsellEmoji: { fontSize: 36, marginBottom: 8 },
  upsellTitle: { color: COLORS.gold, fontSize: 20, fontWeight: "bold", marginBottom: 8, letterSpacing: 1 },
  upsellText: { color: COLORS.textSecondary, fontSize: 13, textAlign: "center", lineHeight: 20, marginBottom: 16 },
  upsellBtn: {
    backgroundColor: COLORS.goldSurface,
    borderRadius: 30,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  upsellBtnText: { color: COLORS.gold, fontWeight: "600", fontSize: 14 },
});
