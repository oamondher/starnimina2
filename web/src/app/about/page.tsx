"use client";
import { motion } from "framer-motion";
import { Star, Sparkles, Heart, Globe, Telescope, Users, Rocket, Shield, Gem } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

/* ─────────── VALUES ─────────── */

interface Value {
  icon: React.ElementType;
  title: { en: string; fr: string; ar: string };
  desc: { en: string; fr: string; ar: string };
  gradient: string;
}

const VALUES: Value[] = [
  {
    icon: Heart,
    title: { en: "Born from Love", fr: "Né de l'amour", ar: "ولد من الحب" },
    desc: {
      en: "Every star we name carries a story — a birthday, an anniversary, a memory, or a promise. We believe the best gifts come from the heart.",
      fr: "Chaque étoile que nous nommons porte une histoire — un anniversaire, un souvenir ou une promesse. Les meilleurs cadeaux viennent du cœur.",
      ar: "كل نجمة نسميها تحمل قصة — عيد ميلاد، ذكرى، أو وعد. نؤمن أن أفضل الهدايا تأتي من القلب.",
    },
    gradient: "from-rose-500/20 to-pink-500/10",
  },
  {
    icon: Telescope,
    title: { en: "Real Astronomy", fr: "Astronomie réelle", ar: "فلك حقيقي" },
    desc: {
      en: "Our stars are real celestial bodies from the HYG/Hipparcos catalog, with accurate coordinates you can observe with a telescope or our AR app.",
      fr: "Nos étoiles sont de vrais corps célestes du catalogue HYG/Hipparcos, avec des coordonnées précises observables au télescope ou via notre app AR.",
      ar: "نجومنا أجرام سماوية حقيقية من كتالوج HYG/Hipparcos، بإحداثيات دقيقة يمكنك رصدها بالتلسكوب أو تطبيقنا.",
    },
    gradient: "from-blue-500/20 to-cyan-500/10",
  },
  {
    icon: Gem,
    title: { en: "Premium Quality", fr: "Qualité premium", ar: "جودة فاخرة" },
    desc: {
      en: "From stunning digital certificates to our immersive 3D Sky Viewer, every detail is crafted with care to create an unforgettable experience.",
      fr: "De nos superbes certificats numériques à notre Sky Viewer 3D immersif, chaque détail est conçu avec soin pour une expérience inoubliable.",
      ar: "من الشهادات الرقمية المذهلة إلى عارض السماء ثلاثي الأبعاد، كل تفصيل مصنوع بعناية لتجربة لا تُنسى.",
    },
    gradient: "from-yellow-500/20 to-amber-500/10",
  },
  {
    icon: Globe,
    title: { en: "Made in Tunisia", fr: "Fabriqué en Tunisie", ar: "صنع في تونس" },
    desc: {
      en: "Proudly designed and built in Tunisia. We bring a piece of Tunisian innovation to the stars — serving customers worldwide with heart and passion.",
      fr: "Conçu et construit avec fierté en Tunisie. Nous apportons une part d'innovation tunisienne aux étoiles — au service de clients du monde entier.",
      ar: "صمم وبُني بفخر في تونس. نحمل جزءاً من الابتكار التونسي إلى النجوم — نخدم عملاء حول العالم بشغف.",
    },
    gradient: "from-emerald-500/20 to-green-500/10",
  },
];

/* ─────────── STORY SECTIONS ─────────── */

interface StorySection {
  icon: React.ComponentType<{ className?: string }>;
  title: { en: string; fr: string; ar: string };
  content: { en: string[]; fr: string[]; ar: string[] };
}

