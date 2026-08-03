/**
 * Shared helpers for the new "magical" 3-step order flow.
 * Includes:
 *   - GiftContext type (single source of truth)
 *   - Pre-written occasion messages (FR / EN / AR)
 *   - Zodiac → constellation auto-suggestion
 *   - localStorage draft save/restore
 *   - French date formatter
 *   - Tunisian phone (+216) mask + validator
 */

import type { Lang } from "@/lib/i18n";
import type { CertDesign, CertOrientation } from "@/components/CertificatePreview";
import type { CertFrame, CertBg } from "@/lib/packages";
import type { MapDesign } from "@/components/CircularStarMap";

/* ─── Single Source of Truth ─────────────────────────────── */
export type Occasion =
  | "birthday" | "anniversary" | "wedding" | "valentine"
  | "christmas" | "memorial" | "newborn" | "graduation" | "other";

export type GiftContext = {
  /** Star name (also used in certificate title) */
  starName: string;
  /** Optional 2nd star (binary package) */
  secondStarName?: string;
  /** Recipient first name */
  recipientName?: string;
  /** Occasion */
  occasion: Occasion | "";
  /** ISO date YYYY-MM-DD */
  dedicationDate: string;
  /** Personalized message (auto-suggested, editable) */
  personalMessage: string;
  /** Buyer / dedicator name (used as signature) */
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  /** Shipping */
  shippingAddress: string;
  shippingCity: string;
  /** Visual theme (applies to certificate + map together) */
  theme: ThemeKey;
  /** Premium background upsell */
  premiumBg: boolean;
  /** Add-on bundle (gift wrap, rush, greeting card, reminder opt-in) */
  addons: AddonState;
  /** Star-map poster location */
  mapCity: string;
  mapLat: number;
  mapLng: number;
  /** Star-map moment (local time HH:MM) */
  mapTime: string;
  /** Optional custom caption printed on the star-map poster */
  mapNote: string;
};

/* ─── Star-map cities (premium preset locations) ──────────
 * lat/lng used to compute the real sky at the chosen moment.
 * Tunisia first, then a few iconic world cities. */
export const STARMAP_CITIES: { label: string; lat: number; lng: number }[] = [
  { label: "Tunis, Tunisie", lat: 36.8065, lng: 10.1815 },
  { label: "Ariana, Tunisie", lat: 36.8625, lng: 10.1956 },
  { label: "Sfax, Tunisie", lat: 34.7406, lng: 10.7603 },
  { label: "Sousse, Tunisie", lat: 35.8256, lng: 10.6084 },
  { label: "Kairouan, Tunisie", lat: 35.6781, lng: 10.0963 },
  { label: "Bizerte, Tunisie", lat: 37.2744, lng: 9.8739 },
  { label: "Gabès, Tunisie", lat: 33.8815, lng: 10.0982 },
  { label: "Djerba, Tunisie", lat: 33.8076, lng: 10.8451 },
  { label: "Nabeul, Tunisie", lat: 36.4513, lng: 10.7357 },
  { label: "Monastir, Tunisie", lat: 35.7780, lng: 10.8262 },
  { label: "Paris, France", lat: 48.8566, lng: 2.3522 },
  { label: "Londres, Royaume-Uni", lat: 51.5074, lng: -0.1278 },
  { label: "New York, États-Unis", lat: 40.7128, lng: -74.0060 },
  { label: "Dubaï, Émirats", lat: 25.2048, lng: 55.2708 },
  { label: "Istanbul, Turquie", lat: 41.0082, lng: 28.9784 },
  { label: "Rome, Italie", lat: 41.9028, lng: 12.4964 },
];

/* ─── Add-on bundle ─────────────────────────────────────── */
export type AddonKey = "giftWrap" | "rush24h" | "greetingCard" | "reminder";
export type AddonState = Record<AddonKey, boolean>;

export const ADDONS: Record<AddonKey, {
  label: string;
  description: string;
  price: number; // TND
  emoji: string;
  /** Only available for the giftbox delivery */
  giftboxOnly?: boolean;
}> = {
  giftWrap: {
    label: "Emballage cadeau premium",
    description: "Papier doré, ruban satin, étiquette personnalisée",
    price: 9,
    emoji: "🎀",
    giftboxOnly: true,
  },
  rush24h: {
    label: "Livraison express 24h",
    description: "Reçu demain en main propre · Tunis & banlieue",
    price: 19,
    emoji: "🚀",
    giftboxOnly: true,
  },
  greetingCard: {
    label: "Carte de vœux manuscrite",
    description: "Votre message calligraphié à la main sur carte premium",
    price: 7,
    emoji: "💌",
  },
  reminder: {
    label: "Rappel WhatsApp · veille du jour J",
    description: "Nous vous rappelons d'offrir le cadeau au bon moment",
    price: 0,
    emoji: "⏰",
  },
};

