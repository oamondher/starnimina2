"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Hero opening film: the story of a gift, from the order to the star.
 * Silent 8 s loop (public/media/hero-story.mp4) with chapters synced to the
 * scene cuts. On narrow screens the frame is re-centred on the subject of
 * each scene so nobody gets cropped out of a portrait viewport.
 */

type Chapter = {
  start: number;
  end: number;
  title: [ar: string, en: string, fr: string];
  sub: [ar: string, en: string, fr: string];
};

const DURATION = 8.04;

const CHAPTERS: Chapter[] = [
  {
    start: 0, end: 2.375,
    title: ["اسم وتاريخ", "A name, a date", "Un nom, une date"],
    sub: ["اطلبها أونلاين في بضع نقرات", "Order online in a few clicks", "Commandez en ligne en quelques clics"],
  },
  {
    start: 2.375, end: 3.29,
    title: ["تُحضَّر بعناية", "Carefully prepared", "Préparé avec soin"],
    sub: ["شهادة، خريطة السماء وعلبة فاخرة", "Certificate, sky map and premium box", "Certificat, carte du ciel et coffret premium"],
  },
  {
    start: 3.29, end: 4.375,
    title: ["توصيل لباب الدار", "Delivered to the door", "Livré chez vous"],
    sub: ["في كامل أنحاء تونس", "Anywhere in Tunisia", "Partout en Tunisie"],
  },
  {
    start: 4.375, end: 6.42,
    title: ["اللحظة السحرية", "The magic moment", "Le moment magique"],
    sub: ["إحساس لا يُنسى", "An emotion they won't forget", "Une émotion qu'on n'oublie pas"],
  },
  {
    start: 6.42, end: DURATION,
    title: ["نجمته، باسمه", "Their star, in their name", "Son étoile, à son nom"],
    sub: ["لاقيها في السماء مع عارض السماء", "Find it in the sky with our sky viewer", "Retrouvez-la dans le ciel avec notre visualiseur"],
  },
];

/** Shot cuts and the horizontal centre of their subject in the 16:9 frame (0..1) */
const SHOTS: [start: number, focus: number][] = [
  [0, 0.52],     // rooftop, phone in hand
  [1.25, 0.38],  // phone close-up
  [2.375, 0.52], // workshop: certificate in the box
  [3.29, 0.5],   // delivery at the door
  [4.375, 0.6],  // dinner, the box is opened
  [6.42, 0.5],   // the couple under their star
];

function focusAt(t: number) {
  let f = SHOTS[0][1];
  for (const [start, focus] of SHOTS) if (t >= start) f = focus;
  return f;
}

function chapterAt(t: number) {
  const i = CHAPTERS.findIndex((c) => t >= c.start && t < c.end);
  return i === -1 ? CHAPTERS.length - 1 : i;
}

