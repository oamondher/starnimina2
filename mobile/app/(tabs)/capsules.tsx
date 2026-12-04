/**
 * Capsules — Premium Time Capsule Sanctuary
 * Immersive design with crystal dome hero image.
 * Luxury black & gold aesthetic matching the web.
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
  ImageBackground,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { SafeAreaView } from "react-native-safe-area-context";
import { GlassCard, GlowButton, LuxuryLoader, SectionLabel } from "@/components/UI";
import { DS, GRAD, SP, TYPE } from "@/design";
import { useStar } from "@/starContext";

const { width: W, height: H } = Dimensions.get("window");
const capsuleHero = require("@/assets/capsule-hero.png");

function daysUntil(dateStr: string): number {
  return Math.max(0, Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000));
}

export default function CapsulesScreen() {
  const { data } = useStar();
  const router = useRouter();

  /* ── Breathing glow animation ── */
  const glowPulse = useSharedValue(0);
  useEffect(() => {
    glowPulse.value = withRepeat(
      withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
      -1, true,
    );
  }, []);
  const heroGlow = useAnimatedStyle(() => ({
    opacity: interpolate(glowPulse.value, [0, 1], [0.7, 1]),
    transform: [{ scale: interpolate(glowPulse.value, [0, 1], [0.98, 1.02]) }],
  }));

  // TODO: fetch real capsules from API
  const capsules: any[] = [];

  if (!data) return <LuxuryLoader text="Chargement..." />;

  const hasCapsules = capsules.length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: DS.bgDeep }}>
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ═══ Hero: Crystal Dome Image ═══ */}
        <Animated.View entering={FadeIn.duration(1200)} style={s.heroWrap}>
          <Animated.Image
            source={capsuleHero}
            style={[s.heroImage, heroGlow]}
            resizeMode="contain"
          />
          {/* Bottom gradient fade into content */}
          <LinearGradient
            colors={["transparent", "rgba(1,1,4,0.6)", DS.bgDeep]}
            locations={[0.4, 0.7, 1]}
            style={s.heroFade}
          />
        </Animated.View>

        {/* ═══ Title overlay ═══ */}
        <Animated.View entering={FadeInUp.delay(400).duration(800)} style={s.titleSection}>
          <Text style={s.title}>Capsule Temporelle</Text>
          <Text style={s.subtitle}>
            Préservez vos souvenirs les plus précieux dans un écrin cosmique
          </Text>
        </Animated.View>

        {/* ═══ Capsule Cards ═══ */}
        {hasCapsules ? (
          <View style={s.content}>
            {capsules.map((cap, idx) => (
              <Animated.View key={cap.slug} entering={FadeInDown.delay(600 + idx * 150).duration(600)}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  }}
                >
                  <GlassCard variant="gold" style={s.capsuleCard}>
                    {/* Header with status */}
                    <View style={s.cardHead}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.cardTitle}>{cap.title}</Text>
                        <Text style={s.cardRecipient}>Pour {cap.recipientName}</Text>
                      </View>
                      <View style={s.statusBadge}>
                        <MaterialCommunityIcons name="lock" size={12} color={DS.gold} />
                        <Text style={s.statusText}>Scellée</Text>
                      </View>
                    </View>

                    {/* Countdown — premium display */}
                    <View style={s.countdown}>
                      <Text style={s.countdownNumber}>{daysUntil(cap.opensAt).toLocaleString()}</Text>
                      <Text style={s.countdownLabel}>jours avant l'ouverture</Text>
                      <Text style={s.countdownDate}>
                        {new Date(cap.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                      </Text>
                    </View>

                    {/* Memory grid — what's inside the capsule */}
                    <View style={s.memorySection}>
                      <Text style={s.memorySectionTitle}>SOUVENIRS SCELLÉS</Text>
                      <View style={s.memoryGrid}>
                        <MemoryStat icon="image-multiple" count={cap.memories.photos} label="Photos" />
                        <MemoryStat icon="microphone-outline" count={cap.memories.audio} label="Audio" />
                        <MemoryStat icon="play-circle-outline" count={cap.memories.videos} label="Vidéos" />
                        <MemoryStat icon="email-heart-outline" count={cap.memories.letters} label="Lettres" />
                      </View>
                    </View>

                    {/* Linked star */}
                    {cap.linkedStar && (
                      <View style={s.linkedStar}>
                        <MaterialCommunityIcons name="star-four-points" size={14} color={DS.gold} />
                        <Text style={s.linkedStarText}>Liée à : <Text style={{ color: DS.gold }}>{cap.linkedStar}</Text></Text>
                      </View>
                    )}
                  </GlassCard>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        ) : (
          /* ═══ Empty state — Create first capsule ═══ */
          <Animated.View entering={FadeInDown.delay(600).duration(700)} style={s.emptyState}>
            <Text style={s.emptyTitle}>Aucune capsule encore</Text>
            <Text style={s.emptyDesc}>
              Créez votre première capsule temporelle et enfermez vos souvenirs dans un écrin céleste jusqu'à la date de votre choix.
            </Text>
          </Animated.View>
        )}

        {/* ═══ Create CTA ═══ */}
        <Animated.View entering={FadeInDown.delay(800).duration(600)} style={s.ctaWrap}>
          <GlowButton
            label={hasCapsules ? "Créer une nouvelle capsule" : "Créer ma capsule"}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              Linking.openURL("https://starnomina.com/capsule/create");
            }}
          />
        </Animated.View>

        {/* ═══ How it works ═══ */}
        <Animated.View entering={FadeInDown.delay(1000).duration(600)} style={s.howSection}>
          <SectionLabel text="COMMENT ÇA MARCHE" />
          <View style={s.steps}>
            <StepItem step="1" title="Choisissez une histoire" desc="Sélectionnez un thème pour votre capsule" />
            <StepItem step="2" title="Ajoutez vos souvenirs" desc="Photos, vidéos, audio, lettres" />
            <StepItem step="3" title="Scellez dans le temps" desc="Choisissez la date d'ouverture" />
            <StepItem step="4" title="Revivez la magie" desc="Cérémonie d'ouverture animée" />
          </View>
        </Animated.View>

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