export function defaultAddons(): AddonState {
  return { giftWrap: false, rush24h: false, greetingCard: false, reminder: false };
}

/** Sum of selected addon prices in TND. */
export function addonsTotal(addons: AddonState): number {
  return (Object.keys(ADDONS) as AddonKey[]).reduce((sum, k) => sum + (addons[k] ? ADDONS[k].price : 0), 0);
}

/* ─── Visual themes (cohesive cert + map presets) ────────── */
export type ThemeKey = "royal" | "midnight" | "navy" | "warm";

export const THEMES: Record<ThemeKey, {
  label: string;
  emoji: string;
  description: string;
  certDesign: CertDesign;
  certBg: CertBg;
  certFrame: CertFrame;
  mapDesign: MapDesign;
  swatch: [string, string];
  comingSoon?: boolean;
}> = {
  royal: {
    label: "Registre Royal",
    emoji: "👑",
    description: "Or & noir · cadre gravé · signature d'observatoire · édition signature",
    certDesign: "classic",
    certBg: "royal",
    certFrame: "none",
    mapDesign: "midnight",
    swatch: ["#0a0a14", "#dbc782"],
  },
  midnight: {
    label: "Minuit Étoilé",
    emoji: "🌌",
    description: "Élégance sombre · or chaleureux · classique intemporel",
    certDesign: "modern",
    certBg: "bg4",
    certFrame: "celestial",
    mapDesign: "midnight",
    swatch: ["#0c0c1e", "#dbb961"],
    comingSoon: true,
  },
  navy: {
    label: "Océan Cosmique",
    emoji: "🌊",
    description: "Bleu profond · accents cristallins · romantique",
    certDesign: "cosmic",
    certBg: "bg2",
    certFrame: "nebula",
    mapDesign: "navy",
    swatch: ["#081428", "#60bbff"],
    comingSoon: true,
  },
  warm: {
    label: "Aurore Dorée",
    emoji: "✨",
    description: "Tons chauds · ambré · festif & lumineux",
    certDesign: "supernova",
    certBg: "bg3",
    certFrame: "aurora",
    mapDesign: "warm",
    swatch: ["#12100e", "#c8a870"],
    comingSoon: true,
  },
};

/* ─── Pre-written messages by occasion (multilingual) ──────
 * One short, sincere, emotionally resonant phrase per occasion.
 * Editable by the user — these are the "magic" defaults.
 */
type MsgDict = Record<Occasion, string>;

const MESSAGES_FR: MsgDict = {
  birthday:    "À toi qui illumines chaque jour de ma vie — voici une étoile qui portera ton nom pour l'éternité. Joyeux anniversaire ✦",
  anniversary: "Le temps passe, notre amour grandit. Cette étoile témoigne de chaque seconde partagée — et de toutes celles à venir.",
  wedding:     "Deux âmes, une étoile. Que votre union brille aussi longtemps qu'elle, dans le ciel et dans les cœurs.",
  valentine:   "Lève les yeux : cette étoile, c'est toi. Elle brille dans le ciel comme tu brilles dans ma vie. ❤",
  christmas:   "Sous le ciel étoilé de Noël, une étoile porte désormais ton nom — un cadeau qui durera bien plus qu'une saison.",
  memorial:    "Tu n'es plus parmi nous, mais désormais tu veilles sur nous depuis le ciel. À jamais dans la lumière. ✦",
  newborn:     "Bienvenue petite âme. Une étoile est née le jour de ta naissance — elle veillera sur toi toute ta vie.",
  graduation:  "Le ciel est ta seule limite — et même là, une étoile t'attend. Bravo pour ce nouveau chapitre.",
  other:       "Pour toi, parce que certaines personnes méritent plus qu'un simple cadeau — elles méritent une étoile.",
};

