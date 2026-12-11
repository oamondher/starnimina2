"use client";

/* Framed examples (same photos as the homepage « Votre étoile existe » band):
   a fan of three that spreads on hover / focus; a click opens the full image. */

import { useEffect, useState } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

const FRAMES = [
  { thumb: "/media/showcase/poster-shelf-thumb.webp", full: "/media/showcase/poster-shelf.webp", w: 1211, h: 1299 },
  { thumb: "/media/showcase/poster-flat-thumb.webp", full: "/media/showcase/poster-flat.webp", w: 1122, h: 1402 },
  { thumb: "/media/showcase/poster-arabic-thumb.webp", full: "/media/showcase/poster-arabic.webp", w: 1213, h: 1297 },
];

function fan(i: number, spread: boolean): string {
  const x = (i - 1) * (spread ? 64 : 36); // % of a card's width
  const r = (i - 1) * (spread ? 14 : 9);
  const y = i === 1 ? (spread ? -5 : -2) : 2;
  const s = i === 1 ? (spread ? 1.06 : 1.02) : 0.94;
  return `translate(${x}%, ${y}%) rotate(${r}deg) scale(${s})`;
}

export default function ExampleFrames({ caption, enlarge, close }: { caption: string; enlarge: string; close: string }) {
  const [spread, setSpread] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="py-6">
      <div className="relative mx-auto h-[300px] w-[200px] sm:h-[360px] sm:w-[240px]"
        onMouseEnter={() => setSpread(true)} onMouseLeave={() => setSpread(false)}
        onFocus={() => setSpread(true)} onBlur={() => setSpread(false)} role="group" aria-label={caption}>
        {FRAMES.map((f, i) => (
          <button key={f.thumb} type="button" onClick={() => setOpen(i)} aria-label={enlarge}
            style={{ transform: fan(i, spread), zIndex: i === 1 ? 2 : 1 }}
            className="absolute inset-0 overflow-hidden rounded-xl ring-1 ring-[#e3c372]/45 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.95)] transition-[transform,box-shadow] duration-500 ease-out hover:!z-[3] hover:shadow-[0_24px_70px_-10px_rgba(227,195,114,0.45)]">
            <Image src={f.thumb} alt="" fill sizes="240px" className="object-cover" loading="lazy" />
          </button>
        ))}
        <div className="pointer-events-none absolute -inset-10 -z-10 rounded-full" style={{ background: "radial-gradient(circle, rgba(227,195,114,0.18), transparent 65%)" }} />
      </div>
      <p className="mt-10 text-center text-[11px] uppercase tracking-[0.2em] text-white/40">{caption}</p>

      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open != null && (
            <motion.div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-label={caption}>
              <motion.div initial={{ scale: 0.94, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96 }}
                className="relative max-h-[88vh] w-auto overflow-hidden rounded-2xl ring-1 ring-[#e3c372]/40" onClick={(e) => e.stopPropagation()}>
                <Image src={FRAMES[open].full} alt="" width={FRAMES[open].w} height={FRAMES[open].h} sizes="(max-width: 768px) 92vw, 640px"
                  className="h-auto max-h-[88vh] w-auto" />
                <button type="button" onClick={() => setOpen(null)} aria-label={close}
                  className="absolute end-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white/80 backdrop-blur hover:text-white"><X className="h-5 w-5" /></button>
                <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-3 pt-8 text-center text-[11px] uppercase tracking-[0.2em] text-white/70">{caption}</p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
