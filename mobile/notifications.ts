/**
 * Star4you — Personalized Notification System
 *
 * Sends diverse, personalized push notifications using the
 * person's name (dedicatedTo) from their star certificate.
 *
 * Categories:
 *   💪 motivation   — strength during tough times
 *   🤗 support      — warmth & comfort
 *   🎉 celebration  — joy & positivity
 *   🌟 starInfo     — facts about their registered star
 *   🔭 astronomy    — cool space knowledge
 *   💭 wisdom       — deep / philosophical
 *   🌅 morning      — start-of-day energy
 *   🌙 evening      — end-of-day calm
 */

import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";

/* ─────────── TYPES ─────────── */
export type NotifCategory =
  | "motivation"
  | "support"
  | "celebration"
  | "starInfo"
  | "astronomy"
  | "wisdom"
  | "morning"
  | "evening";

interface NotifTemplate {
  title: string;
  body: string;
  category: NotifCategory;
}

/* ─────────── MESSAGE TEMPLATES ─────────── */
// {name} will be replaced with the person's first name
// {star} will be replaced with the star name
// {constellation} will be replaced with the constellation name

const TEMPLATES: NotifTemplate[] = [
  /* ── 💪 MOTIVATION ── */
  {
    category: "motivation",
    title: "💪 {name}, tu es plus fort(e) que tu ne le crois",
    body: "Chaque étoile a traversé des milliards d'années d'obscurité avant de briller. Toi aussi, tu brilleras. {star} croit en toi.",
  },
  {
    category: "motivation",
    title: "🔥 N'abandonne jamais, {name}",
    body: "Les plus belles étoiles sont nées dans les moments les plus sombres. Continue, ta lumière arrive.",
  },
  {
    category: "motivation",
    title: "⭐ {name}, rappelle-toi…",
    body: "Tu as une étoile qui porte ton histoire dans l'univers. Rien ni personne ne peut éteindre ta lumière.",
  },
  {
    category: "motivation",
    title: "🚀 Le ciel n'est pas ta limite, {name}",
    body: "Ta limite c'est l'au-delà des galaxies. {star} brille pour te rappeler que tu peux tout accomplir.",
  },
  {
    category: "motivation",
    title: "💎 {name}, tu es rare",
    body: "Sur des milliards d'étoiles, il n'y en a qu'une seule comme {star}. Sur des milliards de personnes, il n'y a qu'un(e) seul(e) comme toi.",
  },
  {
    category: "motivation",
    title: "🌟 Relève-toi, {name}",
    body: "Même les étoiles tombent parfois. Mais elles se relèvent toujours plus brillantes. C'est ton tour.",
  },
  {
    category: "motivation",
    title: "✨ {name}, ta force est infinie",
    body: "L'énergie qui fait briller {star} coule aussi en toi. Tu es fait(e) de poussière d'étoiles.",
  },
  {
    category: "motivation",
    title: "🏔️ {name}, chaque pas compte",
    body: "L'univers ne s'est pas construit en un jour. Ta grandeur non plus. Continue pas à pas.",
  },

  /* ── 🤗 SUPPORT ── */
  {
    category: "support",
    title: "🤗 On pense à toi, {name}",
    body: "Si tu traverses un moment difficile, sache que {star} brille pour toi ce soir. Tu n'es jamais seul(e).",
  },
  {
    category: "support",
    title: "💙 {name}, ça va aller",
    body: "Les nuits les plus longues précèdent les plus beaux levers de soleil. Tiens bon.",
  },
  {
    category: "support",
    title: "🫂 {name}, tu mérites du repos",
    body: "Même les étoiles se reposent derrière les nuages. Prends soin de toi aujourd'hui.",
  },
  {
    category: "support",
    title: "💜 {name}, tu comptes",
    body: "Dans cet univers immense, tu as ta propre étoile. Tu es important(e), ne l'oublie jamais.",
  },
  {
    category: "support",
    title: "🌸 Respire, {name}",
    body: "La lumière de {star} voyage depuis des années pour arriver jusqu'à toi. Patient(e), ta lumière arrive aussi.",
  },
  {
    category: "support",
    title: "☁️ {name}, après la tempête…",
    body: "…les étoiles brillent encore plus fort. {star} t'attend de l'autre côté.",
  },

  /* ── 🎉 CELEBRATION ── */
  {
    category: "celebration",
    title: "🎉 Bravo {name} !",
    body: "Chaque jour où tu avances est une victoire. {star} célèbre avec toi ce soir !",
  },
  {
    category: "celebration",
    title: "🥳 Hey {name} !",
    body: "Aujourd'hui est un bon jour pour sourire. Ton étoile {star} brille juste pour toi.",
  },
  {
    category: "celebration",
    title: "🌟 {name}, tu rayonnes !",
    body: "Ta lumière intérieure rivalise avec celle de {star}. Continue de briller !",
  },
  {
    category: "celebration",
    title: "🎊 Quelle belle journée, {name} !",
    body: "Profite de chaque instant. Ce soir, regarde le ciel — {star} te fait un clin d'œil. ✨",
  },
  {
    category: "celebration",
    title: "🌈 {name}, la vie est belle",
    body: "Comme {star} illumine la constellation {constellation}, toi aussi tu illumines la vie de ceux qui t'aiment.",
  },

  /* ── 🌟 STAR INFO ── */
  {
    category: "starInfo",
    title: "🔭 Le savais-tu, {name} ?",
    body: "Ton étoile {star} se trouve dans la constellation {constellation}. Cherche-la ce soir dans le ciel !",
  },
  {
    category: "starInfo",
    title: "💫 Info sur ton étoile",
    body: "{name}, la lumière de {star} a voyagé pendant des années avant d'arriver à tes yeux. Chaque rayon raconte ton histoire.",
  },
  {
    category: "starInfo",
    title: "🌌 {name}, ton étoile est active",
    body: "{star} brille en ce moment dans la constellation {constellation}. Ouvre l'app pour la localiser !",
  },
  {
    category: "starInfo",
    title: "📡 Mise à jour stellaire pour {name}",
    body: "Ta star {star} est actuellement visible dans le ciel. Prends un moment pour la chercher ce soir.",
  },
  {
    category: "starInfo",
    title: "⭐ {star} t'envoie un message",
    body: "{name}, ton étoile dans {constellation} brille avec une intensité particulière cette nuit.",
  },

  /* ── 🔭 ASTRONOMY ── */
  {
    category: "astronomy",
    title: "🌍 {name}, le savais-tu ?",
    body: "Il y a plus d'étoiles dans l'univers que de grains de sable sur toutes les plages de la Terre. Et l'une d'elles est à toi !",
  },
  {
    category: "astronomy",
    title: "🔬 Fait cosmique pour {name}",
    body: "Chaque atome de ton corps a été forgé dans le cœur d'une étoile. Tu es littéralement fait(e) d'étoiles.",
  },
  {
    category: "astronomy",
    title: "🌠 {name}, étoile filante !",
    body: "Les étoiles filantes ne sont pas des étoiles, mais des météores ! Ton étoile {star}, elle, brille pour l'éternité.",
  },
  {
    category: "astronomy",
    title: "🪐 Bonsoir {name} !",
    body: "Ce soir, si le ciel est dégagé, tu pourrais voir {star} à l'œil nu dans {constellation}. Essaie !",
  },
  {
    category: "astronomy",
    title: "🌌 L'univers t'aime, {name}",
    body: "L'univers observable contient environ 200 milliards de galaxies. Et pourtant, tu as ta propre étoile. C'est ça la magie.",
  },
  {
    category: "astronomy",
    title: "☀️ {name}, sais-tu que…",
    body: "Notre Soleil est une étoile parmi 100 milliards dans notre galaxie. {star} est l'une d'elles, et elle est à toi.",
  },

  /* ── 💭 WISDOM ── */
  {
    category: "wisdom",
    title: "💭 Pensée du jour pour {name}",
    body: "\"Nous sommes tous dans le caniveau, mais certains d'entre nous regardent les étoiles.\" — Oscar Wilde",
  },
  {
    category: "wisdom",
    title: "🌙 {name}, médite sur ceci…",
    body: "L'obscurité n'est pas l'absence de lumière, c'est l'invitation à chercher les étoiles.",
  },
  {
    category: "wisdom",
    title: "📖 {name}, une pensée stellaire",
    body: "\"La patience est aussi une forme de puissance.\" Comme {star} qui brille depuis des millions d'années.",
  },
  {
    category: "wisdom",
    title: "🧘 {name}, sois en paix",
    body: "L'univers ne se presse jamais, et pourtant tout s'accomplit. Fais confiance au timing de ta vie.",
  },
  {
    category: "wisdom",
    title: "✨ {name}, réflexion cosmique",
    body: "Si tu pouvais voir la Terre depuis {star}, tu verrais à quel point nos problèmes sont petits. Respire.",
  },
  {
    category: "wisdom",
    title: "🌿 {name}, souviens-toi",
    body: "\"Ce n'est pas la taille de l'étoile qui compte, c'est la lumière qu'elle donne.\" Brille à ta façon.",
  },

  /* ── 🌅 MORNING ── */
  {
    category: "morning",
    title: "☀️ Bonjour {name} !",
    body: "Une nouvelle journée commence ! {star} a veillé sur toi cette nuit. Fais de cette journée un chef-d'œuvre.",
  },
  {
    category: "morning",
    title: "🌅 Hey {name}, debout !",
    body: "Le soleil se lève, et toi aussi ! {star} te souhaite une journée aussi brillante qu'elle.",
  },
  {
    category: "morning",
    title: "☕ {name}, ton énergie stellaire",
    body: "Comme {star} qui commence une nouvelle orbite chaque jour, toi aussi tu as une chance de recommencer.",
  },
  {
    category: "morning",
    title: "🌞 Bon matin {name} !",
    body: "Rappelle-toi : tu as une étoile dans le ciel avec ton nom dessus. Rien ne peut t'arrêter aujourd'hui.",
  },
  {
    category: "morning",
    title: "🌤️ {name}, le jour se lève",
    body: "Pendant que tu dormais, {star} veillait sur toi dans {constellation}. Aujourd'hui est plein de promesses.",
  },
  {
    category: "morning",
    title: "✨ Salut {name} !",
    body: "Les étoiles s'effacent devant le soleil, mais {star} pense toujours à toi. Belle journée !",
  },
  {
    category: "morning",
    title: "🌻 {name}, souris !",
    body: "Le ciel t'offre un nouveau jour. Profites-en au maximum, {star} sera là ce soir pour t'applaudir.",
  },
  {
    category: "morning",
    title: "🌈 Bonjour {name} !",
    body: "Chaque matin est une nouvelle page blanche. Toi et {star}, vous êtes prêts à écrire une belle histoire.",
  },
  {
    category: "morning",
    title: "⭐ {name}, c'est parti !",
    body: "Même les plus grandes étoiles ont commencé petit. Ta journée commence maintenant — brille !",
  },
  {
    category: "morning",
    title: "🎶 Bon réveil {name} !",
    body: "L'univers t'a offert 24 nouvelles heures. {star} est fière de toi d'avance.",
  },
  {
    category: "morning",
    title: "💫 {name}, inspire profondément",
    body: "Chaque respiration te connecte à l'univers. Aujourd'hui, {star} et toi, vous brillez ensemble.",
  },
  {
    category: "morning",
    title: "🌅 {name}, le monde t'attend",
    body: "Comme {star} qui éclaire {constellation} chaque nuit, toi aussi tu illumines le monde.",
  },
  {
    category: "morning",
    title: "☀️ {name}, force et courage !",
    body: "Si une étoile peut briller pendant des milliards d'années, toi tu peux conquérir cette journée !",
  },
  {
    category: "morning",
    title: "🌟 Debout {name} !",
    body: "Les étoiles ne dorment jamais vraiment. Elles t'attendent ce soir. En attendant, profite du soleil !",
  },

  /* ── 🌙 EVENING ── */
  {
    category: "evening",
    title: "🌙 Bonne nuit {name}",
    body: "Regarde par la fenêtre… {star} veille sur toi dans {constellation}. Dors bien, demain sera encore plus beau.",
  },
  {
    category: "evening",
    title: "✨ {name}, le ciel t'attend",
    body: "Ce soir, {star} brille pour toi. Prends 30 secondes pour regarder le ciel et penser à toi.",
  },
  {
    category: "evening",
    title: "🌌 Fin de journée, {name}",
    body: "Tu as survécu à un jour de plus. {star} est fière de toi. Repose-toi bien.",
  },
  {
    category: "evening",
    title: "🌠 {name}, fais un vœu",
    body: "Avant de dormir, regarde le ciel et fais un vœu à {star}. Les étoiles écoutent toujours.",
  },
  {
    category: "evening",
    title: "💤 {name}, c'est l'heure",
    body: "L'univers ne dort jamais, mais toi tu le mérites. {star} monte la garde ce soir.",
  },
  {
    category: "evening",
    title: "🌙 {name}, bonne soirée",
    body: "Les lumières de la ville s'éteignent, mais celles du ciel s'allument. {star} t'envoie un rayon de paix.",
  },
  {
    category: "evening",
    title: "🌟 {name}, un moment de calme",
    body: "Ferme les yeux et imagine {star} qui brille dans {constellation}. Toute cette lumière est pour toi.",
  },
  {
    category: "evening",
    title: "🌜 Douce nuit, {name}",
    body: "Tu mérites chaque étoile dans le ciel. Ce soir, {star} veille spécialement sur toi.",
  },
  {
    category: "evening",
    title: "💜 {name}, repose-toi",
    body: "Pendant que tu dormes, l'univers continue de tourner et {star} continue de briller. Tu es protégé(e).",
  },
  {
    category: "evening",
    title: "🌌 Ce soir, {name}...",
    body: "...si le ciel est dégagé, cherche {star} dans {constellation}. Elle est là, fidèle et lumineuse.",
  },
  {
    category: "evening",
    title: "🌙 {name}, un cadeau du ciel",
    body: "Chaque soir, l'univers t'offre un spectacle gratuit — des milliards d'étoiles, dont {star}, la tienne.",
  },
  {
    category: "evening",
    title: "✨ {name}, un soir magique",
    body: "La lumière de {star} a voyagé des années pour arriver ici ce soir. Elle t'attendait.",
  },
  {
    category: "evening",
    title: "🌠 Bonsoir {name} !",
    body: "Les étoiles sont les yeux de l'univers. Ce soir, {star} te regarde avec fierté.",
  },
  {
    category: "evening",
    title: "💫 {name}, fais de beaux rêves",
    body: "Rêve d'espaces infinis, de constellations brillantes et de {star} qui murmure ton nom.",
  },
];