const STORY: StorySection[] = [
  {
    icon: Sparkles,
    title: { en: "Our Story", fr: "Notre histoire", ar: "قصتنا" },
    content: {
      en: [
        "Star4you was born from a simple yet powerful idea: what if you could give someone a real star in the night sky?",
        "Founded in Tunisia in 2025, we set out to create the most beautiful and meaningful star-naming experience in the world. Not just a name on a database — but a complete celestial journey with immersive technology, stunning visuals, and genuine emotion.",
        "What started as a passion project has grown into a platform used by thousands of people across the globe to celebrate love, honor memories, and mark life's most special moments.",
      ],
      fr: [
        "Star4you est né d'une idée simple mais puissante : et si vous pouviez offrir à quelqu'un une vraie étoile dans le ciel nocturne ?",
        "Fondé en Tunisie en 2025, nous nous sommes lancés pour créer l'expérience de nomination d'étoiles la plus belle et significative au monde. Pas seulement un nom dans une base de données — mais un voyage céleste complet avec une technologie immersive, des visuels époustouflants et une émotion authentique.",
        "Ce qui a commencé comme un projet passionnel est devenu une plateforme utilisée par des milliers de personnes à travers le monde pour célébrer l'amour, honorer des souvenirs et marquer les moments les plus spéciaux de la vie.",
      ],
      ar: [
        "Star4you ولدت من فكرة بسيطة لكنها قوية: ماذا لو استطعت أن تهدي شخصاً نجمة حقيقية في سماء الليل؟",
        "تأسست في تونس عام 2025، وانطلقنا لنصنع أجمل وأعمق تجربة تسمية نجوم في العالم. ليس مجرد اسم في قاعدة بيانات — بل رحلة سماوية كاملة بتكنولوجيا غامرة ومرئيات مذهلة ومشاعر حقيقية.",
        "ما بدأ كمشروع شغف نما ليصبح منصة يستخدمها آلاف الأشخاص حول العالم للاحتفال بالحب وتكريم الذكريات وتخليد أجمل لحظات الحياة.",
      ],
    },
  },
  {
    icon: Rocket,
    title: { en: "Our Mission", fr: "Notre mission", ar: "مهمتنا" },
    content: {
      en: [
        "We believe every person deserves to have their name written in the stars. Our mission is to make the cosmos personal — connecting people to the universe through technology, art, and emotion.",
        "We combine real astronomical data with cutting-edge 3D visualization, augmented reality, and thoughtful design to turn star-naming into an unforgettable experience that goes far beyond a simple certificate.",
      ],
      fr: [
        "Nous croyons que chaque personne mérite d'avoir son nom écrit dans les étoiles. Notre mission est de rendre le cosmos personnel — en connectant les gens à l'univers à travers la technologie, l'art et l'émotion.",
        "Nous combinons de vraies données astronomiques avec une visualisation 3D de pointe, la réalité augmentée et un design réfléchi pour transformer la nomination d'étoiles en une expérience inoubliable.",
      ],
      ar: [
        "نؤمن أن كل شخص يستحق أن يُكتب اسمه في النجوم. مهمتنا جعل الكون شخصياً — ربط الناس بالكون من خلال التكنولوجيا والفن والمشاعر.",
        "نجمع بين بيانات فلكية حقيقية وتصور ثلاثي الأبعاد متطور والواقع المعزز وتصميم مدروس لتحويل تسمية النجوم إلى تجربة لا تُنسى تتجاوز مجرد شهادة.",
      ],
    },
  },
  {
    icon: Users,
    title: { en: "Our Community", fr: "Notre communauté", ar: "مجتمعنا" },
    content: {
      en: [
        "We're more than a service — we're a growing community of dreamers, lovers, families, and explorers who look up at the night sky and see something personal shining back.",
        "From birthdays in Tunis to weddings in Paris, from memorials in Dubai to graduations in Montreal — Star4you stars shine across every continent and in countless hearts.",
        "Join our community on Instagram, Facebook, and TikTok to share your star stories and see how others are gifting the universe.",
      ],
      fr: [
        "Nous sommes plus qu'un service — nous sommes une communauté de rêveurs, d'amoureux, de familles et d'explorateurs qui lèvent les yeux vers le ciel nocturne et y voient quelque chose de personnel.",
        "Des anniversaires à Tunis aux mariages à Paris, des commémorations à Dubaï aux remises de diplômes à Montréal — les étoiles Star4you brillent sur tous les continents.",
        "Rejoignez notre communauté sur Instagram, Facebook et TikTok pour partager vos histoires d'étoiles.",
      ],
      ar: [
        "نحن أكثر من خدمة — نحن مجتمع متنامٍ من الحالمين والعشاق والعائلات والمستكشفين الذين ينظرون إلى السماء ويرون شيئاً شخصياً يلمع لهم.",
        "من أعياد الميلاد في تونس إلى حفلات الزفاف في باريس، من التكريمات في دبي إلى حفلات التخرج في مونتريال — نجوم Star4you تلمع في كل قارة وفي قلوب لا تُحصى.",
        "انضم لمجتمعنا على إنستغرام وفيسبوك وتيكتوك لمشاركة قصص نجمتك ورؤية كيف يهدي الآخرون الكون.",
      ],
    },
  },
];

/* ─────────── STATS ─────────── */

const STATS = [
  { value: "10,000+", label: { en: "Stars Named", fr: "Étoiles nommées", ar: "نجمة مسماة" } },
  { value: "50+", label: { en: "Countries", fr: "Pays", ar: "دولة" } },
  { value: "98%", label: { en: "Happy Customers", fr: "Clients satisfaits", ar: "عملاء سعداء" } },
  { value: "24/7", label: { en: "Sky Access", fr: "Accès au ciel", ar: "وصول للسماء" } },
];

/* ─────────── PAGE ─────────── */

