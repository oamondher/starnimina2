"use client";

/**
 * The customer's personal observatory (/mobile after a code is entered).
 *
 * Every number on this page comes from the registration and the star
 * catalogue; derived facts (light departure year, best month, height above
 * Tunis) are computed from those numbers and marked « ≈ ». Symbolic and
 * emotional content lives in its own, clearly titled column.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Star, Map as MapIcon, BookOpen, Images, FileBadge, Share2, Telescope, Download, Loader2,
  MessageCircle, Copy, Check, ArrowRight, Sparkles, Gift, Box, Heart,
  Settings, Atom, Compass, Crosshair,
} from "lucide-react";
import RealSkyWindow, { type SkyState } from "./RealSkyWindow";
import ExampleFrames from "./ExampleFrames";
import { constellationFullName } from "@/lib/utils";
import { qrMatrix } from "@/lib/starmap-poster";
import type CertificatePreviewT from "@/components/CertificatePreview";

const CertificatePreview = dynamic(() => import("@/components/CertificatePreview"), { ssr: false });
type CertProps = ComponentProps<typeof CertificatePreviewT>;

export type ObsStar = {
  id: string; ra: number; dec: number; mag: number; constellation: string | null; properName: string | null;
  spect: string | null; dist: number | null; isBinary: boolean; hipId: number | null; colorIndex: number | null;
};
export type ObsData = {
  demo?: boolean;
  registrationCode: string; starName: string; dedicatedTo: string | null; personalMessage: string | null;
  dedicationDate: string; occasion: string; packageType: string;
  certificateDesign?: string; certificateBg?: string; certificateFrame?: string; certificateOrientation?: string;
  starMapBg?: string; registeredAt?: string;
  star: ObsStar; secondStar?: ObsStar | null; secondStarName?: string | null;
};
type Lang = "fr" | "en" | "ar";

const OBSERVER = { lat: 36.81, name: { fr: "Tunis", en: "Tunis", ar: "تونس" } };

/* ───────────────────────── copy (fr / en / ar) ───────────────────────── */
const COPY = {
  fr: {
    nav: { star: "Mon Étoile", map: "Carte Céleste", story: "Son Histoire", gallery: "Galerie", cert: "Certificat", share: "Partager", settings: "Paramètres" },
    hello: "Bienvenue dans votre univers", greet: (who: string) => `Bonjour ${who},`, greetSub: "Votre étoile vous attend… ✨",
    title1: "Votre étoile", title2: "existe vraiment…",
    tagline: "Une lumière unique dans l'immensité de l'univers, à jamais liée à vous.",
    other: "نجمتك موجودة حقاً…", other2: "نور فريد في سماء الكون، إلى الأبد.",
    storyPreview: "Une étoile aussi brillante que votre amour, visible depuis des millénaires, elle continue de briller dans l'infini.",
    demo: "Démo · exemple sur une vraie étoile du catalogue, non enregistrée",
    demoCta: "Recevoir la mienne",
    yourStar: "Votre étoile", inCon: "Dans la constellation", mag: "Magnitude", dist: "Distance", ly: "années-lumière",
    spect: "Type spectral", ra: "Ascension droite", dec: "Déclinaison", catalog: "Catalogue",
    readStory: "Lire son histoire", explore3d: "Explorer en 3D", liveSky: "La voir dans le ciel réel",
    chart: { zoomIn: "Zoomer", zoomOut: "Dézoomer", recenter: "Recentrer sur mon étoile", loading: "Chargement du ciel réel…", hint: "Le vrai ciel, en direct : glissez pour explorer, molette ou deux doigts pour zoomer. Votre étoile est au centre, sa constellation tracée en or." },
    chartNote: (when: "now" | "tonight") => `Ciel réel · Tunis, ${when === "now" ? "maintenant" : "ce soir"} · positions du catalogue HYG / Hipparcos`, below: "Votre étoile est sous l'horizon de Tunis à cet instant : le sol est masqué pour vous la montrer.",
    journey: "Le parcours de votre étoile",
    jCreation: "Création", jCreationD: "de votre étoile", jPosition: "Position dans le ciel", jCert: "Votre certificat", jForever: "À jamais",
    lightLeft: "Sa lumière part", lightLeftD: (y: string) => `≈ ${y} — la lumière que vous voyez ce soir a voyagé depuis.`,
    registered: "Inscrite au registre", registeredD: "Le nom entre au registre StarNomina.",
    dedicated: "Le jour dédié", cert: "Votre certificat", certD: "Votre document personnalisé, prêt à garder.",
    forever: "À jamais", foreverD: "Elle continuera de briller, bien après nous.",
    storyTitle: "Son histoire",
    science: "Ce que dit l'astronomie", meaning: "Ce que cela signifie",
    meaningFor: (who: string) => `Pour ${who}`,
    meaningTxt: (name: string) => `« ${name} » n'est pas une étoile au hasard : c'est une lumière bien réelle, choisie pour une personne et un moment. Chaque fois que vous lèverez les yeux vers ${"{con}"}, elle sera là — un repère fixe dans un monde qui bouge.`,
    message: "Votre message",
    disclaimer: (name: string) => `« ${name} » est inscrit au registre privé StarNomina. C'est un geste symbolique : ce nom n'est pas reconnu par l'Union astronomique internationale. Les données astronomiques, elles, sont réelles.`,
    facts: {
      spect: (cls: string, desc: string) => `Étoile de type ${cls} : ${desc}.`,
      dist: (ly: string, y: string) => `Située à environ ${ly} années-lumière : la lumière qui vous parvient est partie vers ${y}.`,
      eye: { easy: "Visible à l'œil nu, même depuis une ville.", dark: "Visible à l'œil nu sous un ciel bien noir.", bino: "Trop faible pour l'œil nu : visible aux jumelles." },
      con: (c: string) => `Elle appartient à la constellation ${c}.`,
      best: (m: string) => `Elle culmine vers minuit en ${m} : c'est la meilleure période pour l'observer.`,
      alt: (a: number) => `Depuis Tunis, elle monte jusqu'à ≈ ${a}° au-dessus de l'horizon.`,
      never: "Depuis Tunis, elle reste sous l'horizon : on l'observe depuis l'hémisphère sud.",
      hip: (n: number) => `Référence du catalogue Hipparcos : HIP ${n}.`,
    },
    spectDesc: { O: "bleue, plus de 30 000 K", B: "bleu-blanc, 10 000 à 30 000 K", A: "blanche, 7 500 à 10 000 K", F: "blanc-jaune, 6 000 à 7 500 K", G: "jaune comme le Soleil, 5 200 à 6 000 K", K: "orangée, 3 700 à 5 200 K", M: "rouge, 2 400 à 3 700 K" } as Record<string, string>,
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    gTravel: "Voyagez dans votre ciel", gTravelD: "Retrouvez votre étoile parmi les constellations.", seeMap: "Voir la carte",
    gCert: "Votre certificat personnalisé", gCertD: "Un document unique à conserver pour toujours.", download: "Télécharger",
    gUniverse: "Découvrez l'univers", gUniverseD: "Le ciel réel en 3D, autour de votre étoile.",
    gShare: "Partagez votre étoile", gShareD: "Faites briller votre étoile auprès de ceux que vous aimez.",
    galleryTitle: "Galerie cosmique", gallerySub: "Vos œuvres, dessinées à partir des vraies positions des étoiles.",
    gMap: "Votre carte du ciel", gMapD: "Le ciel autour de votre étoile, en art.", gSky: "Ce soir, au-dessus de vous", gSkyD: "Le ciel réel, en direct, avec votre étoile.",
    g3d: "Voyage en 3D", g3dD: "Volez jusqu'à elle dans le ciel en 3D.", gGift: "Offrez une étoile", gGiftD: "Un cadeau éternel…",
    open: "Ouvrir", see: "Voir", explore: "Explorer", discover: "Découvrir",
    examples: "Exemples · illustration", enlarge: "Agrandir l'exemple", close: "Fermer",
    certTitle: "Mon certificat", certSub: "L'aperçu de votre document, généré à partir de votre enregistrement.",
    dlCert: "Certificat HD (PDF)", dlMap: "Carte du ciel (PDF)", dlCard: "Carte souvenir (PDF)", preparing: "Préparation…", dlError: "Le document n'a pas pu être généré. Réessayez dans un instant.",
    demoDocs: "Ces photos sont des exemples d’illustration. Votre certificat et votre carte sont créés à partir de votre propre étoile.",
    shareTitle: "Partagez votre étoile", shareSub: "Envoyez le lien : vos proches verront votre étoile, sa carte et son histoire.",
    copy: "Copier le lien", copied: "Lien copié", more: "Plus…", scan: "Scannez pour l'ouvrir",
    shareText: (n: string) => `✨ Voici « ${n} », notre étoile dans le ciel. Découvre-la :`,
    thanks: "Merci de faire partie de notre voyage cosmique",
    back: "Changer de code",
  },
  en: {
    nav: { star: "My Star", map: "Celestial Map", story: "Its Story", gallery: "Gallery", cert: "Certificate", share: "Share", settings: "Settings" },
    hello: "Welcome to your universe", greet: (who: string) => `Hello ${who},`, greetSub: "Your star awaits you… ✨",
    title1: "Your star", title2: "truly exists…",
    tagline: "A unique light in the vastness of the universe, forever tied to you.",
    other: "نجمتك موجودة حقاً…", other2: "نور فريد في سماء الكون، إلى الأبد.",
    storyPreview: "A star as bright as your love, visible for millennia, it continues to shine into infinity.",
    demo: "Demo · example on a real catalogue star, not registered",
    demoCta: "Get mine",
    yourStar: "Your star", inCon: "In the constellation", mag: "Magnitude", dist: "Distance", ly: "light-years",
    spect: "Spectral type", ra: "Right ascension", dec: "Declination", catalog: "Catalogue",
    readStory: "Read its story", explore3d: "Explore in 3D", liveSky: "See it in the real sky",
    chart: { zoomIn: "Zoom in", zoomOut: "Zoom out", recenter: "Back to my star", loading: "Loading the real sky…", hint: "The real sky, live: drag to explore, wheel or two fingers to zoom. Your star is in the centre, its constellation traced in gold." },
    chartNote: (when: "now" | "tonight") => `Real sky · Tunis, ${when === "now" ? "now" : "tonight"} · positions from the HYG / Hipparcos catalogue`, below: "Your star is below the Tunis horizon right now: the ground is hidden so you can see it.",
    journey: "Your star's journey",
    jCreation: "Creation", jCreationD: "of your star", jPosition: "Position in the sky", jCert: "Your certificate", jForever: "Forever",
    lightLeft: "Its light sets off", lightLeftD: (y: string) => `≈ ${y} — the light you see tonight has been travelling since.`,
    registered: "Entered in the registry", registeredD: "The name enters the StarNomina registry.",
    dedicated: "The dedicated day", cert: "Your certificate", certD: "Your personalised document, ready to keep.",
    forever: "Forever", foreverD: "It will keep shining long after us.",
    storyTitle: "Its story",
    science: "What astronomy says", meaning: "What it means",
    meaningFor: (who: string) => `For ${who}`,
    meaningTxt: (name: string) => `“${name}” is no random star: it is a very real light, chosen for one person and one moment. Every time you look up towards ${"{con}"}, it will be there — a fixed point in a moving world.`,
    message: "Your message",
    disclaimer: (name: string) => `“${name}” is recorded in the private StarNomina registry. It is a symbolic gesture: the name is not recognised by the International Astronomical Union. The astronomical data, however, are real.`,
    facts: {
      spect: (cls: string, desc: string) => `A type ${cls} star: ${desc}.`,
      dist: (ly: string, y: string) => `About ${ly} light-years away: the light reaching you left around ${y}.`,
      eye: { easy: "Visible to the naked eye, even from a city.", dark: "Visible to the naked eye under a dark sky.", bino: "Too faint for the naked eye: visible with binoculars." },
      con: (c: string) => `It belongs to the constellation ${c}.`,
      best: (m: string) => `It culminates around midnight in ${m}: the best time to observe it.`,
      alt: (a: number) => `From Tunis it climbs to ≈ ${a}° above the horizon.`,
      never: "From Tunis it stays below the horizon: it is seen from the southern hemisphere.",
      hip: (n: number) => `Hipparcos catalogue reference: HIP ${n}.`,
    },
    spectDesc: { O: "blue, over 30,000 K", B: "blue-white, 10,000–30,000 K", A: "white, 7,500–10,000 K", F: "yellow-white, 6,000–7,500 K", G: "yellow like the Sun, 5,200–6,000 K", K: "orange, 3,700–5,200 K", M: "red, 2,400–3,700 K" } as Record<string, string>,
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    gTravel: "Travel through your sky", gTravelD: "Find your star among the constellations.", seeMap: "See the map",
    gCert: "Your personalised certificate", gCertD: "A unique document to keep forever.", download: "Download",
    gUniverse: "Discover the universe", gUniverseD: "The real sky in 3D, around your star.",
    gShare: "Share your star", gShareD: "Let your star shine for the people you love.",
    galleryTitle: "Cosmic gallery", gallerySub: "Your artworks, drawn from the stars' real positions.",
    gMap: "Your star map", gMapD: "The sky around your star, as art.", gSky: "Tonight, above you", gSkyD: "The real sky, live, with your star.",
    g3d: "3D journey", g3dD: "Fly to it in the 3D sky.", gGift: "Give a star", gGiftD: "A gift that never fades.",
    open: "Open", see: "See", explore: "Explore", discover: "Discover",
    examples: "Examples · illustrative", enlarge: "Enlarge example", close: "Close",
    certTitle: "My certificate", certSub: "A preview of your document, generated from your registration.",
    dlCert: "HD certificate (PDF)", dlMap: "Star map (PDF)", dlCard: "Keepsake card (PDF)", preparing: "Preparing…", dlError: "The document could not be generated. Please try again shortly.",
    demoDocs: "These photos are illustrative examples. Your certificate and map are made from your own star.",
    shareTitle: "Share your star", shareSub: "Send the link: your loved ones will see your star, its map and its story.",
    copy: "Copy link", copied: "Link copied", more: "More…", scan: "Scan to open",
    shareText: (n: string) => `✨ Meet “${n}”, our star in the sky. Discover it:`,
    thanks: "Thank you for being part of our cosmic journey",
    back: "Change code",
  },
  ar: {
    nav: { star: "نجمي", map: "خريطة السماء", story: "قصة نجمي", gallery: "المعرض", cert: "الشهادة", share: "شارك نجمي", settings: "الإعدادات" },
    hello: "أهلاً بك في كونك", greet: (who: string) => `مرحباً ${who}،`, greetSub: "نجمتك في انتظارك… ✨",
    title1: "نجمتك", title2: "موجودة حقاً…",
    tagline: "نور فريد في اتساع الكون، مرتبط بقصتك إلى الأبد.",
    other: "Votre étoile existe vraiment…", other2: "Une lumière unique, à jamais liée à vous.",
    storyPreview: "نجمة ساطعة كحبّك، مرئية منذ آلاف السنين، تواصل التألق في اللانهاية.",
    demo: "عرض تجريبي · مثال على نجمة حقيقية من الفهرس، غير مسجّلة",
    demoCta: "احصل على نجمتك",
    yourStar: "نجمتك", inCon: "في كوكبة", mag: "القدر", dist: "المسافة", ly: "سنة ضوئية",
    spect: "النوع الطيفي", ra: "المطلع المستقيم", dec: "الميل", catalog: "الفهرس",
    readStory: "اقرأ قصتها", explore3d: "استكشف ثلاثي الأبعاد", liveSky: "شاهدها في السماء الحقيقية",
    chart: { zoomIn: "تكبير", zoomOut: "تصغير", recenter: "العودة إلى نجمتي", loading: "جارٍ تحميل السماء الحقيقية…", hint: "السماء الحقيقية مباشرة: اسحب للاستكشاف، العجلة أو إصبعان للتكبير. نجمتك في الوسط وكوكبتها مرسومة بالذهب." },
    chartNote: (when: "now" | "tonight") => `سماء تونس الحقيقية · ${when === "now" ? "الآن" : "الليلة"} · مواقع من فهرس HYG / هيباركوس`, below: "نجمتك تحت أفق تونس في هذه اللحظة: أخفينا الأرض لتظهر لك.",
    journey: "مسيرة نجمتك",
    jCreation: "الإنشاء", jCreationD: "نجمتك", jPosition: "الموقع في السماء", jCert: "شهادتك", jForever: "إلى الأبد",
    lightLeft: "انطلاق ضوئها", lightLeftD: (y: string) => `≈ ${y} — الضوء الذي تراه الليلة يسافر منذ ذلك الحين.`,
    registered: "التسجيل في السجل", registeredD: "يدخل الاسم سجل StarNomina.",
    dedicated: "اليوم المُهدى", cert: "شهادتك", certD: "وثيقتك الشخصية، جاهزة للاحتفاظ بها.",
    forever: "إلى الأبد", foreverD: "ستبقى تتلألأ طويلاً بعدنا.",
    storyTitle: "قصة نجمي",
    science: "ما يقوله علم الفلك", meaning: "ما تعنيه",
    meaningFor: (who: string) => `إلى ${who}`,
    meaningTxt: (name: string) => `«${name}» ليست نجمة عابرة: إنها ضوء حقيقي اختير لشخص ولحظة. كلما رفعت عينيك نحو ${"{con}"}، ستكون هناك — نقطة ثابتة في عالم يتحرك.`,
    message: "رسالتك",
    disclaimer: (name: string) => `«${name}» مسجّل في سجل StarNomina الخاص. إنها لفتة رمزية: هذا الاسم غير معترف به من الاتحاد الفلكي الدولي. أما المعطيات الفلكية فهي حقيقية.`,
    facts: {
      spect: (cls: string, desc: string) => `نجم من النوع ${cls}: ${desc}.`,
      dist: (ly: string, y: string) => `تبعد نحو ${ly} سنة ضوئية: الضوء الذي يصلك انطلق حوالي سنة ${y}.`,
      eye: { easy: "تُرى بالعين المجردة حتى من المدينة.", dark: "تُرى بالعين المجردة تحت سماء مظلمة.", bino: "أضعف من أن تُرى بالعين المجردة: تُرى بالمنظار." },
      con: (c: string) => `تنتمي إلى كوكبة ${c}.`,
      best: (m: string) => `تبلغ ذروتها قرابة منتصف الليل في ${m}: أفضل وقت لرصدها.`,
      alt: (a: number) => `من تونس ترتفع حتى ≈ ${a}° فوق الأفق.`,
      never: "من تونس تبقى تحت الأفق: تُرى من نصف الكرة الجنوبي.",
      hip: (n: number) => `مرجع فهرس هيباركوس: HIP ${n}.`,
    },
    spectDesc: { O: "زرقاء، أكثر من 30٬000 كلفن", B: "زرقاء بيضاء، من 10٬000 إلى 30٬000 كلفن", A: "بيضاء، من 7٬500 إلى 10٬000 كلفن", F: "بيضاء مصفرة، من 6٬000 إلى 7٬500 كلفن", G: "صفراء مثل الشمس، من 5٬200 إلى 6٬000 كلفن", K: "برتقالية، من 3٬700 إلى 5٬200 كلفن", M: "حمراء، من 2٬400 إلى 3٬700 كلفن" } as Record<string, string>,
    months: ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
    gTravel: "سافر في سمائك", gTravelD: "اعثر على نجمتك بين الكوكبات.", seeMap: "شاهد الخريطة",
    gCert: "شهادتك الشخصية", gCertD: "وثيقة فريدة تحتفظ بها إلى الأبد.", download: "تحميل",
    gUniverse: "اكتشف الكون", gUniverseD: "السماء الحقيقية ثلاثية الأبعاد حول نجمتك.",
    gShare: "شارك نجمتك", gShareD: "اجعل نجمتك تتلألأ لمن تحب.",
    galleryTitle: "المعرض الكوني", gallerySub: "أعمالك الفنية، مرسومة من المواقع الحقيقية للنجوم.",
    gMap: "خريطة سمائك", gMapD: "السماء حول نجمتك، كعمل فني.", gSky: "الليلة، فوقك", gSkyD: "السماء الحقيقية مباشرة، مع نجمتك.",
    g3d: "رحلة ثلاثية الأبعاد", g3dD: "حلّق إليها في السماء ثلاثية الأبعاد.", gGift: "أهدِ نجمة", gGiftD: "هدية لا تنطفئ.",
    open: "افتح", see: "شاهد", explore: "استكشف", discover: "اكتشف",
    examples: "أمثلة · توضيحية", enlarge: "تكبير المثال", close: "إغلاق",
    certTitle: "شهادتي", certSub: "معاينة وثيقتك، مولّدة من تسجيلك.",
    dlCert: "الشهادة بدقة عالية (PDF)", dlMap: "خريطة السماء (PDF)", dlCard: "بطاقة تذكارية (PDF)", preparing: "جارٍ التحضير…", dlError: "تعذّر إنشاء الوثيقة. حاول بعد قليل.",
    demoDocs: "هذه الصور أمثلة توضيحية. تُصنع شهادتك وخريطتك انطلاقاً من نجمتك أنت.",
    shareTitle: "شارك نجمتك", shareSub: "أرسل الرابط: سيرى أحبّاؤك نجمتك وخريطتها وقصتها.",
    copy: "نسخ الرابط", copied: "تم نسخ الرابط", more: "المزيد…", scan: "امسح للفتح",
    shareText: (n: string) => `✨ هذه «${n}»، نجمتنا في السماء. اكتشفها:`,
    thanks: "شكراً لكونك جزءاً من رحلتنا الكونية",
    back: "تغيير الرمز",
  },
};

