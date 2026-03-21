/**
 * Star4you — Dark Luxury Observatory Theme
 * Shared design tokens for the "luxury observatory" aesthetic.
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
  goldBtn: ["#FFB800", "#E5A400"] as const,
  lavenderBtn: ["rgba(167,139,250,0.20)", "rgba(167,139,250,0.08)"] as const,
};

/* ── Typography ── */
export const FONTS = {
  // Sans-serif for labels/text
  sans: undefined as string | undefined,       // system default (Inter-like on modern Android)
  // Monospace for coordinates / data values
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

/* ── Nebula background positions (Milky Way band) ── */
export const NEBULA_PATCHES = [
  { x: 0.15, y: 0.2, w: 0.5, h: 0.12, opacity: 0.04, color: "#4060A0" },
  { x: 0.3, y: 0.25, w: 0.35, h: 0.08, opacity: 0.03, color: "#806090" },
  { x: 0.55, y: 0.18, w: 0.4, h: 0.15, opacity: 0.035, color: "#405080" },
  { x: 0.1, y: 0.6, w: 0.6, h: 0.1, opacity: 0.025, color: "#506090" },
  { x: 0.4, y: 0.55, w: 0.3, h: 0.08, opacity: 0.02, color: "#704070" },
];
