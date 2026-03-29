import React, { useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  Easing,
  Dimensions,
  TouchableOpacity,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../App";
import { COLORS } from "../theme";
import { useI18n } from "../i18n";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "StarStory">;
  route: RouteProp<RootStackParamList, "StarStory">;
};

const { width: W } = Dimensions.get("window");

export default function StarStoryScreen({ navigation, route }: Props) {
  const { t } = useI18n();
  const { starName, constellation, registeredAt, dist } = route.params;

  const fadeAnims = Array.from({ length: 6 }, () => useRef(new Animated.Value(0)).current);
  const slideAnims = Array.from({ length: 6 }, () => useRef(new Animated.Value(40)).current);

  const distLy = dist ? (dist * 3.26).toFixed(0) : "1000";
  const dateStr = new Date(registeredAt).toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const constellationName = constellation || "le ciel";

  useEffect(() => {
    const anims = fadeAnims.map((fade, i) =>
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 1,
          duration: 800,
          delay: i * 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(slideAnims[i], {
          toValue: 0,
          duration: 800,
          delay: i * 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    );
    Animated.stagger(200, anims).start();
  }, []);

  const paragraphs = [
    t("story.p1", { distance: distLy, constellation: constellationName }),
    t("story.p2", { date: dateStr, star: starName }),
    t("story.p3", { star: starName, distance: distLy }),
    t("story.p4", { constellation: constellationName, star: starName }),
    t("story.p5", { star: starName }),
  ];

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#060612", "#0a0a2e", "#060612"]}
        style={StyleSheet.absoluteFill}
      />

      {/* Back button */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
      >
        <Text style={styles.backArrow}>←</Text>
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <Animated.View
          style={{
            opacity: fadeAnims[0],
            transform: [{ translateY: slideAnims[0] }],
          }}
        >
          <Text style={styles.emoji}>✦</Text>
          <Text style={styles.title}>
            {t("story.title", { star: starName })}
          </Text>
          <View style={styles.divider} />
        </Animated.View>

        {/* Story paragraphs */}
        {paragraphs.map((p, i) => (
          <Animated.View
            key={i}
            style={{
              opacity: fadeAnims[Math.min(i + 1, 5)],
              transform: [{ translateY: slideAnims[Math.min(i + 1, 5)] }],
            }}
          >
            <Text style={styles.paragraph}>{p}</Text>
          </Animated.View>
        ))}

        {/* Decorative footer */}
        <Animated.View
          style={{
            opacity: fadeAnims[5],
            transform: [{ translateY: slideAnims[5] }],
            alignItems: "center",
            marginTop: 32,
          }}
        >
          <Text style={styles.starSymbol}>⭐</Text>
          <Text style={styles.brand}>Star4you</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#060612",
  },
  content: {
    paddingHorizontal: 28,
    paddingTop: Platform.OS === "ios" ? 100 : 80,
    paddingBottom: 60,
  },
  backButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 54 : 40,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  backArrow: {
    color: "#fff",
    fontSize: 20,
    marginTop: -2,
  },
  emoji: {
    fontSize: 40,
    textAlign: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.gold,
    textAlign: "center",
    letterSpacing: 0.5,
    lineHeight: 34,
  },
  divider: {
    width: 60,
    height: 1,
    backgroundColor: "rgba(251,191,36,0.3)",
    alignSelf: "center",
    marginVertical: 24,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 28,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    marginBottom: 24,
    letterSpacing: 0.3,
  },
  starSymbol: {
    fontSize: 28,
    marginBottom: 8,
  },
  brand: {
    fontSize: 12,
    color: "rgba(255,255,255,0.3)",
    letterSpacing: 3,
    textTransform: "uppercase",
  },
});
