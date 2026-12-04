import React, { createContext, useContext, useState, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type Lang = "fr" | "en" | "ar";

const LANG_KEY = "starnomina_lang";

// ═══════════════════════════════════════════════════════════════
//  TRANSLATIONS
// ═══════════════════════════════════════════════════════════════
const translations: Record<Lang, Record<string, string>> = {
  fr: {
    // ── App general ──
    "app.brand": "Star4you",
    "app.copyright": "© 2026 Star4you · Registre International d'Étoiles",
    "app.site": "starnomina.com",
    "app.loading": "Chargement…",
    "app.retry": "Réessayer",
    "app.back": "Retour",
    "app.error": "Erreur",
    "app.ok": "OK",

    // ── Tabs ──
    "tab.home": "Accueil",
    "tab.lookup": "Recherche",
    "tab.sky": "Ciel",
    "tab.stars": "Mes Étoiles",
    "tab.about": "À propos",

    // ── About menu ──
    "about.facts": "Faits & Guide Étoiles",
    "about.lang": "Changer la Langue",
    "about.contact": "Nous Contacter",
    "about.terms": "Conditions d'utilisation",
    "about.privacy": "Politique de confidentialité",
    "about.universe": "L'univers en chiffres",
    "about.stars": "Étoiles estimées",
    "about.constellations": "Constellations",
    "about.starFacts": "Faits étoiles",
    "about.gift": "Offrir une Étoile",
    "about.giftDesc": "Visitez starnomina.com pour offrir une étoile unique",
    "about.madeIn": "Fait avec ❤️ en Tunisie",
    "about.registry": "Registre International d'Étoiles",
    "about.currentLang": "Français",

    // ── Home ──
    "home.welcome": "Découvrez votre étoile dans le cosmos ✦",
    "home.searchPlaceholder": "Entrez votre code d'étoile…",
    "home.dailyFact": "✨ Le saviez-vous ?",
    "home.quickActions": "Actions rapides",
    "home.constellations": "Constellations",
    "home.seeAll": "Voir tout",

    // ── Sky ──
    "sky.searchPlaceholder": "Rechercher une étoile…",
    "sky.mapTitle": "🌌 Carte du Ciel Interactive",
    "sky.mapDesc": "Touchez et faites glisser pour explorer. Pincez pour zoomer.",
    "sky.findStar": "Trouver Mon Étoile",
    "sky.openMap": "Ouvrir la Carte du Ciel",
    "nav.home": "Accueil",
    "nav.sky": "Ciel",
    "nav.downloads": "Télécharger",
    "nav.menu": "Menu",

    // ── Stars ──
    "stars.title": "Mes Étoiles",
    "stars.empty": "Aucune étoile sauvegardée",
    "stars.emptyDesc": "Recherchez votre étoile pour la retrouver ici",
    "stars.findStar": "Trouver Mon Étoile",

    // ── Downloads ──
    "dl.subtitle": "Téléchargez vos documents officiels pour {name}",
    "dl.pdfSection": "Documents PDF",
    "dl.failed": "Téléchargement échoué",

    // ── Splash ──
    "splash.caption1": "Chaque étoile a une histoire…",
    "splash.caption2": "La vôtre vous attend dans le ciel.",
    "splash.caption3": "Un cadeau qui brille pour toujours.",
    "splash.button": "Explorer les Étoiles",

    // ── FindStar ──
    "find.title": "Trouvez Votre Étoile",
    "find.subtitle": "Entrez votre code d'enregistrement pour découvrir votre étoile dans le cosmos",
    "find.inputLabel": "CODE D'ENREGISTREMENT",
    "find.placeholder": "Ex: SR-2026-ABCDEF",
    "find.button": "Trouver Mon Étoile",
    "find.scanTitle": "Scanner le QR Code",
    "find.scanDesc": "Scannez le code QR de votre certificat",
    "find.exploreTitle": "Explorer les Étoiles",
    "find.exploreDesc": "Découvrir les étoiles célèbres de l'univers",
    "find.hintTitle": "Où trouver mon code ?",
    "find.hintText": "Votre code d'enregistrement se trouve sur votre certificat ou dans l'email de confirmation.",
    "find.errorEmpty": "Veuillez entrer votre code d'enregistrement.",
    "find.errorNotFound": "Étoile non trouvée. Vérifiez votre code.",
    "find.errorConnection": "Impossible de se connecter. Vérifiez votre internet.",
    "find.footer": "Pas encore d'étoile ?",
    "find.footerLink": "Offrez-en une sur starnomina.com",

    // ── Dashboard ──
    "dash.loading": "Localisation de votre étoile dans le cosmos…",
    "dash.notFound": "Données de l'étoile introuvables",
    "dash.dedicatedTo": "Dédiée à {name}",
    "dash.coordinates": "⊕ Coordonnées",
    "dash.coordHint": "Touchez une coordonnée pour en savoir plus",
    "dash.ra": "ASCENSION DROITE",
    "dash.dec": "DÉCLINAISON",
    "dash.alt": "ALTITUDE",
    "dash.az": "AZIMUT",
    "dash.livePos": "Position en direct depuis votre emplacement",
    "dash.aboveHorizon": "Au-dessus de l'horizon",
    "dash.belowHorizon": "Sous l'horizon",
    "dash.registration": "📜 Enregistrement",
    "dash.regDate": "Date d'enregistrement",
    "dash.occasion": "Occasion",
    "dash.package": "Forfait",
    "dash.constellation": "Constellation",
    "dash.type": "Type",
    "dash.binaryStar": "Étoile Binaire ✨",
    "dash.singleStar": "Étoile Simple",
    "dash.magnitude": "Magnitude",
    "dash.spectralType": "Type Spectral",
    "dash.distance": "Distance",
    "dash.lightYears": "{n} années-lumière",
    "dash.yourLocation": "📍 Votre Position",
    "dash.latitude": "Latitude",
    "dash.longitude": "Longitude",
    "dash.gettingLocation": "Localisation en cours…",
    "dash.visibility": "Visibilité ce soir",
    "dash.visibleNow": "✨ VISIBLE MAINTENANT",
    "dash.notVisible": "Non visible en ce moment",
    "dash.currentAlt": "Altitude actuelle :",
    "dash.direction": "Direction :",
    "dash.lookTowards": "💡 Regardez vers {dir}, à environ {alt}° au-dessus de l'horizon.",
    "dash.nextRise": "🌅 Prochaine levée :",
    "dash.setsAt": "🌇 Se couche à :",
    "dash.notifications": "🔔 Notifications",
    "dash.notifyDesc": "{name} recevra des messages de motivation, support, infos sur son étoile et plus.",
    "dash.notifyDesc2": "Recevez des messages inspirants chaque matin et soir — motivation, infos sur votre étoile, sagesse et plus.",
    "dash.notifyEnabled": "🔔 Notifications activées !",
    "dash.notifyEnabledMsg": "Vous recevrez {count} messages personnalisés sur les 14 prochains jours.\n\n☀️ Matin · 🌙 Soir · 💪 Motivation · 🌟 Info étoile · 💭 Sagesse",
    "dash.notifyDisabled": "Notifications désactivées",
    "dash.notifyDisabledMsg": "Vous ne recevrez plus de messages. Vous pouvez les réactiver à tout moment.",
    "dash.notifyPermission": "Activez les notifications dans les paramètres de votre téléphone.",
    "dash.notifyStats": "{n} messages uniques · matin & soir · 14 jours",
    "dash.tagMorning": "Matin",
    "dash.tagEvening": "Soir",
    "dash.tagMotivation": "Motivation",
    "dash.tagStar": "Étoile",
    "dash.tagWisdom": "Sagesse",
    "dash.certificate": "📜 CERTIFICAT",
    "dash.certSaved": "✓ ENREGISTRÉ",
    "dash.certStarName": "Nom de l'étoile",
    "dash.certCode": "Code",
    "dash.certCoords": "Coordonnées",
    "dash.certDate": "Enregistré le",
    "dash.certFooter": "REGISTRE INTERNATIONAL D'ÉTOILES · STARNOMINA.COM",
    "dash.skyView": "Trouver dans le Ciel",
    "dash.skyViewDesc": "Pointez votre téléphone et suivez le guide",
    "dash.star3d": "Vue 3D de l'Étoile",
    "dash.star3dDesc": "Voir votre étoile en 3D",
    "dash.arCamera": "Mode Caméra AR",
    "dash.arCameraDesc": "Utilisez la caméra pour localiser votre étoile",
    "dash.downloads": "Téléchargements",
    "dash.downloadsDesc": "Certificat, Carte du Ciel & Carte Étoile",
    "dash.starFacts": "Faits & Guide Étoile",
    "dash.starFactsDesc": "Faits quotidiens & guide des constellations",
    "dash.starStory": "💫 L'Histoire de Votre Étoile",
    "dash.starStoryDesc": "Une histoire romantique et unique",

    // ── Star Story ──
    "story.title": "L'Histoire de {star}",
    "story.p1": "Il y a {distance} années-lumière, dans la constellation de {constellation}, une étoile est née du cœur d'un nuage de gaz cosmique. Pendant des millions d'années, elle a brillé en silence, attendant qu'un jour, quelqu'un lui donne un nom.",
    "story.p2": "Le {date}, cette attente a pris fin. {star} a été baptisée — un nom choisi avec amour, gravé pour toujours dans le registre international des étoiles.",
    "story.p3": "Chaque nuit, quand le ciel s'assombrit et que le monde s'endort, {star} continue de briller. Sa lumière voyage à travers l'espace, traversant le vide cosmique, pour arriver jusqu'à vos yeux — un rayon de lumière parti il y a {distance} ans.",
    "story.p4": "Si vous levez les yeux vers la constellation de {constellation}, vous verrez cette étoile — votre étoile — qui brille comme un phare dans l'immensité de l'univers. Elle ne s'éteindra pas, elle ne disparaîtra pas. Elle sera là, nuit après nuit, année après année.",
    "story.p5": "Car certaines choses sont éternelles. Et {star} en fait partie. ✦",

    // ── Sky View ──
    "sky.loading": "Chargement du ciel…",
    "sky.engine": "Moteur WebGL Three.js",
    "sky.error": "Impossible de charger le ciel",
    "sky.errorSub": "Vérifiez votre connexion internet",

    // ── Star 3D (now image-based) ──
    "star3d.title": "Votre Étoile",
    "star3d.registered": "Enregistrée le {date}",
    "star3d.message": "Cette étoile brille pour vous, pour toujours. ✦",

    // ── Downloads ──
    "dl.title": "Vos Documents",
    "dl.certificate": "Certificat d'Étoile",
    "dl.starMap": "Carte du Ciel",
    "dl.starCard": "Carte Étoile",
    "dl.save": "Sauvegarder",
    "dl.share": "Partager",
    "dl.downloading": "Téléchargement en cours…",
    "dl.saved": "Sauvegardé dans la galerie !",
    "dl.realCert": "📄 Certificat Officiel (PDF)",
    "dl.realMap": "🗺️ Carte du Ciel (PDF)",
    "dl.keepsakeCard": "💳 Carte Souvenir (PDF)",
    "dl.downloadPdf": "Télécharger le PDF",

    // ── Star Facts ──
    "facts.title": "💡 Saviez-vous ?",
    "facts.constellations": "Guide des Constellations",

    // ── AR ──
    "ar.title": "Chercheur d'Étoile AR",
    "ar.locked": "ÉTOILE VERROUILLÉE !",
    "ar.searching": "Recherche de {star}…",

    // ── Explore ──
    "explore.title": "✨ Explorer les Étoiles",
    "explore.cta": "Offrez une étoile sur starnomina.com",

    // ── Language ──
    "lang.switch": "العربية",
  },

  en: {
    "app.brand": "Star4you",
    "app.copyright": "© 2026 Star4you · International Star Registry",
    "app.site": "starnomina.com",
    "app.loading": "Loading…",
    "app.retry": "Retry",
    "app.back": "Back",
    "app.error": "Error",
    "app.ok": "OK",

    // ── Tabs ──
    "tab.home": "Home",
    "tab.lookup": "Search",
    "tab.sky": "Sky",
    "tab.stars": "My Stars",
    "tab.about": "About",

    // ── About menu ──
    "about.facts": "Star Facts & Guide",
    "about.lang": "Change Language",
    "about.contact": "Contact Us",
    "about.terms": "Terms of Service",
    "about.privacy": "Privacy Policy",
    "about.universe": "The Universe in Numbers",
    "about.stars": "Estimated Stars",
    "about.constellations": "Constellations",
    "about.starFacts": "Star Facts",
    "about.gift": "Gift a Star",
    "about.giftDesc": "Visit starnomina.com to gift a unique star",
    "about.madeIn": "Made with ❤️ in Tunisia",
    "about.registry": "International Star Registry",
    "about.currentLang": "English",

    // ── Home ──
    "home.welcome": "Discover your star in the cosmos ✦",
    "home.searchPlaceholder": "Enter your star code…",
    "home.dailyFact": "✨ Did you know?",
    "home.quickActions": "Quick Actions",
    "home.constellations": "Constellations",
    "home.seeAll": "See All",

    // ── Sky ──
    "sky.searchPlaceholder": "Search for a star…",
    "sky.mapTitle": "🌌 Interactive Sky Map",
    "sky.mapDesc": "Touch and drag to explore. Pinch to zoom.",
    "sky.findStar": "Find My Star",
    "sky.openMap": "Open Sky Map",
    "nav.home": "Home",
    "nav.sky": "Sky",
    "nav.downloads": "Download",
    "nav.menu": "Menu",

    // ── Stars ──
    "stars.title": "My Stars",
    "stars.empty": "No saved stars",
    "stars.emptyDesc": "Search for your star to find it here",
    "stars.findStar": "Find My Star",

    // ── Downloads ──
    "dl.subtitle": "Download your official documents for {name}",
    "dl.pdfSection": "PDF Documents",
    "dl.failed": "Download failed",

    "splash.caption1": "Every star has a story…",
    "splash.caption2": "Yours is waiting in the sky.",
    "splash.caption3": "A gift that shines forever.",
    "splash.button": "Explore the Stars",

    "find.title": "Find Your Star",
    "find.subtitle": "Enter your registration code to discover your star in the cosmos",
    "find.inputLabel": "REGISTRATION CODE",
    "find.placeholder": "E.g. SR-2026-ABCDEF",
    "find.button": "Find My Star",
    "find.scanTitle": "Scan QR Code",
    "find.scanDesc": "Scan the QR code on your certificate",
    "find.exploreTitle": "Explore Stars",
    "find.exploreDesc": "Discover famous stars of the universe",
    "find.hintTitle": "Where is my code?",
    "find.hintText": "Your registration code is on your certificate or in the confirmation email.",
    "find.errorEmpty": "Please enter your registration code.",
    "find.errorNotFound": "Star not found. Check your code.",
    "find.errorConnection": "Could not connect. Check your internet.",
    "find.footer": "Don't have a star yet?",
    "find.footerLink": "Gift one at starnomina.com",

    "dash.loading": "Locating your star in the cosmos…",
    "dash.notFound": "Could not load star data",
    "dash.dedicatedTo": "Dedicated to {name}",
    "dash.coordinates": "⊕ Star Coordinates",
    "dash.coordHint": "Tap any coordinate to learn what it means",
    "dash.ra": "RIGHT ASCENSION",
    "dash.dec": "DECLINATION",
    "dash.alt": "ALTITUDE",
    "dash.az": "AZIMUTH",
    "dash.livePos": "Live position from your location",
    "dash.aboveHorizon": "Above horizon",
    "dash.belowHorizon": "Below horizon",
    "dash.registration": "📜 Registration",
    "dash.regDate": "Registration Date",
    "dash.occasion": "Occasion",
    "dash.package": "Package",
    "dash.constellation": "Constellation",
    "dash.type": "Type",
    "dash.binaryStar": "Binary Star ✨",
    "dash.singleStar": "Single Star",
    "dash.magnitude": "Magnitude",
    "dash.spectralType": "Spectral Type",
    "dash.distance": "Distance",
    "dash.lightYears": "{n} light-years",
    "dash.yourLocation": "📍 Your Location",
    "dash.latitude": "Latitude",
    "dash.longitude": "Longitude",
    "dash.gettingLocation": "Getting location…",
    "dash.visibility": "Tonight Visibility",
    "dash.visibleNow": "✨ VISIBLE NOW",
    "dash.notVisible": "Not visible right now",
    "dash.currentAlt": "Current altitude:",
    "dash.direction": "Direction:",
    "dash.lookTowards": "💡 Look towards {dir}, about {alt}° above the horizon.",
    "dash.nextRise": "🌅 Next rise:",
    "dash.setsAt": "🌇 Sets at:",
    "dash.notifications": "🔔 Notifications",
    "dash.notifyDesc": "{name} will receive motivation, support, star info messages and more.",
    "dash.notifyDesc2": "Receive inspiring messages every morning and evening — motivation, star info, wisdom and more.",
    "dash.notifyEnabled": "🔔 Notifications enabled!",
    "dash.notifyEnabledMsg": "You'll receive {count} personalized messages over the next 14 days.\n\n☀️ Morning · 🌙 Evening · 💪 Motivation · 🌟 Star Info · 💭 Wisdom",
    "dash.notifyDisabled": "Notifications disabled",
    "dash.notifyDisabledMsg": "You won't receive any more messages. You can re-enable them anytime.",
    "dash.notifyPermission": "Enable notifications in your phone settings.",
    "dash.notifyStats": "{n} unique messages · morning & evening · 14 days",
    "dash.tagMorning": "Morning",
    "dash.tagEvening": "Evening",
    "dash.tagMotivation": "Motivation",
    "dash.tagStar": "Star",
    "dash.tagWisdom": "Wisdom",
    "dash.certificate": "📜 CERTIFICATE",
    "dash.certSaved": "✓ SAVED",
    "dash.certStarName": "Star Name",
    "dash.certCode": "Code",
    "dash.certCoords": "Coordinates",
    "dash.certDate": "Registered",
    "dash.certFooter": "INTERNATIONAL STAR REGISTRY · STARNOMINA.COM",
    "dash.skyView": "Find in Sky",
    "dash.skyViewDesc": "Point your phone and follow the guide",
    "dash.star3d": "3D Star View",
    "dash.star3dDesc": "See your star in 3D space",
    "dash.arCamera": "AR Camera Mode",
    "dash.arCameraDesc": "Use camera to locate your star",
    "dash.downloads": "Downloads",
    "dash.downloadsDesc": "Certificate, Star Map & Star Card",
    "dash.starFacts": "Star Facts & Guide",
    "dash.starFactsDesc": "Daily facts & constellation guide",
    "dash.starStory": "💫 Your Star's Story",
    "dash.starStoryDesc": "A unique and romantic story",

    "story.title": "The Story of {star}",
    "story.p1": "{distance} light-years away, in the constellation of {constellation}, a star was born from the heart of a cosmic gas cloud. For millions of years, it shone in silence, waiting for the day someone would give it a name.",
    "story.p2": "On {date}, that wait came to an end. {star} was christened — a name chosen with love, forever inscribed in the international star registry.",
    "story.p3": "Every night, when the sky darkens and the world falls asleep, {star} keeps shining. Its light travels through space, crossing the cosmic void, to reach your eyes — a beam of light that left {distance} years ago.",
    "story.p4": "If you look up towards the constellation of {constellation}, you'll see this star — your star — shining like a beacon in the vastness of the universe. It won't go out, it won't disappear. It will be there, night after night, year after year.",
    "story.p5": "Because some things are eternal. And {star} is one of them. ✦",

    "sky.loading": "Loading the sky…",
    "sky.engine": "WebGL Three.js Engine",
    "sky.error": "Could not load the sky",
    "sky.errorSub": "Check your internet connection",

    "star3d.title": "Your Star",
    "star3d.registered": "Registered on {date}",
    "star3d.message": "This star shines for you, forever. ✦",

    "dl.title": "Your Documents",
    "dl.certificate": "Star Certificate",
    "dl.starMap": "Star Map",
    "dl.starCard": "Star Card",
    "dl.save": "Save",
    "dl.share": "Share",
    "dl.downloading": "Downloading…",
    "dl.saved": "Saved to gallery!",
    "dl.realCert": "📄 Official Certificate (PDF)",
    "dl.realMap": "🗺️ Star Map (PDF)",
    "dl.keepsakeCard": "💳 Keepsake Card (PDF)",
    "dl.downloadPdf": "Download PDF",

    "facts.title": "💡 Did You Know?",
    "facts.constellations": "Constellation Guide",

    "ar.title": "AR Star Finder",
    "ar.locked": "STAR LOCKED!",
    "ar.searching": "Searching for {star}…",

    "explore.title": "✨ Explore Stars",
    "explore.cta": "Gift a star at starnomina.com",

    "lang.switch": "العربية",
  },

  ar: {
    "app.brand": "Star4you",
    "app.copyright": "© 2026 Star4you · السجل الدولي للنجوم",
    "app.site": "starnomina.com",
    "app.loading": "جاري التحميل…",
    "app.retry": "إعادة المحاولة",
    "app.back": "رجوع",
    "app.error": "خطأ",
    "app.ok": "حسناً",

    // ── Tabs ──
    "tab.home": "الرئيسية",
    "tab.lookup": "بحث",
    "tab.sky": "السماء",
    "tab.stars": "نجومي",
    "tab.about": "حول",

    // ── About menu ──
    "about.facts": "حقائق و دليل النجوم",
    "about.lang": "تغيير اللغة",
    "about.contact": "اتصل بنا",
    "about.terms": "شروط الاستخدام",
    "about.privacy": "سياسة الخصوصية",
    "about.universe": "الكون بالأرقام",
    "about.stars": "نجوم تقديرية",
    "about.constellations": "أبراج",
    "about.starFacts": "حقائق النجوم",
    "about.gift": "أهدِ نجمة",
    "about.giftDesc": "زُر starnomina.com لإهداء نجمة فريدة",
    "about.madeIn": "صُنع بـ ❤️ في تونس",
    "about.registry": "السجل الدولي للنجوم",
    "about.currentLang": "العربية",

    // ── Home ──
    "home.welcome": "اكتشف نجمتك في الكون ✦",
    "home.searchPlaceholder": "أدخل رمز نجمتك…",
    "home.dailyFact": "✨ هل تعلم؟",
    "home.quickActions": "إجراءات سريعة",
    "home.constellations": "الأبراج",
    "home.seeAll": "عرض الكل",

    // ── Sky ──
    "sky.searchPlaceholder": "ابحث عن نجمة…",
    "sky.mapTitle": "🌌 خريطة السماء التفاعلية",
    "sky.mapDesc": "المس واسحب للاستكشاف. اقرص للتكبير.",
    "sky.findStar": "ابحث عن نجمتي",
    "sky.openMap": "فتح خريطة السماء",
    "nav.home": "الرئيسية",
    "nav.sky": "السماء",
    "nav.downloads": "تحميل",
    "nav.menu": "القائمة",

    // ── Stars ──
    "stars.title": "نجومي",
    "stars.empty": "لا توجد نجوم محفوظة",
    "stars.emptyDesc": "ابحث عن نجمتك للعثور عليها هنا",
    "stars.findStar": "ابحث عن نجمتي",

    // ── Downloads ──
    "dl.subtitle": "حمّل مستنداتك الرسمية لـ {name}",
    "dl.pdfSection": "مستندات PDF",
    "dl.failed": "فشل التحميل",

    "splash.caption1": "كل نجمة تحمل سرًّا… وسرُّك ينتظرك",
    "splash.caption2": "في السماء، اسمك محفور بين النجوم",
    "splash.caption3": "هدية من نور لا ينطفئ أبدًا",
    "splash.button": "✦  استكشف النجوم",

    "find.title": "ابحث عن نجمتك",
    "find.subtitle": "أدخل رمز التسجيل لاكتشاف نجمتك في الكون",
    "find.inputLabel": "رمز التسجيل",
    "find.placeholder": "مثال: SR-2026-ABCDEF",
    "find.button": "ابحث عن نجمتي",
    "find.scanTitle": "مسح رمز QR",
    "find.scanDesc": "امسح رمز QR الموجود على شهادتك",
    "find.exploreTitle": "استكشف النجوم",
    "find.exploreDesc": "اكتشف النجوم الشهيرة في الكون",
    "find.hintTitle": "أين أجد الرمز؟",
    "find.hintText": "رمز التسجيل موجود على شهادتك أو في بريد التأكيد.",
    "find.errorEmpty": "الرجاء إدخال رمز التسجيل.",
    "find.errorNotFound": "النجمة غير موجودة. تحقق من الرمز.",
    "find.errorConnection": "تعذر الاتصال. تحقق من الإنترنت.",
    "find.footer": "ليس لديك نجمة بعد؟",
    "find.footerLink": "أهدِ واحدة على starnomina.com",

    "dash.loading": "جاري تحديد موقع نجمتك في الكون…",
    "dash.notFound": "تعذر تحميل بيانات النجمة",
    "dash.dedicatedTo": "مُهداة إلى {name}",
    "dash.coordinates": "⊕ إحداثيات النجمة",
    "dash.coordHint": "اضغط على أي إحداثية لمعرفة المزيد",
    "dash.ra": "المطلع المستقيم",
    "dash.dec": "الميل",
    "dash.alt": "الارتفاع",
    "dash.az": "السمت",
    "dash.livePos": "الموقع المباشر من موقعك",
    "dash.aboveHorizon": "فوق الأفق",
    "dash.belowHorizon": "تحت الأفق",
    "dash.registration": "📜 التسجيل",
    "dash.regDate": "تاريخ التسجيل",
    "dash.occasion": "المناسبة",
    "dash.package": "الباقة",
    "dash.constellation": "الكوكبة",
    "dash.type": "النوع",
    "dash.binaryStar": "نجمة ثنائية ✨",
    "dash.singleStar": "نجمة مفردة",
    "dash.magnitude": "القدر الظاهري",
    "dash.spectralType": "النوع الطيفي",
    "dash.distance": "المسافة",
    "dash.lightYears": "{n} سنة ضوئية",
    "dash.yourLocation": "📍 موقعك",
    "dash.latitude": "خط العرض",
    "dash.longitude": "خط الطول",
    "dash.gettingLocation": "جاري تحديد الموقع…",
    "dash.visibility": "الرؤية الليلة",
    "dash.visibleNow": "✨ مرئية الآن",
    "dash.notVisible": "غير مرئية حالياً",
    "dash.currentAlt": "الارتفاع الحالي:",
    "dash.direction": "الاتجاه:",
    "dash.lookTowards": "💡 انظر نحو {dir}، حوالي {alt}° فوق الأفق.",
    "dash.nextRise": "🌅 الشروق القادم:",
    "dash.setsAt": "🌇 تغرب في:",
    "dash.notifications": "🔔 إشعارات",
    "dash.notifyDesc": "{name} سيتلقى رسائل تحفيزية ودعم ومعلومات عن نجمته والمزيد.",
    "dash.notifyDesc2": "استقبل رسائل ملهمة كل صباح ومساء — تحفيز، معلومات عن نجمتك، حكمة والمزيد.",
    "dash.notifyEnabled": "🔔 تم تفعيل الإشعارات!",
    "dash.notifyEnabledMsg": "ستتلقى {count} رسالة شخصية خلال الـ 14 يوماً القادمة.\n\n☀️ صباح · 🌙 مساء · 💪 تحفيز · 🌟 معلومات نجمة · 💭 حكمة",
    "dash.notifyDisabled": "تم إلغاء الإشعارات",
    "dash.notifyDisabledMsg": "لن تتلقى المزيد من الرسائل. يمكنك إعادة تفعيلها في أي وقت.",
    "dash.notifyPermission": "فعّل الإشعارات في إعدادات هاتفك.",
    "dash.notifyStats": "{n} رسالة فريدة · صباحاً ومساءً · 14 يوم",
    "dash.tagMorning": "صباح",
    "dash.tagEvening": "مساء",
    "dash.tagMotivation": "تحفيز",
    "dash.tagStar": "نجمة",
    "dash.tagWisdom": "حكمة",
    "dash.certificate": "📜 الشهادة",
    "dash.certSaved": "✓ محفوظة",
    "dash.certStarName": "اسم النجمة",
    "dash.certCode": "الرمز",
    "dash.certCoords": "الإحداثيات",
    "dash.certDate": "تاريخ التسجيل",
    "dash.certFooter": "السجل الدولي للنجوم · STARNOMINA.COM",
    "dash.skyView": "ابحث في السماء",
    "dash.skyViewDesc": "وجّه هاتفك واتّبع الدليل",
    "dash.star3d": "عرض النجمة ثلاثي الأبعاد",
    "dash.star3dDesc": "شاهد نجمتك بصورة فنية",
    "dash.arCamera": "وضع الكاميرا AR",
    "dash.arCameraDesc": "استخدم الكاميرا لتحديد موقع نجمتك",
    "dash.downloads": "التحميلات",
    "dash.downloadsDesc": "الشهادة وخريطة النجوم وبطاقة النجمة",
    "dash.starFacts": "حقائق ودليل النجوم",
    "dash.starFactsDesc": "حقائق يومية ودليل الأبراج",
    "dash.starStory": "💫 قصة نجمتك",
    "dash.starStoryDesc": "قصة رومانسية وفريدة",

    "story.title": "قصة {star}",
    "story.p1": "على بُعد {distance} سنة ضوئية، في كوكبة {constellation}، وُلدت نجمة من قلب سحابة غاز كونية. لملايين السنين، أضاءت في صمت، تنتظر أن يمنحها أحدهم اسماً.",
    "story.p2": "في {date}، انتهى ذلك الانتظار. تم تسمية {star} — اسم اختير بحب، نُقش للأبد في السجل الدولي للنجوم.",
    "story.p3": "كل ليلة، عندما يظلم السماء وينام العالم، تستمر {star} في التألق. نورها يسافر عبر الفضاء، يعبر الفراغ الكوني، ليصل إلى عينيك — شعاع ضوء انطلق قبل {distance} سنة.",
    "story.p4": "إذا نظرت نحو كوكبة {constellation}، سترى هذه النجمة — نجمتك — تتألق كمنارة في اتساع الكون. لن تنطفئ، لن تختفي. ستكون هناك، ليلة بعد ليلة، عاماً بعد عام.",
    "story.p5": "لأن بعض الأشياء أبدية. و{star} واحدة منها. ✦",

    "sky.loading": "جاري تحميل السماء…",
    "sky.engine": "محرك WebGL Three.js",
    "sky.error": "تعذر تحميل السماء",
    "sky.errorSub": "تحقق من اتصالك بالإنترنت",

    "star3d.title": "نجمتك",
    "star3d.registered": "مسجلة في {date}",
    "star3d.message": "هذه النجمة تتألق لك، إلى الأبد. ✦",

    "dl.title": "مستنداتك",
    "dl.certificate": "شهادة النجمة",
    "dl.starMap": "خريطة النجوم",
    "dl.starCard": "بطاقة النجمة",
    "dl.save": "حفظ",
    "dl.share": "مشاركة",
    "dl.downloading": "جاري التحميل…",
    "dl.saved": "تم الحفظ في المعرض!",
    "dl.realCert": "📄 الشهادة الرسمية (PDF)",
    "dl.realMap": "🗺️ خريطة النجوم (PDF)",
    "dl.keepsakeCard": "💳 بطاقة تذكارية (PDF)",
    "dl.downloadPdf": "تحميل PDF",

    "facts.title": "💡 هل تعلم؟",
    "facts.constellations": "دليل الأبراج",

    "ar.title": "مكتشف النجوم AR",
    "ar.locked": "تم قفل النجمة!",
    "ar.searching": "جاري البحث عن {star}…",

    "explore.title": "✨ استكشف النجوم",
    "explore.cta": "أهدِ نجمة على starnomina.com",

    "lang.switch": "Français",
  },
};

// ═══════════════════════════════════════════════════════════════
//  CONTEXT + HOOK
// ═══════════════════════════════════════════════════════════════
interface I18nContextType {
  lang: Lang;
  dir: "ltr" | "rtl";
  t: (key: string, params?: Record<string, string | number>) => string;
  setLang: (lang: Lang) => void;
  cycleLang: () => void;
}

const I18nContext = createContext<I18nContextType>({
  lang: "fr",
  dir: "ltr",
  t: (k) => k,
  setLang: () => {},
  cycleLang: () => {},
});

const CYCLE: Lang[] = ["fr", "ar", "en"];

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");

  // Load saved language
  React.useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then((saved) => {
      if (saved && (saved === "fr" || saved === "en" || saved === "ar")) {
        setLangState(saved as Lang);
      }
    });
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l);
  }, []);

  const cycleLang = useCallback(() => {
    setLangState((prev) => {
      const idx = CYCLE.indexOf(prev);
      const next = CYCLE[(idx + 1) % CYCLE.length];
      AsyncStorage.setItem(LANG_KEY, next);
      return next;
    });
  }, []);

  const dir = lang === "ar" ? "rtl" : "ltr";

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      let str = translations[lang]?.[key] ?? translations.fr?.[key] ?? translations.en?.[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return str;
    },
    [lang]
  );

  return (
    <I18nContext.Provider value={{ lang, dir, t, setLang, cycleLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
