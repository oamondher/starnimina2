/**
 * StarNomina — Immersive Sky Background
 *
 * Fullscreen galaxy ImageBackground with premium dark overlay
 * and warm gold vignette matching the luxury web experience.
 */
import React, { memo } from "react";
import { ImageBackground, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { DS } from "@/design";

const galaxyImage = require("@/assets/galaxy-bg.png");

/* ── Main Component ── */
interface Props {
  starCount?: number;
  showGlow?: boolean;
  glowColor?: string;
  children?: React.ReactNode;
}

function StarFieldBackground({ children, showGlow = true }: Props) {
  return (
    <ImageBackground
      source={galaxyImage}
      style={StyleSheet.absoluteFill}
      resizeMode="cover"
    >
      {/* Lighter overlay to let sky shine through */}
      <View style={[StyleSheet.absoluteFill, s.overlay]} />

      {/* Subtle vignette: dark edges, visible sky center */}
      <LinearGradient
        colors={[
          "rgba(2,1,8,0.4)",
          "rgba(2,1,8,0.0)",
          "rgba(2,1,8,0.0)",
          "rgba(2,1,8,0.6)",
        ]}
        locations={[0, 0.2, 0.65, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Premium warm gold center glow */}
      {showGlow && (
        <View style={s.glowWrap}>
          <View style={s.glowOrb} />
        </View>
      )}

      {children}
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  overlay: {
    backgroundColor: "rgba(2,1,8,0.15)",
  },
  glowWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  glowOrb: {
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: "rgba(207,174,93,0.03)",
  },
});

export default memo(StarFieldBackground);
