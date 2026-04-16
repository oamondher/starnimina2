// app/star-3d.tsx — Star 3D View (supernova.png image with glow effects)
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme";

const { width: W } = Dimensions.get("window");

export default function Star3DScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const { theme } = useTheme();
  const { starName, registrationCode, registeredAt, constellation, dedicatedTo } = useLocalSearchParams<{
    starName: string; registrationCode: string; registeredAt: string;
    constellation: string; dedicatedTo: string;
  }>();

  const fadeIn = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const textFade = useRef(new Animated.Value(0)).current;

  const dateStr = registeredAt
    ? new Date(registeredAt).toLocaleDateString(lang === "ar" ? "ar-TN" : lang === "en" ? "en-US" : "fr-FR", { year: "numeric", month: "long", day: "numeric" })
    : "";

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeIn, { toValue: 1, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, tension: 30, friction: 5, useNativeDriver: true }),
      ]),
      Animated.timing(textFade, { toValue: 1, duration: 800, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={[s.container, { backgroundColor: "#060612" }]}>
      <LinearGradient colors={["#060612", "#0a0a2e", "#060612"]} style={StyleSheet.absoluteFill} />

      {/* Back button */}
      <Pressable
        style={[s.backBtn, { top: insets.top + 10 }]}
        onPress={() => router.back()}
        hitSlop={12}
      >
        <MaterialIcons name="arrow-back" size={24} color="#fff" />
      </Pressable>

      <ScrollView contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
        {/* Star image with glow */}
        <Animated.View style={[s.imageWrap, { opacity: fadeIn, transform: [{ scale: scaleAnim }] }]}>
          {/* Outer glow ring */}
          <Animated.View style={[s.glowRing, {
            opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.35] }),
            transform: [{ scale: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }],
          }]} />

          <Image
            source={require("../assets/supernova.png")}
            style={s.starImage}
            resizeMode="cover"
          />

          {/* Overlay gradient for text readability */}
          <LinearGradient
            colors={["transparent", "rgba(6,6,18,0.5)", "rgba(6,6,18,0.95)"]}
            style={s.imageOverlay}
          />

          {/* Name overlay */}
          <Animated.View style={[s.nameOverlay, { opacity: textFade }]}>
            <Text style={s.starNameText}>{starName}</Text>
            {dedicatedTo ? <Text style={s.dedicatedText}>{t("dash.dedicatedTo", { name: dedicatedTo })}</Text> : null}
          </Animated.View>
        </Animated.View>

        {/* Info section */}
        <Animated.View style={[s.infoSection, { opacity: textFade }]}>
          {dateStr ? <Text style={s.dateText}>{t("star3d.registered", { date: dateStr })}</Text> : null}

          {constellation ? (
            <View style={s.constellationBadge}>
              <Text style={s.constellationText}>⟡ {constellation}</Text>
            </View>
          ) : null}

          <View style={s.messageBorder}>
            <Text style={s.messageText}>{t("star3d.message")}</Text>
          </View>

          <View style={s.codeBadge}>
            <Text style={s.codeText}>{registrationCode}</Text>
          </View>

          <Text style={s.brand}>Star4you</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const IMG_SIZE = W * 0.85;

const s = StyleSheet.create({
  container: { flex: 1 },
  backBtn: {
    position: "absolute", left: 20, zIndex: 50,
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", alignItems: "center",
  },
  scrollContent: { alignItems: "center", paddingTop: 100 },

  imageWrap: {
    width: IMG_SIZE, height: IMG_SIZE, borderRadius: IMG_SIZE / 2,
    overflow: "hidden", position: "relative", alignSelf: "center",
  },
  glowRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: IMG_SIZE / 2,
    borderWidth: 2,
    borderColor: "rgba(167,139,250,0.4)",
    shadowColor: "#A78BFA",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 40,
  },
  starImage: { width: "100%", height: "100%", borderRadius: IMG_SIZE / 2 },
  imageOverlay: { position: "absolute", bottom: 0, left: 0, right: 0, height: "50%" },
  nameOverlay: { position: "absolute", bottom: 24, left: 24, right: 24 },
  starNameText: { fontSize: 26, fontWeight: "800", color: "#fff", textShadowColor: "rgba(0,0,0,0.8)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 },
  dedicatedText: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 4, fontStyle: "italic" },

  infoSection: { alignItems: "center", paddingTop: 28, paddingHorizontal: 32 },
  dateText: { fontSize: 13, color: "rgba(167,139,250,0.8)", fontWeight: "600", letterSpacing: 0.5 },
  constellationBadge: { backgroundColor: "rgba(167,139,250,0.12)", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6, marginTop: 12 },
  constellationText: { color: "#A78BFA", fontSize: 13, fontWeight: "700" },
  messageBorder: {
    borderLeftWidth: 3, borderLeftColor: "rgba(255,184,0,0.3)",
    paddingLeft: 16, marginTop: 24, marginBottom: 20,
  },
  messageText: { color: "rgba(255,255,255,0.7)", fontSize: 16, fontStyle: "italic", lineHeight: 24, textAlign: "center" },
  codeBadge: { backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 10, paddingHorizontal: 20, paddingVertical: 8, marginTop: 4 },
  codeText: { fontSize: 12, fontWeight: "700", color: "rgba(255,255,255,0.4)", letterSpacing: 1 },
  brand: { fontSize: 14, fontWeight: "800", color: "rgba(255,184,0,0.3)", letterSpacing: 2, marginTop: 24, textTransform: "uppercase" },
});
