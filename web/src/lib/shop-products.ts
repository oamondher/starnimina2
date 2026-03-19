/* ================================================================
   Shop Products — Personalized Star Accessories
   Inspired by star-registration.com/products
   ================================================================ */

export interface ShopProduct {
  id: string;
  slug: string;
  category: ShopCategory;
  price: number;            // Full price in TND
  originalPrice: number;    // Pre-discount price in TND
  badge?: string;           // e.g. "BEST SELLER"
  /** Emoji icon shown on the card */
  icon: string;
  /** Number of items sold (social proof) */
  soldCount: number;
  /** Is this an add-on that can be combined with a star naming order? */
  isAddon: boolean;
  /** Can be personalized with star details? */
  personalizable: boolean;
  /** Personalization fields available */
  personalizationFields?: PersonalizationField[];
}

export type ShopCategory = "jewelry" | "prints" | "accessories" | "bundles";

export interface PersonalizationField {
  key: string;
  type: "text" | "select" | "date";
  maxLength?: number;
  options?: string[];
}

/* ─── Products Catalog ─── */
export const SHOP_PRODUCTS: ShopProduct[] = [
  // ——— Jewelry ———
  {
    id: "necklace-constellation",
    slug: "constellation-pendant-necklace",
    category: "jewelry",
    price: 89,
    originalPrice: 129,
    badge: "BEST SELLER",
    icon: "✦",
    soldCount: 2340,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "constellation", type: "select", options: ["Orion", "Ursa Major", "Cassiopeia", "Leo", "Scorpius", "Cygnus", "Gemini", "Taurus", "Lyra", "Aquarius", "Pisces", "Aries"] },
      { key: "engraving", type: "text", maxLength: 20 },
    ],
  },
  {
    id: "necklace-coordinates",
    slug: "star-coordinates-necklace",
    category: "jewelry",
    price: 79,
    originalPrice: 119,
    icon: "📍",
    soldCount: 1870,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "coordinates", type: "text", maxLength: 30 },
      { key: "engraving", type: "text", maxLength: 20 },
    ],
  },
  {
    id: "bracelet-star",
    slug: "star-charm-bracelet",
    category: "jewelry",
    price: 69,
    originalPrice: 99,
    icon: "⭐",
    soldCount: 1540,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "engraving", type: "text", maxLength: 20 },
    ],
  },
  {
    id: "necklace-zodiac",
    slug: "zodiac-star-necklace",
    category: "jewelry",
    price: 85,
    originalPrice: 119,
    badge: "NEW",
    icon: "♈",
    soldCount: 980,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "zodiacSign", type: "select", options: ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] },
      { key: "engraving", type: "text", maxLength: 20 },
    ],
  },
  {
    id: "earrings-star",
    slug: "star-drop-earrings",
    category: "jewelry",
    price: 59,
    originalPrice: 89,
    icon: "💎",
    soldCount: 760,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
    ],
  },

  // ——— Prints & Art ———
  {
    id: "print-starmap-framed",
    slug: "framed-star-map-print",
    category: "prints",
    price: 119,
    originalPrice: 169,
    badge: "POPULAR",
    icon: "🖼️",
    soldCount: 3120,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "date", type: "date" },
      { key: "location", type: "text", maxLength: 40 },
      { key: "message", type: "text", maxLength: 100 },
    ],
  },
  {
    id: "print-certificate-framed",
    slug: "framed-certificate-print",
    category: "prints",
    price: 99,
    originalPrice: 149,
    icon: "📜",
    soldCount: 2450,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "design", type: "select", options: ["Classic Gold", "Supernova", "Zodiac", "Cosmic Blue", "Romantic Rose", "Modern Dark"] },
    ],
  },
  {
    id: "print-poster-constellation",
    slug: "constellation-poster",
    category: "prints",
    price: 49,
    originalPrice: 79,
    icon: "🌌",
    soldCount: 1890,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "constellation", type: "select", options: ["Orion", "Ursa Major", "Cassiopeia", "Leo", "Scorpius", "Cygnus", "Lyra"] },
      { key: "starName", type: "text", maxLength: 30 },
    ],
  },

  // ——— Accessories ———
  {
    id: "keychain-star",
    slug: "star-keychain",
    category: "accessories",
    price: 29,
    originalPrice: 49,
    icon: "🔑",
    soldCount: 4230,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 20 },
      { key: "engraving", type: "text", maxLength: 15 },
    ],
  },
  {
    id: "mug-starmap",
    slug: "star-map-mug",
    category: "accessories",
    price: 35,
    originalPrice: 55,
    icon: "☕",
    soldCount: 2100,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "date", type: "date" },
    ],
  },
  {
    id: "phonecase-constellation",
    slug: "constellation-phone-case",
    category: "accessories",
    price: 39,
    originalPrice: 59,
    icon: "📱",
    soldCount: 1670,
    isAddon: true,
    personalizable: true,
    personalizationFields: [
      { key: "constellation", type: "select", options: ["Orion", "Ursa Major", "Cassiopeia", "Leo", "Scorpius", "Cygnus"] },
      { key: "starName", type: "text", maxLength: 20 },
    ],
  },

  // ——— Bundles ———
  {
    id: "bundle-romantic",
    slug: "romantic-gift-bundle",
    category: "bundles",
    price: 199,
    originalPrice: 319,
    badge: "SAVE 38%",
    icon: "💝",
    soldCount: 890,
    isAddon: false,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "engraving", type: "text", maxLength: 20 },
      { key: "date", type: "date" },
    ],
  },
  {
    id: "bundle-premium",
    slug: "premium-gift-collection",
    category: "bundles",
    price: 279,
    originalPrice: 449,
    badge: "SAVE 38%",
    icon: "👑",
    soldCount: 540,
    isAddon: false,
    personalizable: true,
    personalizationFields: [
      { key: "starName", type: "text", maxLength: 30 },
      { key: "constellation", type: "select", options: ["Orion", "Ursa Major", "Cassiopeia", "Leo", "Scorpius"] },
      { key: "engraving", type: "text", maxLength: 20 },
      { key: "date", type: "date" },
    ],
  },
];

export const SHOP_CATEGORIES: { key: ShopCategory; icon: string }[] = [
  { key: "jewelry", icon: "💍" },
  { key: "prints", icon: "🖼️" },
  { key: "accessories", icon: "🎁" },
  { key: "bundles", icon: "📦" },
];

/** Get product by slug */
export function getProductBySlug(slug: string): ShopProduct | undefined {
  return SHOP_PRODUCTS.find(p => p.slug === slug);
}

/** Get products by category */
export function getProductsByCategory(category: ShopCategory): ShopProduct[] {
  return SHOP_PRODUCTS.filter(p => p.category === category);
}

/** Delivery types */
export type DeliveryType = "digital" | "giftbox";

/** Get effective price based on delivery type */
export function getEffectivePrice(basePrice: number, deliveryType: DeliveryType): number {
  if (deliveryType === "digital") {
    return Math.round(basePrice * 0.5);
  }
  return basePrice;
}
