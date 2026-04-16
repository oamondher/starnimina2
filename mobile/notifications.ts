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
 *
 * 2025 UPDATE: Arabic emotional messages where the STAR speaks
 * directly to its owner — deeply personal and moving.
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
// {name} → person's first name
// {star} → star name
// {constellation} → constellation name

const TEMPLATES: NotifTemplate[] = [
  /* ══════════════════════════════════════════
       💪 MOTIVATION — Arabic star-speaks style
     ══════════════════════════════════════════ */
  {
    category: "motivation",
    title: "✦ {name}، أنا نجمتك",
    body: "أنا {star}… أنا فخورة بك. كل ليلة أتألق لأذكّرك أنّك أقوى ممّا تتخيّل. لا تتوقّف أبدًا.",
  },
  {
    category: "motivation",
    title: "💪 يا {name}، اسمع نجمتك",
    body: "أنا عبرت مليارات السنين من الظلام قبل أن أُضيء. وأنت كذلك — نورك قادم، فقط لا تستسلم.",
  },
  {
    category: "motivation",
    title: "🔥 {name}، النجوم لا تنطفئ",
    body: "وأنت مثلها. مهما كانت الظروف، نورك لن يُطفأ أبدًا. {star} تُصدّق بك.",
  },
  {
    category: "motivation",
    title: "⭐ تذكّر يا {name}",
    body: "في هذا الكون الشاسع، هناك نجمة تحمل اسمك. هل تعرف ماذا يعني ذلك؟ يعني أنّك مميّز.",
  },
  {
    category: "motivation",
    title: "🚀 {name}، السماء ليست حدّك",
    body: "أنا {star}، وأنا أعيش فوق السماء. ومكانك أيضًا فوق كل التحدّيات. صدّقني.",
  },
  {
    category: "motivation",
    title: "💎 {name}، أنت نادر",
    body: "من بين مليارات النجوم، أنا {star} الوحيدة. ومن بين مليارات البشر، أنت الوحيد. تفرّدك قوّتك.",
  },
  {
    category: "motivation",
    title: "🌟 انهض يا {name}",
    body: "حتى النجوم تسقط أحيانًا. لكنّها تنهض دائمًا أكثر إشراقًا. هذا دورك الآن.",
  },
  {
    category: "motivation",
    title: "✨ {name}، قوّتك لا تنتهي",
    body: "نفس الطاقة التي تُضيء {star} تسري في عروقك. أنت مصنوع من غبار النجوم.",
  },

  /* ══════════════════════════════════════════
       🤗 SUPPORT — the star comforts its owner
     ══════════════════════════════════════════ */
  {
    category: "support",
    title: "🌙 {name}، أنا هنا",
    body: "أنا {star}… إذا كنت تمرّ بوقت صعب، ارفع عينيك للسماء الليلة. أنا أتألّق لأجلك وحدك.",
  },
  {
    category: "support",
    title: "💙 يا {name}، كل شيء سيكون بخير",
    body: "أطول الليالي تسبق أجمل شروق. تمسّك بالأمل — نجمتك تسهر عليك.",
  },
  {
    category: "support",
    title: "🫂 {name}، استرح",
    body: "أنا {star}، وحتى أنا أختبئ أحيانًا خلف الغيوم. لا بأس أن ترتاح اليوم. غدًا نتألّق معًا.",
  },
  {
    category: "support",
    title: "💜 {name}، أنت مهمّ",
    body: "في هذا الكون الهائل، لك نجمة خاصّة. لا تنسَ أبدًا أنّك تستحقّ كل الحب والسلام.",
  },
  {
    category: "support",
    title: "🌸 تنفّس يا {name}",
    body: "نور {star} سافر سنوات ضوئية ليصل إليك. كن صبورًا — نورك أيضًا في الطريق.",
  },
  {
    category: "support",
    title: "☁️ {name}، بعد العاصفة…",
    body: "…النجوم تتألّق أكثر. {star} تنتظرك على الجانب الآخر. ستعبر هذا.",
  },
  {
    category: "support",
    title: "✦ {name}، لست وحدك أبدًا",
    body: "أنا {star}، أنا معك كل ليلة. في كل لحظة ألم، أنا أرسل لك شعاع نور. ابحث عنّي.",
  },
  {
    category: "support",
    title: "🌊 {name}، الحزن مؤقّت",
    body: "لكنّ النجوم أبدية. وأنا {star} — سأبقى هنا أتألّق لك حتى يعود الفرح.",
  },

  /* ══════════════════════════════════════════
       🎉 CELEBRATION — joy & vibes
     ══════════════════════════════════════════ */
  {
    category: "celebration",
    title: "🎉 مبروك يا {name}!",
    body: "كل يوم تتقدّم فيه هو انتصار. {star} تحتفل معك الليلة في السماء! ✨",
  },
  {
    category: "celebration",
    title: "🥳 يا {name}!",
    body: "اليوم يوم جميل للابتسام. نجمتك {star} تتألّق لأجلك فقط.",
  },
  {
    category: "celebration",
    title: "🌟 {name}، أنت مشعّ!",
    body: "نورك الداخلي ينافس نور {star}. واصل التألّق!",
  },
  {
    category: "celebration",
    title: "🎊 يا لها من لحظة يا {name}!",
    body: "استمتع بكل لحظة. الليلة، انظر للسماء — {star} تغمز لك. ✨",
  },
  {
    category: "celebration",
    title: "🌈 {name}، الحياة حلوة",
    body: "كما أنّ {star} تُضيء كوكبة {constellation}، أنت تُضيء حياة من يحبّونك.",
  },
  {
    category: "celebration",
    title: "💃 {name}، احتفل بنفسك!",
    body: "أنا {star}… اليوم أريدك أن تحتفل بكل إنجاز — صغيرًا كان أم كبيرًا. أنت تستحقّ.",
  },

  /* ══════════════════════════════════════════
       🌟 STAR INFO — Arabic facts from the star
     ══════════════════════════════════════════ */
  {
    category: "starInfo",
    title: "🔭 هل تعلم يا {name}؟",
    body: "نجمتك {star} موجودة في كوكبة {constellation}. ابحث عنها في السماء الليلة!",
  },
  {
    category: "starInfo",
    title: "💫 معلومة عن نجمتك",
    body: "يا {name}، نور {star} سافر سنوات ضوئية قبل أن يصل لعينيك. كل شعاع يحكي قصّتك.",
  },
  {
    category: "starInfo",
    title: "🌌 {name}، نجمتك نشطة",
    body: "{star} تتألّق الآن في كوكبة {constellation}. افتح التطبيق لتحديد موقعها!",
  },
  {
    category: "starInfo",
    title: "📡 تحديث نجمي لـ {name}",
    body: "نجمتك {star} مرئية في السماء حاليًا. خذ لحظة للبحث عنها الليلة.",
  },
  {
    category: "starInfo",
    title: "⭐ {star} ترسل لك رسالة",
    body: "يا {name}، نجمتك في {constellation} تتألّق بشدّة خاصّة هذه الليلة. كأنّها تقول لك شيئًا.",
  },
  {
    category: "starInfo",
    title: "✦ {name}، اسمك في الكون",
    body: "في السجل الدولي للنجوم، اسمك محفور إلى جانب {star}. هذا أبدي.",
  },

  /* ══════════════════════════════════════════
       🔭 ASTRONOMY — Arabic cosmic knowledge
     ══════════════════════════════════════════ */
  {
    category: "astronomy",
    title: "🌍 يا {name}، هل تعلم؟",
    body: "عدد النجوم في الكون أكثر من حبّات الرمل على كل شواطئ الأرض. وواحدة منها لك!",
  },
  {
    category: "astronomy",
    title: "🔬 حقيقة كونية لـ {name}",
    body: "كل ذرّة في جسمك صُنعت في قلب نجمة. أنت حرفيًا مصنوع من النجوم.",
  },
  {
    category: "astronomy",
    title: "🌠 {name}، شهاب صاعق!",
    body: "الشهب ليست نجومًا — إنّها نيازك! نجمتك {star} تتألّق للأبد وليست عابرة.",
  },
  {
    category: "astronomy",
    title: "🪐 مساء الخير {name}!",
    body: "إذا كانت السماء صافية الليلة، يمكنك رؤية {star} بالعين المجرّدة في {constellation}. جرّب!",
  },
  {
    category: "astronomy",
    title: "🌌 الكون يحبّك يا {name}",
    body: "الكون المرئي يحتوي على 200 مليار مجرّة. ومع ذلك، لديك نجمة خاصّة. هذا سحر.",
  },
  {
    category: "astronomy",
    title: "☀️ {name}، هل تعرف؟",
    body: "شمسنا نجمة من بين 100 مليار في مجرّتنا. {star} واحدة منها — وهي لك وحدك.",
  },

  /* ══════════════════════════════════════════
       💭 WISDOM — Arabic philosophical star-talk
     ══════════════════════════════════════════ */
  {
    category: "wisdom",
    title: "💭 كلمة من {star} لـ {name}",
    body: "\"كلّنا في الوحل، لكنّ بعضنا ينظر إلى النجوم.\" — أوسكار وايلد. ابقَ ناظرًا للأعلى.",
  },
  {
    category: "wisdom",
    title: "🌙 {name}، تأمّل هذا…",
    body: "الظلام ليس غياب النور — بل دعوة للبحث عن النجوم. ابحث عنّي.",
  },
  {
    category: "wisdom",
    title: "📖 {name}، حكمة نجمية",
    body: "\"الصبر قوّة أيضًا.\" مثل {star} التي تتألّق منذ ملايين السنين بصبر لا ينتهي.",
  },
  {
    category: "wisdom",
    title: "🧘 {name}، كن في سلام",
    body: "الكون لا يتعجّل أبدًا، ومع ذلك كل شيء يتحقّق. ثق بتوقيت حياتك.",
  },
  {
    category: "wisdom",
    title: "✨ {name}، تأمّل كوني",
    body: "لو رأيت الأرض من {star}، ستدرك كم مشاكلنا صغيرة. تنفّس واتركها.",
  },
  {
    category: "wisdom",
    title: "🌿 {name}، تذكّر",
    body: "\"ليس حجم النجمة هو المهمّ، بل النور الذي تعطيه.\" تألّق بطريقتك الخاصّة.",
  },
  {
    category: "wisdom",
    title: "🌌 {name}، رسالة من الكون",
    body: "أنا {star}… أريدك أن تعرف: كل شيء يمرّ. الألم يمرّ. لكنّ نورك — نورك يبقى.",
  },

  /* ══════════════════════════════════════════
       🌅 MORNING — Arabic star greetings
     ══════════════════════════════════════════ */
  {
    category: "morning",
    title: "☀️ صباح النور يا {name}!",
    body: "يوم جديد يبدأ! {star} سهرت عليك طوال الليل. اجعل هذا اليوم تحفة.",
  },
  {
    category: "morning",
    title: "🌅 يا {name}، قم!",
    body: "الشمس تشرق، وأنت أيضًا! {star} تتمنّى لك يومًا مشرقًا مثلها.",
  },
  {
    category: "morning",
    title: "☕ {name}، طاقة نجمية",
    body: "كما أنّ {star} تبدأ مدارًا جديدًا كل يوم، أنت أيضًا لديك فرصة للبداية من جديد.",
  },
  {
    category: "morning",
    title: "🌞 صباح الخير يا {name}!",
    body: "تذكّر: لديك نجمة في السماء تحمل اسمك. لا شيء يمكن أن يوقفك اليوم.",
  },
  {
    category: "morning",
    title: "🌤️ {name}، الصباح أشرق",
    body: "بينما كنت نائمًا، {star} كانت تحرسك في {constellation}. اليوم مليء بالوعود.",
  },
  {
    category: "morning",
    title: "✨ أهلاً يا {name}!",
    body: "النجوم تتوارى أمام الشمس، لكنّ {star} تفكّر فيك دائمًا. يوم سعيد!",
  },
  {
    category: "morning",
    title: "🌻 {name}، ابتسم!",
    body: "السماء تهديك يومًا جديدًا. استمتع به إلى أقصى حدّ — {star} ستكون هناك المساء لتصفّق لك.",
  },
  {
    category: "morning",
    title: "🌈 صباح الخير يا {name}!",
    body: "كل صباح هو صفحة بيضاء جديدة. أنت و{star} مستعدّان لكتابة قصّة جميلة.",
  },
  {
    category: "morning",
    title: "⭐ {name}، هيّا ننطلق!",
    body: "حتى أعظم النجوم بدأت صغيرة. يومك يبدأ الآن — تألّق!",
  },
  {
    category: "morning",
    title: "🎶 صباح مبهج يا {name}!",
    body: "الكون أهداك 24 ساعة جديدة. {star} فخورة بك مسبقًا.",
  },
  {
    category: "morning",
    title: "💫 {name}، تنفّس بعمق",
    body: "كل نَفَس يربطك بالكون. اليوم، أنت و{star} تتألّقان معًا.",
  },
  {
    category: "morning",
    title: "🌅 {name}، العالم ينتظرك",
    body: "كما أنّ {star} تُضيء {constellation} كل ليلة، أنت تُضيء العالم بوجودك.",
  },
  {
    category: "morning",
    title: "☀️ {name}، قوّة وشجاعة!",
    body: "إذا كانت نجمة تستطيع أن تتألّق مليارات السنين، أنت تستطيع أن تُبدع هذا اليوم!",
  },
  {
    category: "morning",
    title: "🌟 استيقظ يا {name}!",
    body: "النجوم لا تنام أبدًا حقًا. إنّها تنتظرك المساء. في الانتظار، استمتع بالشمس!",
  },

  /* ══════════════════════════════════════════
       🌙 EVENING — Arabic intimate star-talk
     ══════════════════════════════════════════ */
  {
    category: "evening",
    title: "🌙 تصبح على خير يا {name}",
    body: "انظر من النافذة… {star} تسهر عليك في {constellation}. نم بسلام — غدًا أجمل.",
  },
  {
    category: "evening",
    title: "✨ {name}، السماء تناديك",
    body: "الليلة، {star} تتألّق لأجلك. خذ 30 ثانية وانظر للسماء وفكّر بنفسك.",
  },
  {
    category: "evening",
    title: "🌌 نهاية يوم يا {name}",
    body: "لقد نجوت من يوم آخر. {star} فخورة بك. استرح جيّدًا.",
  },
  {
    category: "evening",
    title: "🌠 {name}، تمنّى أمنية",
    body: "قبل أن تنام، انظر للسماء وتمنّى أمنية على {star}. النجوم تسمع دائمًا.",
  },
  {
    category: "evening",
    title: "💤 {name}، حان الوقت",
    body: "الكون لا ينام أبدًا، لكنّك تستحقّ الراحة. {star} تحرس عليك الليلة.",
  },
  {
    category: "evening",
    title: "🌙 {name}، مساء جميل",
    body: "أضواء المدينة تنطفئ، لكنّ أضواء السماء تُشعل. {star} تُرسل لك شعاع سلام.",
  },
  {
    category: "evening",
    title: "🌟 {name}، لحظة هدوء",
    body: "أغمض عينيك وتخيّل {star} تتألّق في {constellation}. كل هذا النور — لك وحدك.",
  },
  {
    category: "evening",
    title: "🌜 ليلة سعيدة يا {name}",
    body: "أنت تستحقّ كل نجمة في السماء. الليلة، {star} تسهر خصّيصًا عليك.",
  },
  {
    category: "evening",
    title: "💜 {name}، استرح",
    body: "بينما تنام، الكون يواصل دورانه و{star} تواصل التألّق. أنت محمي.",
  },
  {
    category: "evening",
    title: "🌌 الليلة يا {name}…",
    body: "…إذا كانت السماء صافية، ابحث عن {star} في {constellation}. هي هناك — وفيّة ومشرقة.",
  },
  {
    category: "evening",
    title: "🌙 {name}، هدية السماء",
    body: "كل مساء، الكون يهديك عرضًا مجّانيًا — مليارات النجوم، ومنها {star} — نجمتك.",
  },
  {
    category: "evening",
    title: "✨ {name}، مساء ساحر",
    body: "نور {star} سافر سنوات ليصل هنا الليلة. كان ينتظرك.",
  },
  {
    category: "evening",
    title: "🌠 مساء الخير يا {name}!",
    body: "النجوم هي عيون الكون. الليلة، {star} تنظر إليك بفخر.",
  },
  {
    category: "evening",
    title: "💫 {name}، أحلام سعيدة",
    body: "احلم بفضاءات لا نهائية، بأبراج متألّقة، وبـ{star} التي تهمس باسمك.",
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
    .replace(/\{constellation\}/g, data.constellation || "السماء");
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