/* ─────────── STORAGE KEYS ─────────── */
const STORAGE_KEY_NOTIFS = "@star4you_notifications";
const STORAGE_KEY_LAST_INDEX = "@star4you_notif_last_index";

export interface NotifUserData {
  name: string;        // dedicatedTo — the person's name
  starName: string;
  constellation: string;
  code: string;
  enabled: boolean;
}

/* ─────────── HELPERS ─────────── */

/** Extract first name from full name */
function firstName(full: string): string {
  return full.split(/\s+/)[0] || full;
}

/** Replace placeholders with actual values */
function fillTemplate(text: string, data: NotifUserData): string {
  return text
    .replace(/\{name\}/g, firstName(data.name))
    .replace(/\{star\}/g, data.starName)
    .replace(/\{constellation\}/g, data.constellation || "le ciel");
}

/** Pick a category-appropriate time for the notification */
function getNotifTime(category: NotifCategory, dayOffset: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setSeconds(0);
  d.setMilliseconds(0);

  switch (category) {
    case "morning":
      d.setHours(8, randomMinute(0, 30));
      break;
    case "evening":
      d.setHours(21, randomMinute(0, 45));
      break;
    case "starInfo":
    case "astronomy":
      d.setHours(20, randomMinute(0, 59)); // Evening — when stars are visible
      break;
    case "motivation":
      d.setHours(randomHour(10, 14), randomMinute(0, 59)); // Mid-day boost
      break;
    case "support":
      d.setHours(randomHour(15, 18), randomMinute(0, 59)); // Afternoon comfort
      break;
    case "celebration":
      d.setHours(randomHour(11, 16), randomMinute(0, 59));
      break;
    case "wisdom":
      d.setHours(randomHour(17, 20), randomMinute(0, 59));
      break;
    default:
      d.setHours(randomHour(9, 20), randomMinute(0, 59));
  }

  // If this time is already past today, push to tomorrow
  if (d.getTime() <= Date.now()) {
    d.setDate(d.getDate() + 1);
  }

  return d;
}

