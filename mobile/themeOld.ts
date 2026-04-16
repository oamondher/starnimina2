/**
 * Star4you — 2025 Dark Luxury Observatory Theme
 * Shared design tokens: deep-space elegance + aurora accents.
 */

/* ── Deep Space Palette ── */
export const COLORS = {
  // Backgrounds (deep → deeper)
  spaceDark: "#05070A",
  spaceDeep: "#0D1117",
  spaceMid: "#0A0E17",
  surfaceGlass: "rgba(255,255,255,0.06)",
  surfaceGlassBorder: "rgba(255,255,255,0.10)",
  surfaceGlassHigh: "rgba(255,255,255,0.10)",
  surfaceGlassHighBorder: "rgba(255,255,255,0.15)",

  // Accent: Gold / Amber
  gold: "#FFB800",
  goldLight: "#FFD166",
  goldDim: "rgba(255,184,0,0.5)",
  goldVeryDim: "rgba(255,184,0,0.15)",
  goldSurface: "rgba(255,184,0,0.06)",
  goldBorder: "rgba(255,184,0,0.20)",

  // Accent: Lavender
  lavender: "#A78BFA",
  lavenderDim: "rgba(167,139,250,0.5)",
  lavenderSurface: "rgba(167,139,250,0.08)",
  lavenderBorder: "rgba(167,139,250,0.20)",

  // Accent: Emerald (visibility)
  emerald: "#34D399",
  emeraldDim: "rgba(52,211,153,0.3)",
  emeraldSurface: "rgba(52,211,153,0.08)",

  // Accent: Rose (alerts)
  rose: "#FB7185",
  roseSurface: "rgba(251,113,133,0.08)",

  // Aurora 2025 accents
  aurora1: "#1a3a6a",           // deep blue glow
  aurora2: "#2d1b69",           // purple nebula
  aurora3: "#0f4c5c",           // teal cosmos
  auroraGlow: "rgba(26,58,106,0.12)",
  auroraGlowStrong: "rgba(26,58,106,0.25)",

  // Neutrals
  white: "#FFFFFF",
  textPrimary: "#E5E7EB",
  textSecondary: "#9CA3AF",
  textMuted: "#6B7280",
  textDim: "rgba(255,255,255,0.30)",
  divider: "rgba(255,255,255,0.06)",
  dividerLight: "rgba(255,255,255,0.03)",
};

/* ── Gradients ── */
export const GRADIENTS = {
  deepSpace: [COLORS.spaceDark, "#080C15", COLORS.spaceDeep] as const,
  skyView: ["#05070A", "#080D18", "#0B1222", "#0D1117"] as const,
  glass: ["rgba(255,255,255,0.08)", "rgba(255,255,255,0.03)"] as const,
  glassGold: ["rgba(255,184,0,0.08)", "rgba(255,184,0,0.02)"] as const,
  hudFade: ["transparent", "rgba(5,7,10,0.85)"] as const,
  hudFadeTop: ["rgba(5,7,10,0.85)", "transparent"] as const,
  goldBtn: ["#FFB800", "#E5A400", "#D49700"] as const,
  lavenderBtn: ["rgba(167,139,250,0.20)", "rgba(167,139,250,0.08)"] as const,
  // 2025 aurora overlay
  aurora: ["rgba(26,58,106,0.0)", "rgba(26,58,106,0.10)", "rgba(45,27,105,0.08)", "rgba(26,58,106,0.0)"] as const,
  auroraStrong: ["rgba(26,58,106,0.0)", "rgba(26,58,106,0.18)", "rgba(45,27,105,0.14)", "rgba(15,76,92,0.10)", "rgba(5,7,10,0.0)"] as const,
  // Cinematic splash overlay
  cinematicOverlay: ["rgba(5,7,10,0.1)", "rgba(5,7,10,0.25)", "rgba(8,12,21,0.55)", "rgba(5,7,10,0.85)", "rgba(5,7,10,0.95)"] as const,
};

/* ── Typography ── */
export const FONTS = {
  sans: undefined as string | undefined,
  mono: "monospace" as const,
};

/* ── Spacing ── */
export const SPACE = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

/* ── Shadows (2025 depth) ── */
export const SHADOWS = {
  glow: (color: string, radius = 20) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 } as const,
    shadowOpacity: 0.4,
    shadowRadius: radius,
    elevation: 8,
  }),
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 } as const,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  heavy: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 } as const,
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
};

/* ── Glassmorphism card style (reusable) ── */
export const GLASS_CARD = {
  backgroundColor: COLORS.surfaceGlass,
  borderWidth: 1,
  borderColor: COLORS.surfaceGlassBorder,
  borderRadius: 16,
};

export const GLASS_CARD_GOLD = {
  backgroundColor: COLORS.goldSurface,
  borderWidth: 1,
  borderColor: COLORS.goldBorder,
  borderRadius: 16,
};

/* ── Neo-glass card (2025 frosted) ── */
export const NEO_GLASS = {
  backgroundColor: "rgba(255,255,255,0.04)",
  borderWidth: 1,
  borderColor: "rgba(255,255,255,0.08)",
  borderRadius: 20,
};

export const NEO_GLASS_GOLD = {
  backgroundColor: "rgba(255,184,0,0.04)",
  borderWidth: 1,
  borderColor: "rgba(255,184,0,0.15)",
  borderRadius: 20,
};

/* ── Nebula background positions (Milky Way band) ── */
export const NEBULA_PATCHES = [
  { x: 0.15, y: 0.2, w: 0.5, h: 0.12, opacity: 0.04, color: "#4060A0" },
  { x: 0.3, y: 0.25, w: 0.35, h: 0.08, opacity: 0.03, color: "#806090" },
  { x: 0.55, y: 0.18, w: 0.4, h: 0.15, opacity: 0.035, color: "#405080" },
  { x: 0.1, y: 0.6, w: 0.6, h: 0.1, opacity: 0.025, color: "#506090" },
  { x: 0.4, y: 0.55, w: 0.3, h: 0.08, opacity: 0.02, color: "#704070" },
];