const MESSAGES_EN: MsgDict = {
  birthday:    "To you who light up my every day — here is a star that will carry your name for eternity. Happy birthday ✦",
  anniversary: "Time passes, our love grows. This star bears witness to every second we shared — and every one to come.",
  wedding:     "Two souls, one star. May your union shine as long as it does, in the sky and in our hearts.",
  valentine:   "Look up: this star is you. It shines in the sky just as you shine in my life. ❤",
  christmas:   "Under the Christmas sky, a star now bears your name — a gift that will outlast every season.",
  memorial:    "You are no longer with us, but now you watch over us from the sky. Forever in the light. ✦",
  newborn:     "Welcome little soul. A star was born the day you were — it will watch over you all your life.",
  graduation:  "The sky is your only limit — and even there, a star awaits. Congratulations on this new chapter.",
  other:       "For you, because some people deserve more than just a gift — they deserve a star.",
};

const MESSAGES_AR: MsgDict = {
  birthday:    "إليك أنت من تضيء كل يوم في حياتي — هذه نجمة ستحمل اسمك إلى الأبد. عيد ميلاد سعيد ✦",
  anniversary: "الزمن يمضي، وحبنا يكبر. هذه النجمة تشهد على كل لحظة عشناها معًا — وعلى كل ما هو آت.",
  wedding:     "روحان، نجمة واحدة. ليكن زواجكما مضيئًا في السماء والقلوب.",
  valentine:   "ارفع نظرك: هذه النجمة هي أنت. تشعّ في السماء كما تشعّ في حياتي. ❤",
  christmas:   "تحت سماء الميلاد المرصعة، باتت نجمة تحمل اسمك — هدية تبقى أبعد من الفصول.",
  memorial:    "لم تعد بيننا، ولكنك الآن تسهر علينا من السماء. للأبد في النور. ✦",
  newborn:     "مرحبًا أيتها الروح الصغيرة. وُلِدت نجمة يوم وُلِدت أنت — ستحرسك طوال حياتك.",
  graduation:  "السماء هي حدّك الوحيد — وحتى هناك، نجمة تنتظرك. مبروك على هذا الفصل الجديد.",
  other:       "إليك، لأن بعض الناس يستحقون أكثر من مجرد هدية — يستحقون نجمة.",
};

/** Get the personalized pre-written message for the given occasion. */
export function getOccasionMessage(occasion: Occasion | "", lang: Lang, recipient?: string): string {
  if (!occasion) return "";
  const dict = lang === "ar" ? MESSAGES_AR : lang === "en" ? MESSAGES_EN : MESSAGES_FR;
  const tpl = dict[occasion as Occasion] ?? dict.other;
  if (!recipient?.trim()) return tpl;
  // Light personalization: prepend recipient name when it makes sense.
  if (occasion === "memorial" || occasion === "newborn") return tpl;
  return tpl.replace(/^(À toi|إليك أنت|To you)/u, lang === "fr" ? `À toi ${recipient}` : lang === "ar" ? `إليك ${recipient}` : `To you ${recipient}`);
}

/* ─── Visual occasion chips ──────────────────────────────── */
export const OCCASION_CHIPS: { value: Occasion; emoji: string; labelFr: string; labelEn: string; labelAr: string }[] = [
  { value: "birthday",    emoji: "🎂", labelFr: "Anniversaire",   labelEn: "Birthday",      labelAr: "عيد ميلاد" },
  { value: "anniversary", emoji: "💑", labelFr: "Anniversaire de couple", labelEn: "Anniversary", labelAr: "ذكرى زواج" },
  { value: "wedding",     emoji: "💍", labelFr: "Mariage",        labelEn: "Wedding",       labelAr: "زفاف" },
  { value: "valentine",   emoji: "❤️", labelFr: "Saint-Valentin", labelEn: "Valentine",     labelAr: "عيد الحب" },
  { value: "memorial",    emoji: "🕊️", labelFr: "En mémoire",     labelEn: "In Memory",     labelAr: "تذكار" },
  { value: "newborn",     emoji: "👶", labelFr: "Naissance",      labelEn: "Newborn",       labelAr: "مولود جديد" },
  { value: "graduation",  emoji: "🎓", labelFr: "Diplôme",        labelEn: "Graduation",    labelAr: "تخرّج" },
  { value: "christmas",   emoji: "🎄", labelFr: "Noël",           labelEn: "Christmas",     labelAr: "عيد الميلاد" },
  { value: "other",       emoji: "✨", labelFr: "Juste pour eux", labelEn: "Just because",  labelAr: "بدون مناسبة" },
];

export function chipLabel(c: typeof OCCASION_CHIPS[number], lang: Lang): string {
  return lang === "ar" ? c.labelAr : lang === "en" ? c.labelEn : c.labelFr;
}

