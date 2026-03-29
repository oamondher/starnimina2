import React, { useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  Animated,
  Easing,
  Dimensions,
  TouchableOpacity,
  Platform,
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { COLORS } from "../theme";
import { useI18n } from "../i18n";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "Star3DView">;
  route: RouteProp<RootStackParamList, "Star3DView">;
};

const { width: W, height: H } = Dimensions.get("window");

export default function Star3DViewScreen({ navigation, route }: Props) {
  const { t } = useI18n();
  const { starName, registrationCode, registeredAt, constellation, dedicatedTo } = route.params;

  const fadeIn = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const textFade = useRef(new Animated.Value(0)).current;

  const dateStr = new Date(registeredAt).toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeIn, { toValue: 1, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, tension: 30, friction: 5, useNativeDriver: true }),
      ]),
      Animated.timing(textFade, { toValue: 1, duration: 800, useNativeDriver: true }),
    ]).start();

    // Continuous glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#060612", "#0a0a2e", "#060612"]} style={StyleSheet.absoluteFill} />

      {/* Back button */}
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
        <Text style={styles.backArrow}>{"←"}</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Star image with glow */}
        <Animated.View style={[styles.imageContainer, { opacity: fadeIn, transform: [{ scale: scaleAnim }] }]}>
          {/* Outer glow ring */}
          <Animated.View style={[styles.glowRing, {
            opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.3] }),
            transform: [{ scale: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }],
          }]} />

          <Image
            source={require("../assets/supernova.png")}
            style={styles.starImage}
            resizeMode="cover"
          />

          {/* Overlay gradient for text readability */}
          <LinearGradient
            colors={["transparent", "rgba(6,6,18,0.6)", "rgba(6,6,18,0.95)"]}
            style={styles.imageOverlay}
          />

          {/* Name overlay on the image */}
          <Animated.View style={[styles.nameOverlay, { opacity: textFade }]}>
            <Text style={styles.starNameOnImage}>{starName}</Text>
            {dedicatedTo && (
              <Text style={styles.dedicatedToOnImage}>{t("dash.dedicatedTo", { name: dedicatedTo })}</Text>
            )}
          </Animated.View>
        </Animated.View>

        {/* Info below image */}
        <Animated.View style={[styles.infoSection, { opacity: textFade }]}>
          <Text style={styles.dateText}>{t("star3d.registered", { date: dateStr })}</Text>

          {constellation && (
            <View style={styles.constellationBadge}>
              <Text style={styles.constellationText}>⟡ {constellation}</Text>
            </View>
          )}

          <View style={styles.messageBorder}>
            <Text style={styles.messageText}>{t("star3d.message")}</Text>
          </View>

          {/* Registration code */}
          <View style={styles.codeBadge}>
            <Text style={styles.codeText}>{registrationCode}</Text>
          </View>

          {/* Brand */}
          <Text style={styles.brand}>Star4you</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const IMG_SIZE = W * 0.85;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060612" },
  scrollContent: {
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 90 : 70,
    paddingBottom: 60,
  },
  backButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 54 : 40,
    left: 16,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center", justifyContent: "center",
    zIndex: 20,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
  },
  backArrow: { color: "#fff", fontSize: 20, marginTop: -2 },

  imageContainer: {
    width: IMG_SIZE, height: IMG_SIZE,
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.2)",
  },
  glowRing: {
    position: "absolute",
    top: -20, left: -20, right: -20, bottom: -20,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: "rgba(251,191,36,0.3)",
  },
  starImage: {
    width: "100%", height: "100%",
  },
  imageOverlay: {
    position: "absolute",
    bottom: 0, left: 0, right: 0, height: "50%",
  },
  nameOverlay: {
    position: "absolute",
    bottom: 20, left: 20, right: 20,
    alignItems: "center",
  },
  starNameOnImage: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
    letterSpacing: 1,
  },
  dedicatedToOnImage: {
    fontSize: 14,
    color: COLORS.gold,
    textAlign: "center",
    marginTop: 6,
    fontWeight: "500",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },

  infoSection: { alignItems: "center", paddingHorizontal: 28 },
  dateText: {
    fontSize: 14, color: "rgba(255,255,255,0.5)",
    letterSpacing: 0.5, marginBottom: 16,
  },
  constellationBadge: {
    backgroundColor: "rgba(251,191,36,0.1)",
    borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 6,
    borderWidth: 1, borderColor: "rgba(251,191,36,0.2)",
    marginBottom: 24,
  },
  constellationText: {
    color: COLORS.gold, fontSize: 13, fontWeight: "600", letterSpacing: 1,
  },
  messageBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 16,
    paddingHorizontal: 24, paddingVertical: 16,
    marginBottom: 24,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  messageText: {
    fontSize: 15, lineHeight: 24,
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    fontStyle: "italic",
  },
  codeBadge: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 8,
    paddingHorizontal: 16, paddingVertical: 8,
    marginBottom: 24,
  },
  codeText: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 11, letterSpacing: 2,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  brand: {
    fontSize: 12, color: "rgba(255,255,255,0.2)",
    letterSpacing: 3, textTransform: "uppercase",
  },
});