/* ───────────────────────── helpers ───────────────────────── */
function fmtRA(ra: number) {
  const h = Math.floor(ra), mf = (ra - h) * 60, m = Math.floor(mf), s = (mf - m) * 60;
  return `${h}h ${String(m).padStart(2, "0")}m ${s.toFixed(1)}s`;
}
function fmtDec(dec: number) {
  const sg = dec >= 0 ? "+" : "−", a = Math.abs(dec), d = Math.floor(a), mf = (a - d) * 60, m = Math.floor(mf), s = Math.round((mf - m) * 60);
  return `${sg}${d}° ${String(m).padStart(2, "0")}′ ${String(s).padStart(2, "0")}″`;
}
function fmtDate(iso: string | undefined, lang: Lang) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
function lightYears(distPc: number | null) {
  if (!distPc || distPc <= 0 || distPc >= 100000) return null;
  return distPc * 3.2616;
}
/** Month in which the star crosses the meridian at local midnight (Sun ≈ star RA − 12 h). */
function bestMonth(ra: number) {
  const months = ((((ra - 12) % 24) + 24) % 24) / 2; // ≈ 2 h of solar RA per month, 0 h at the March equinox
  const t = new Date(Date.UTC(2026, 2, 20) + months * 30.44 * 86400000);
  return t.getUTCMonth();
}

