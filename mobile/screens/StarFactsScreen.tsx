import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Animated,
  Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../App";
import { COLORS, GLASS_CARD, GLASS_CARD_GOLD, FONTS } from "../theme";
import { getDailyFact, getRandomFacts, StarFact, CONSTELLATION_GUIDE, ConstellationInfo } from "../starFacts";

type Props = { navigation: StackNavigationProp<RootStackParamList, "StarFacts"> };

const { width: W } = Dimensions.get("window");

function FactCard({ fact, index, highlight }: { fact: StarFact; index: number; highlight?: boolean }) {
  const slideY = useRef(new Animated.Value(40)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideY, { toValue: 0, tension: 50, friction: 8, delay: index * 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  const categoryColor = {
    "mind-blowing": COLORS.gold,
    "science": COLORS.lavender,
    "history": COLORS.emerald,
    "mythology": "#E879F9",
    "fun": COLORS.goldLight,
  }[fact.category] ?? COLORS.textSecondary;

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: slideY }] }}>
      <LinearGradient
        colors={highlight ? [COLORS.goldSurface, "rgba(255,184,0,0.02)"] : [COLORS.surfaceGlass, COLORS.spaceDark]}
        style={[styles.factCard, highlight && styles.factCardHighlight]}
      >
        {highlight && <Text style={styles.dailyBadge}>⭐ FACT OF THE DAY</Text>}
        <View style={styles.factHeader}>
          <Text style={styles.factEmoji}>{fact.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.factTitle, highlight && { color: COLORS.gold }]}>{fact.title}</Text>
            <View style={[styles.categoryBadge, { backgroundColor: categoryColor + "18", borderColor: categoryColor + "40" }]}>
              <Text style={[styles.categoryText, { color: categoryColor }]}>{fact.category.toUpperCase()}</Text>
            </View>
          </View>
        </View>
        <Text style={styles.factText}>{fact.fact}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

function ConstellationCard({ info, index }: { info: ConstellationInfo; index: number }) {
  const slideX = useRef(new Animated.Value(60)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideX, { toValue: 0, tension: 50, friction: 8, delay: index * 100, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 100, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateX: slideX }] }}>
      <LinearGradient colors={[COLORS.surfaceGlass, COLORS.spaceDark]} style={styles.constCard}>
        <View style={styles.constHeader}>
          <Text style={styles.constEmoji}>{info.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.constName}>{info.name}</Text>
            <Text style={styles.constLatin}>{info.latin}</Text>
          </View>
          <View style={styles.seasonBadge}>
            <Text style={styles.seasonText}>{info.bestSeason}</Text>
          </View>
        </View>
        <Text style={styles.constMyth}>{info.myth}</Text>
        <View style={styles.constMetaRow}>
          <Text style={styles.constMeta}>⭐ {info.brightestStar}</Text>
          <Text style={styles.constMeta}>✦ {info.starsCount} main stars</Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

export default function StarFactsScreen({ navigation }: Props) {
  const [tab, setTab] = useState<"facts" | "constellations">("facts");
  const daily = getDailyFact();
  const moreFacts = getRandomFacts(8);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={[COLORS.spaceDark, COLORS.spaceMid, COLORS.spaceDeep]} style={[StyleSheet.absoluteFill, { zIndex: -1 }]} />

      {/* Tab bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, tab === "facts" && styles.tabActive]}
          onPress={() => setTab("facts")}
        >
          <Text style={[styles.tabText, tab === "facts" && styles.tabTextActive]}>💡 Star Facts</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === "constellations" && styles.tabActive]}
          onPress={() => setTab("constellations")}
        >
          <Text style={[styles.tabText, tab === "constellations" && styles.tabTextActive]}>🌌 Constellations</Text>
        </TouchableOpacity>
      </View>

      {tab === "facts" ? (
        <View style={styles.cardList}>
          {/* Daily fact at the top */}
          <FactCard fact={daily} index={0} highlight />
          {/* Random selection */}
          {moreFacts.map((fact, i) => (
            <FactCard key={i} fact={fact} index={i + 1} />
          ))}
        </View>
      ) : (
        <View style={styles.cardList}>
          {CONSTELLATION_GUIDE.map((info, i) => (
            <ConstellationCard key={info.name} info={info} index={i} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.spaceDark },
  content: { padding: 20, paddingBottom: 40 },

  // Tabs
  tabBar: {
    flexDirection: "row", gap: 8, marginBottom: 20,
    backgroundColor: COLORS.surfaceGlass, borderRadius: 14, padding: 4,
    borderWidth: 1, borderColor: COLORS.surfaceGlassBorder,
  },
  tab: { flex: 1, paddingVertical: 12, alignItems: "center", borderRadius: 11 },
  tabActive: { backgroundColor: COLORS.goldSurface, borderWidth: 1, borderColor: COLORS.goldBorder },
  tabText: { color: COLORS.textMuted, fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: COLORS.gold },

  cardList: { gap: 12 },

  // Fact card
  factCard: {
    ...GLASS_CARD,
    padding: 18,
  },
  factCardHighlight: {
    borderColor: COLORS.goldBorder,
    backgroundColor: COLORS.goldSurface,
  },
  dailyBadge: { color: COLORS.gold, fontSize: 9, fontWeight: "bold", letterSpacing: 3, marginBottom: 10 },
  factHeader: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 10 },
  factEmoji: { fontSize: 28, marginTop: 2 },
  factTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "bold", marginBottom: 4 },
  categoryBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  categoryText: { fontSize: 8, fontWeight: "bold", letterSpacing: 2 },
  factText: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 22 },

  // Constellation card
  constCard: {
    ...GLASS_CARD,
    padding: 18,
  },
  constHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  constEmoji: { fontSize: 32 },
  constName: { color: COLORS.gold, fontSize: 18, fontWeight: "bold", letterSpacing: 1 },
  constLatin: { color: COLORS.textMuted, fontSize: 11, fontStyle: "italic", marginTop: 2 },
  seasonBadge: { backgroundColor: COLORS.lavenderSurface, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: COLORS.lavenderBorder },
  seasonText: { color: COLORS.lavender, fontSize: 9, fontWeight: "bold", letterSpacing: 1 },
  constMyth: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20, marginBottom: 10 },
  constMetaRow: { flexDirection: "row", gap: 16 },
  constMeta: { color: COLORS.textMuted, fontSize: 11, fontFamily: FONTS.mono },
});
