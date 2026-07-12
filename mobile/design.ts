/**
 * Star4you — 2026 Luxury Cinematic Design System
 *
 * A cohesive dark-space design language that evokes wonder,
 * prestige and the emotional weight of owning a star.
 *
 * Inspired by Apple spatial computing, Tesla UI, and
 * cinematic space VFX.
 */

/* ════════════════════════════════════════════════════════════
   PALETTE
   ════════════════════════════════════════════════════════════ */

export const DS = {
  /* ── Core Backgrounds ── */
  bg:             "#030714",     // near-black deep space
  bgDeep:         "#010409",     // OLED true deep
  bgElevated:     "#0C1221",     // cards / elevated surfaces
  bgGlass:        "rgba(255,255,255,0.05)",
  bgGlassHover:   "rgba(255,255,255,0.08)",
  bgGlassBorder:  "rgba(255,255,255,0.10)",

  /* ── Accent: Celestial Violet/Blue (primary CTA, star glow) ── */
  gold:           "#8F9BFF",
  goldBright:     "#A8B4FF",
  goldDim:        "rgba(143,155,255,0.35)",
  goldVeryDim:    "rgba(143,155,255,0.10)",
  goldGlow:       "rgba(143,155,255,0.20)",
  goldSurface:    "rgba(143,155,255,0.05)",
  goldBorder:     "rgba(143,155,255,0.15)",

  /* ── Accent: Celestial Blue (info, coordinates) ── */
  blue:           "#60A5FA",
  blueDim:        "rgba(96,165,250,0.25)",
  blueSurface:    "rgba(96,165,250,0.06)",
  blueBorder:     "rgba(96,165,250,0.15)",

  /* ── Accent: Nebula Violet (secondary) ── */
  violet:         "#A78BFA",
  violetDim:      "rgba(167,139,250,0.25)",
  violetSurface:  "rgba(167,139,250,0.06)",

  /* ── Accent: Emerald (positive / visible) ── */
  emerald:        "#34D399",
  emeraldDim:     "rgba(52,211,153,0.20)",
  emeraldSurface: "rgba(52,211,153,0.06)",

  /* ── Accent: Rose (alerts) ── */
  rose:           "#FB7185",

  /* ── Typography Colors ── */
  textPrimary:    "#F0F1F3",
  textSecondary:  "#8B95A5",
  textMuted:      "#4A5568",
  textDim:        "rgba(255,255,255,0.20)",

  /* ── Structural ── */
  divider:        "rgba(255,255,255,0.05)",
  dividerLight:   "rgba(255,255,255,0.03)",
} as const;

/* ════════════════════════════════════════════════════════════
   GRADIENTS
   ════════════════════════════════════════════════════════════ */

export const GRAD = {
  space:          [DS.bgDeep, "#050A14", DS.bg]                     as const,
  radialGlow:     ["rgba(143,155,255,0.08)", "transparent"]          as const,
  goldBtn:        ["#8F9BFF", "#6C7CFF"]                            as const,
  goldBtnSoft:    ["rgba(143,155,255,0.12)", "rgba(143,155,255,0.04)"] as const,
  glass:          ["rgba(255,255,255,0.06)", "rgba(255,255,255,0.02)"] as const,
  glassGold:      ["rgba(143,155,255,0.06)", "rgba(143,155,255,0.02)"] as const,
  hudFade:        ["transparent", "rgba(3,7,20,0.92)"]              as const,
  hudFadeTop:     ["rgba(3,7,20,0.92)", "transparent"]              as const,
  docCert:        ["rgba(143,155,255,0.08)", "rgba(143,155,255,0.02)"] as const,
  docMap:         ["rgba(96,165,250,0.08)", "rgba(96,165,250,0.02)"] as const,
  docCard:        ["rgba(167,139,250,0.08)", "rgba(167,139,250,0.02)"] as const,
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