function randomMinute(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function randomHour(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Shuffle array */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ─────────── MAIN API ─────────── */

/**
 * Schedule personalized notifications for the next 14 days.
 * Sends 2-3 notifications per day, varied by category.
 */
export async function schedulePersonalizedNotifications(userData: NotifUserData): Promise<number> {
  // Cancel any previously scheduled notifications
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Request permissions
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== "granted") {
    throw new Error("PERMISSION_DENIED");
  }

  // Configure notification handler
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowInForeground: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  // Get last used index to avoid repeating messages
  const lastIdxStr = await AsyncStorage.getItem(STORAGE_KEY_LAST_INDEX);
  let lastIdx = lastIdxStr ? parseInt(lastIdxStr, 10) : 0;

  // Shuffle templates but rotate through them to avoid repeats
  const shuffled = shuffle(TEMPLATES);
  let scheduled = 0;

  // Plan 14 days — always 1 morning + 1 evening + 1 midday = 3 per day
  for (let day = 0; day < 14; day++) {
    // Always schedule a morning message
    const morningTemplates = shuffled.filter(t => t.category === "morning");
    const morningT = morningTemplates[day % morningTemplates.length];
    const morningTime = getNotifTime("morning", day);
    if (morningTime.getTime() > Date.now()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: fillTemplate(morningT.title, userData),
          body: fillTemplate(morningT.body, userData),
          sound: true,
          data: { category: morningT.category, code: userData.code },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: morningTime,
        },
      });
      scheduled++;
    }

    // Always schedule an evening message
    const eveningTemplates = shuffled.filter(t => t.category === "evening");
    const eveningT = eveningTemplates[day % eveningTemplates.length];
    const eveningTime = getNotifTime("evening", day);
    if (eveningTime.getTime() > Date.now()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: fillTemplate(eveningT.title, userData),
          body: fillTemplate(eveningT.body, userData),
          sound: true,
          data: { category: eveningT.category, code: userData.code },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: eveningTime,
        },
      });
      scheduled++;
    }

    // Also schedule 1 midday/afternoon message from other categories
    const middayCategories: NotifCategory[] = ["motivation", "support", "celebration", "starInfo", "astronomy", "wisdom"];
    const middayCat = middayCategories[day % middayCategories.length];
    const middayTemplate = shuffled.find(t => t.category === middayCat) || shuffled[day % shuffled.length];
    const middayTime = getNotifTime(middayTemplate.category, day);
    if (middayTime.getTime() > Date.now()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: fillTemplate(middayTemplate.title, userData),
          body: fillTemplate(middayTemplate.body, userData),
          sound: true,
          data: { category: middayTemplate.category, code: userData.code },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: middayTime,
        },
      });
      scheduled++;
    }

    lastIdx += 3;
  }

  // Save state
  await AsyncStorage.setItem(STORAGE_KEY_LAST_INDEX, String(lastIdx));
  await AsyncStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify({
    ...userData,
    scheduledAt: new Date().toISOString(),
    count: scheduled,
  }));

  return scheduled;
}

