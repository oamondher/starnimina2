// app/star-story.tsx — Star Story screen (adapted for expo-router)
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useEffect } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "@/i18n";

const C = {
  primary: "#05070A",
  primaryContainer: "#0D1117",
  gold: "#FFB800",
  goldSurface: "rgba(255,184,0,0.08)",
  surfaceLow: "#111827",
  surfaceCardBorder: "rgba(255,255,255,0.10)",
  onSurface: "#E5E7EB",
  onSurfaceVariant: "#9CA3AF",
};

export default function StarStoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { starName, constellation, registeredAt, dist } = useLocalSearchParams<{
    starName: string; constellation: string; registeredAt: string; dist: string;
  }>();

  const fadeAnims = Array.from({ length: 5 }, () => useRef(new Animated.Value(0)).current);

  useEffect(() => {
    Animated.stagger(600, fadeAnims.map((anim) =>
      Animated.timing(anim, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true })
    )).start();
  }, []);

  const distLy = dist ? (parseFloat(dist) * 3.26).toFixed(0) : "des milliers";
  const dateStr = registeredAt ? new Date(registeredAt).toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" }) : "";
  const name = starName || "Votre Étoile";
  const constName = constellation || "le ciel";

  const paragraphs = [
    t("story.p1").replace("{distance}", distLy).replace("{constellation}", constName),
    t("story.p2").replace("{date}", dateStr).replace("{star}", name),
    t("story.p3").replace("{star}", name).replace("{distance}", distLy),
    t("story.p4").replace("{constellation}", constName),
    t("story.p5").replace("{star}", name),
  ];

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <Text style={s.headerTitle}>💫 {t("story.title").replace("{star}", name)}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.starVisual}>
          <MaterialIcons name="auto-awesome" size={56} color={C.gold} />
        </View>
        <Text style={s.title}>{name}</Text>
        <Text style={s.subtitle}>{constName} · {distLy} années-lumière</Text>

        {paragraphs.map((p, i) => (
          <Animated.View key={i} style={{ opacity: fadeAnims[i], marginTop: 24 }}>
            <Text style={s.paragraph}>{p}</Text>
          </Animated.View>
        ))}

        <View style={s.footer}>
          <Text style={s.footerText}>✦ Star4you — Registre International d'Étoiles</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.primary },
  header: {
    backgroundColor: C.primaryContainer,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 16,
  },
  headerTitle: { fontSize: 15, fontWeight: "700", color: "#fff", flex: 1, textAlign: "center" },
  content: { padding: 24, paddingBottom: 60 },
  starVisual: { alignItems: "center", paddingVertical: 24 },
  title: { fontSize: 28, fontWeight: "800", color: C.gold, textAlign: "center" },
  subtitle: { fontSize: 13, color: C.onSurfaceVariant, textAlign: "center", marginTop: 4 },
  paragraph: { fontSize: 15, color: C.onSurface, lineHeight: 26, fontStyle: "italic" },
  footer: { alignItems: "center", paddingTop: 40 },
  footerText: { fontSize: 11, color: C.onSurfaceVariant, letterSpacing: 0.5 },
});
