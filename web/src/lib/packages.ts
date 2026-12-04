export const PACKAGES = {
  standard: {
    id: "standard",
    name: "Standard Star",
    tagline: "Name a single star",
    price: 68,
    originalPrice: 99,
    discount: "31%",
    description: "Name a single star visible to the naked eye, always visible from your location.",
    features: [
      "pkg.feat.singleStar",
      "pkg.feat.naked",
      "pkg.feat.giftSet",
      "pkg.feat.registry",
      "pkg.feat.online",
      "pkg.feat.skyView",
      "pkg.feat.factsheet",
    ],
    steps: ["name", "location", "brightness", "finalize", "design", "message"],
    image: "/images/packages/standard.png",
    badge: null,
  },
  constellation: {
    id: "constellation",
    name: "Constellation Star",
    tagline: "Easiest to spot in the night sky",
    price: 79,
    originalPrice: 119,
    discount: "34%",
    description: "Name a star within a famous constellation — easy to locate any night of the year.",
    features: [
      "pkg.feat.constellationStar",
      "pkg.feat.easyLocate",
      "pkg.constellationChoice",
      "pkg.feat.cornerStar",
      "pkg.feat.naked",
      "pkg.feat.giftSet",
      "pkg.feat.registry",
      "pkg.feat.online",
      "pkg.feat.skyView",
      "pkg.feat.factsheet",
    ],
    steps: ["name", "location", "constellation", "brightness", "finalize", "design", "message"],
    image: "/images/packages/constellation.png",
    badge: "MOST POPULAR",
  },
  binary: {
    id: "binary",
    name: "Binary Star",
    tagline: "Name a double star — perfect for couples",
    price: 89,
    originalPrice: 139,
    discount: "36%",
    description: "Two stars orbiting each other — a unique symbol of togetherness. Perfect for couples, marriages, and best friends.",
    features: [
      "pkg.feat.doubleStar",
      "pkg.feat.brightest",
      "pkg.feat.easyLocate",
      "pkg.feat.naked",
      "pkg.feat.giftSet",
      "pkg.feat.registry",
      "pkg.feat.online",
      "pkg.feat.skyView",
      "pkg.feat.factsheet",
    ],
    steps: ["name", "location", "brightness", "finalize", "design", "message"],
    image: "/images/packages/binary.png",
    badge: "PREMIUM",
  },
} as const;

export type PackageType = keyof typeof PACKAGES;

/** Intro sentence of the "royal" certificate (drawn in code, not baked into the template). */
export const ROYAL_INTRO_LINES = [
  "This certifies that the star whose coordinates appear below",
  "is recorded in the Star4you Registry under the name above.",
] as const;

export const OCCASIONS = [
  { value: "birthday", label: "🎂 Birthday" },
  { value: "anniversary", label: "💑 Anniversary" },
  { value: "wedding", label: "💍 Wedding" },
  { value: "valentine", label: "❤️ Valentine's Day" },
  { value: "christmas", label: "🎄 Christmas" },
  { value: "memorial", label: "🕊️ In Memory Of" },
  { value: "newborn", label: "👶 New Baby" },
  { value: "graduation", label: "🎓 Graduation" },
  { value: "other", label: "✨ Other" },
];

/**
 * Returns a personalized, poetic phrase for the certificate based on the occasion.
 * e.g. "birthday" → "A star that shines brighter with every birthday"
 */
export function occasionPhrase(occasion: string, dedicatedTo?: string): string {
  const name = dedicatedTo?.trim() || "you";
  const phrases: Record<string, string> = {
    birthday:    `A star that shines brighter with every birthday — forever lighting the sky for ${name}`,
    anniversary: `A timeless star to celebrate a love that grows stronger with every passing year`,
    wedding:     `Two hearts, one star — sealed in the heavens on this sacred day of union`,
    valentine:   `A star born from love, glowing in the cosmos for ${name} — now and always`,
    christmas:   `A celestial gift wrapped in starlight — Merry Christmas, ${name}`,
    memorial:    `A star that burns eternal — in loving memory, forever watching over us from above`,
    newborn:     `A brand new star for a brand new soul — welcome to the universe, ${name}`,
    graduation:  `A star of achievement — the sky is only the beginning for ${name}`,
    retirement:  `A lifetime of brilliance, now immortalized among the stars — congratulations, ${name}`,
    other:       `A star named with love, shining eternally in the cosmos for ${name}`,
  };
  return phrases[occasion.toLowerCase()] ?? phrases.other;
}