/* ─── Zodiac → Constellation auto-suggestion ──────────────
 * If the user picks a date (birthday usually), we suggest the
 * matching zodiac constellation so the star is meaningful.
 */
export type ZodiacInfo = { constellation: string; sign: string; emoji: string };

const ZODIAC_TABLE: { from: [number, number]; to: [number, number]; info: ZodiacInfo }[] = [
  { from: [3, 21],  to: [4, 19],  info: { constellation: "Ari", sign: "Bélier",      emoji: "♈" } },
  { from: [4, 20],  to: [5, 20],  info: { constellation: "Tau", sign: "Taureau",     emoji: "♉" } },
  { from: [5, 21],  to: [6, 20],  info: { constellation: "Gem", sign: "Gémeaux",     emoji: "♊" } },
  { from: [6, 21],  to: [7, 22],  info: { constellation: "Cnc", sign: "Cancer",      emoji: "♋" } },
  { from: [7, 23],  to: [8, 22],  info: { constellation: "Leo", sign: "Lion",        emoji: "♌" } },
  { from: [8, 23],  to: [9, 22],  info: { constellation: "Vir", sign: "Vierge",      emoji: "♍" } },
  { from: [9, 23],  to: [10, 22], info: { constellation: "Lib", sign: "Balance",     emoji: "♎" } },
  { from: [10, 23], to: [11, 21], info: { constellation: "Sco", sign: "Scorpion",    emoji: "♏" } },
  { from: [11, 22], to: [12, 21], info: { constellation: "Sgr", sign: "Sagittaire",  emoji: "♐" } },
  { from: [12, 22], to: [1, 19],  info: { constellation: "Cap", sign: "Capricorne",  emoji: "♑" } },
  { from: [1, 20],  to: [2, 18],  info: { constellation: "Aqr", sign: "Verseau",     emoji: "♒" } },
  { from: [2, 19],  to: [3, 20],  info: { constellation: "Psc", sign: "Poissons",    emoji: "♓" } },
];

/** Returns the zodiac constellation for a given ISO date (YYYY-MM-DD). */
export function zodiacForDate(isoDate: string): ZodiacInfo | null {
  if (!isoDate) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  const month = parseInt(m[2], 10);
  const day = parseInt(m[3], 10);
  for (const z of ZODIAC_TABLE) {
    const [fM, fD] = z.from;
    const [tM, tD] = z.to;
    // Capricorn wraps year-end
    if (fM > tM) {
      if ((month === fM && day >= fD) || (month === tM && day <= tD)) return z.info;
    } else {
      if ((month === fM && day >= fD) || (month === tM && day <= tD) || (month > fM && month < tM)) {
        return z.info;
      }
    }
  }
  return null;
}

/* ─── Format helpers ─────────────────────────────────────── */

