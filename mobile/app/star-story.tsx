/**
 * StarNomina — Your Star's Story
 *
 * Rich, romantic + astronomical narrative page.
 * Each section combines real data with poetic storytelling.
 * Dynamic icons, constellation art, spectral color, distance visualization.
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StarFieldBg from "@/components/StarFieldBg";
import { DS, SP, TYPE } from "@/design";
import { useStar } from "@/starContext";

const { width: W } = Dimensions.get("window");

const SPECTRAL_COLORS: Record<string, string> = {
  O: "#9bb0ff", B: "#aabfff", A: "#cad7ff", F: "#f8f7ff",
  G: "#fff4ea", K: "#ffd2a1", M: "#ffcc6f",
};

function getStarColor(spect: string | null): string {
  if (!spect) return DS.gold;
  const type = spect.charAt(0).toUpperCase();
  return SPECTRAL_COLORS[type] ?? DS.gold;
}

function getStarDescription(spect: string | null): string {
  if (!spect) return "une étoile mystérieuse";
  const type = spect.charAt(0).toUpperCase();
  const descs: Record<string, string> = {
    O: "une géante bleue brûlante, parmi les plus chaudes de l'univers (>30 000°C)",
    B: "une étoile bleu-blanc, jeune et lumineuse, brillant de mille feux",
    A: "une étoile blanc pur, comme Sirius, la plus brillante du ciel nocturne",
    F: "une étoile blanc-jaune, similaire à notre Soleil mais plus chaude",
    G: "une étoile jaune comme notre Soleil, berceau potentiel de vie",
    K: "une étoile orange, plus froide et ancienne, gardienne silencieuse du cosmos",
    M: "une naine rouge, petite mais incroyablement longévive — elle brillera des trillions d'années",
  };
  return descs[type] ?? "une étoile aux propriétés fascinantes";
}

function lightYearsToKm(ly: number): string {
  const km = ly * 9.461e12;
  if (km >= 1e15) return `${(km / 1e15).toFixed(1)} quadrillion km`;
  if (km >= 1e12) return `${(km / 1e12).toFixed(1)} trillion km`;
  return `${(km / 1e9).toFixed(0)} milliard km`;
}

export default function StarStoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data } = useStar();

  if (!data) return null;

  const { star } = data;
  const name = data.starName;
  const constName = star.constellation ?? "les confins du cosmos";
  const distLy = star.dist ? star.dist.toFixed(1) : null;
  const dateStr = new Date(data.dedicationDate).toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" });
  const starColor = getStarColor(star.spect);

  return (
    <View style={{ flex: 1, backgroundColor: DS.bgDeep }}>
      <StarFieldBg starCount={80} showGlow>
        {/* Back button */}
        <Pressable style={[s.backBtn, { top: insets.top + 10 }]} onPress={() => router.back()} hitSlop={12}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
        </Pressable>

        <ScrollView contentContainerStyle={[s.scroll, { paddingTop: insets.top + 60 }]} showsVerticalScrollIndicator={false}>

          {/* ═══ Chapter 1: The Star ═══ */}
          <Animated.View entering={FadeIn.duration(1000)} style={s.chapterSection}>
            <View style={[s.starGlow, { backgroundColor: starColor, shadowColor: starColor }]} />
            <Text style={s.chapterLabel}>CHAPITRE I</Text>
            <Text style={s.chapterTitle}>La Naissance d'un Lien</Text>
            <Text style={s.narrative}>
              Le <Text style={s.gold}>{dateStr}</Text>, un geste a traversé l'infini.
              Dans la constellation de <Text style={s.gold}>{constName}</Text>, une étoile a reçu un nom :
            </Text>
            <Text style={[s.starNameDisplay, { color: starColor }]}>{name}</Text>
            <Text style={s.narrative}>
              C'est {getStarDescription(star.spect)}. Sa lumière, d'une magnitude de{" "}
              <Text style={s.gold}>{star.mag.toFixed(2)}</Text>, voyage à travers l'espace
              depuis {distLy ? `${distLy} années-lumière` : "des éternités"}.
            </Text>
          </Animated.View>

          {/* ═══ Chapter 2: The Journey ═══ */}
          <Animated.View entering={FadeInDown.delay(600).duration(800)} style={s.chapterSection}>
            <MaterialCommunityIcons name="rocket-launch-outline" size={32} color={DS.gold} style={{ alignSelf: "center", marginBottom: 16 }} />
            <Text style={s.chapterLabel}>CHAPITRE II</Text>
            <Text style={s.chapterTitle}>Le Voyage de la Lumière</Text>
            {distLy && (
              <>
                <Text style={s.narrative}>
                  La lumière de <Text style={s.gold}>{name}</Text> a voyagé{" "}
                  <Text style={s.gold}>{lightYearsToKm(parseFloat(distLy))}</Text> pour
                  arriver jusqu'à vos yeux. Chaque photon que vous voyez ce soir est parti
                  il y a <Text style={s.gold}>{distLy} ans</Text> — bien avant que l'humanité
                  ne lève les yeux vers le ciel.
                </Text>
                {/* Distance visualization */}
                <View style={s.distViz}>
                  <View style={s.distDot} />
                  <View style={s.distLine} />
                  <Text style={s.distLabel}>Terre</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={s.distLabel}>{distLy} al</Text>
                  <View style={s.distLine} />
                  <View style={[s.distDot, { backgroundColor: starColor }]} />
                </View>
              </>
            )}
          </Animated.View>

          {/* ═══ Chapter 3: The Constellation ═══ */}
          <Animated.View entering={FadeInDown.delay(1000).duration(800)} style={s.chapterSection}>
            <MaterialCommunityIcons name="star-shooting" size={32} color={DS.gold} style={{ alignSelf: "center", marginBottom: 16 }} />
            <Text style={s.chapterLabel}>CHAPITRE III</Text>
            <Text style={s.chapterTitle}>Sa Place dans le Cosmos</Text>
            <Text style={s.narrative}>
              {name} brille au cœur de <Text style={s.gold}>{constName}</Text>,
              une constellation que les anciennes civilisations observaient déjà il y a des millénaires.
              {star.isBinary
                ? " C'est un système binaire — deux étoiles dansant l'une autour de l'autre dans une valse cosmique éternelle."
                : " Solitaire et majestueuse, elle trace son chemin à travers la Voie Lactée."}
            </Text>
            {/* Star data card */}
            <View style={s.dataCard}>
              <DataRow icon="crosshairs-gps" label="Ascension Droite" value={`${Math.floor(star.ra)}h ${Math.floor((star.ra % 1) * 60)}m`} />
              <DataRow icon="compass-outline" label="Déclinaison" value={`${star.dec >= 0 ? "+" : ""}${star.dec.toFixed(2)}°`} />
              {star.spect && <DataRow icon="thermometer" label="Type Spectral" value={star.spect} />}
              <DataRow icon="brightness-7" label="Magnitude" value={star.mag.toFixed(2)} />
              {star.hipId && <DataRow icon="database-outline" label="Catalogue Hipparcos" value={`HIP ${star.hipId}`} />}
            </View>
          </Animated.View>

          {/* ═══ Chapter 4: The Dedication ═══ */}
          <Animated.View entering={FadeInDown.delay(1400).duration(800)} style={s.chapterSection}>
            <MaterialCommunityIcons name="heart-outline" size={32} color={DS.gold} style={{ alignSelf: "center", marginBottom: 16 }} />
            <Text style={s.chapterLabel}>CHAPITRE IV</Text>
            <Text style={s.chapterTitle}>Un Souvenir Éternel</Text>
            <Text style={s.narrative}>
              Nommer une étoile, c'est graver un sentiment dans l'univers.{" "}
              {data.dedicatedTo
                ? `Cette étoile a été dédiée à ${data.dedicatedTo} — un cadeau qui traversera le temps, aussi éternel que la lumière des étoiles.`
                : "Ce geste transforme un point lumineux en un symbole personnel, un phare dans l'immensité."}
            </Text>
            <Text style={s.narrative}>
              Chaque nuit claire, en regardant vers <Text style={s.gold}>{constName}</Text>,
              vous pourrez murmurer ce nom et savoir qu'il résonne quelque part,
              à {distLy ? `${distLy} années-lumière` : "des distances inimaginables"},
              dans le silence majestueux de l'espace.
            </Text>
          </Animated.View>

          {/* ═══ Footer ═══ */}
          <Animated.View entering={FadeInDown.delay(1800).duration(600)} style={s.footer}>
            <View style={s.footerDivider} />
            <Text style={s.footerBrand}>STARNOMINA</Text>
            <Text style={s.footerSub}>Registre International d'Étoiles</Text>
            <Text style={s.footerCode}>{data.registrationCode}</Text>
          </Animated.View>

          <View style={{ height: 60 }} />
        </ScrollView>
      </StarFieldBg>
    </View>
  );
}

function DataRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={s.dataRow}>
      <MaterialCommunityIcons name={icon as any} size={16} color={DS.gold} />
      <Text style={s.dataLabel}>{label}</Text>
      <Text style={s.dataValue}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  backBtn: {
    position: "absolute", left: 20, zIndex: 50,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center",
  },
  scroll: { paddingHorizontal: 24, paddingBottom: 100 },

  /* Star glow */
  starGlow: {
    width: 80, height: 80, borderRadius: 40, alignSelf: "center", marginBottom: 24,
    opacity: 0.8, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 40, elevation: 10,
  },

  /* Chapter */
  chapterSection: { marginBottom: 40 },
  chapterLabel: {
    fontSize: 10, fontWeight: "700", letterSpacing: 4, color: DS.gold,
    textAlign: "center", marginBottom: 8,
  },
  chapterTitle: {
    fontSize: 24, fontWeight: "200", letterSpacing: 1, color: DS.textPrimary,
    textAlign: "center", marginBottom: 20,
  },
  narrative: {
    fontSize: 15, lineHeight: 26, color: DS.textSecondary, marginTop: 12,
  },
  gold: { color: DS.gold, fontWeight: "500" },
  starNameDisplay: {
    fontSize: 36, fontWeight: "200", letterSpacing: 6, textAlign: "center",
    marginVertical: 20,
    textShadowColor: "rgba(207,174,93,0.3)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 20,
  },

  /* Distance viz */
  distViz: {
    flexDirection: "row", alignItems: "center", marginTop: 20, paddingHorizontal: 10,
  },
  distDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#60A5FA" },
  distLine: { flex: 1, height: 1, backgroundColor: DS.goldDim, marginHorizontal: 4 },
  distLabel: { fontSize: 9, color: DS.textMuted, letterSpacing: 1 },

  /* Data card */
  dataCard: {
    marginTop: 20, padding: 16, borderRadius: 16,
    backgroundColor: DS.bgGlass, borderWidth: 1, borderColor: DS.bgGlassBorder,
  },
  dataRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: DS.divider,
  },
  dataLabel: { flex: 1, fontSize: 12, color: DS.textMuted },
  dataValue: { fontSize: 13, color: DS.gold, fontWeight: "600", fontFamily: "monospace" },

  /* Footer */
  footer: { alignItems: "center", marginTop: 20 },
  footerDivider: { width: 40, height: 1, backgroundColor: DS.goldDim, marginBottom: 20 },
  footerBrand: { fontSize: 14, fontWeight: "300", letterSpacing: 6, color: DS.gold },
  footerSub: { fontSize: 10, color: DS.textMuted, marginTop: 4, letterSpacing: 1 },
  footerCode: { fontSize: 10, color: DS.textDim, fontFamily: "monospace", marginTop: 8, letterSpacing: 2 },
});