export const CERTIFICATE_DESIGNS = [
  { value: "classic", label: "Classic Gold", preview: "/images/designs/classic.jpg" },
  { value: "supernova", label: "Supernova", preview: "/images/designs/supernova.jpg" },
  { value: "zodiac", label: "Zodiac", preview: "/images/designs/zodiac.jpg" },
  { value: "cosmic", label: "Cosmic Blue", preview: "/images/designs/cosmic.jpg" },
  { value: "romantic", label: "Romantic Rose", preview: "/images/designs/romantic.jpg" },
  { value: "modern", label: "Modern Dark", preview: "/images/designs/modern.jpg" },
];

export type CertBg = "default" | "bg1" | "bg2" | "bg3" | "bg4" | "bg5" | "bg6" | "premium" | "premium2" | "premium3" | "premium4" | "premium5" | "premium6" | "premium7" | "royal";

export const CERTIFICATE_BACKGROUNDS: { value: CertBg; label: string; thumb: string; src: string; premium?: boolean }[] = [
  { value: "royal",    label: "Registre Royal", thumb: "/media/cert-template-royal.png", src: "/media/cert-template-royal.png", premium: true },
  { value: "default", label: "Original",     thumb: "/media/certificate-bg.png", src: "/media/certificate-bg.png" },
  { value: "bg1",     label: "Celestial",    thumb: "/media/cert-bg-1.jpg",      src: "/media/cert-bg-1.jpg" },
  { value: "bg2",     label: "Nebula",       thumb: "/media/cert-bg-2.jpg",      src: "/media/cert-bg-2.jpg" },
  { value: "bg3",     label: "Aurora",       thumb: "/media/cert-bg-3.jpg",      src: "/media/cert-bg-3.jpg" },
  { value: "bg4",     label: "Midnight",     thumb: "/media/cert-bg-4.jpg",      src: "/media/cert-bg-4.jpg" },
  { value: "bg5",     label: "Galaxy",       thumb: "/media/cert-bg-5.jpg",      src: "/media/cert-bg-5.jpg" },
  { value: "bg6",     label: "Starfield",    thumb: "/media/cert-bg-6.jpg",      src: "/media/cert-bg-6.jpg" },
  { value: "premium",  label: "Premium",      thumb: "/media/premium-cert-bg.jpeg",   src: "/media/premium-cert-bg.jpeg",   premium: true },
  { value: "premium2", label: "Premium II",   thumb: "/media/premium-cert-bg-v2.png",  src: "/media/premium-cert-bg-v2.png",  premium: true },
  { value: "premium3", label: "Premium III",  thumb: "/media/premium-cert-bg-3.png",   src: "/media/premium-cert-bg-3.png",   premium: true },
  { value: "premium4", label: "Premium IV",   thumb: "/media/premium-cert-bg-4.png",   src: "/media/premium-cert-bg-4.png",   premium: true },
  { value: "premium5", label: "Premium V",    thumb: "/media/premium-cert-bg-7.jpeg",  src: "/media/premium-cert-bg-7.jpeg",  premium: true },
  { value: "premium6", label: "Premium VI",   thumb: "/media/premium-cert-bg-8.jpeg",  src: "/media/premium-cert-bg-8.jpeg",  premium: true },
  { value: "premium7", label: "Premium VII",  thumb: "/media/premium-cert-bg-9.jpeg",  src: "/media/premium-cert-bg-9.jpeg",  premium: true },
];

export function getCertBgSrc(bg?: string): string {
  return CERTIFICATE_BACKGROUNDS.find(b => b.value === bg)?.src ?? "/media/certificate-bg.png";
}

export type CertFrame = "none" | "elegance" | "celestial" | "nebula" | "aurora" | "stardust";

export const CERTIFICATE_FRAMES: { value: CertFrame; label: string; icon: string; desc: string }[] = [
  { value: "none",      label: "No Frame",       icon: "◻",  desc: "Clean borderless look" },
  { value: "elegance",  label: "Elegance",       icon: "❖",  desc: "Classic ornamental border" },
  { value: "celestial", label: "Celestial",      icon: "✧",  desc: "Double-line celestial trim" },
  { value: "nebula",    label: "Nebula",         icon: "✦",  desc: "Glowing nebula edges" },
  { value: "aurora",    label: "Aurora",         icon: "◈",  desc: "Gradient aurora light" },
  { value: "stardust",  label: "Stardust",       icon: "⟡",  desc: "Sparkling particle frame" },
];

export const CONSTELLATIONS = [
  "Ori", "Cyg", "Lyr", "UMa", "UMi", "Cas", "Per", "Aur", "Gem", "Leo",
  "Vir", "Sco", "Sgr", "Tau", "Aqr", "Psc", "Ari", "Boo", "Her", "Dra",
  "Cep", "Peg", "And", "Tri", "Oph", "Ser", "Aql", "Del", "Equ", "Sge",
  "Vul", "CVn", "Com", "CrB", "Lyn", "LMi", "Sex", "Crv", "Crt", "Hya",
];