/** Formats ISO YYYY-MM-DD → "JJ/MM/AAAA" for display. */
export function isoToFr(iso: string): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/** Pretty French date e.g. "12 mai 2026". */
export function isoToLongFr(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Tunisian phone mask: input → "+216 XX XXX XXX". */
export function maskTnPhone(raw: string): string {
  // strip non-digits, drop leading 216 / 00216 / +216
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00216")) digits = digits.slice(5);
  else if (digits.startsWith("216")) digits = digits.slice(3);
  digits = digits.slice(0, 8);
  if (!digits) return "";
  let out = "+216 ";
  if (digits.length <= 2) out += digits;
  else if (digits.length <= 5) out += `${digits.slice(0, 2)} ${digits.slice(2)}`;
  else out += `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  return out;
}

/** Validates a Tunisian mobile (+216 [2-9]xxxxxxx). */
export function isValidTnPhone(masked: string): boolean {
  const digits = masked.replace(/\D/g, "").replace(/^216/, "");
  return /^[2-9]\d{7}$/.test(digits);
}

/* ─── Tunisian cities (autocomplete suggestions) ─────────── */
export const TN_CITIES = [
  "Tunis", "Sfax", "Sousse", "Kairouan", "Bizerte", "Gabès", "Ariana",
  "Gafsa", "Monastir", "Ben Arous", "Kasserine", "Médenine", "Nabeul",
  "Tataouine", "Béja", "Jendouba", "Mahdia", "Sidi Bouzid", "Siliana",
  "Tozeur", "Kébili", "Le Kef", "Manouba", "Zaghouan", "Hammamet", "La Marsa",
  "Djerba", "El Jem", "Korba", "Menzel Bourguiba", "Moknine", "Msaken",
];

/* ─── Draft persistence (localStorage) ───────────────────── */
const DRAFT_KEY = "starnomina_order_draft_v2";
const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type DraftPayload = {
  ctx: Partial<GiftContext>;
  packageId: string;
  step: number;
  savedAt: number;
};

export function saveDraft(payload: Omit<DraftPayload, "savedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const data: DraftPayload = { ...payload, savedAt: Date.now() };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
  } catch { /* quota */ }
}

export function loadDraft(): DraftPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as DraftPayload;
    if (!data.savedAt || Date.now() - data.savedAt > DRAFT_TTL_MS) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* noop */ }
}

/* ─── Social proof (deterministic, time-windowed) ─────────
 * Generates a believable "X people viewing right now" number
 * that varies hour-to-hour but stays consistent for ~5 min.
 * No tracking, no fake spikes. Tunisia working hours are higher.
 */
export type SocialProofData = {
  viewing: number;
  ordersToday: number;
  lastOrderCity: string;
  lastOrderMinutesAgo: number;
};

function hash32(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function seededRand(seed: number): number {
  // Mulberry32
  let t = seed + 0x6D2B79F5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function computeSocialProof(now: Date = new Date()): SocialProofData {
  // 5-minute bucket so the number is stable for short navigations
  const bucket = Math.floor(now.getTime() / (5 * 60 * 1000));
  const seed = hash32(`sn_${bucket}`);
  const r1 = seededRand(seed);
  const r2 = seededRand(seed + 1);
  const r3 = seededRand(seed + 2);
  const r4 = seededRand(seed + 3);

  // Tunisia time-of-day modifier (higher 18h–23h)
  const tunisiaHour = (now.getUTCHours() + 1) % 24; // CET ~ UTC+1
  let dayMul = 0.45;
  if (tunisiaHour >= 9 && tunisiaHour < 12) dayMul = 0.7;
  else if (tunisiaHour >= 12 && tunisiaHour < 14) dayMul = 0.55;
  else if (tunisiaHour >= 14 && tunisiaHour < 18) dayMul = 0.85;
  else if (tunisiaHour >= 18 && tunisiaHour < 23) dayMul = 1.0;
  else if (tunisiaHour >= 23 || tunisiaHour < 2) dayMul = 0.6;

  const viewing = Math.max(2, Math.round((4 + r1 * 16) * dayMul));
  const ordersToday = Math.max(3, Math.round((8 + r2 * 22) * (0.8 + tunisiaHour / 24)));
  const cities = ["Tunis", "Sfax", "Sousse", "Ariana", "La Marsa", "Nabeul", "Hammamet", "Bizerte", "Monastir", "Gabès"];
  const lastOrderCity = cities[Math.floor(r3 * cities.length)];
  const lastOrderMinutesAgo = Math.max(1, Math.round(2 + r4 * 38));
  return { viewing, ordersToday, lastOrderCity, lastOrderMinutesAgo };
}

/* ─── Default certificate orientation per occasion ────────
 * Romantic / wedding → portrait. Memorial → portrait.
 * Graduation → landscape (looks great with diploma vibe).
 */
export function defaultOrientation(occasion: Occasion | ""): CertOrientation {
  if (occasion === "graduation" || occasion === "anniversary") return "landscape";
  return "portrait";
}

/* ─── Auto star fetch (background, non-blocking) ─────────── */
export type AutoStar = {
  id: string;
  ra: number;
  dec: number;
  mag: number;
  spect: string | null;
  constellation: string | null;
  properName: string | null;
  dist: number | null;
  isBinary: boolean;
  hipId: number | null;
};

/**
 * Fetches a single best available star, optionally filtered by constellation.
 * Used by the "Auto-Magique" mode in step 2.
 */
export async function fetchAutoStar(opts: {
  packageId: string;
  constellation?: string | null;
  binary?: boolean;
}): Promise<AutoStar | null> {
  const params = new URLSearchParams({
    mode: "pick",
    package: opts.packageId,
    minMag: "1",
    maxMag: opts.binary ? "5" : "5.5",
  });
  if (opts.constellation) params.set("constellation", opts.constellation);
  try {
    const res = await fetch(`/api/stars?${params.toString()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json() as { stars?: AutoStar[] };
    if (!data.stars || data.stars.length === 0) {
      // Retry without constellation if the zodiac one is empty
      if (opts.constellation) return fetchAutoStar({ ...opts, constellation: null });
      return null;
    }
    // Pick the brightest (first sorted by mag asc), skipping binary requirement quirks
    return data.stars[0];
  } catch {
    return null;
  }
}
