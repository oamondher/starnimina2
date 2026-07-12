/**
 * Star4you — Premium Shared UI Components
 *
 * Luxury buttons, inputs, glass cards, and micro-interaction
 * primitives for the cinematic space experience.
 */
import React, { useCallback } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View, ViewStyle, TextStyle, TextInputProps } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  withRepeat,
  interpolate,
  FadeIn,
  FadeOut,
  SlideInDown,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { DS, GRAD, TYPE, SP, GLOW, GLASS, ANIM } from "@/design";

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
const AnimatedGradient = Animated.createAnimatedComponent(LinearGradient);

/* ════════════════════════════════════════════════════════════
   GLOW BUTTON — Primary CTA
   ════════════════════════════════════════════════════════════ */

interface GlowButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  variant?: "gold" | "glass" | "outline";
  icon?: React.ReactNode;
}

export function GlowButton({ label, onPress, loading, disabled, style, variant = "gold", icon }: GlowButtonProps) {
  const scale = useSharedValue(1);
  const glowPulse = useSharedValue(0);

  React.useEffect(() => {
    glowPulse.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
      -1, true,
    );
  }, []);

  const pressIn = useCallback(() => {
    scale.value = withSpring(0.96, ANIM.springBouncy);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  const pressOut = useCallback(() => {
    scale.value = withSpring(1, ANIM.springDefault);
  }, []);

  const btnAnim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const glowAnim = useAnimatedStyle(() => ({
    shadowOpacity: interpolate(glowPulse.value, [0, 1], [0.2, 0.5]),
    shadowRadius: interpolate(glowPulse.value, [0, 1], [16, 30]),
  }));

  const isGold = variant === "gold";
  const isOutline = variant === "outline";

  return (
    <AnimatedTouchable
      activeOpacity={0.9}
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      disabled={disabled || loading}
      style={[btnAnim, style]}
    >
      <Animated.View style={[isGold && { shadowColor: DS.gold, elevation: 10 }, isGold && glowAnim]}>
        {isGold ? (
          <LinearGradient
            colors={GRAD.goldBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[s.btnBase, disabled && s.btnDisabled]}
          >
            {icon && <View style={{ marginRight: 10 }}>{icon}</View>}
            <Text style={s.btnGoldText}>{loading ? "…" : label}</Text>
          </LinearGradient>
        ) : isOutline ? (
          <View style={[s.btnBase, s.btnOutline, disabled && s.btnDisabled]}>
            {icon && <View style={{ marginRight: 10 }}>{icon}</View>}
            <Text style={s.btnOutlineText}>{loading ? "…" : label}</Text>
          </View>
        ) : (
          <View style={[s.btnBase, s.btnGlass, disabled && s.btnDisabled]}>
            {icon && <View style={{ marginRight: 10 }}>{icon}</View>}
            <Text style={s.btnGlassText}>{loading ? "…" : label}</Text>
          </View>
        )}
      </Animated.View>
    </AnimatedTouchable>
  );
}

/* ════════════════════════════════════════════════════════════
   FUTURISTIC INPUT
   ════════════════════════════════════════════════════════════ */

interface FuturisticInputProps extends TextInputProps {
  icon?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export function FuturisticInput({ icon, containerStyle, style, ...rest }: FuturisticInputProps) {
  const focusGlow = useSharedValue(0);

  const onFocus = useCallback(() => {
    focusGlow.value = withTiming(1, { duration: 300 });
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const onBlur = useCallback(() => {
    focusGlow.value = withTiming(0, { duration: 300 });
  }, []);

  const glowStyle = useAnimatedStyle(() => ({
    borderColor: `rgba(143,155,255,${interpolate(focusGlow.value, [0, 1], [0.08, 0.3])})`,
    backgroundColor: `rgba(143,155,255,${interpolate(focusGlow.value, [0, 1], [0.02, 0.06])})`,
  }));

  return (
    <Animated.View style={[s.inputWrap, glowStyle, containerStyle]}>
      {icon && <View style={s.inputIcon}>{icon}</View>}
      <TextInput
        {...rest}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholderTextColor={DS.textMuted}
        style={[s.inputField, icon ? { paddingLeft: 0 } : {}, style]}
      />
    </Animated.View>
  );
}

/* ════════════════════════════════════════════════════════════
   GLASS CARD
   ════════════════════════════════════════════════════════════ */

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: "base" | "gold" | "blue";
  onPress?: () => void;
}

export function GlassCard({ children, style, variant = "base", onPress }: GlassCardProps) {
  const scale = useSharedValue(1);

  const pressIn = useCallback(() => {
    if (onPress) scale.value = withSpring(0.98, ANIM.springBouncy);
  }, [onPress]);

  const pressOut = useCallback(() => {
    scale.value = withSpring(1, ANIM.springDefault);
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const preset = variant === "gold" ? GLASS.gold : variant === "blue" ? GLASS.blue : GLASS.base;

  const content = (
    <Animated.View style={[preset, s.glassCardInner, animStyle, style]}>
      {children}
    </Animated.View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={1} onPress={onPress} onPressIn={pressIn} onPressOut={pressOut}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

/* ════════════════════════════════════════════════════════════
   BREATHING STAR ORB
   ════════════════════════════════════════════════════════════ */

interface StarOrbProps {
  size?: number;
  color?: string;
}

export function StarOrb({ size = 24, color = DS.gold }: StarOrbProps) {
  const pulse = useSharedValue(0);

  React.useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      -1, true,
    );
  }, []);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.92, 1.08]) }],
    shadowOpacity: interpolate(pulse.value, [0, 1], [0.3, 0.7]),
    shadowRadius: interpolate(pulse.value, [0, 1], [size * 0.5, size * 1.2]),
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          shadowColor: color,
          elevation: 10,
        },
        orbStyle,
      ]}
    />
  );
}

