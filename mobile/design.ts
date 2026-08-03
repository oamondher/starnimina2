/**
 * StarNomina — 2026 Luxury Premium Design System
 *
 * Black & Gold luxury palette matching the web experience.
 * Inspired by Rolex advertising, Apple keynote, and
 * premium gifting aesthetics.
 */

/* ════════════════════════════════════════════════════════════
   PALETTE
   ════════════════════════════════════════════════════════════ */

export const DS = {
  /* ── Core Backgrounds ── */
  bg:             "#020108",     // ultra-deep black (web match)
  bgDeep:         "#010104",     // OLED true black
  bgElevated:     "#0A0816",     // cards / elevated surfaces
  bgGlass:        "rgba(255,255,255,0.04)",
  bgGlassHover:   "rgba(255,255,255,0.07)",
  bgGlassBorder:  "rgba(255,255,255,0.08)",

  /* ── Accent: Premium Gold (primary CTA, star glow) ── */
  gold:           "#CFAE5D",
  goldBright:     "#F5E6A8",
  goldDim:        "rgba(207,174,93,0.35)",
  goldVeryDim:    "rgba(207,174,93,0.10)",
  goldGlow:       "rgba(207,174,93,0.25)",
  goldSurface:    "rgba(207,174,93,0.06)",
  goldBorder:     "rgba(207,174,93,0.20)",

  /* ── Accent: Champagne (info, coordinates) ── */
  blue:           "#E2C97E",
  blueDim:        "rgba(226,201,126,0.25)",
  blueSurface:    "rgba(226,201,126,0.06)",
  blueBorder:     "rgba(226,201,126,0.15)",

  /* ── Accent: Warm Gold (secondary) ── */
  violet:         "#D4A853",
  violetDim:      "rgba(212,168,83,0.25)",
  violetSurface:  "rgba(212,168,83,0.06)",

  /* ── Accent: Emerald (positive / visible) ── */
  emerald:        "#34D399",
  emeraldDim:     "rgba(52,211,153,0.20)",
  emeraldSurface: "rgba(52,211,153,0.06)",

  /* ── Accent: Rose (alerts) ── */
  rose:           "#FB7185",

  /* ── Typography Colors ── */
  textPrimary:    "#E8E6E3",
  textSecondary:  "#9B9488",
  textMuted:      "#5C554B",
  textDim:        "rgba(255,255,255,0.20)",

  /* ── Structural ── */
  divider:        "rgba(207,174,93,0.08)",
  dividerLight:   "rgba(255,255,255,0.03)",
} as const;

/* ════════════════════════════════════════════════════════════
   GRADIENTS
   ════════════════════════════════════════════════════════════ */

export const GRAD = {
  space:          [DS.bgDeep, "#050308", DS.bg]                     as const,
  radialGlow:     ["rgba(207,174,93,0.08)", "transparent"]           as const,
  goldBtn:        ["#CFAE5D", "#E2C97E", "#CFAE5D"]                 as const,
  goldBtnSoft:    ["rgba(207,174,93,0.12)", "rgba(207,174,93,0.04)"] as const,
  glass:          ["rgba(255,255,255,0.04)", "rgba(255,255,255,0.01)"] as const,
  glassGold:      ["rgba(207,174,93,0.06)", "rgba(207,174,93,0.02)"] as const,
  hudFade:        ["transparent", "rgba(2,1,8,0.92)"]               as const,
  hudFadeTop:     ["rgba(2,1,8,0.92)", "transparent"]               as const,
  docCert:        ["rgba(207,174,93,0.08)", "rgba(207,174,93,0.02)"] as const,
  docMap:         ["rgba(226,201,126,0.08)", "rgba(226,201,126,0.02)"] as const,
  docCard:        ["rgba(212,168,83,0.08)", "rgba(212,168,83,0.02)"] as const,
} as const;

/* ════════════════════════════════════════════════════════════
   TYPOGRAPHY SCALE
   ════════════════════════════════════════════════════════════ */

export const TYPE = {
  /** Hero / Display — thin, cinematic, massive */
  hero: {
    fontSize: 42,
    fontWeight: "200" as const,
    letterSpacing: 3,
    lineHeight: 50,
    color: DS.textPrimary,
  },
  /** Screen title */
  title: {
    fontSize: 28,
    fontWeight: "300" as const,
    letterSpacing: 1.5,
    color: DS.textPrimary,
  },
  /** Section heading */
  heading: {
    fontSize: 18,
    fontWeight: "400" as const,
    letterSpacing: 0.8,
    color: DS.textPrimary,
  },
  /** Body */
  body: {
    fontSize: 15,
    fontWeight: "400" as const,
    letterSpacing: 0.3,
    lineHeight: 22,
    color: DS.textSecondary,
  },
  /** Caption / metadata */
  caption: {
    fontSize: 11,
    fontWeight: "500" as const,
    letterSpacing: 1.5,
    textTransform: "uppercase" as const,
    color: DS.textMuted,
  },
  /** Mono (codes, coords) */
  mono: {
    fontSize: 13,
    fontFamily: "monospace" as const,
    letterSpacing: 1,
    color: DS.textSecondary,
  },
} as const;

/* ════════════════════════════════════════════════════════════
   SPACING
   ════════════════════════════════════════════════════════════ */

export const SP = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

/* ════════════════════════════════════════════════════════════
   SHADOWS & GLOW
   ════════════════════════════════════════════════════════════ */

export const GLOW = {
  gold: {
    shadowColor: DS.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: 10,
  },
  goldSubtle: {
    shadowColor: DS.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.20,
    shadowRadius: 20,
    elevation: 6,
  },
  blue: {
    shadowColor: DS.blue,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 12,
  },
} as const;

/* ════════════════════════════════════════════════════════════
   GLASS CARD PRESETS
   ════════════════════════════════════════════════════════════ */

export const GLASS = {
  base: {
    backgroundColor: DS.bgGlass,
    borderWidth: 1,
    borderColor: DS.bgGlassBorder,
    borderRadius: 20,
  },
  gold: {
    backgroundColor: DS.goldSurface,
    borderWidth: 1,
    borderColor: DS.goldBorder,
    borderRadius: 20,
  },
  blue: {
    backgroundColor: DS.blueSurface,
    borderWidth: 1,
    borderColor: DS.blueBorder,
    borderRadius: 20,
  },
} as const;

/* ════════════════════════════════════════════════════════════
   ANIMATION CONFIG
   ════════════════════════════════════════════════════════════ */

export const ANIM = {
  springDefault: { damping: 18, stiffness: 140, mass: 0.8 },
  springBouncy:  { damping: 12, stiffness: 180, mass: 0.6 },
  springGentle:  { damping: 22, stiffness: 100, mass: 1.0 },
  duration: {
    fast:   200,
    medium: 400,
    slow:   800,
    slower: 1200,
  },
} as const;