/* ───────────────────────── page ───────────────────────── */
const SECTIONS = ["etoile", "carte", "histoire", "galerie", "certificat", "partager"] as const;

export default function Observatory({
  data, lang, dir, onBack,
}: { data: ObsData; lang: Lang; dir: "ltr" | "rtl"; onBack: () => void }) {
  const T = COPY[lang] ?? COPY.fr;
  const s = data.star;
  const demo = !!data.demo;
  const isAr = lang === "ar";
  const serif = isAr ? "font-[family-name:var(--font-arabic)]" : "";
  const display = isAr ? { fontFamily: "var(--font-arabic)" } : { fontFamily: '"Cormorant Garamond", Georgia, serif' };
  // names and messages keep the script they are written in
  const hasArabic = (t: string | null | undefined) => !!t && /[\u0600-\u06FF]/.test(t);
  const nameFont = { fontFamily: hasArabic(data.starName) ? "var(--font-arabic)" : '"Cormorant Garamond", Georgia, serif' };

  const conName = s.constellation ? constellationFullName(s.constellation) : "";
  const ly = lightYears(s.dist);
  const year = new Date().getFullYear();
  const departure = ly ? Math.round(year - ly) : null;
  const fmtYear = (y: number) => (y < 0 ? `${Math.abs(y)} av. J.-C.` : String(y));
  const lyTxt = ly ? (ly >= 100 ? Math.round(ly).toLocaleString(isAr ? "ar-TN" : "fr-FR") : ly.toFixed(1).replace(".", isAr ? "٫" : ",")) : null;
  const maxAlt = s.dec > OBSERVER.lat - 90 ? Math.round(90 - Math.abs(OBSERVER.lat - s.dec)) : null;
  const spectClass = (s.spect || "").trim()[0]?.toUpperCase() ?? "";

  const facts = useMemo(() => {
    const f: string[] = [];
    if (spectClass && T.spectDesc[spectClass]) f.push(T.facts.spect(s.spect!.trim(), T.spectDesc[spectClass]));
    if (lyTxt && departure !== null) f.push(T.facts.dist(lyTxt, fmtYear(departure)));
    f.push(s.mag <= 3 ? T.facts.eye.easy : s.mag <= 6 ? T.facts.eye.dark : T.facts.eye.bino);
    if (conName) f.push(T.facts.con(conName));
    f.push(T.facts.best(T.months[bestMonth(s.ra)]));
    f.push(maxAlt !== null ? T.facts.alt(maxAlt) : T.facts.never);
    if (s.hipId) f.push(T.facts.hip(s.hipId));
    return f;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, s]);

  /* scroll-spy */
  const [active, setActive] = useState<(typeof SECTIONS)[number]>("etoile");
  const [sky, setSky] = useState<SkyState | null>(null);
  useEffect(() => {
    const els = SECTIONS.map((id) => document.getElementById(`obs-${id}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (vis) setActive(vis.target.id.replace("obs-", "") as (typeof SECTIONS)[number]);
    }, { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.2, 0.6] });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  const go = (id: string) => document.getElementById(`obs-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const NAV: [typeof SECTIONS[number], string, typeof Star][] = [
    ["etoile", T.nav.star, Star], ["carte", T.nav.map, MapIcon], ["histoire", T.nav.story, BookOpen],
    ["galerie", T.nav.gallery, Images], ["certificat", T.nav.cert, FileBadge], ["partager", T.nav.share, Share2],
  ];

  /* share */
  const [shareUrl, setShareUrl] = useState(`https://starnomina.com/mobile?code=${encodeURIComponent(data.registrationCode)}`);
  useEffect(() => { setShareUrl(`${window.location.origin}/mobile?code=${encodeURIComponent(data.registrationCode)}`); }, [data.registrationCode]);
  const shareMsg = `${T.shareText(data.starName)} ${shareUrl}`;
  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ }
  };
  const nativeShare = async () => {
    if (navigator.share) { try { await navigator.share({ title: data.starName, text: T.shareText(data.starName), url: shareUrl }); } catch { /* cancelled */ } }
    else copyLink();
  };

  /* documents */
  const [dl, setDl] = useState<{ busy: string | null; err: boolean }>({ busy: null, err: false });
  const download = useCallback(async (type: "certificate" | "starmap" | "keepsakecard") => {
    setDl({ busy: type, err: false });
    try {
      const r = await fetch(`/api/documents?code=${encodeURIComponent(data.registrationCode)}&type=${type}&format=pdf`);
      if (!r.ok) throw new Error(String(r.status));
      const blob = await r.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `StarNomina-${type}-${data.registrationCode}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setDl({ busy: null, err: false });
    } catch {
      setDl({ busy: null, err: true });
    }
  }, [data.registrationCode]);

  const skyHref = `/sky-view?ra=${s.ra}&dec=${s.dec}&name=${encodeURIComponent(data.starName)}${s.constellation ? `&con=${s.constellation}` : ""}`;
  const dateIso = (data.dedicationDate || "").slice(0, 10);

  const gold = "linear-gradient(135deg, #f6dd8f, #e3c372 50%, #b8893a)";
  const panel = "rounded-[1.6rem] border border-[#e3c372]/20 bg-[linear-gradient(160deg,rgba(22,19,40,0.82),rgba(8,7,18,0.88))] backdrop-blur-md";

  return (
    <div dir={dir} className="relative">
      {/* ═══ cinematic backdrop ═══ */}
      <div className="absolute inset-x-0 top-0 h-[980px] -z-0 pointer-events-none overflow-hidden">
        <Image src="/media/observatory/hero.webp" alt="" fill priority sizes="100vw" className="object-cover object-top opacity-70" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(4,7,18,0.35) 0%, rgba(4,7,18,0.55) 45%, #040712 100%)" }} />
      </div>

      {demo && (
        <div className="relative z-20 mt-20 mx-auto max-w-3xl px-4">
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-full border border-[#e3c372]/40 bg-[#1a1408]/80 px-5 py-2.5 text-center text-xs text-[#f0d79a] backdrop-blur">
            <Sparkles className="w-3.5 h-3.5 shrink-0" /> {T.demo}
            <Link href="/order?package=constellation" className="font-semibold underline underline-offset-4 hover:text-white">{T.demoCta} →</Link>
          </div>
        </div>
      )}

      {/* mobile section bar */}
      <nav className="lg:hidden sticky top-16 z-30 mt-4 bg-[#040712]/85 backdrop-blur border-y border-[#e3c372]/10" aria-label={T.nav.star}>
        <div className="flex gap-1.5 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
          {NAV.map(([id, label, Icon]) => (
            <button key={id} type="button" onClick={() => go(id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs transition ${active === id ? "bg-[#e3c372]/15 text-[#f6dd8f] border border-[#e3c372]/45" : "text-white/60 border border-transparent"}`}>
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </nav>

      <div className={`relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 ${demo ? "pt-6" : "pt-24 lg:pt-28"} pb-10 lg:grid lg:grid-cols-[230px_1fr] lg:gap-8`}>
        {/* ═══ sidebar (desktop) ═══ */}
        <aside className="hidden lg:block">
          <div className={`${panel} sticky top-24 p-4`}>
            <div className="flex flex-col items-center text-center pt-2 pb-4 border-b border-[#e3c372]/10">
              <div className="relative w-16 h-16 rounded-full overflow-hidden mb-3" style={{ boxShadow: "0 0 0 1.5px rgba(227,195,114,0.5), 0 0 24px -4px rgba(227,195,114,0.35)" }}>
                <Image src="/media/observatory/dreamer.webp" alt="" fill sizes="64px" className="object-cover" />
              </div>
              <p className="text-sm text-[#f4ede0] leading-tight" style={nameFont}>{T.greet(data.dedicatedTo || data.starName)}</p>
              <p className="text-[11px] text-white/45 mt-0.5">{T.greetSub}</p>
            </div>
            <ul className="py-3 space-y-0.5">
              {NAV.map(([id, label, Icon]) => (
                <li key={id}>
                  <button type="button" onClick={() => go(id)}
                    className={`relative w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-start transition ${active === id ? "bg-[#e3c372]/12 text-[#f6dd8f]" : "text-white/65 hover:text-white hover:bg-white/[0.03]"}`}>
                    {active === id && <span className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-[#e3c372]" />}
                    <Icon className="w-4 h-4" /> {label}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-start text-white/65 hover:text-white hover:bg-white/[0.03] transition">
                  <Settings className="w-4 h-4" /> {T.nav.settings}
                </button>
              </li>
            </ul>
            <Link href="/order?package=constellation" className="group block relative mt-2 overflow-hidden rounded-2xl border border-[#e3c372]/25">
              <Image src="/media/observatory/ribbon.webp" alt="" width={333} height={315} className="w-full h-28 object-cover opacity-80 transition group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="text-sm text-[#f6dd8f] font-semibold flex items-center gap-1.5"><Gift className="w-3.5 h-3.5" /> {T.gGift}</p>
                <p className="text-[11px] text-white/60">{T.gGiftD}</p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-[#0b0812]" style={{ background: gold }}>
                  {T.discover} <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </Link>
            <button type="button" onClick={onBack} className="mt-3 w-full text-[11px] text-white/35 hover:text-white/70 transition">{T.back}</button>
          </div>
        </aside>

        <main className="min-w-0">
          {/* ═══ HERO: title · map · star card ═══ */}
          <section id="obs-etoile" className="scroll-mt-28">
            <div className="grid lg:grid-cols-[1fr_auto] gap-6 items-center">
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }} className="text-center lg:text-start max-w-2xl mx-auto lg:mx-0">
                <p className="text-[11px] tracking-[0.3em] uppercase text-[#e3c372]/80">✦ {T.hello}</p>
                <h1 className={`mt-3 text-[2.6rem] sm:text-6xl leading-[1.02] text-[#f4ede0] ${serif}`} style={display}>
                  {T.title1}<br />
                  <span className="relative italic" style={{ background: gold, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                    {T.title2}
                    <svg className="absolute -bottom-2 start-0 w-full h-3 text-[#e3c372]" viewBox="0 0 200 12" fill="none" preserveAspectRatio="none"><path d="M2 9c40-7 100-7 196-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  </span>
                </h1>
                <p className="mt-5 text-white/70 italic max-w-lg" style={isAr ? undefined : { fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: "1.15rem" }}>{T.tagline}</p>
                <p className="mt-2 text-sm text-[#e3c372]/60" dir={isAr ? "ltr" : "rtl"}>{T.other}</p>
                <p className="mt-0.5 text-sm text-[#e3c372]/50" dir={isAr ? "ltr" : "rtl"}>{T.other2}</p>
                <p className="mt-2 text-[#e3c372]">♥</p>
              </motion.div>
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3, duration: 1 }}
                className="hidden lg:block relative w-[320px] h-[260px] rounded-2xl overflow-hidden" style={{ boxShadow: "0 8px 60px -12px rgba(0,0,0,0.7)" }}>
                <Image src="/media/observatory/dreamer.webp" alt="" fill sizes="320px" className="object-cover" />
                <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, transparent 50%, rgba(4,7,18,0.6))" }} />
              </motion.div>
            </div>

            <div className="mt-8 grid xl:grid-cols-[1fr_360px] gap-8 items-start">
              {/* map */}
              <div id="obs-carte" className="scroll-mt-28">
                <div className="mx-auto max-w-[560px]">
                  <RealSkyWindow ra={s.ra} dec={s.dec} con={s.constellation} interactive scale={0.62} fov={40} labels={T.chart} onState={setSky} title={data.starName} />
                </div>
                <p className="mt-3 text-center text-[13px] text-[#f0d79a]" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>★ {data.starName}</p>
                <p className="mt-1 text-center text-[11px] text-white/45 max-w-md mx-auto">{T.chart.hint}</p>
                {sky && sky.altitude < 2 && <p className="mt-2 text-center text-[11px] text-[#e3c372]/75 max-w-md mx-auto">{T.below}</p>}
                <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                  <Link href={skyHref}
                    className="inline-flex items-center gap-2 rounded-full px-6 min-h-[46px] font-semibold text-[#0b0812] transition hover:scale-[1.03]" style={{ background: gold }}>
                    <Box className="w-4 h-4" /> {T.explore3d} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </Link>
                </div>
                <p className="mt-3 text-center text-[10px] text-white/30">{T.chartNote(sky?.when ?? "now")}</p>
              </div>

              {/* star card */}
              <motion.div initial={{ opacity: 0, x: dir === "rtl" ? -16 : 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4, duration: 0.8 }} className={`${panel} p-6`}>
                <div className="flex items-start gap-4">
                  <div className="relative mt-1 w-12 h-12 shrink-0 grid place-items-center">
                    <span className="absolute inset-0 rounded-full blur-md" style={{ background: "radial-gradient(circle, rgba(255,226,150,0.55), transparent 70%)" }} />
                    <Sparkles className="relative w-8 h-8 text-[#f6dd8f]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[1.9rem] leading-tight text-[#f4ede0]" style={nameFont}>{data.starName}</p>
                      <span className="rounded-full border border-[#e3c372]/50 px-2.5 py-0.5 text-[10px] text-[#f0d79a]">{T.yourStar}</span>
                    </div>
                    {conName && <p className="text-sm text-white/55 mt-1">{T.inCon} : <span className="text-[#f0d79a]">{conName}</span></p>}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 divide-x divide-[#e3c372]/10 rtl:divide-x-reverse border-y border-[#e3c372]/10 py-4 text-center">
                  <div className="px-1"><Star className="w-4 h-4 mx-auto text-[#e3c372]/60 mb-1" /><p className="text-[10px] uppercase tracking-wider text-white/45">{T.mag}</p><p className="mt-1 font-mono text-[#f4ede0]">{s.mag.toFixed(2)}</p></div>
                  <div className="px-1"><Crosshair className="w-4 h-4 mx-auto text-[#e3c372]/60 mb-1" /><p className="text-[10px] uppercase tracking-wider text-white/45">{T.dist}</p><p className="mt-1 text-[#f4ede0] text-sm leading-tight">{lyTxt ? <>{lyTxt}<br /><span className="text-[10px] text-white/45">{T.ly}</span></> : "—"}</p></div>
                  <div className="px-1"><Atom className="w-4 h-4 mx-auto text-[#e3c372]/60 mb-1" /><p className="text-[10px] uppercase tracking-wider text-white/45">{T.spect}</p><p className="mt-1 font-mono text-[#f4ede0] text-sm break-all">{s.spect || "—"}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-3 py-4 border-b border-[#e3c372]/10">
                  <div><div className="flex items-center gap-1.5"><Compass className="w-3.5 h-3.5 text-[#e3c372]/50" /><p className="text-[10px] uppercase tracking-wider text-white/45">{T.ra}</p></div><p className="mt-1 font-mono text-sm text-[#f4ede0]" dir="ltr">{fmtRA(s.ra)}</p></div>
                  <div><div className="flex items-center gap-1.5"><Crosshair className="w-3.5 h-3.5 text-[#e3c372]/50" /><p className="text-[10px] uppercase tracking-wider text-white/45">{T.dec}</p></div><p className="mt-1 font-mono text-sm text-[#f4ede0]" dir="ltr">{fmtDec(s.dec)}</p></div>
                </div>
                {s.hipId && <p className="pt-3 text-[11px] text-white/40">{T.catalog} Hipparcos · <span className="font-mono">HIP {s.hipId}</span></p>}
                {data.secondStar && data.secondStarName && (
                  <p className="pt-2 text-[11px] text-white/55">✦ {data.secondStarName} · <span className="font-mono" dir="ltr">{fmtRA(data.secondStar.ra)} · {fmtDec(data.secondStar.dec)}</span></p>
                )}
                <div className="mt-5 pt-4 border-t border-[#e3c372]/10">
                  <button type="button" onClick={() => go("histoire")} className="flex items-center gap-2 text-sm text-[#f0d79a]">
                    <BookOpen className="w-4 h-4" /> {T.storyTitle}
                  </button>
                  <p className="mt-2 text-[13px] text-white/65 leading-relaxed italic" style={isAr ? undefined : { fontFamily: '"Cormorant Garamond", Georgia, serif' }}>{T.storyPreview}</p>
                  <Heart className="w-4 h-4 mt-2 text-[#e3c372]/50" />
                </div>
              </motion.div>
            </div>
          </section>

          {/* ═══ JOURNEY ═══ */}
          <section className={`${panel} mt-14 p-6 sm:p-8`}>
            <h2 className={`text-2xl text-[#f4ede0] flex items-center gap-2 ${serif}`} style={display}><Sparkles className="w-5 h-5 text-[#e3c372]" /> {T.journey}</h2>
            <ol className="mt-7 relative grid grid-cols-4 gap-2">
              <div className="absolute top-[9px] inset-x-8 h-px" style={{ background: "linear-gradient(90deg, rgba(227,195,114,0.15), rgba(227,195,114,0.6) 30%, rgba(227,195,114,0.6) 70%, rgba(227,195,114,0.15))" }} />
              {[
                { t: T.jCreation, d: T.jCreationD },
                { t: T.jPosition, d: "" },
                { t: T.jCert, d: "" },
                { t: T.jForever, d: "" },
              ].map((st, i) => (
                <li key={i} className="relative flex flex-col items-center text-center gap-2">
                  <span className="relative z-10 w-[18px] h-[18px] shrink-0 rounded-full border border-[#e3c372] bg-[#0b0a16] grid place-items-center">
                    <span className={`rounded-full bg-[#f6dd8f] ${i === 0 ? "w-2.5 h-2.5 shadow-[0_0_14px_rgba(246,221,143,1)]" : "w-2 h-2 shadow-[0_0_10px_rgba(246,221,143,0.9)]"}`} />
                  </span>
                  <div>
                    <p className="text-sm text-[#f0d79a] font-medium">{st.t}</p>
                    {st.d && <p className="text-[11px] text-white/45 mt-0.5">{st.d}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* ═══ STORY ═══ */}
          <section id="obs-histoire" className="scroll-mt-28 mt-14">
            <h2 className={`text-3xl sm:text-4xl text-[#f4ede0] text-center ${serif}`} style={display}>{T.storyTitle}</h2>
            <div className="mt-8 grid md:grid-cols-2 gap-6">
              <div className={`${panel} p-6 sm:p-7`}>
                <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#9fc3ff]"><Telescope className="w-4 h-4" /> {T.science}</p>
                <ul className="mt-5 space-y-3.5">
                  {facts.map((f) => (
                    <li key={f} className="flex gap-3 text-sm text-white/80 leading-relaxed"><span className="mt-2 w-1.5 h-1.5 shrink-0 rounded-full bg-[#9fc3ff]" />{f}</li>
                  ))}
                </ul>
              </div>
              <div className={`${panel} relative overflow-hidden p-6 sm:p-7`}>
                <Image src="/media/observatory/dreamer.webp" alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover opacity-[0.16]" />
                <div className="relative">
                  <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#e3c372]"><Heart className="w-4 h-4" /> {T.meaning}</p>
                  {data.dedicatedTo && <p className={`mt-5 text-2xl text-[#f6dd8f] ${serif}`} style={display}>{T.meaningFor(data.dedicatedTo)}</p>}
                  <p className={`mt-3 text-white/80 leading-relaxed ${isAr ? "" : "italic"}`} style={isAr ? undefined : { fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: "1.15rem" }}>
                    {T.meaningTxt(data.starName).replace("{con}", conName || "le ciel")}
                  </p>
                  {data.personalMessage && (
                    <blockquote className="mt-5 border-s-2 border-[#e3c372]/60 ps-4">
                      <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">{T.message}</p>
                      <p className="mt-1.5 text-[#f4ede0]/90" dir="auto" style={{ fontFamily: hasArabic(data.personalMessage) ? "var(--font-arabic)" : '"Great Vibes", cursive', fontSize: hasArabic(data.personalMessage) ? "1.1rem" : "1.55rem", lineHeight: 1.35 }}>« {data.personalMessage} »</p>
                    </blockquote>
                  )}
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-[11px] text-white/35 max-w-3xl mx-auto">{T.disclaimer(data.starName)}</p>
          </section>

          {/* ═══ GALLERY ═══ */}
          <section id="obs-galerie" className="scroll-mt-28 mt-16">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {([
                { img: "chart", t: T.gTravel, d: T.gTravelD, cta: T.seeMap, icon: MapIcon, act: () => go("carte") },
                { img: "ribbon", t: T.gCert, d: T.gCertD, cta: demo ? T.demoCta : T.download, icon: Download, act: demo ? "/order?package=constellation" : () => download("certificate"), busy: dl.busy === "certificate" },
                { img: "galaxy", t: T.gUniverse, d: T.gUniverseD, cta: T.explore, icon: Telescope, act: skyHref },
                { img: "arc", t: T.gShare, d: T.gShareD, cta: T.nav.share, icon: Share2, act: () => go("partager") },
              ] as { img: string; t: string; d: string; cta: string; icon: typeof Star; act: string | (() => void); busy?: boolean }[]).map((c) => {
                const inner = (
                  <>
                    <div className="relative h-36 overflow-hidden">
                      <Image src={`/media/observatory/${c.img}.webp`} alt="" fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.06]" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0a16] via-[#0b0a16]/30 to-transparent" />
                    </div>
                    <div className="p-4 pt-1 text-center">
                      <p className={`text-base text-[#f4ede0] leading-tight ${serif}`} style={display}>{c.t}</p>
                      <p className="text-[11px] text-white/50 mt-0.5 line-clamp-2">{c.d}</p>
                      <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e3c372]/45 px-4 py-1.5 text-xs text-[#f0d79a] group-hover:bg-[#e3c372]/10 transition">
                        {c.busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <c.icon className="w-3.5 h-3.5" />} {c.busy ? T.preparing : c.cta}
                      </span>
                    </div>
                  </>
                );
                const cls = `group block overflow-hidden text-start ${panel}`;
                return typeof c.act === "string"
                  ? <Link key={c.t} href={c.act} className={cls}>{inner}</Link>
                  : <button key={c.t} type="button" onClick={c.act} className={cls}>{inner}</button>;
              })}
            </div>
          </section>

          {/* ═══ CERTIFICATE ═══ */}
          <section id="obs-certificat" className="scroll-mt-28 mt-16">
            <div className="text-center">
              <h2 className={`text-3xl sm:text-4xl text-[#f4ede0] ${serif}`} style={display}>{T.certTitle}</h2>
              <p className="mt-2 text-sm text-white/50">{T.certSub}</p>
            </div>
            <div className="mt-8 grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-center">
              {demo ? (
                <div className={`${panel} p-3 sm:p-5`}>
                  <ExampleFrames caption={T.examples} enlarge={T.enlarge} close={T.close} />
                </div>
              ) : (
              <LazyMount className={`${panel} p-3 sm:p-5 [&_.absolute.top-3.left-3]:hidden`} minH={420}>
                <div className="mx-auto max-w-[430px]">
                  <CertificatePreview
                    design={(data.certificateDesign || "classic") as CertProps["design"]}
                    frame={(data.certificateFrame || "none") as CertProps["frame"]}
                    certBg={(data.certificateBg || "default") as CertProps["certBg"]}
                    orientation={(data.certificateOrientation || "portrait") as CertProps["orientation"]}
                    starName={data.starName}
                    secondStarName={data.secondStarName ?? undefined}
                    dedicatedTo={data.dedicatedTo ?? undefined}
                    occasion={data.occasion}
                    dedicationDate={dateIso}
                    personalMessage={data.personalMessage ?? undefined}
                    star={s}
                    secondStar={data.secondStar ?? null}
                    registrationCode={data.registrationCode}
                    packageType={data.packageType}
                    isPaid
                  />
                </div>
              </LazyMount>
              )}
              <div className={`${panel} p-6`}>
                <FileBadge className="w-7 h-7 text-[#e3c372]" />
                <p className="mt-3 text-white/75 text-sm">{T.certD}</p>
                <p className="mt-1 font-mono text-xs text-white/45" dir="ltr">{data.registrationCode}</p>
                <div className="mt-5 space-y-2.5">
                  {demo ? (
                    <>
                      <p className="text-xs text-[#f0d79a]/80">{T.demoDocs}</p>
                      <Link href="/order?package=constellation" className="flex items-center justify-center gap-2 rounded-full min-h-[46px] font-semibold text-[#0b0812]" style={{ background: gold }}>
                        {T.demoCta} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      </Link>
                    </>
                  ) : (
                    ([["certificate", T.dlCert], ["starmap", T.dlMap], ["keepsakecard", T.dlCard]] as const).map(([type, label], i) => (
                      <button key={type} type="button" disabled={!!dl.busy} onClick={() => download(type)}
                        className={`w-full flex items-center justify-center gap-2 rounded-full min-h-[46px] text-sm transition disabled:opacity-60 ${i === 0 ? "font-semibold text-[#0b0812]" : "border border-[#e3c372]/40 text-[#f0d79a] hover:bg-[#e3c372]/10"}`}
                        style={i === 0 ? { background: gold } : undefined}>
                        {dl.busy === type ? <><Loader2 className="w-4 h-4 animate-spin" /> {T.preparing}</> : <><Download className="w-4 h-4" /> {label}</>}
                      </button>
                    ))
                  )}
                  {dl.err && <p className="text-xs text-red-300" role="alert">{T.dlError}</p>}
                </div>
              </div>
            </div>
          </section>

          {/* ═══ SHARE ═══ */}
          <section id="obs-partager" className={`scroll-mt-28 mt-16 ${panel} p-6 sm:p-8`}>
            <div className="grid md:grid-cols-[1fr_auto] gap-8 items-center">
              <div>
                <h2 className={`text-3xl text-[#f4ede0] ${serif}`} style={display}>{T.shareTitle}</h2>
                <p className="mt-2 text-sm text-white/55">{T.shareSub}</p>
                <div className="mt-5 flex items-center gap-2 rounded-xl border border-[#e3c372]/25 bg-black/30 px-3 py-2.5">
                  <span className="flex-1 truncate font-mono text-xs text-white/70" dir="ltr">{shareUrl}</span>
                  <button type="button" onClick={copyLink} className="inline-flex items-center gap-1.5 text-xs text-[#f0d79a] hover:text-white">
                    {copied ? <><Check className="w-3.5 h-3.5 text-emerald-400" /> {T.copied}</> : <><Copy className="w-3.5 h-3.5" /> {T.copy}</>}
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2.5 max-w-md">
                  <a href={`https://wa.me/?text=${encodeURIComponent(shareMsg)}`} target="_blank" rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1 rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 py-3 text-[11px] font-semibold text-[#25D366] hover:bg-[#25D366]/20 transition">
                    <MessageCircle className="w-5 h-5" /> WhatsApp
                  </a>
                  <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1 rounded-xl border border-[#1877F2]/30 bg-[#1877F2]/10 py-3 text-[11px] font-semibold text-[#5b9bff] hover:bg-[#1877F2]/20 transition">
                    <Share2 className="w-5 h-5" /> Facebook
                  </a>
                  <button type="button" onClick={nativeShare}
                    className="flex flex-col items-center gap-1 rounded-xl border border-[#e3c372]/30 bg-[#e3c372]/10 py-3 text-[11px] font-semibold text-[#f0d79a] hover:bg-[#e3c372]/20 transition">
                    <Share2 className="w-5 h-5" /> {T.more}
                  </button>
                </div>
              </div>
              <div className="mx-auto text-center">
                <QR text={shareUrl} />
                <p className="mt-2 text-[11px] text-white/45">{T.scan}</p>
              </div>
            </div>
          </section>

          <div className="mt-14 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8">
            <p className="text-[#e3c372]/85 text-xl sm:text-2xl" style={{ fontFamily: isAr ? "var(--font-arabic)" : '"Great Vibes", cursive' }}>
              {T.thanks} <Heart className="inline w-4 h-4 -mt-0.5" />
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

/** Mounts heavy canvases only when they come near the viewport. */
function LazyMount({ children, className, minH }: { children: React.ReactNode; className?: string; minH: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "500px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={className} style={on ? undefined : { minHeight: minH }}>{on ? children : null}</div>;
}

function QR({ text }: { text: string }) {
  const q = useMemo(() => qrMatrix(text), [text]);
  const cells: string[] = [];
  for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark(x, y)) cells.push(`M${x} ${y}h1v1h-1z`);
  return (
    <div className="rounded-2xl p-3 bg-[#f4ede0] shadow-[0_0_40px_-10px_rgba(227,195,114,0.6)] inline-block">
      <svg viewBox={`-1 -1 ${q.size + 2} ${q.size + 2}`} className="w-36 h-36" shapeRendering="crispEdges" role="img" aria-label="QR">
        <path d={cells.join("")} fill="#0b0812" />
      </svg>
    </div>
  );
}
