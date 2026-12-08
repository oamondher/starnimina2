"use client";

/**
 * « Une œuvre à exposer » — the star map in real interiors.
 * These are marketing visuals: their inscriptions and coordinates are
 * illustrative, and the caption says so. Customer maps always use the real
 * data computed for their star.
 */

import Image from "next/image";
import { useI18n } from "@/lib/i18n";

const SHOTS = [
  { src: "/media/showcase/poster-shelf.webp", w: 1211, h: 1299, fr: "Posée sur une étagère, à la lumière du soir", en: "On a shelf, in the evening light", ar: "على رفّ، في ضوء المساء" },
  { src: "/media/showcase/poster-flat.webp", w: 1122, h: 1402, fr: "Le nom, le message, le ciel et ses coordonnées", en: "The name, the message, the sky and its coordinates", ar: "الاسم، الرسالة، السماء وإحداثياتها" },
  { src: "/media/showcase/poster-arabic.webp", w: 1213, h: 1297, fr: "Aussi en arabe, pour les mots qui comptent", en: "In Arabic too, for the words that matter", ar: "بالعربية أيضاً، للكلمات التي تهمّ" },
];

export default function ShowcaseGallery() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const tr = (ar: string, en: string, fr: string) => (isAr ? ar : lang === "en" ? en : fr);

  return (
    <section className="relative z-10 py-12 md:py-16 px-4" style={{ background: "#020108" }}>
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8 md:mb-10">
          <p className="text-[11px] tracking-[0.3em] uppercase text-[#e3c372]/80">{tr("أكثر من وثيقة", "More than a document", "Bien plus qu'un document")}</p>
          <h2 className={`${isAr ? "font-[family-name:var(--font-arabic)] font-bold" : "hero-title"} mt-2 text-3xl md:text-5xl text-[#f4ede0]`}>
            {tr("قطعة فنية تُعرض وتُحفظ.", "A work of art to display and keep.", "Une œuvre à exposer, et à garder.")}
          </h2>
        </div>

        <div className="flex md:grid md:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 pb-2 [scrollbar-width:none]">
          {SHOTS.map((s) => (
            <figure key={s.src} className="snap-center shrink-0 w-[78%] sm:w-[60%] md:w-auto">
              <div className="relative overflow-hidden rounded-2xl ring-1 ring-[#e3c372]/20 group aspect-[9/10]">
                <Image src={s.src} alt={tr(s.ar, s.en, s.fr)} fill sizes="(max-width: 768px) 78vw, 33vw"
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]" />
              </div>
              <figcaption className="mt-3 text-sm text-[#e9e1d2]/70 text-center">{tr(s.ar, s.en, s.fr)}</figcaption>
            </figure>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-white/40 max-w-2xl mx-auto leading-relaxed">
          {tr(
            "صور توضيحية: النصوص والإحداثيات الظاهرة فيها للتوضيح فقط. خريطتك تُنشأ بالبيانات الحقيقية لنجمتك.",
            "Illustrative visuals: the inscriptions and coordinates shown are examples. Your map is generated with your star's real data.",
            "Visuels d'illustration : les inscriptions et coordonnées visibles sont des exemples. Votre carte est générée avec les vraies données de votre étoile."
          )}
        </p>
      </div>
    </section>
  );
}