/* ════════════════════════════════════════════════════════════
   LUXURY LOADING
   ════════════════════════════════════════════════════════════ */

export function LuxuryLoader({ text }: { text?: string }) {
  return (
    <View style={s.loaderWrap}>
      <StarOrb size={20} />
      {text && <Text style={s.loaderText}>{text}</Text>}
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   SECTION HEADER
   ════════════════════════════════════════════════════════════ */

export function SectionLabel({ text, style }: { text: string; style?: TextStyle }) {
  return <Text style={[TYPE.caption, { marginBottom: SP.sm }, style]}>{text}</Text>;
}

/* ════════════════════════════════════════════════════════════
   FADE-IN animated wrappers (for page transitions)
   ════════════════════════════════════════════════════════════ */

export { FadeIn, FadeOut, SlideInDown };

/* ════════════════════════════════════════════════════════════
   STYLES
   ════════════════════════════════════════════════════════════ */

const s = StyleSheet.create({
  /* Button */
  btnBase: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 56,
    borderRadius: 999,
    paddingHorizontal: 32,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  btnGoldText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 1,
  },
  btnOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: DS.bgGlassBorder,
  },
  btnOutlineText: {
    color: DS.textPrimary,
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: 0.5,
  },
  btnGlass: {
    backgroundColor: DS.bgGlass,
    borderWidth: 1,
    borderColor: DS.bgGlassBorder,
  },
  btnGlassText: {
    color: DS.textPrimary,
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: 0.5,
  },

  /* Input */
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: DS.bgGlassBorder,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.04)",
    paddingHorizontal: SP.md,
    height: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  inputField: {
    flex: 1,
    color: DS.textPrimary,
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: 1,
    paddingVertical: 0,
  },

  /* Glass Card */
  glassCardInner: {
    padding: SP.lg,
    overflow: "hidden",
  },

  /* Loader */
  loaderWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  loaderText: {
    ...TYPE.body,
    color: DS.textMuted,
    marginTop: 8,
  },
});