function MemoryStat({ icon, count, label }: { icon: string; count: number; label: string }) {
  return (
    <View style={s.memStat}>
      <MaterialCommunityIcons name={icon as any} size={20} color={DS.gold} />
      <Text style={s.memCount}>{count}</Text>
      <Text style={s.memLabel}>{label}</Text>
    </View>
  );
}

function StepItem({ step, title, desc }: { step: string; title: string; desc: string }) {
  return (
    <View style={s.stepItem}>
      <View style={s.stepNumber}>
        <Text style={s.stepNumberText}>{step}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.stepTitle}>{title}</Text>
        <Text style={s.stepDesc}>{desc}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { paddingBottom: 100 },

  /* Hero */
  heroWrap: {
    width: W, height: H * 0.52,
    alignItems: "center", justifyContent: "center",
  },
  heroImage: {
    width: W * 0.95, height: H * 0.5,
  },
  heroFade: {
    position: "absolute", bottom: 0, left: 0, right: 0, height: 160,
  },

  /* Title */
  titleSection: {
    alignItems: "center", paddingHorizontal: 32, marginTop: -40, marginBottom: 24,
  },
  title: {
    fontSize: 28, fontWeight: "200", color: DS.textPrimary,
    letterSpacing: 2, textAlign: "center",
  },
  subtitle: {
    fontSize: 14, color: DS.textSecondary, textAlign: "center",
    marginTop: 8, lineHeight: 20, maxWidth: 300,
  },

  /* Content */
  content: { paddingHorizontal: 20 },

  /* Capsule Card */
  capsuleCard: { marginBottom: 16, padding: 24 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 },
  cardTitle: { fontSize: 20, fontWeight: "300", color: DS.textPrimary, letterSpacing: 0.5 },
  cardRecipient: { fontSize: 12, color: DS.textSecondary, marginTop: 4 },
  statusBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12,
    backgroundColor: DS.goldSurface, borderWidth: 1, borderColor: DS.goldBorder,
  },
  statusText: { fontSize: 10, color: DS.gold, fontWeight: "600", letterSpacing: 0.5 },

  /* Countdown */
  countdown: { alignItems: "center", marginVertical: 16 },
  countdownNumber: {
    fontSize: 52, fontWeight: "200", color: DS.gold, letterSpacing: -1,
  },
  countdownLabel: { fontSize: 11, color: DS.textMuted, marginTop: -2, letterSpacing: 1, textTransform: "uppercase" },
  countdownDate: { fontSize: 12, color: DS.textSecondary, marginTop: 8 },

  /* Memory section */
  memorySection: {
    marginTop: 20, paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: DS.divider,
  },
  memorySectionTitle: {
    fontSize: 9, fontWeight: "600", letterSpacing: 2, color: DS.textMuted,
    textAlign: "center", marginBottom: 16,
  },
  memoryGrid: { flexDirection: "row", justifyContent: "space-around" },
  memStat: { alignItems: "center", gap: 4 },
  memCount: { fontSize: 18, fontWeight: "300", color: DS.textPrimary },
  memLabel: { fontSize: 9, color: DS.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },

  /* Linked star */
  linkedStar: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginTop: 16, paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: DS.divider,
  },
  linkedStarText: { fontSize: 12, color: DS.textSecondary },

  /* Empty state */
  emptyState: { alignItems: "center", paddingHorizontal: 40, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: "300", color: DS.textPrimary, letterSpacing: 0.5 },
  emptyDesc: { fontSize: 13, color: DS.textSecondary, textAlign: "center", marginTop: 8, lineHeight: 20 },

  /* CTA */
  ctaWrap: { paddingHorizontal: 40, marginTop: 8, marginBottom: 32 },

  /* How it works */
  howSection: { paddingHorizontal: 24, marginTop: 8 },
  steps: { gap: 16 },
  stepItem: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  stepNumber: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: DS.goldSurface, borderWidth: 1, borderColor: DS.goldBorder,
    alignItems: "center", justifyContent: "center",
  },
  stepNumberText: { fontSize: 12, fontWeight: "600", color: DS.gold },
  stepTitle: { fontSize: 14, fontWeight: "500", color: DS.textPrimary, letterSpacing: 0.3 },
  stepDesc: { fontSize: 12, color: DS.textSecondary, marginTop: 2 },
});
