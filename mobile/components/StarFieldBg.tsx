/**
 * Star4you — Galaxy Image Background
 *
 * Fullscreen ImageBackground using the photorealistic galaxy image,
 * with dark overlay and vignette for readability.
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
      {/* Dark overlay for readability */}
      <View style={[StyleSheet.absoluteFill, s.overlay]} />

      {/* Vignette: darker at edges, lighter at center */}
      <LinearGradient
        colors={[
          "rgba(3,7,20,0.7)",
          "rgba(3,7,20,0.2)",
          "rgba(3,7,20,0.2)",
          "rgba(3,7,20,0.8)",
        ]}
        locations={[0, 0.3, 0.6, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Optional center glow for accent */}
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
    backgroundColor: "rgba(3,7,20,0.45)",
  },
  glowWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  glowOrb: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(143,155,255,0.04)",
  },
});

export default memo(StarFieldBackground);
