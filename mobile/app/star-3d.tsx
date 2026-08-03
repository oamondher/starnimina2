/**
 * StarNomina — Star 3D Experience
 *
 * Premium immersive screen with:
 * - Supernova hero image with glow
 * - Embedded star explainer video
 * - Star data overlay
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Video, ResizeMode } from "expo-av";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StarFieldBg from "@/components/StarFieldBg";
import { DS, SP } from "@/design";
import { useStar } from "@/starContext";

const { width: W, height: H } = Dimensions.get("window");
const starVideo = require("@/assets/star-explainer.mp4");
const supernovaImg = require("@/assets/supernova.png");

export default function Star3DScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data } = useStar();
  const videoRef = useRef<Video>(null);
  const [playing, setPlaying] = useState(false);

  if (!data) return null;

  const { star } = data;
  const name = data.starName;

  return (
    <View style={{ flex: 1, backgroundColor: DS.bgDeep }}>
      <StarFieldBg starCount={60} showGlow={false}>
        {/* Back button */}
        <Pressable style={[s.backBtn, { top: insets.top + 10 }]} onPress={() => router.back()} hitSlop={12}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
        </Pressable>

        <ScrollView contentContainerStyle={[s.scroll, { paddingTop: insets.top + 60 }]} showsVerticalScrollIndicator={false}>

          {/* ═══ Star Hero Image ═══ */}
          <Animated.View entering={FadeIn.duration(1200)} style={s.heroWrap}>
            <Image source={supernovaImg} style={s.heroImage} resizeMode="contain" />
            <LinearGradient
              colors={["transparent", "rgba(1,1,4,0.6)", DS.bgDeep]}
              locations={[0.4, 0.7, 1]}
              style={s.heroFade}
              pointerEvents="none"
            />
            <View style={s.heroNameWrap}>
              <Text style={s.heroName}>{name}</Text>
              {data.dedicatedTo && <Text style={s.heroDedicated}>Pour {data.dedicatedTo}</Text>}
            </View>
          </Animated.View>

          {/* ═══ Star Data Strip ═══ */}
          <Animated.View entering={FadeInDown.delay(400).duration(600)} style={s.dataStrip}>
            <DataChip icon="zodiac-aquarius" value={star.constellation ?? "—"} />
            <DataChip icon="brightness-7" value={`Mag ${star.mag.toFixed(2)}`} />
            <DataChip icon="map-marker-distance" value={star.dist ? `${star.dist.toFixed(0)} al` : "—"} />
            {star.spect && <DataChip icon="thermometer" value={star.spect} />}
          </Animated.View>

          {/* ═══ Video Section ═══ */}
          <Animated.View entering={FadeInDown.delay(700).duration(700)} style={s.videoSection}>
            <Text style={s.sectionLabel}>DÉCOUVREZ LES ÉTOILES</Text>
            <Text style={s.sectionTitle}>Le Cosmos en Vidéo</Text>
            <View style={s.videoWrap}>
              <Video
                ref={videoRef}
                source={starVideo}
                style={s.video}
                resizeMode={ResizeMode.COVER}
                shouldPlay={playing}
                isLooping
                useNativeControls={playing}
                posterSource={supernovaImg}
                usePoster
              />
              {!playing && (
                <TouchableOpacity style={s.playBtn} activeOpacity={0.8} onPress={() => setPlaying(true)}>
                  <MaterialCommunityIcons name="play-circle" size={64} color={DS.gold} />
                </TouchableOpacity>
              )}
            </View>
          </Animated.View>

          {/* ═══ Fun Facts ═══ */}
          <Animated.View entering={FadeInDown.delay(1000).duration(600)} style={s.factsSection}>
            <Text style={s.sectionLabel}>SAVIEZ-VOUS ?</Text>
            <FactCard
              icon="white-balance-sunny"
              title="Température de surface"
              desc={star.spect
                ? `Les étoiles de type ${star.spect.charAt(0)} ont une température entre ${getTemp(star.spect)}`
                : "Les étoiles varient de 2 000°C à plus de 40 000°C"
              }
            />
            <FactCard
              icon="clock-fast"
              title="Vitesse de la lumière"
              desc={star.dist
                ? `La lumière de ${name} met ${star.dist.toFixed(1)} ans pour atteindre la Terre — elle a commencé son voyage il y a ${star.dist.toFixed(0)} ans !`
                : "La lumière voyage à 300 000 km/s"
              }
            />
            <FactCard
              icon="star-four-points"
              title={star.isBinary ? "Système binaire" : "Étoile solitaire"}
              desc={star.isBinary
                ? `${name} fait partie d'un système binaire : deux étoiles orbitant l'une autour de l'autre dans une danse cosmique.`
                : `${name} est une étoile solitaire, traçant majestueusement sa route dans la Voie Lactée.`
              }
            />
          </Animated.View>

          {/* Brand */}
          <View style={s.brand}>
            <Text style={s.brandText}>STARNOMINA</Text>
            <Text style={s.brandSub}>{data.registrationCode}</Text>
          </View>

          <View style={{ height: 60 }} />
        </ScrollView>
      </StarFieldBg>
    </View>
  );
}