/** Get a balanced mix of categories for each day */
function getDayCategoryMix(dayOffset: number): NotifCategory[] {
  const patterns: NotifCategory[][] = [
    ["morning", "motivation", "evening"],
    ["starInfo", "celebration"],
    ["support", "astronomy"],
    ["morning", "wisdom", "evening"],
    ["motivation", "starInfo"],
    ["celebration", "support"],
    ["morning", "astronomy", "evening"],
  ];
  return patterns[dayOffset % patterns.length];
}

/**
 * Cancel all personalized notifications and clear state.
 */
export async function cancelPersonalizedNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem(STORAGE_KEY_NOTIFS);
}

/**
 * Check if notifications are currently scheduled.
 */
export async function isNotificationsEnabled(): Promise<boolean> {
  const data = await AsyncStorage.getItem(STORAGE_KEY_NOTIFS);
  if (!data) return false;
  const parsed = JSON.parse(data);
  return parsed.enabled !== false;
}

/**
 * Get saved notification user data.
 */
export async function getSavedNotifData(): Promise<NotifUserData | null> {
  const data = await AsyncStorage.getItem(STORAGE_KEY_NOTIFS);
  if (!data) return null;
  return JSON.parse(data);
}

/**
 * Re-schedule notifications (e.g., after 14 days pass).
 * Call this on app open to keep notifications rolling.
 */
export async function refreshNotificationsIfNeeded(): Promise<void> {
  const data = await AsyncStorage.getItem(STORAGE_KEY_NOTIFS);
  if (!data) return;

  const parsed = JSON.parse(data) as NotifUserData & { scheduledAt: string; count: number };
  if (!parsed.enabled) return;

  // If last scheduled was more than 10 days ago, re-schedule
  const scheduledAt = new Date(parsed.scheduledAt);
  const daysSince = (Date.now() - scheduledAt.getTime()) / (1000 * 60 * 60 * 24);

  if (daysSince >= 10) {
    await schedulePersonalizedNotifications(parsed);
  }
}

/** Total number of unique message templates */
export const TOTAL_MESSAGES = TEMPLATES.length;
