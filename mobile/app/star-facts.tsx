// app/star-facts.tsx — Star Facts & Constellation Guide (stack screen)
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { STAR_FACTS, CONSTELLATION_GUIDE, getDailyFact } from "@/starFacts";

const C = {
  primary: "#05070A",
  primaryContainer: "#0D1117",
  gold: "#FFB800",
  goldSurface: "rgba(255,184,0,0.08)",
  goldBorder: "rgba(255,184,0,0.20)",
  surfaceLow: "#111827",
  surfaceHigh: "#1F2937",
  surfaceCardBorder: "rgba(255,255,255,0.10)",
  onSurface: "#E5E7EB",
  onSurfaceVariant: "#9CA3AF",
  outlineVariant: "#374151",
  lavender: "#A78BFA",
};

const CATEGORIES = [
  { id: "all", label: "Tout" },
  { id: "mind-blowing", label: "Incroyable" },
  { id: "science", label: "Science" },
  { id: "history", label: "Histoire" },
  { id: "mythology", label: "Mythologie" },
  { id: "fun", label: "Fun" },
];

export default function StarFactsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<"facts" | "constellations">("facts");
  const [category, setCategory] = useState("all");

  const filteredFacts = category === "all"
    ? STAR_FACTS
    : STAR_FACTS.filter((f) => f.category === category);

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <Text style={s.headerTitle}>Faits & Guide Étoiles</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Tab toggle */}
      <View style={s.tabToggle}>
        <TouchableOpacity
          style={[s.tabBtn, tab === "facts" && s.tabBtnActive]}
          onPress={() => setTab("facts")}
        >
          <Text style={[s.tabBtnText, tab === "facts" && s.tabBtnTextActive]}>Faits</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tabBtn, tab === "constellations" && s.tabBtnActive]}
          onPress={() => setTab("constellations")}
        >
          <Text style={[s.tabBtnText, tab === "constellations" && s.tabBtnTextActive]}>Constellations</Text>
        </TouchableOpacity>
      </View>

      {tab === "facts" ? (
        <>
          {/* Category chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[s.chip, category === cat.id && s.chipActive]}
                onPress={() => setCategory(cat.id)}
              >
                <Text style={[s.chipText, category === cat.id && s.chipTextActive]}>{cat.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <FlatList
            data={filteredFacts}
            keyExtractor={(_, i) => String(i)}
            contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={s.factCard}>
                <Text style={s.factEmoji}>{item.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.factTitle}>{item.title}</Text>
                  <Text style={s.factText}>{item.fact}</Text>
                  <View style={s.factBadge}>
                    <Text style={s.factBadgeText}>{item.category}</Text>
                  </View>
                </View>
              </View>
            )}
          />
        </>
      ) : (
        <FlatList
          data={CONSTELLATION_GUIDE}
          keyExtractor={(item) => item.name}
          contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={s.constCard}>
              <Text style={s.constEmoji}>{item.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.constName}>{item.name}</Text>
                <Text style={s.constLatin}>{item.latin}</Text>
                <Text style={s.constMyth} numberOfLines={2}>{item.myth}</Text>
                <View style={s.constMeta}>
                  <Text style={s.constMetaText}>⭐ {item.brightestStar}</Text>
                  <Text style={s.constMetaText}>🌤 {item.bestSeason}</Text>
                  <Text style={s.constMetaText}>✦ {item.starsCount} étoiles</Text>
                </View>
              </View>
            </View>
          )}
        />
      )}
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

  tabToggle: {
    flexDirection: "row", marginHorizontal: 20, marginTop: 16,
    backgroundColor: C.surfaceLow, borderRadius: 12, padding: 4,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  tabBtnActive: { backgroundColor: C.gold },
  tabBtnText: { fontSize: 13, fontWeight: "600", color: C.onSurfaceVariant },
  tabBtnTextActive: { fontWeight: "700", color: C.primary },

  chips: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: C.surfaceHigh },
  chipActive: { backgroundColor: C.gold },
  chipText: { fontSize: 12, fontWeight: "600", color: C.onSurfaceVariant },
  chipTextActive: { color: C.primary },

  factCard: {
    backgroundColor: C.surfaceLow, borderRadius: 16, padding: 16,
    flexDirection: "row", gap: 14, borderWidth: 1, borderColor: C.surfaceCardBorder,
  },
  factEmoji: { fontSize: 28 },
  factTitle: { fontSize: 14, fontWeight: "700", color: C.onSurface, marginBottom: 4 },
  factText: { fontSize: 12, color: C.onSurfaceVariant, lineHeight: 18 },
  factBadge: {
    alignSelf: "flex-start", marginTop: 8,
    backgroundColor: C.goldSurface, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999,
  },
  factBadgeText: { fontSize: 10, fontWeight: "600", color: C.gold, textTransform: "uppercase" },

  constCard: {
    backgroundColor: C.surfaceLow, borderRadius: 16, padding: 16,
    flexDirection: "row", gap: 14, borderWidth: 1, borderColor: C.surfaceCardBorder,
  },
  constEmoji: { fontSize: 36 },
  constName: { fontSize: 16, fontWeight: "700", color: C.onSurface },
  constLatin: { fontSize: 12, color: C.lavender, fontStyle: "italic", marginBottom: 4 },
  constMyth: { fontSize: 12, color: C.onSurfaceVariant, lineHeight: 18 },
  constMeta: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  constMetaText: { fontSize: 10, color: C.onSurfaceVariant, fontWeight: "600" },
});