export default function HeroStory({ lang }: { lang: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const visibleFrac = useRef(1);

  const pick = (v: [string, string, string]) => (lang === "ar" ? v[0] : lang === "fr" ? v[2] : v[1]);

  // Centre the current shot's subject given how much of the frame is visible
  const reframe = (v: HTMLVideoElement) => {
    const vf = visibleFrac.current;
    const f = focusAt(v.currentTime);
    const pos = vf >= 1 ? 50 : Math.max(0, Math.min(100, ((f - vf / 2) / (1 - vf)) * 100));
    v.style.objectPosition = `${pos.toFixed(1)}% 50%`;
  };

  // How much of the 16:9 frame width the container shows (1 = all of it)
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (!r.height) return;
      visibleFrac.current = Math.min(1, r.width / r.height / (16 / 9));
      if (videoRef.current) reframe(videoRef.current);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Autoplay (unless reduced motion), pause off-screen, drive the progress bars
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true; // React does not always reflect `muted`; autoplay needs it
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = -1;

    const sync = () => {
      const t = v.currentTime;
      reframe(v);
      const i = chapterAt(t);
      if (i !== last) {
        last = i;
        setActive(i);
      }
      CHAPTERS.forEach((c, k) => {
        const bar = barsRef.current[k];
        if (!bar) return;
        const p = k < i ? 1 : k > i ? 0 : (t - c.start) / (c.end - c.start);
        bar.style.transform = `scaleX(${Math.max(0, Math.min(1, p))})`;
      });
    };
    const tick = () => {
      sync();
      raf = requestAnimationFrame(tick);
    };
    // rAF can be throttled; media events keep captions and framing in step
    v.addEventListener("timeupdate", sync);
    v.addEventListener("seeked", sync);

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!reduced) v.play().catch(() => {});
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      } else {
        v.pause();
        cancelAnimationFrame(raf);
      }
    }, { threshold: 0.15 });
    io.observe(v);

    return () => {
      v.removeEventListener("timeupdate", sync);
      v.removeEventListener("seeked", sync);
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const seek = (i: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = CHAPTERS[i].start + 0.01;
    setActive(i);
    v.play().catch(() => {});
  };

  const ch = CHAPTERS[active];

  return (
    <div
      ref={frameRef}
      className="relative w-full h-[64svh] min-h-[380px] max-h-[620px] lg:absolute lg:inset-0 lg:h-auto lg:min-h-0 lg:max-h-none overflow-hidden"
    >
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        preload="auto"
        poster="/media/hero-story-poster-start.webp"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="/media/hero-story.mp4" type="video/mp4" />
      </video>

      {/* Cinematic grading: letterbox vignette + readability gradients */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(2,1,8,0.55)_100%)]" />
      <div className="absolute inset-x-0 top-0 h-28 pointer-events-none bg-gradient-to-b from-[#020108]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[55%] pointer-events-none bg-gradient-to-t from-[#020108] via-[#020108]/70 to-transparent" />
      <div className="hidden lg:block absolute inset-y-0 start-0 w-[60%] pointer-events-none bg-gradient-to-r rtl:bg-gradient-to-l from-[#020108]/85 via-[#020108]/35 to-transparent" />

      {/* Chapters — story progress, synced to the scenes */}
      <div className="absolute z-20 bottom-4 inset-x-4 lg:inset-x-auto lg:bottom-14 lg:end-10 xl:end-16 lg:w-[380px]">
        <p className="mb-2 flex items-center gap-2 text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--gold-mid)]">
          <span className="relative flex w-1.5 h-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--gold-mid)] opacity-70" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[var(--gold-mid)]" />
          </span>
          {pick(["كيف تعمل؟", "How it works", "Comment ça marche"])}
        </p>

        <div className="flex gap-1.5" role="tablist" aria-label={pick(["مراحل الهدية", "Gift steps", "Les étapes du cadeau"])}>
          {CHAPTERS.map((c, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`${i + 1}. ${pick(c.title)}`}
              onClick={() => seek(i)}
              className="group relative flex-1 py-2 cursor-pointer"
            >
              <span className="block h-[3px] rounded-full bg-white/20 overflow-hidden group-hover:bg-white/35 transition-colors">
                <span
                  ref={(el) => { barsRef.current[i] = el; }}
                  className="block h-full w-full origin-left rtl:origin-right bg-gradient-to-r from-[#EFBF04] to-[#FCD740]"
                  style={{ transform: "scaleX(0)" }}
                />
              </span>
            </button>
          ))}
        </div>

        <div className="relative h-[52px] lg:h-[58px] mt-1" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${lang}-${active}`}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="absolute inset-0"
            >
              <p className={`${lang === "ar" ? "font-[family-name:var(--font-arabic)]" : "font-playfair"} text-white text-lg lg:text-2xl font-semibold leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]`}>
                <span className="text-[var(--gold-mid)] tabular-nums me-2 text-sm lg:text-base align-middle">0{active + 1}</span>
                {pick(ch.title)}
              </p>
              <p className="text-white/70 text-xs lg:text-sm mt-0.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">{pick(ch.sub)}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
