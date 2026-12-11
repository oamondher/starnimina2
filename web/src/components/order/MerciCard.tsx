"use client";

/**
 * « Merci pour votre confiance » — the thank-you card that greets the
 * customer right after ordering.
 *
 * One quiet, cinematic beat: the card rises out of the dark, settles, a single
 * band of gold light crosses it, then it simply floats (and tilts a little
 * under the pointer on desktop). No confetti, no counters.
 */

import { useRef } from "react";
import Image from "next/image";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { Download } from "lucide-react";

const SRC = "/media/brand/merci-card.webp";
const KEEP = "/media/brand/merci-card.jpg";

export default function MerciCard({ lang }: { lang: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotY = useSpring(useTransform(px, [-0.5, 0.5], [-5, 5]), { stiffness: 120, damping: 18 });
  const rotX = useSpring(useTransform(py, [-0.5, 0.5], [4, -4]), { stiffness: 120, damping: 18 });
  const glareX = useTransform(px, [-0.5, 0.5], ["30%", "70%"]);
  const glareY = useTransform(py, [-0.5, 0.5], ["25%", "75%"]);
  const glare = useTransform([glareX, glareY], ([x, y]) =>
    `radial-gradient(circle at ${x} ${y}, rgba(255,236,190,0.16), transparent 55%)`);

  const tr = (ar: string, en: string, fr: string) => (lang === "ar" ? ar : lang === "en" ? en : fr);

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => { px.set(0); py.set(0); };

  return (
    <div className="relative mx-auto w-full max-w-[680px] mb-10" style={{ perspective: 1400 }}>
      {/* warm halo behind the card */}
      <motion.div
        aria-hidden="true"
        className="absolute -inset-y-10 inset-x-0 sm:-inset-16 rounded-[50%] pointer-events-none"
        style={{ background: "radial-gradient(ellipse at center, rgba(227,195,114,0.22), rgba(227,195,114,0.06) 45%, transparent 70%)", filter: "blur(10px)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 2, delay: 0.6 }}
      />

      <motion.div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 46, rotateX: 16, scale: 0.94, filter: "blur(10px)" }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, rotateX: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
        className="relative"
      >
        <motion.div
          animate={reduce ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1.8 }}
          className="relative overflow-hidden rounded-[18px] sm:rounded-[22px]"
          style={{
            boxShadow: "0 0 0 1px rgba(227,195,114,0.45), 0 40px 90px -30px rgba(0,0,0,0.95), 0 0 70px -20px rgba(227,195,114,0.35)",
          }}
        >
          <Image
            src={SRC}
            alt={tr(
              "بطاقة شكر من StarNomina: شكراً على ثقتكم",
              "StarNomina thank-you card: thank you for your trust",
              "Carte de remerciement StarNomina : merci pour votre confiance",
            )}
            width={1672}
            height={941}
            priority
            sizes="(max-width: 720px) 100vw, 680px"
            className="block w-full h-auto select-none"
            draggable={false}
          />

          {/* pointer glare (desktop) */}
          {!reduce && <motion.div aria-hidden="true" className="absolute inset-0 pointer-events-none mix-blend-screen" style={{ background: glare }} />}

          {/* one band of gold light, once */}
          {!reduce && (
            <motion.div
              aria-hidden="true"
              className="absolute inset-y-0 -left-1/2 w-1/2 pointer-events-none mix-blend-screen"
              style={{ background: "linear-gradient(105deg, transparent 20%, rgba(255,226,150,0.0) 30%, rgba(255,230,170,0.35) 50%, rgba(255,226,150,0.0) 70%, transparent 80%)" }}
              initial={{ x: "0%" }}
              animate={{ x: "320%" }}
              transition={{ duration: 1.8, delay: 1.5, ease: [0.45, 0, 0.2, 1] }}
            />
          )}
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.4, duration: 0.8 }}
        className="mt-5 flex justify-center"
      >
        <a
          href={KEEP}
          download="StarNomina-Merci.jpg"
          className="inline-flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-[#e3c372]/70 hover:text-[#f0d79a] transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          {tr("احتفظ بهذه البطاقة", "Keep this card", "Garder cette carte")}
        </a>
      </motion.div>
    </div>
  );
}
