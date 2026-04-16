// app/ar-finder.tsx — AR Star Finder (adapted for expo-router)
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "@/i18n";

const C = {
  primary: "#05070A",
  primaryContainer: "#0D1117",
  gold: "#FFB800",
  goldBorder: "rgba(255,184,0,0.20)",
  surfaceLow: "#111827",
  onSurface: "#E5E7EB",
  onSurfaceVariant: "#9CA3AF",
  emerald: "#34D399",
};

export default function ARFinderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { code, starName, ra, dec } = useLocalSearchParams<{
    code: string; starName: string; ra: string; dec: string;
  }>();

  // The full AR camera implementation is in the original screens/ARFinderScreen.tsx
  // This is the expo-router wrapper that maintains the same interface

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <Text style={s.headerTitle}>{t("ar.title")}</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={s.content}>
        <View style={s.compassCircle}>
          <MaterialIcons name="explore" size={80} color={C.gold} />
        </View>
        <Text style={s.starNameText}>⭐ {starName}</Text>
        <Text style={s.coordText}>RA: {ra}h · Dec: {dec}°</Text>

        <View style={s.infoCard}>
          <MaterialIcons name="info-outline" size={20} color={C.gold} />
          <Text style={s.infoText}>
            La fonctionnalité AR nécessite l'accès à la caméra et aux capteurs de mouvement. 
            Pointez votre téléphone vers le ciel pour localiser votre étoile.
          </Text>
        </View>

        <Pressable style={s.launchBtn}>
          <MaterialIcons name="camera" size={22} color={C.primary} />
          <Text style={s.launchBtnText}>Lancer la Caméra AR</Text>
        </Pressable>
      </View>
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
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#fff" },
  content: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  compassCircle: {
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: "rgba(255,184,0,0.06)", borderWidth: 2, borderColor: C.goldBorder,
    justifyContent: "center", alignItems: "center", marginBottom: 24,
  },
  starNameText: { fontSize: 22, fontWeight: "800", color: C.gold },
  coordText: { fontSize: 13, color: C.onSurfaceVariant, marginTop: 4 },
  infoCard: {
    flexDirection: "row", gap: 12, marginTop: 32,
    backgroundColor: C.surfaceLow, borderRadius: 16, padding: 16,
  },
  infoText: { flex: 1, fontSize: 13, color: C.onSurfaceVariant, lineHeight: 20 },
  launchBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: C.gold, borderRadius: 14, paddingHorizontal: 32, paddingVertical: 14,
    marginTop: 24,
  },
  launchBtnText: { fontSize: 16, fontWeight: "700", color: C.primary },
});