function DataChip({ icon, value }: { icon: string; value: string }) {
  return (
    <View style={s.dataChip}>
      <MaterialCommunityIcons name={icon as any} size={14} color={DS.gold} />
      <Text style={s.dataChipText}>{value}</Text>
    </View>
  );
}

function FactCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <View style={s.factCard}>
      <MaterialCommunityIcons name={icon as any} size={24} color={DS.gold} />
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={s.factTitle}>{title}</Text>
        <Text style={s.factDesc}>{desc}</Text>
      </View>
    </View>
  );
}

function getTemp(spect: string): string {
  const type = spect.charAt(0).toUpperCase();
  const temps: Record<string, string> = {
    O: "30 000°C et 50 000°C", B: "10 000°C et 30 000°C", A: "7 500°C et 10 000°C",
    F: "6 000°C et 7 500°C", G: "5 200°C et 6 000°C", K: "3 700°C et 5 200°C", M: "2 000°C et 3 700°C",
  };
  return temps[type] ?? "des milliers de degrés";
}

const IMG_SIZE = W * 0.75;

const s = StyleSheet.create({
  backBtn: {
    position: "absolute", left: 20, zIndex: 50,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center",
  },
  scroll: { paddingBottom: 100 },

  /* Hero */
  heroWrap: { alignItems: "center", marginBottom: -20 },
  heroImage: { width: IMG_SIZE, height: IMG_SIZE, borderRadius: IMG_SIZE / 2 },
  heroFade: { position: "absolute", bottom: 0, left: 0, right: 0, height: IMG_SIZE * 0.5 },
  heroNameWrap: { position: "absolute", bottom: 30, alignItems: "center" },
  heroName: {
    fontSize: 28, fontWeight: "200", letterSpacing: 4, color: "#fff",
    textShadowColor: "rgba(0,0,0,0.9)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 12,
  },
  heroDedicated: { fontSize: 13, color: "rgba(255,255,255,0.6)", marginTop: 4, fontStyle: "italic" },

  /* Data strip */
  dataStrip: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: 20, marginBottom: 24 },
  dataChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14,
    backgroundColor: DS.goldSurface, borderWidth: 1, borderColor: DS.goldBorder,
  },
  dataChipText: { fontSize: 11, color: DS.gold, fontWeight: "600" },

  /* Section labels */
  sectionLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 3, color: DS.textMuted, textAlign: "center", marginBottom: 6 },
  sectionTitle: { fontSize: 22, fontWeight: "200", letterSpacing: 1, color: DS.textPrimary, textAlign: "center", marginBottom: 16 },

  /* Video */
  videoSection: { paddingHorizontal: 20, marginBottom: 32 },
  videoWrap: { borderRadius: 20, overflow: "hidden", height: 220, backgroundColor: "#000" },
  video: { width: "100%", height: "100%" },
  playBtn: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center", alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },

  /* Facts */
  factsSection: { paddingHorizontal: 20 },
  factCard: {
    flexDirection: "row", alignItems: "flex-start",
    padding: 16, borderRadius: 16, marginBottom: 12,
    backgroundColor: DS.bgGlass, borderWidth: 1, borderColor: DS.bgGlassBorder,
  },
  factTitle: { fontSize: 14, fontWeight: "600", color: DS.textPrimary, marginBottom: 4 },
  factDesc: { fontSize: 13, lineHeight: 20, color: DS.textSecondary },

  /* Brand */
  brand: { alignItems: "center", marginTop: 32 },
  brandText: { fontSize: 14, fontWeight: "300", letterSpacing: 6, color: DS.gold },
  brandSub: { fontSize: 10, color: DS.textDim, fontFamily: "monospace", marginTop: 4, letterSpacing: 2 },
});