export default function AboutPage() {
  const { lang, dir } = useI18n();
  const l = lang === "ar" ? "ar" : lang === "fr" ? "fr" : "en";

  const hero = {
    en: { badge: "Our Story", title: "About Star4you", subtitle: "We connect people to the universe — one star at a time. A Tunisian startup on a mission to make the cosmos personal." },
    fr: { badge: "Notre histoire", title: "À Propos de Star4you", subtitle: "Nous connectons les gens à l'univers — une étoile à la fois. Une startup tunisienne en mission pour rendre le cosmos personnel." },
    ar: { badge: "قصتنا", title: "عن Star4you", subtitle: "نربط الناس بالكون — نجمة واحدة في كل مرة. شركة تونسية ناشئة في مهمة لجعل الكون شخصياً." },
  };

  return (
    <main className="relative min-h-screen bg-[#060612] overflow-x-hidden" dir={dir}>
      <StarField />
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative pt-32 pb-16 px-4 text-center">
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-gradient-to-b from-yellow-400/[0.06] to-transparent rounded-full blur-3xl pointer-events-none" />

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <div className="inline-flex items-center gap-2 border border-yellow-400/20 bg-yellow-400/[0.06] rounded-full px-4 py-1.5 mb-6">
            <Star className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-300 text-sm font-medium">{hero[l].badge}</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-bold font-playfair mb-4">
            <span className="bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-400 bg-clip-text text-transparent">
              {hero[l].title}
            </span>
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto text-lg leading-relaxed">{hero[l].subtitle}</p>
        </motion.div>
      </section>

      {/* ── Stats Bar ── */}
      <section className="max-w-4xl mx-auto px-4 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {STATS.map((stat, i) => (
            <div
              key={i}
              className="text-center rounded-2xl border border-white/[0.06] bg-white/[0.02] backdrop-blur-sm py-6 px-4 hover:border-yellow-400/20 transition-all"
            >
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-b from-yellow-300 to-amber-400 bg-clip-text text-transparent mb-1">
                {stat.value}
              </div>
              <div className="text-gray-400 text-sm">{stat.label[l]}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ── Story Sections ── */}
      <section className="max-w-4xl mx-auto px-4 pb-16 space-y-8">
        {STORY.map((s, i) => {
          const SIcon = s.icon;
          return (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
          >
            <div className="group relative rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent backdrop-blur-sm overflow-hidden hover:border-white/[0.12] transition-all duration-500">
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-yellow-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="p-6 md:p-8">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-yellow-400/[0.08] border border-yellow-400/20 flex items-center justify-center group-hover:bg-yellow-400/[0.12] transition-colors">
                    <SIcon className="w-5 h-5 text-yellow-400" />
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-white font-playfair">{s.title[l]}</h2>
                </div>
                <div className="space-y-3">
                  {s.content[l].map((p, j) => (
                    <p key={j} className="text-gray-400 leading-relaxed">{p}</p>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
          );
        })}
      </section>

      {/* ── Values Grid ── */}
      <section className="max-w-5xl mx-auto px-4 pb-20">
        <motion.h2
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-3xl font-bold font-playfair text-center mb-10"
        >
          <span className="bg-gradient-to-r from-yellow-200 to-amber-400 bg-clip-text text-transparent">
            {l === "ar" ? "قيمنا" : l === "fr" ? "Nos valeurs" : "Our Values"}
          </span>
        </motion.h2>

        <div className="grid sm:grid-cols-2 gap-6">
          {VALUES.map((value, i) => {
            const VIcon = value.icon;
            return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
            >
              <div className={`group h-full rounded-2xl border border-white/[0.06] bg-gradient-to-br ${value.gradient} p-6 hover:border-white/[0.12] hover:scale-[1.02] transition-all duration-300`}>
                <div className="w-12 h-12 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center mb-4 group-hover:bg-white/[0.1] transition-colors">
                  <VIcon className="w-6 h-6 text-yellow-400" />
                </div>
                <h3 className="text-white font-bold text-lg mb-2">{value.title[l]}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{value.desc[l]}</p>
              </div>
            </motion.div>
            );
          })}
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mt-16 space-y-4"
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-yellow-400/20 to-amber-400/10 border border-yellow-400/20 flex items-center justify-center mb-6">
            <Shield className="w-8 h-8 text-yellow-400" />
          </div>
          <h3 className="text-2xl font-bold font-playfair text-white">
            {l === "ar" ? "انضم لآلاف الذين أهدوا نجمة" : l === "fr" ? "Rejoignez des milliers qui ont offert une étoile" : "Join thousands who gifted a star"}
          </h3>
          <p className="text-gray-400 max-w-md mx-auto">
            {l === "ar" ? "ابدأ رحلتك السماوية اليوم وسمِّ نجمة لشخص مميز." : l === "fr" ? "Commencez votre voyage céleste aujourd'hui et nommez une étoile pour quelqu'un de spécial." : "Start your celestial journey today and name a star for someone special."}
          </p>
          <a
            href="/collections/stars"
            className="inline-flex items-center gap-2 mt-4 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.3)] transition-all"
          >
            <Star className="w-4 h-4" />
            {l === "ar" ? "سمِّ نجمة الآن" : l === "fr" ? "Nommez une étoile" : "Name a Star Now"}
          </a>
        </motion.div>
      </section>

      <Footer />
    </main>
  );
}
