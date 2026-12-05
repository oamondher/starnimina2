"use client";

/* ─── Imports ─────────────────────────────────────────────────── */
import { useState, useRef, useMemo, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock, Mic, Square, RotateCcw, Sparkles, Check, ArrowRight,
  Heart, Shield, Gift, HelpCircle,
  Image as ImageIcon, Video, Plus, Pencil, Calendar, Star, Quote, FileText,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import ElegantCalendar from "@/components/ElegantCalendar";

/* ─── Types ───────────────────────────────────────────────────── */
type Phase      = "story" | "studio" | "sealing" | "sealed";
type StudioStep = 1 | 2 | 3 | 4;
type Overlay    = "voice" | "letter" | "details" | "date" | "review" | null;
type Item = {
  id?: string;
  type: "photo" | "video" | "audio" | "letter";
  title: string;
  content?: string;
  previewUrl?: string;
  uploading?: boolean;
  uploaded?: boolean;
  _tempId: string;
};

/* ─── Constants ───────────────────────────────────────────────── */
const STORIES = [
  { id: "child",   icon: "♡", label: "MON ENFANT",      sub: "Des mots qu'il\nlira un jour",             emoji: "🧸",  featured: false },
  { id: "wedding", icon: "◎", label: "NOTRE MARIAGE",   sub: "Ce jour unique,\npréservé pour toujours",  emoji: "💍",  featured: false },
  { id: "love",    icon: "♥", label: "NOTRE AMOUR",     sub: "Pour la personne\nqui a changé votre vie", emoji: "🔒",  featured: true  },
  { id: "bday",    icon: "🎂", label: "UN ANNIVERSAIRE", sub: "Une surprise\nvenue du passé",             emoji: "🎂",  featured: false },
  { id: "tribute", icon: "🕊", label: "UN HOMMAGE",      sub: "Honorer une vie,\nun souvenir",            emoji: "🕊️", featured: false },
  { id: "custom",  icon: "★", label: "MON HISTOIRE",    sub: "Une capsule unique,\nà votre image",       emoji: "⭐",  featured: false },
];

const STEP_LABELS: string[] = ["Histoire", "Souvenirs", "Date d'ouverture", "Scellement"];

const TIME_OPTS = [
  { label: "1 an",   years: 1  },
  { label: "5 ans",  years: 5  },
  { label: "10 ans", years: 10 },
  { label: "Date…",  years: 0  },
];

/* ─── Helpers ─────────────────────────────────────────────────── */
async function safeJson(res: Response) {
  const text = await res.text();
  if (!text) return { error: "Empty response" };
  try { return JSON.parse(text); } catch { return { error: "Invalid response" }; }
}

/* ─── AtmosphericBg ─────────────────────────────────────────────
   Uses the real reference image as a full-page cover background
   with layered overlays to keep dome cards and text legible.
───────────────────────────────────────────────────────────────── */
function AtmosphericBg() {
  const dust = useMemo(() =>
    Array.from({ length: 22 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      s: 1 + Math.random() * 2,
      d: Math.random() * 9,
      dur: 9 + Math.random() * 8,
      op: 0.08 + Math.random() * 0.18,
    })), []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* ── Real photo background ── */}
      <Image
        src="/capsule-bg.png"
        alt=""
        fill
        priority
        className="object-cover object-center"
        style={{ opacity: 0.92 }}
      />

      {/* ── Dark top overlay so header text pops ── */}
      <div className="absolute inset-0"
        style={{
          background: "linear-gradient(180deg, rgba(4,2,14,0.72) 0%, rgba(4,2,14,0.18) 30%, rgba(4,2,14,0.05) 55%, rgba(4,2,14,0.45) 80%, rgba(4,2,14,0.78) 100%)",
        }}
      />

      {/* ── Subtle purple tint overlay to unify palette ── */}
      <div className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse at 75% 20%, rgba(80,15,150,0.25) 0%, transparent 55%)",
        }}
      />

      {/* ── Centre vignette so dome cards get slight shadow framing ── */}
      <div className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse at 50% 60%, transparent 35%, rgba(3,1,12,0.4) 100%)",
        }}
      />

      {/* ── Rising golden dust particles ── */}
      {dust.map(p => (
        <motion.div key={p.id}
          className="absolute rounded-full bg-[#c9a84c]"
          style={{ left: `${p.x}%`, width: p.s, height: p.s }}
          initial={{ y: "100vh", opacity: 0 }}
          animate={{ y: "-10vh", opacity: [0, p.op, p.op, 0] }}
          transition={{ duration: p.dur, delay: p.d, repeat: Infinity, ease: "linear" }}
        />
      ))}
    </div>
  );
}

/* ─── LiveCountdown ───────────────────────────────────────────── */
function LiveCountdown({ targetDate }: { targetDate: string }) {
  const [d, setD] = useState({ y: 0, mo: 0, da: 0, h: 0, mi: 0, s: 0 });
  useEffect(() => {
    const calc = () => {
      const now = new Date(), tgt = new Date(targetDate);
      if (tgt <= now) return;
      let y = tgt.getFullYear() - now.getFullYear();
      let mo = tgt.getMonth() - now.getMonth();
      let da = tgt.getDate() - now.getDate();
      if (da < 0) { mo--; da += new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); }
      if (mo < 0) { y--; mo += 12; }
      const sec = Math.floor((tgt.getTime() - now.getTime()) / 1000);
      setD({ y, mo, da, h: Math.floor((sec % 86400) / 3600), mi: Math.floor((sec % 3600) / 60), s: sec % 60 });
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [targetDate]);
  return (
    <div className="grid grid-cols-3 gap-2 mt-3">
      {([["Années", d.y], ["Mois", d.mo], ["Jours", d.da], ["Heures", d.h], ["Minutes", d.mi], ["Secondes", d.s]] as [string, number][]).map(([l, v]) => (
        <div key={l} className="text-center bg-white/[0.04] rounded-xl py-2.5 border border-white/[0.06]">
          <div className="text-white text-base font-bold tabular-nums">{v}</div>
          <div className="text-gray-600 text-[9px]">{l}</div>
        </div>
      ))}
    </div>
  );
}

/* ─── CountdownRow ────────────────────────────────────────────── */
function CountdownRow({ targetDate }: { targetDate: string }) {
  const [d, setD] = useState({ y: 0, mo: 0, da: 0, h: 0, mi: 0 });
  useEffect(() => {
    const calc = () => {
      const now = new Date(), tgt = new Date(targetDate);
      if (tgt <= now) { setD({ y: 0, mo: 0, da: 0, h: 0, mi: 0 }); return; }
      let y = tgt.getFullYear() - now.getFullYear();
      let mo = tgt.getMonth() - now.getMonth();
      let da = tgt.getDate() - now.getDate();
      if (da < 0) { mo--; da += new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); }
      if (mo < 0) { y--; mo += 12; }
      const sec = Math.floor((tgt.getTime() - now.getTime()) / 1000);
      setD({ y, mo, da, h: Math.floor((sec % 86400) / 3600), mi: Math.floor((sec % 3600) / 60) });
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [targetDate]);
  const cells: [number, string][] = [[d.y, "ANNÉES"], [d.mo, "MOIS"], [d.da, "JOURS"], [d.h, "HEURES"], [d.mi, "MINUTES"]];
  return (
    <div className="flex items-stretch justify-between gap-1">
      {cells.map(([v, l]) => (
        <div key={l} className="flex-1 text-center">
          <div className="font-playfair font-bold tabular-nums"
            style={{ color: "#e6c25e", fontSize: "clamp(15px,1.5vw,21px)", textShadow: "0 0 18px rgba(201,168,76,0.4)" }}>
            {String(v).padStart(2, "0")}
          </div>
          <div className="text-[8px] tracking-wider mt-0.5" style={{ color: "rgba(180,165,205,0.55)" }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

/* ─── Timeline ────────────────────────────────────────────────── */
function Timeline({ opensAt, opensAtLabel }: { opensAt: string; opensAtLabel: string }) {
  const createYear = new Date().getFullYear();
  const openYear = new Date(opensAt).getFullYear();
  const midYear = Math.round((createYear + openYear) / 2);
  const midDiff = Math.max(1, midYear - createYear);
  const rows = [
    { year: createYear, title: "Création de la capsule", sub: "Aujourd'hui", active: false },
    { year: midYear, title: `Dans ${midDiff} an${midDiff > 1 ? "s" : ""}`, sub: "Votre souvenir voyage…", active: false },
    { year: openYear, title: opensAtLabel, sub: "Ouverture de la capsule", active: true },
  ];
  return (
    <div className="relative pl-1">
      {rows.map((r, i) => (
        <div key={i} className="relative flex gap-3 pb-4 last:pb-0">
          {i < rows.length - 1 && (
            <div className="absolute left-[7px] top-4 bottom-0 w-px" style={{ background: "rgba(201,168,76,0.25)" }} />
          )}
          <div className="relative z-10 mt-1 w-3.5 h-3.5 rounded-full flex-shrink-0"
            style={{
              background: r.active ? "#e6c25e" : "transparent",
              border: `2px solid ${r.active ? "#e6c25e" : "rgba(201,168,76,0.4)"}`,
              boxShadow: r.active ? "0 0 14px rgba(201,168,76,0.7)" : "none",
            }} />
          <div className="flex-1 -mt-0.5">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-playfair font-bold text-sm" style={{ color: r.active ? "#e6c25e" : "#fff" }}>{r.year}</span>
              <span className="text-xs" style={{ color: r.active ? "#e6c25e" : "rgba(230,220,240,0.85)" }}>{r.title}</span>
            </div>
            <div className="text-[10px]" style={{ color: "rgba(180,165,205,0.5)" }}>{r.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── CircularProgress ────────────────────────────────────────── */
function CircularProgress({ pct, label }: { pct: number; label: string }) {
  const r = 34, circ = 2 * Math.PI * r;
  return (
    <div className="relative w-[84px] h-[84px] flex items-center justify-center">
      <svg width={84} height={84} viewBox="0 0 84 84" className="-rotate-90">
        <circle cx={42} cy={42} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={5} />
        <circle cx={42} cy={42} r={r} fill="none" stroke="url(#cpg)" strokeWidth={5}
          strokeLinecap="round" strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct / 100)} />
        <defs>
          <linearGradient id="cpg" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor="#c9a84c" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <div className="text-white text-xs font-bold">{pct}%</div>
        <div className="text-gray-600 text-[8px] leading-tight">{label}</div>
      </div>
    </div>
  );
}

/* ─── DomeCard ────────────────────────────────────────────────── */
function DomeCard({ story, onClick, delay = 0 }: {
  story: typeof STORIES[0];
  onClick: () => void;
  delay?: number;
}) {
  const w = story.featured ? 192 : 150;
  const h = story.featured ? 310 : 248;
  return (
    <motion.button
      initial={{ opacity: 0, y: 55 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.75, ease: [0.22, 0.61, 0.36, 1] }}
      onClick={onClick}
      className="group focus:outline-none flex flex-col items-center"
      style={{ marginTop: story.featured ? 0 : 32 }}
      whileHover={{ scale: 1.06, y: -12, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.96 }}
    >
      <div className="relative flex flex-col items-center" style={{ width: w, height: h }}>
        {/* Glass dome body */}
        <div
          className="absolute inset-0 transition-all duration-300"
          style={{
            borderRadius: `${w * 0.54}px ${w * 0.54}px 10px 10px`,
            background: story.featured
              ? "linear-gradient(170deg, rgba(255,255,255,0.10) 0%, rgba(201,168,76,0.04) 40%, rgba(80,20,130,0.06) 100%)"
              : "linear-gradient(170deg, rgba(255,255,255,0.07) 0%, rgba(160,50,220,0.03) 50%, rgba(30,10,60,0.05) 100%)",
            border: `1px solid rgba(201,168,76,${story.featured ? 0.55 : 0.25})`,
            boxShadow: story.featured
              ? "0 0 70px rgba(201,168,76,0.2), 0 0 120px rgba(120,40,200,0.1), inset 0 0 50px rgba(255,255,255,0.025)"
              : "0 0 25px rgba(201,168,76,0.07), 0 0 50px rgba(100,20,180,0.06), inset 0 0 25px rgba(255,255,255,0.015)",
          }}
        >
          {/* Hover glow overlay */}
          <div
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            style={{
              borderRadius: `${w * 0.54}px ${w * 0.54}px 10px 10px`,
              background: "linear-gradient(170deg, rgba(201,168,76,0.12) 0%, rgba(120,40,200,0.05) 60%, transparent 100%)",
              boxShadow: "0 0 80px rgba(201,168,76,0.35)",
            }}
          />
          {/* Glass sheen highlight */}
          <div
            className="absolute pointer-events-none"
            style={{
              top: "7%", left: "16%", width: "28%", height: "30%",
              background: "linear-gradient(140deg, rgba(255,255,255,0.16), rgba(255,255,255,0.03), transparent)",
              borderRadius: "50%",
              transform: "rotate(-18deg)",
            }}
          />
          {/* Second subtle sheen */}
          <div
            className="absolute pointer-events-none"
            style={{
              top: "12%", right: "18%", width: "14%", height: "18%",
              background: "linear-gradient(140deg, rgba(255,255,255,0.08), transparent)",
              borderRadius: "50%",
            }}
          />
        </div>

        {/* Text content inside dome */}
        <div className="relative z-10 flex flex-col items-center pt-6 px-4 text-center">
          <div
            className="mb-2"
            style={{
              color: story.featured ? "#f0c060" : "#c9a84c",
              fontSize: story.featured ? "15px" : "13px",
              textShadow: "0 0 12px rgba(201,168,76,0.6)",
            }}
          >
            {story.icon}
          </div>
          <div
            className="text-white font-bold tracking-[0.14em] uppercase leading-tight"
            style={{
              fontSize: story.featured ? "12px" : "10.5px",
              textShadow: "0 0 20px rgba(255,255,255,0.4)",
            }}
          >
            {story.label}
          </div>
          <div
            className="text-gray-400 mt-2 leading-relaxed whitespace-pre-line"
            style={{ fontSize: "9px", textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}
          >
            {story.sub}
          </div>
        </div>

        {/* Emoji object at bottom of dome */}
        <div
          className="relative z-10 mt-auto mb-6"
          style={{
            fontSize: story.featured ? "52px" : "44px",
            filter: `drop-shadow(0 4px 20px rgba(201,168,76,${story.featured ? 0.6 : 0.4})) drop-shadow(0 2px 8px rgba(120,40,200,0.3))`,
          }}
        >
          {story.emoji}
        </div>
      </div>

      {/* Pedestal layers */}
      <div style={{
        width: w * 0.54, height: 11,
        background: "linear-gradient(180deg, #1c1428 0%, #110e1e 100%)",
        border: "1px solid rgba(201,168,76,0.22)",
        borderTop: "none",
        borderRadius: "0 0 6px 6px",
        boxShadow: "0 4px 16px rgba(0,0,0,0.5)",
      }} />
      <div style={{
        width: w * 0.39, height: 8,
        background: "linear-gradient(180deg, #150f20 0%, #0d0b18 100%)",
        border: "1px solid rgba(201,168,76,0.14)",
        borderTop: "none",
        borderRadius: "0 0 5px 5px",
      }} />
      {/* Base glow under pedestal */}
      <div style={{
        width: w * 0.54, height: 4,
        background: "radial-gradient(ellipse, rgba(201,168,76,0.25), transparent 70%)",
        marginTop: 2,
      }} />
    </motion.button>
  );
}

/* ─── LuxuryCapsule ───────────────────────────────────────────────
   A realistic luxury memory-vault: a glass dome on a gold pedestal
   with internal light that grows as memories are added. Photos,
   letters and voice-waves live INSIDE the dome and gradually fill it.
   Think Apple Vision Pro × luxury jewellery × collectible artifact.
─────────────────────────────────────────────────────────────────── */
function LuxuryCapsule({
  items, glow, pulsing,
}: {
  items: Item[]; glow: number; pulsing: boolean;
}) {
  const W = 260;                     // dome width
  const H = 360;                     // dome height
  const domeTop = W * 0.5;           // radius of the rounded top

  // Memories that live inside the vault
  const inside = items.filter(it => it.uploaded || it.type === "letter" || it.type === "audio");

  // Deterministic-ish scatter positions inside the dome interior.
  // Fills from the bottom up as more memories are added.
  const slots = useMemo(() => {
    const pts: { x: number; y: number; rot: number; scale: number; depth: number }[] = [];
    const cols = [-1, 0, 1];
    for (let row = 0; row < 6; row++) {
      cols.forEach((c, ci) => {
        const jitterX = ((row * 7 + ci * 13) % 5) - 2;
        const jitterY = ((row * 11 + ci * 5) % 4) - 1.5;
        pts.push({
          x: c * 52 + jitterX * 6 + (row % 2 ? 12 : -6),
          y: 118 - row * 40 + jitterY * 4,        // bottom (118) → top
          rot: ((row * 13 + ci * 29) % 24) - 12,
          scale: 0.82 + ((row + ci) % 3) * 0.09,
          depth: 0.45 + ((row * 3 + ci) % 5) * 0.11,
        });
      });
    }
    return pts;
  }, []);

  const fill = Math.min(inside.length / 12, 1);   // 0..1 how full the vault is
  const lightPool = 0.28 + glow * 0.55;

  return (
    <div className="relative flex flex-col items-center" style={{ width: W, height: H + 70 }}>
      {/* Aura behind the whole artifact */}
      <div className="absolute pointer-events-none" style={{
        top: "-16%", left: "50%", transform: "translateX(-50%)",
        width: W * 1.5, height: H * 1.15,
        background: `radial-gradient(ellipse at 50% 55%, rgba(201,168,76,${0.14 + glow * 0.34}) 0%, rgba(120,40,200,${0.08 + glow * 0.2}) 42%, transparent 70%)`,
        filter: "blur(22px)",
      }} />

      {/* ── THE GLASS DOME ── */}
      <div className="relative" style={{ width: W, height: H }}>
        {/* Interior chamber (behind the glass) */}
        <div className="absolute overflow-hidden" style={{
          inset: 0,
          borderRadius: `${domeTop}px ${domeTop}px 22px 22px`,
          background: "radial-gradient(ellipse at 50% 88%, rgba(38,20,70,0.9) 0%, rgba(14,7,32,0.96) 45%, rgba(6,3,16,0.99) 100%)",
        }}>
          {/* Faint interior starfield */}
          {([[20,22],[38,14],[58,28],[74,18],[85,40],[30,52],[64,46],[48,66],[22,72],[80,64]] as [number,number][]).map(([x,y],i)=>(
            <div key={i} className="absolute rounded-full bg-white" style={{
              left: `${x}%`, top: `${y}%`, width: 1.5, height: 1.5,
              opacity: 0.12 + (i % 3) * 0.08 + glow * 0.2,
              boxShadow: "0 0 3px rgba(255,255,255,0.5)",
            }} />
          ))}

          {/* Internal light pool rising from the base — grows with memories */}
          <motion.div
            className="absolute left-0 right-0 bottom-0 pointer-events-none"
            style={{
              height: `${34 + fill * 46}%`,
              background: `linear-gradient(0deg, rgba(255,214,90,${lightPool}) 0%, rgba(240,180,60,${lightPool*0.5}) 30%, rgba(160,70,220,${0.12 + glow*0.16}) 70%, transparent 100%)`,
            }}
            animate={{ opacity: [0.82, 1, 0.82] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Vertical light beam from the apex */}
          <motion.div
            className="absolute pointer-events-none"
            style={{
              top: "6%", left: "50%", transform: "translateX(-50%)",
              width: 46, height: "78%",
              background: `linear-gradient(180deg, rgba(255,231,150,${0.1 + glow*0.28}) 0%, rgba(255,214,90,${0.05 + glow*0.14}) 45%, transparent 100%)`,
              filter: "blur(6px)",
            }}
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 5, repeat: Infinity }}
          />

          {/* ── Memories living INSIDE the dome ── */}
          <div className="absolute inset-0 flex items-end justify-center pb-6">
            <div className="relative" style={{ width: W - 40, height: H - 90 }}>
              <AnimatePresence>
                {inside.map((item, i) => {
                  const s = slots[i % slots.length];
                  const cx = (W - 40) / 2;
                  if (item.type === "audio") {
                    // Voice message → concentric light waves
                    return (
                      <motion.div key={item._tempId}
                        className="absolute"
                        style={{ left: cx + s.x, bottom: (H - 90) - s.y, translateX: "-50%", translateY: "50%" }}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 120, damping: 14, delay: i * 0.05 }}
                      >
                        {[0,1,2].map(w => (
                          <motion.div key={w}
                            className="absolute rounded-full border"
                            style={{
                              left: "50%", top: "50%", x: "-50%", y: "-50%",
                              width: 26, height: 26,
                              borderColor: `rgba(255,214,90,${0.55 - w*0.14})`,
                            }}
                            animate={{ scale: [0.4, 1.8], opacity: [0.8, 0] }}
                            transition={{ duration: 2.4, repeat: Infinity, delay: w * 0.6, ease: "easeOut" }}
                          />
                        ))}
                        <div className="relative w-[26px] h-[26px] rounded-full flex items-center justify-center"
                          style={{ background: "radial-gradient(circle, rgba(255,214,90,0.9), rgba(201,168,76,0.5))", boxShadow: "0 0 14px rgba(255,214,90,0.7)" }}>
                          <span style={{ fontSize: 12 }}>🎙</span>
                        </div>
                      </motion.div>
                    );
                  }
                  const isLetter = item.type === "letter";
                  const cardW = isLetter ? 34 : 40;
                  const cardH = isLetter ? 44 : 40;
                  return (
                    <motion.div key={item._tempId}
                      className="absolute overflow-hidden"
                      style={{
                        left: cx + s.x, bottom: (H - 90) - s.y,
                        width: cardW * s.scale, height: cardH * s.scale,
                        translateX: "-50%", translateY: "50%",
                        borderRadius: isLetter ? 4 : 7,
                        border: `1px solid rgba(201,168,76,${0.4 + s.depth * 0.4})`,
                        boxShadow: `0 4px 14px rgba(0,0,0,0.6), 0 0 ${8 + s.depth*16}px rgba(201,168,76,${0.2 + s.depth*0.35})`,
                        zIndex: Math.round(s.depth * 20),
                        filter: `brightness(${0.7 + s.depth * 0.5})`,
                      }}
                      initial={{ y: -80, scale: 0, opacity: 0, rotate: 0 }}
                      animate={{ y: 0, scale: 1, opacity: 1, rotate: s.rot }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 90, damping: 15, delay: i * 0.04 }}
                    >
                      {item.previewUrl
                        ? <Image src={item.previewUrl} alt="" fill className="object-cover" />
                        : (
                          <div className="w-full h-full flex items-center justify-center"
                            style={{ background: isLetter
                              ? "linear-gradient(160deg, #f5ead0 0%, #e7d3a8 100%)"
                              : "rgba(10,5,26,0.9)" }}>
                            <span style={{ fontSize: cardW * 0.5 }}>{isLetter ? "✉️" : "🎬"}</span>
                          </div>
                        )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>

          {/* Absorption flash when a new memory drops in */}
          <AnimatePresence>
            {pulsing && (
              <motion.div className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.6, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
                style={{ background: "radial-gradient(circle at 50% 60%, rgba(255,231,150,0.7) 0%, rgba(160,70,220,0.2) 45%, transparent 70%)" }}
              />
            )}
          </AnimatePresence>
        </div>

        {/* GLASS SHELL — reflections & rim over the interior */}
        <div className="absolute pointer-events-none" style={{
          inset: 0,
          borderRadius: `${domeTop}px ${domeTop}px 22px 22px`,
          border: `1.5px solid rgba(201,168,76,${0.5 + glow * 0.3})`,
          background: "linear-gradient(150deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 22%, transparent 46%, transparent 82%, rgba(201,168,76,0.05) 100%)",
          boxShadow: `inset 0 0 60px rgba(255,255,255,0.05), inset 0 2px 0 rgba(255,255,255,0.14), 0 0 60px rgba(201,168,76,${0.14 + glow*0.24}), 0 0 120px rgba(120,40,200,${0.1 + glow*0.16})`,
        }}>
          {/* Primary sheen streak */}
          <div className="absolute" style={{
            top: "5%", left: "13%", width: "26%", height: "42%",
            background: "linear-gradient(150deg, rgba(255,255,255,0.28), rgba(255,255,255,0.05), transparent)",
            borderRadius: "50%", transform: "rotate(-16deg)", filter: "blur(1px)",
          }} />
          {/* Secondary highlight */}
          <div className="absolute" style={{
            top: "10%", right: "16%", width: "12%", height: "20%",
            background: "linear-gradient(150deg, rgba(255,255,255,0.16), transparent)",
            borderRadius: "50%",
          }} />
          {/* Apex finial glow */}
          <div className="absolute" style={{
            top: -6, left: "50%", transform: "translateX(-50%)",
            width: 16, height: 16, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,231,150,0.95), rgba(201,168,76,0.4) 60%, transparent)",
            boxShadow: "0 0 18px rgba(255,214,90,0.8)",
          }} />
        </div>
      </div>

      {/* ── GOLD PEDESTAL ── */}
      <div className="relative flex flex-col items-center" style={{ marginTop: -6 }}>
        {/* Top ring / collar where the dome meets the base */}
        <div style={{
          width: W * 0.82, height: 16,
          background: "linear-gradient(180deg, #f3d78a 0%, #c9a84c 40%, #8a6a1e 100%)",
          borderRadius: "6px 6px 4px 4px",
          boxShadow: "0 3px 10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.5)",
        }} />
        {/* Main plinth */}
        <div className="relative flex items-center justify-center" style={{
          width: W * 0.68, height: 30, marginTop: -2,
          background: "linear-gradient(180deg, #241a12 0%, #17110c 100%)",
          border: "1px solid rgba(201,168,76,0.45)",
          borderTop: "none",
          borderRadius: "2px 2px 8px 8px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.6), inset 0 0 18px rgba(201,168,76,0.08)",
        }}>
          {/* Engraved shimmer line */}
          <div style={{
            width: "78%", height: 2,
            background: "linear-gradient(90deg, transparent, rgba(255,214,90,0.7), transparent)",
          }} />
        </div>
        {/* Base foot */}
        <div style={{
          width: W * 0.5, height: 10, marginTop: -1,
          background: "linear-gradient(180deg, #17110c 0%, #0c0906 100%)",
          border: "1px solid rgba(201,168,76,0.22)",
          borderTop: "none",
          borderRadius: "0 0 6px 6px",
        }} />
        {/* Base glow puddle */}
        <div style={{
          width: W * 0.8, height: 6, marginTop: 3,
          background: `radial-gradient(ellipse, rgba(201,168,76,${0.3 + glow*0.4}), transparent 70%)`,
          filter: "blur(2px)",
        }} />
      </div>
    </div>
  );
}

/* ─── ImmersiveCapsule ───────────────────────────────────────────
   Full-height 3D immersive capsule for the studio center panel.
   Memories fly in and orbit the chest; particles stream toward it.
─────────────────────────────────────────────────────────────────── */
function ImmersiveCapsule({
  items, glow, title, recipientName,
}: {
  items: Item[]; glow: number; title: string; recipientName: string;
}) {
  const orbiting = items.filter(it => it.uploaded || it.type === "letter" || it.type === "audio");
  const prevLen = useRef(0);
  const [pulseChest, setPulseChest] = useState(false);

  useEffect(() => {
    if (items.length > prevLen.current) {
      setPulseChest(true);
      const t = setTimeout(() => setPulseChest(false), 750);
      return () => clearTimeout(t);
    }
    prevLen.current = items.length;
  }, [items.length]);

  /* Particles streaming toward the chest */
  const streamPts = useMemo(() =>
    Array.from({ length: 60 }, (_, i) => ({
      id: i,
      angle: (i / 60) * 360,
      r: 180 + Math.random() * 130,
      dur: 1.6 + Math.random() * 2.8,
      delay: (i / 60) * 5,
      size: 1 + Math.random() * 2.2,
      gold: Math.random() > 0.38,
    })), []);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* Dark vignette so chest pops over background */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 50% 52%, rgba(10,5,28,0.78) 0%, rgba(6,3,18,0.38) 48%, transparent 72%)" }} />

      {/* ── Big ambient glow ── */}
      <motion.div
        className="absolute pointer-events-none rounded-full"
        style={{
          width: "75vmin", height: "75vmin",
          background: `radial-gradient(circle, rgba(201,168,76,${
            0.07 + glow * 0.22
          }) 0%, rgba(120,40,200,${
            0.05 + glow * 0.14
          }) 38%, transparent 65%)`,
        }}
        animate={{ scale: [1, 1.12, 1], opacity: [0.8, 1, 0.8] }}
        transition={{ duration: 5, repeat: Infinity }}
      />

      {/* ── 3D tilted orbit platform ring ── */}
      <div
        className="absolute pointer-events-none"
        style={{ transform: "perspective(380px) rotateX(70deg)", bottom: "6%" }}
      >
        <svg width={520} height={130} viewBox="-260 -65 520 130" style={{ overflow: "visible" }}>
          <defs>
            <linearGradient id="iOrbitGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%"   stopColor="#c9a84c" stopOpacity="0.0" />
              <stop offset="22%"  stopColor="#f0b429" stopOpacity="0.75" />
              <stop offset="50%"  stopColor="#ffd86e" stopOpacity="1.0" />
              <stop offset="78%"  stopColor="#f0b429" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#c9a84c" stopOpacity="0.0" />
            </linearGradient>
            <filter id="iRingGlow">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {/* Outer glow halo */}
          <ellipse cx={0} cy={0} rx={250} ry={56} fill="none"
            stroke="#c9a84c" strokeWidth="18" opacity="0.08" filter="url(#iRingGlow)" />
          {/* Main gold ring */}
          <ellipse cx={0} cy={0} rx={248} ry={56} fill="none"
            stroke="url(#iOrbitGrad)" strokeWidth="1.8" />
          {/* Inner subtle ring */}
          <ellipse cx={0} cy={0} rx={224} ry={50} fill="none"
            stroke="rgba(201,168,76,0.22)" strokeWidth="0.7" />
          {/* Dashed outer ring */}
          <ellipse cx={0} cy={0} rx={262} ry={60} fill="none"
            stroke="rgba(201,168,76,0.14)" strokeWidth="1" strokeDasharray="6 14" />
        </svg>
      </div>

      {/* ── Particles streaming toward chest ── */}
      {glow > 0.05 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {streamPts.slice(0, Math.max(8, Math.ceil(glow * 60))).map(p => {
            const sx = Math.cos(p.angle * Math.PI / 180) * p.r;
            const sy = Math.sin(p.angle * Math.PI / 180) * p.r * 0.45;
            return (
              <motion.div key={p.id}
                className="absolute rounded-full"
                style={{
                  width: p.size, height: p.size,
                  background: p.gold ? "#f0b429" : "rgba(170,80,240,0.95)",
                  boxShadow: p.gold ? "0 0 5px #f0b429" : "0 0 5px rgba(160,70,230,0.7)",
                }}
                initial={{ x: sx, y: sy, opacity: 0, scale: 1.2 }}
                animate={{ x: 0, y: -30, opacity: [0, 1, 0.7, 0], scale: [1.2, 0.5, 0] }}
                transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: "easeIn" }}
              />
            );
          })}
        </div>
      )}

      {/* ── THE LUXURY CAPSULE — hero (memories live inside) ── */}
      <motion.div
        className="relative z-30"
        animate={pulseChest ? { scale: [1, 1.06, 0.97, 1.03, 1] } : { y: [0, -12, 0] }}
        transition={
          pulseChest
            ? { duration: 0.65, ease: "easeInOut" }
            : { duration: 6, repeat: Infinity, ease: "easeInOut" }
        }
      >
        <LuxuryCapsule items={items} glow={glow} pulsing={pulseChest} />
      </motion.div>

      {/* ── Engraved title + recipient floating below chest ── */}
      <AnimatePresence>
        {(title || recipientName) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute z-20 text-center pointer-events-none"
            style={{ bottom: "5%" }}
          >
            {title && (
              <motion.div
                className="font-playfair text-2xl italic"
                animate={{ opacity: [0.65, 1, 0.65] }}
                transition={{ duration: 4, repeat: Infinity }}
                style={{ color: "rgba(201,168,76,0.9)", textShadow: "0 0 35px rgba(201,168,76,0.55)" }}
              >
                {title}
              </motion.div>
            )}
            {recipientName && (
              <div
                className="text-[10px] tracking-[0.38em] uppercase mt-2"
                style={{ color: "rgba(255,255,255,0.32)" }}
              >
                Pour {recipientName}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Memory count badge ── */}
      <AnimatePresence>
        {orbiting.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-5 right-5 z-40 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs"
            style={{
              background: "rgba(4,2,14,0.6)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(201,168,76,0.28)",
              color: "#c9a84c",
            }}
          >
            <motion.div
              className="w-1.5 h-1.5 rounded-full bg-[#c9a84c]"
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            {orbiting.length} souvenir{orbiting.length > 1 ? "s" : ""}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── StaticCapsule ─────────────────────────────────────────────
   Static premium capsule cover (rendered art). Replaces the former
   animated 3D capsule. Recipient name is engraved onto the plaque;
   the title floats above the dome.
───────────────────────────────────────────────────────────────── */
function StaticCapsule({
  title, recipientName, count,
}: {
  title: string; recipientName: string; count: number;
}) {
  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* Ambient glow behind the dome */}
      <motion.div
        className="absolute pointer-events-none rounded-full"
        style={{
          width: "70vmin", height: "70vmin",
          background: "radial-gradient(circle, rgba(201,168,76,0.16) 0%, rgba(120,50,190,0.08) 42%, transparent 66%)",
        }}
        animate={{ scale: [1, 1.08, 1], opacity: [0.75, 1, 0.75] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* The rendered capsule art */}
      <motion.div
        className="relative w-full max-w-[860px] mx-auto"
        style={{ aspectRatio: "1668 / 943" }}
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      >
        <Image
          src="/capsule-cover.png"
          alt="Votre capsule souvenir"
          fill
          priority
          draggable={false}
          className="object-contain select-none pointer-events-none"
        />

        {/* Recipient name engraved on the plaque (between "MA CAPSULE" and the heart) */}
        <AnimatePresence>
          {recipientName && (
            <motion.div
              key={recipientName}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute left-0 right-0 text-center pointer-events-none"
              style={{ top: "82.2%" }}
            >
              <span
                className="font-playfair italic"
                style={{
                  color: "#ecd48c",
                  fontSize: "clamp(13px, 1.5vw, 21px)",
                  letterSpacing: "0.02em",
                  textShadow: "0 0 16px rgba(201,168,76,0.55)",
                }}
              >
                {recipientName}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Floating engraved title above the dome */}
      <AnimatePresence>
        {title && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute z-20 text-center pointer-events-none"
            style={{ top: "6%" }}
          >
            <motion.div
              className="font-playfair text-2xl italic"
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 4, repeat: Infinity }}
              style={{ color: "rgba(201,168,76,0.92)", textShadow: "0 0 32px rgba(201,168,76,0.5)" }}
            >
              {title}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Memory count badge */}
      <AnimatePresence>
        {count > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-5 right-5 z-40 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs"
            style={{
              background: "rgba(4,2,14,0.6)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(201,168,76,0.28)",
              color: "#c9a84c",
            }}
          >
            <motion.div
              className="w-1.5 h-1.5 rounded-full bg-[#c9a84c]"
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            {count} souvenir{count > 1 ? "s" : ""}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── LivingCapsule ───────────────────────────────────────────── */
function LivingCapsule({
  items, glow = 0, size = 240, sealing = false,
}: {
  items: Item[]; glow?: number; size?: number; sealing?: boolean;
}) {
  const orb = items.filter(it => it.uploaded || it.type === "letter" || it.type === "audio");
  const half = (size + 140) / 2;
  const r = size * 0.76;

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size + 140, height: size + 140 }}
    >
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: size * 2, height: size * 2,
          background: `radial-gradient(circle, rgba(201,168,76,${0.03 + glow * 0.11}) 0%, rgba(124,63,160,${0.02 + glow * 0.07}) 55%, transparent 70%)`,
        }}
        animate={{ scale: sealing ? [1, 1.7, 0.6] : [1, 1.07, 1], opacity: sealing ? [1, 0] : [0.7, 1, 0.7] }}
        transition={{ duration: sealing ? 1.8 : 6, repeat: sealing ? 0 : Infinity }}
      />
      {glow > 0 && !sealing && (
        <motion.div
          className="absolute rounded-full border border-[#c9a84c]/25"
          style={{ width: size * 1.3, height: size * 1.3 }}
          animate={{ scale: [1, 1.12, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
      )}
      {orb.length > 1 && (
        <svg className="absolute pointer-events-none" style={{ width: size + 140, height: size + 140 }}>
          {orb.map((_, i) => {
            const a1 = (i * 360 / orb.length - 90) * (Math.PI / 180);
            const a2 = ((i + 1) * 360 / orb.length - 90) * (Math.PI / 180);
            return (
              <motion.line key={i}
                x1={half + Math.cos(a1) * r} y1={half + Math.sin(a1) * r}
                x2={half + Math.cos(a2) * r} y2={half + Math.sin(a2) * r}
                stroke="rgba(201,168,76,0.2)" strokeWidth="0.6"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.12 }}
              />
            );
          })}
        </svg>
      )}
      {orb.map((item, i) => {
        const a = (i * 360 / orb.length - 90) * (Math.PI / 180);
        const x = half + Math.cos(a) * r - 22;
        const y = half + Math.sin(a) * r - 22;
        return (
          <motion.div key={item._tempId}
            initial={{ opacity: 0, scale: 0, x: half - 22, y: half - 22 }}
            animate={{ opacity: 1, scale: 1, x, y }}
            transition={{ type: "spring", stiffness: 250, damping: 18, delay: 0.15 }}
            style={{ position: "absolute", left: 0, top: 0, width: 44, height: 44 }}
            className="rounded-full border-2 border-[#c9a84c]/55 overflow-hidden bg-[#06060f] shadow-[0_0_16px_rgba(201,168,76,0.5)]"
          >
            {item.previewUrl
              ? <Image src={item.previewUrl} alt="" fill className="object-cover" />
              : <div className="w-full h-full flex items-center justify-center text-lg">
                  {item.type === "audio" ? "🎙" : item.type === "letter" ? "✉️" : "🎬"}
                </div>}
          </motion.div>
        );
      })}
      <motion.div
        className="relative z-10"
        style={{
          width: size, height: size,
          filter: `drop-shadow(0 0 ${40 + glow * 80}px rgba(201,168,76,${0.35 + glow * 0.5})) drop-shadow(0 0 ${80 + glow * 120}px rgba(124,63,160,${0.15 + glow * 0.2}))`,
        }}
        animate={
          sealing
            ? { scale: [1, 1.1, 0.88, 1.04, 1], rotate: [0, -3, 3, -1, 0] }
            : { y: [0, -10, 0] }
        }
        transition={
          sealing
            ? { duration: 1.8, ease: "easeInOut" }
            : { duration: 5, repeat: Infinity, ease: "easeInOut" }
        }
      >
        <Image src="/capsule-hero.png" alt="Capsule" fill className="object-contain" priority />
      </motion.div>
    </div>
  );
}

/* ─── VoiceRecorder ───────────────────────────────────────────── */
function VoiceRecorder({
  recipientName, opensAtLabel, onSave, onClose,
}: {
  recipientName: string;
  opensAtLabel: string;
  onSave: (blob: Blob) => void;
  onClose: () => void;
}) {
  const MAX_SECONDS = 60;
  const [state, setState] = useState<"idle" | "requesting" | "recording" | "done">("idle");
  const [time, setTime] = useState(0);
  const [bars, setBars] = useState(Array(30).fill(3));
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const blobRef = useRef<Blob | null>(null);

  const start = async () => {
    setError(null);
    setState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const mr = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const b = new Blob(chunksRef.current, { type: mr.mimeType });
        blobRef.current = b;
        setAudioUrl(URL.createObjectURL(b));
        stream.getTracks().forEach(t => t.stop());
        setState("done");
        if (timerRef.current) clearInterval(timerRef.current);
        if (animRef.current) clearInterval(animRef.current);
        setBars(Array(30).fill(3));
      };
      mr.start(100);
      recRef.current = mr;
      setTime(0);
      setState("recording");
      timerRef.current = setInterval(() => setTime(t => {
        const n = t + 1;
        if (n >= MAX_SECONDS) recRef.current?.stop(); // auto-stop at 1 min
        return Math.min(n, MAX_SECONDS);
      }), 1000);
      animRef.current = setInterval(() => setBars(Array(30).fill(0).map(() => 3 + Math.random() * 36)), 75);
    } catch {
      setError("Micro indisponible. Autorisez l'accès ou importez une note vocale.");
      setState("idle");
    }
  };

  const stop = () => recRef.current?.stop();
  const reset = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    blobRef.current = null;
    setTime(0);
    setBars(Array(30).fill(3));
    setError(null);
    setState("idle");
  };
  const save = () => { if (blobRef.current) onSave(blobRef.current); };

  const importNote = () => {
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "audio/*";
    inp.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      if (!file.type.startsWith("audio/")) { setError("Choisissez un fichier audio."); return; }
      if (file.size > 25 * 1024 * 1024) { setError("Fichier trop lourd (25 Mo max)."); return; }
      onSave(file);
    };
    inp.click();
  };
  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6"
      style={{ background: "rgba(3,2,10,0.96)", backdropFilter: "blur(10px)" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      <button onClick={onClose}
        className="absolute top-6 right-6 w-9 h-9 rounded-full border border-white/10 flex items-center justify-center text-gray-500 hover:text-gray-300 hover:border-white/20 transition-all text-xl">
        ×
      </button>
      <div className="max-w-xs w-full space-y-8 text-center">
        <div className="space-y-1">
          <h2 className="font-playfair text-2xl text-white">🎙 Message vocal</h2>
          <p className="text-gray-500 text-sm">
            {recipientName ? <>Pour <span className="text-[#c9a84c]">{recipientName}</span></> : "Votre voix à travers le temps"}
          </p>
          <p className="text-[#c9a84c]/70 text-xs">Enregistrez un souvenir très spécial · 1 min max</p>
        </div>
        <div className="relative flex items-center justify-center h-36">
          <motion.div
            className="absolute rounded-full bg-[#c9a84c] pointer-events-none"
            style={{ width: 100, height: 100, filter: "blur(40px)" }}
            animate={{
              opacity: state === "recording" ? [0.2, 0.55, 0.2] : 0.1,
              scale:   state === "recording" ? [1, 1.35, 1] : 1,
            }}
            transition={{ duration: 1.3, repeat: state === "recording" ? Infinity : 0 }}
          />
          <motion.button
            onClick={state === "idle" ? start : state === "recording" ? stop : undefined}
            disabled={state === "requesting" || state === "done"}
            className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
              state === "recording"
                ? "border-red-400 bg-red-500/10 shadow-[0_0_24px_rgba(239,68,68,0.3)]"
                : state === "done"
                ? "border-emerald-400/60 bg-emerald-500/10"
                : "border-[#c9a84c]/40 bg-[#c9a84c]/5 hover:bg-[#c9a84c]/15 hover:border-[#c9a84c]/70"
            }`}
            whileTap={{ scale: 0.93 }}
          >
            {state === "recording" ? <Square className="w-8 h-8 text-red-400 fill-red-400" /> :
             state === "done"      ? <Check  className="w-8 h-8 text-emerald-400" />          :
                                     <Mic    className="w-8 h-8 text-[#c9a84c]" />}
          </motion.button>
        </div>
        {state === "idle" && (
          <div className="space-y-4">
            <p className="text-gray-500 text-sm">Appuyez pour commencer l&apos;enregistrement</p>
            {error && <p className="text-red-400/80 text-xs">{error}</p>}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-gray-600 text-[11px]">ou</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <motion.button onClick={importNote}
              whileTap={{ scale: 0.97 }}
              className="w-full flex items-center justify-center gap-2 border border-white/12 hover:border-[#c9a84c]/50 text-gray-300 hover:text-white py-3 rounded-xl text-sm transition-colors">
              <Plus className="w-4 h-4 text-[#c9a84c]" /> Importer une note vocale
            </motion.button>
          </div>
        )}
        {state === "requesting" && (
          <p className="text-gray-500 text-sm animate-pulse">Accès au microphone…</p>
        )}
        {state === "recording" && (
          <div className="space-y-4">
            <div className="flex items-end justify-center gap-[2px] h-12">
              {bars.map((h, i) => (
                <motion.div key={i}
                  className="rounded-full bg-gradient-to-t from-[#c9a84c] to-[#f59e0b]"
                  style={{ width: 3 }}
                  animate={{ height: h }}
                  transition={{ duration: 0.07 }}
                />
              ))}
            </div>
            <p className="font-mono text-4xl text-white tabular-nums">
              {fmt(time)}<span className="text-lg text-gray-600"> / 01:00</span>
            </p>
            {opensAtLabel && (
              <p className="text-gray-600 text-xs">Ce message sera entendu le {opensAtLabel}</p>
            )}
            <p className="text-red-400/70 text-xs">Appuyez sur le bouton pour arrêter</p>
          </div>
        )}
        {state === "done" && audioUrl && (
          <div className="space-y-4">
            <div className="bg-white/[0.04] rounded-2xl p-4 border border-white/[0.07]">
              <audio src={audioUrl} controls className="w-full" />
            </div>
            <div className="flex gap-3">
              <motion.button onClick={reset}
                className="flex-1 border border-white/10 text-gray-400 hover:text-white py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
                whileTap={{ scale: 0.97 }}>
                <RotateCcw className="w-4 h-4" /> Recommencer
              </motion.button>
              <motion.button onClick={save}
                className="flex-1 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2"
                whileTap={{ scale: 0.97 }}>
                <Sparkles className="w-4 h-4" /> Préserver
              </motion.button>
            </div>
          </div>
        )}
        {(state === "idle" || state === "requesting") && (
          <button onClick={onClose} className="text-gray-600 hover:text-gray-400 text-sm transition-colors">
            Annuler
          </button>
        )}
      </div>
    </motion.div>
  );
}

/* ─── ParchmentLetter ─────────────────────────────────────────── */
function ParchmentLetter({
  recipientName, onSave, onClose,
}: {
  recipientName: string;
  onSave: (title: string, content: string) => void;
  onClose: () => void;
}) {
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const placeholder = `Chère ${recipientName || "toi"},\n\nJe t'écris depuis le passé, pour que ces mots traversent le temps et te trouvent…\n\n`;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10"
      style={{ background: "rgba(3,2,10,0.92)", backdropFilter: "blur(8px)" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      <motion.div
        className="w-full max-w-lg flex flex-col"
        initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.08 }}
        style={{
          background: "linear-gradient(160deg, #f8f3e4 0%, #ede5ca 60%, #e6dcbf 100%)",
          borderRadius: 3,
          boxShadow: "0 50px 120px rgba(0,0,0,0.8), 0 0 0 1px rgba(201,168,76,0.25)",
          maxHeight: "88vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div className="px-8 pt-7 pb-4 text-center border-b border-[#c9a84c]/25">
          <div className="text-[#9a7a3a] text-[10px] tracking-[0.4em] uppercase mb-2.5 font-semibold">
            ✦ &nbsp; Lettre au futur &nbsp; ✦
          </div>
          <input value={title} onChange={e => setTitle(e.target.value)}
            placeholder="Titre de votre lettre (optionnel)"
            className="w-full bg-transparent text-center placeholder-[#b09060]/50 focus:outline-none text-[#3d2b1f] text-xl italic"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          />
        </div>
        <div className="flex-1 overflow-auto px-8 py-6 min-h-0">
          <textarea value={content} onChange={e => setContent(e.target.value)}
            placeholder={placeholder}
            autoFocus
            className="w-full bg-transparent resize-none focus:outline-none text-[#3d2b1f] placeholder-[#b09060]/40 text-base leading-9 min-h-[260px]"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontStyle: content ? "normal" : "italic",
              lineHeight: "2.25rem",
            }}
          />
        </div>
        <div className="px-8 pb-7 pt-4 border-t border-[#c9a84c]/20 flex gap-3">
          <button onClick={onClose}
            className="px-5 py-3 text-[#9a7a3a] hover:text-[#5a4030] text-sm transition-colors font-medium">
            Annuler
          </button>
          <motion.button
            onClick={() => content.trim() && onSave(title || "Ma lettre", content)}
            disabled={!content.trim()}
            className="flex-1 py-3 rounded text-center font-bold text-[#2a1a08] text-sm disabled:opacity-40 transition-opacity"
            style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)", fontFamily: "inherit" }}
            whileTap={{ scale: 0.97 }}>
            🪶 Sceller cette lettre
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════ */
function CapsuleCreateInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const packageType = searchParams.get("package") || "essentielle";
  const [phase, setPhase] = useState<Phase>("story");
  const [studioStep, setStudioStep] = useState<StudioStep>(1);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [sealData, setSealData] = useState<{ itemCount: number; opensAt: string; price: number } | null>(null);
  const [selectedPayMethod, setSelectedPayMethod] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

  /* Form state */
  const [storyId, setStoryId] = useState("");
  const [title, setTitle] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [opensAt, setOpensAt] = useState("");
  const [selectedYears, setSelectedYears] = useState<number | null>(null);
  const [showCal, setShowCal] = useState(false);

  /* Memories */
  const [items, setItems] = useState<Item[]>([]);
  const pendingAction = useRef<null | (() => void)>(null);

  /* Computed */
  const orbiting = items.filter(it => it.uploaded || it.type === "letter" || it.type === "audio");
  const glow = Math.min(orbiting.length / 6, 1);
  const opensAtLabel = opensAt
    ? new Date(opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    : "";
  const daysUntil = opensAt ? Math.ceil((new Date(opensAt).getTime() - Date.now()) / 86400000) : 0;
  const sealPct = daysUntil > 0 ? Math.max(1, Math.round((1 - daysUntil / (daysUntil + 1)) * 100)) : 0;
  const photoCount  = items.filter(i => i.type === "photo").length;
  const videoCount  = items.filter(i => i.type === "video").length;
  const audioCount  = items.filter(i => i.type === "audio").length;
  const letterCount = items.filter(i => i.type === "letter").length;

  /* ── Story pick ── */
  const pickStory = (id: string) => {
    setStoryId(id);
    const s = STORIES.find(x => x.id === id);
    if (s && !title) setTitle(s.label);
    setPhase("studio");
    setStudioStep(1);
  };

  /* ── Time preset ── */
  const selectYears = (years: number) => {
    if (years === 0) { setShowCal(true); setSelectedYears(0); return; }
    setShowCal(false);
    setSelectedYears(years);
    const d = new Date();
    d.setFullYear(d.getFullYear() + years);
    d.setHours(12, 0, 0, 0);
    const iso = d.toISOString().split("T")[0];
    setOpensAt(iso);
    void persistOpensAt(iso);
  };

  /* ── Persist opensAt to draft (if it exists) ── */
  const persistOpensAt = async (iso: string) => {
    if (!slug || !iso) return;
    try {
      await fetch(`/api/capsules/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opensAt: iso }),
      });
    } catch { /* silent — local state already updated */ }
  };

  /* ── Ensure a draft exists before an action ── */
  const requireDraft = (action: () => void) => {
    if (slug) { action(); return; }
    pendingAction.current = action;
    setOverlay("details");
  };

  /* ── Create draft ── */
  const createDraft = async (): Promise<boolean> => {
    if (!title || !recipientName || !recipientEmail || !senderName || !opensAt) {
      setError("Veuillez compléter tous les champs"); return false;
    }
    if (new Date(opensAt) <= new Date()) { setError("La date doit être dans le futur"); return false; }
    setCreating(true); setError(null);
    try {
      const res = await fetch("/api/capsules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, recipientName, recipientEmail, senderName, opensAt, packageType }),
      });
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setSlug(data.capsule.slug);
      return true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inattendue");
      return false;
    } finally { setCreating(false); }
  };

  /* ── Submit details modal → create draft, then run pending action ── */
  const submitDetails = async () => {
    const ok = await createDraft();
    if (ok) {
      setOverlay(null);
      const act = pendingAction.current;
      pendingAction.current = null;
      if (act) setTimeout(act, 120);
    }
  };

  /* ── Generic media picker (routes through draft requirement) ── */
  const pickFiles = (accept: string, forced?: Item["type"]) =>
    requireDraft(() => {
      const inp = document.createElement("input");
      inp.type = "file"; inp.accept = accept; inp.multiple = true;
      inp.onchange = async (e) => {
        const files = Array.from((e.target as HTMLInputElement).files ?? []);
        for (const f of files)
          await uploadFile(f, forced ?? (f.type.startsWith("video/") ? "video" : "photo"));
      };
      inp.click();
    });

  /* ── Upload file ── */
  const uploadFile = async (file: File, type: Item["type"]) => {
    if (!slug) return;
    const _tempId = `t${Date.now()}${Math.random()}`;
    const previewUrl = type === "photo" ? URL.createObjectURL(file) : undefined;
    setItems(prev => [...prev, { type, title: file.name, previewUrl, uploading: true, _tempId }]);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("type", type);
    try {
      const res = await fetch(`/api/capsules/${slug}/items`, { method: "POST", body: fd });
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data.error);
      setItems(prev => prev.map(it => it._tempId === _tempId
        ? { ...it, uploading: false, uploaded: true, id: data.item?.id } : it));
    } catch {
      setItems(prev => prev.map(it => it._tempId === _tempId ? { ...it, uploading: false } : it));
    }
  };

  /* ── Save voice ── */
  const saveVoice = async (blob: Blob) => {
    setOverlay(null);
    const file = new File([blob], "message-vocal.webm", { type: blob.type });
    await uploadFile(file, "audio");
  };

  /* ── Pick photos/videos ── */
  const pickPhotos = () => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*,video/*"; inp.multiple = true;
    inp.onchange = async (e) => {
      const files = Array.from((e.target as HTMLInputElement).files ?? []);
      for (const f of files) await uploadFile(f, f.type.startsWith("video/") ? "video" : "photo");
    };
    inp.click();
  };

  /* ── Save letter ── */
  const saveLetter = async (letterTitle: string, content: string) => {
    setOverlay(null);
    if (!slug) return;
    const _tempId = `t${Date.now()}${Math.random()}`;
    setItems(prev => [...prev, { type: "letter", title: letterTitle, content, uploading: true, _tempId }]);
    const fd = new FormData();
    fd.append("type", "letter");
    fd.append("title", letterTitle);
    fd.append("content", content);
    try {
      const res = await fetch(`/api/capsules/${slug}/items`, { method: "POST", body: fd });
      const data = await safeJson(res);
      setItems(prev => prev.map(it => it._tempId === _tempId
        ? { ...it, uploading: false, uploaded: true, id: data.item?.id } : it));
    } catch {
      setItems(prev => prev.map(it => it._tempId === _tempId ? { ...it, uploading: false } : it));
    }
  };

  /* ── Next studio step ── */
  const nextStep = async () => {
    setError(null);
    if (studioStep === 1) {
      if (!title || !recipientName || !recipientEmail || !senderName) {
        setError("Veuillez remplir tous les champs"); return;
      }
      if (!opensAt) { setError("Choisissez une date d'ouverture"); return; }
      const ok = await createDraft();
      if (ok) setStudioStep(2);
    } else if (studioStep === 2) {
      setStudioStep(3);
    } else if (studioStep === 3) {
      setStudioStep(4);
    } else {
      await handleSeal();
    }
  };

  /* ── Seal ── */
  const handleSeal = async () => {
    if (!slug) return;
    setError(null);
    const res = await fetch(`/api/capsules/${slug}/lock`, { method: "POST" });
    const data = await safeJson(res);
    if (res.status === 402) {
      // Payment gate — show premium seal checkout
      setSealData({
        itemCount: data.capsule?.itemCount ?? items.filter(i => i.uploaded).length,
        opensAt: data.capsule?.opensAt ?? date ?? "",
        price: data.capsule?.price ?? 59,
      });
      setPaymentRequired(true);
      return;
    }
    if (!res.ok) { setError(data.error ?? "Erreur"); return; }
    setPhase("sealing");
    setTimeout(() => setPhase("sealed"), 5500);
  };

  /* ────────────────────────── RENDER ────────────────────────── */
  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: "#060312" }}>

      {/* ── Global atmospheric background (image 2 aesthetic) ── */}
      <AtmosphericBg />

      <AnimatePresence mode="wait">

        {/* ═══ STORY PICKER ════════════════════════════════════════ */}
        {phase === "story" && (
          <motion.div
            key="story"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-10 flex flex-col items-center justify-start overflow-hidden"          >
            {/* Header */}
            <motion.div
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25, duration: 0.7 }}
              className="text-center mt-14 mb-10 z-10 px-4"
            >
              <div
                className="text-xs tracking-[0.55em] uppercase mb-4 font-medium"
                style={{ color: "#c9a84c", textShadow: "0 0 20px rgba(201,168,76,0.5)" }}
              >
                STARNOMINA
              </div>
              <h1
                className="font-playfair font-bold text-white leading-tight"
                style={{
                  fontSize: "clamp(2.2rem, 5vw, 3.6rem)",
                  textShadow: "0 0 60px rgba(255,255,255,0.15), 0 2px 30px rgba(0,0,0,0.8)",
                }}
              >
                Quelle est votre histoire&nbsp;?
              </h1>
              <p
                className="mt-3 text-sm"
                style={{ color: "rgba(180,160,220,0.7)", textShadow: "0 1px 10px rgba(0,0,0,0.6)" }}
              >
                Choisissez le type de capsule qui vous correspond
              </p>
            </motion.div>

            {/* Story pick buttons — grid on mobile, flex on desktop */}
            <div className="absolute bottom-0 left-0 right-0 pb-8 z-10 px-4">
              <div className="hidden md:flex items-end justify-center gap-2 xl:gap-4">
                {STORIES.map((s, i) => (
                  <motion.button
                    key={s.id}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * i + 0.45, duration: 0.55 }}
                    onClick={() => pickStory(s.id)}
                    className="group flex flex-col items-center"
                    style={{ width: s.featured ? 172 : 134 }}
                    whileHover={{ y: -8, transition: { duration: 0.18 } }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <div
                      className="w-full py-3.5 px-3 rounded-2xl text-center transition-all duration-200 group-hover:scale-[1.03]"
                      style={{
                        background: s.featured
                          ? "rgba(201,168,76,0.16)"
                          : "rgba(4,2,14,0.6)",
                        border: `1px solid rgba(201,168,76,${s.featured ? 0.75 : 0.3})`,
                        backdropFilter: "blur(14px)",
                        boxShadow: s.featured
                          ? "0 0 36px rgba(201,168,76,0.28), 0 0 70px rgba(110,30,180,0.18), inset 0 1px 0 rgba(255,255,255,0.06)"
                          : "0 0 14px rgba(201,168,76,0.07), inset 0 1px 0 rgba(255,255,255,0.03)",
                      }}
                    >
                      <div
                        className="font-bold tracking-[0.13em] uppercase leading-tight"
                        style={{
                          fontSize: s.featured ? "13px" : "10.5px",
                          color: s.featured ? "#ffd86e" : "#c9a84c",
                          textShadow: `0 0 18px rgba(201,168,76,${s.featured ? 0.9 : 0.45})`,
                        }}
                      >
                        {s.label}
                      </div>
                      <div
                        className="mt-1 leading-snug"
                        style={{ fontSize: "9px", color: "rgba(180,160,210,0.65)" }}
                      >
                        {s.sub.replace("\n", " ")}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
              {/* Mobile: scrollable grid */}
              <div className="grid grid-cols-2 gap-2.5 md:hidden max-h-[45vh] overflow-y-auto pb-2">
                {STORIES.map((s, i) => (
                  <motion.button
                    key={s.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06 * i + 0.3, duration: 0.4 }}
                    onClick={() => pickStory(s.id)}
                    className={`group flex flex-col items-center py-4 px-3 rounded-2xl text-center transition-all ${s.featured ? 'col-span-2' : ''}`}
                    style={{
                      background: s.featured ? "rgba(201,168,76,0.12)" : "rgba(4,2,14,0.7)",
                      border: `1px solid rgba(201,168,76,${s.featured ? 0.6 : 0.25})`,
                      backdropFilter: "blur(14px)",
                    }}
                    whileTap={{ scale: 0.96 }}
                  >
                    <span className="text-2xl mb-1">{s.emoji}</span>
                    <span className="font-bold tracking-wide uppercase text-[11px]" style={{ color: s.featured ? "#ffd86e" : "#c9a84c" }}>
                      {s.label}
                    </span>
                    <span className="text-[9px] mt-0.5 leading-tight" style={{ color: "rgba(180,160,210,0.6)" }}>
                      {s.sub.replace("\n", " ")}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══ STUDIO ══════════════════════════════════════════════ */}
        {phase === "studio" && (
          <motion.div
            key="studio"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-10 overflow-y-auto"
          >
            {/* Full-bleed capsule cover scene — the centerpiece background.
                object-contain inside an aspect-locked wrapper so the WHOLE capsule
                (dome + base plaque) is always entirely visible and centered. */}
            <div className="fixed inset-0 pointer-events-none flex items-center justify-center overflow-hidden"
              style={{ background: "#03010a" }}>
              <div
                className="relative"
                style={{
                  width: "min(100vw, calc(100vh * 1668 / 943))",
                  aspectRatio: "1668 / 943",
                }}
              >
                <Image
                  src="/capsule-cover.png"
                  alt="Votre capsule souvenir"
                  fill
                  priority
                  className="object-contain object-center"
                  sizes="100vw"
                />
                {/* Recipient name engraved on the plaque (tracks the image) */}
                <AnimatePresence>
                  {recipientName && (
                    <motion.div
                      key={recipientName}
                      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="absolute -translate-x-1/2 text-center whitespace-nowrap"
                      style={{ top: "78.5%", left: "50%" }}
                    >
                      <span className="font-playfair"
                        style={{ color: "#e9cd7f", fontSize: "clamp(9px,0.95vw,15px)", letterSpacing: "0.12em", textShadow: "0 0 14px rgba(201,168,76,0.5)" }}>
                        {recipientName.toUpperCase()}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              {/* Side scrims so the left/right cards stay legible over the scene */}
              <div className="absolute inset-0" style={{
                background: "linear-gradient(90deg, rgba(3,1,10,0.92) 0%, rgba(3,1,10,0.5) 20%, transparent 38%, transparent 62%, rgba(3,1,10,0.5) 80%, rgba(3,1,10,0.92) 100%)",
              }} />
              {/* Bottom scrim for the Continuer button */}
              <div className="absolute inset-x-0 bottom-0 h-40" style={{
                background: "linear-gradient(180deg, transparent, rgba(3,1,10,0.85))",
              }} />
            </div>

            {/* Minimal brand corner */}
            <Link
              href="/"
              className="fixed top-5 left-6 z-30 font-playfair font-bold text-lg"
              style={{ color: "#c9a84c", textShadow: "0 0 20px rgba(201,168,76,0.4)" }}
            >
              StarNomina
            </Link>

            <div className="relative min-h-screen w-full max-w-[1600px] mx-auto px-4 md:px-8 pt-16 md:pt-14 pb-36
                            grid grid-cols-1 xl:grid-cols-[minmax(320px,380px)_1fr_minmax(320px,380px)] gap-6 xl:gap-4 items-start">

              {/* ───────── LEFT COLUMN — Memories ───────── */}
              <div className="order-2 xl:order-1 space-y-4">
                <div>
                  <h1 className="font-playfair font-bold text-white leading-tight"
                      style={{ fontSize: "clamp(1.8rem,2.4vw,2.6rem)", textShadow: "0 2px 30px rgba(0,0,0,0.7)" }}>
                    Remplissez votre{" "}
                    <span style={{ color: "#e6c25e", textShadow: "0 0 30px rgba(201,168,76,0.5)" }}>Capsule</span>
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed max-w-sm" style={{ color: "rgba(190,175,215,0.75)" }}>
                    Ajoutez vos souvenirs les plus précieux. Chaque élément sera préservé dans le temps, comme une étoile dans l&apos;univers.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { icon: ImageIcon, color: "#a855f7", title: "Photos & Images",    sub: "Vos moments capturés",      count: photoCount,  onClick: () => pickFiles("image/*", "photo") },
                    { icon: Video,     color: "#3b82f6", title: "Vidéos",             sub: "Vos vidéos souvenirs",      count: videoCount,  onClick: () => pickFiles("video/*", "video") },
                    { icon: Mic,       color: "#14b8a6", title: "Messages vocaux",    sub: "Vos voix, vos mots",        count: audioCount,  onClick: () => requireDraft(() => setOverlay("voice")) },
                    { icon: FileText,  color: "#c9a84c", title: "Lettres & Textes",   sub: "Vos lettres, vos pensées",  count: letterCount, onClick: () => requireDraft(() => setOverlay("letter")) },
                    { icon: Star,      color: "#c07be0", title: "Objets symboliques", sub: "Vos objets significatifs",  count: 0,           onClick: () => pickFiles("image/*", "photo") },
                  ].map((c, i) => (
                    <motion.button
                      key={c.title}
                      onClick={c.onClick}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 * i + 0.1 }}
                      whileHover={{ scale: 1.015, y: -2 }}
                      whileTap={{ scale: 0.985 }}
                      className="w-full flex items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left transition-all group"
                      style={{
                        background: "rgba(10,6,26,0.72)",
                        border: "1px solid rgba(201,168,76,0.14)",
                        backdropFilter: "blur(14px)",
                        boxShadow: "0 6px 24px rgba(0,0,0,0.35)",
                      }}
                    >
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: `${c.color}22`, border: `1px solid ${c.color}55` }}>
                        <c.icon className="w-5 h-5" style={{ color: c.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-white text-sm font-semibold">{c.title}</div>
                        <div className="text-[11px]" style={{ color: "rgba(180,165,205,0.55)" }}>{c.sub}</div>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <span className="text-[11px]" style={{ color: "#c9a84c" }}>
                          {c.count} élément{c.count > 1 ? "s" : ""}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 mt-0.5 text-gray-600 group-hover:text-[#c9a84c] transition-colors" />
                      </div>
                    </motion.button>
                  ))}

                  {/* Dashed add card */}
                  <motion.button
                    onClick={() => pickFiles("image/*,video/*")}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full flex items-center gap-3.5 rounded-2xl px-4 py-4 text-left transition-all"
                    style={{ border: "1.5px dashed rgba(201,168,76,0.35)", background: "rgba(201,168,76,0.06)", backdropFilter: "blur(6px)" }}
                  >
                    <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ border: "1.5px solid rgba(201,168,76,0.5)" }}>
                      <Plus className="w-5 h-5 text-[#c9a84c]" />
                    </div>
                    <div className="flex-1">
                      <div className="text-white text-sm font-semibold">Ajouter d&apos;autres souvenirs</div>
                      <div className="text-[11px]" style={{ color: "rgba(180,165,205,0.55)" }}>Glissez vos fichiers ici ou cliquez pour parcourir</div>
                    </div>
                  </motion.button>
                </div>
              </div>

              {/* ───────── CENTER — spacer (capsule scene shows through from background) ───────── */}
              <div className="hidden xl:block order-1 xl:order-2" aria-hidden="true" />

              {/* ───────── RIGHT COLUMN — Date / Countdown / Timeline / Quote ───────── */}
              <div className="order-3 space-y-4">

                {/* Date d'ouverture */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}
                  className="rounded-2xl p-4"
                  style={{ background: "rgba(10,6,26,0.72)", border: "1px solid rgba(201,168,76,0.14)", backdropFilter: "blur(14px)" }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Calendar className="w-4 h-4 text-[#c9a84c]" />
                    <h3 className="text-white text-sm font-semibold">Date d&apos;ouverture</h3>
                  </div>
                  <p className="text-[11px] mb-3" style={{ color: "rgba(180,165,205,0.55)" }}>
                    Choisissez le moment où votre capsule sera révélée.
                  </p>
                  <button
                    onClick={() => setOverlay("date")}
                    className="w-full flex items-center gap-3 rounded-xl px-3.5 py-3 transition-colors hover:border-[#c9a84c]/40"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                  >
                    <Calendar className="w-4 h-4 text-[#c9a84c] flex-shrink-0" />
                    <span className="flex-1 text-left text-sm" style={{ color: opensAt ? "#fff" : "rgba(180,165,205,0.5)" }}>
                      {opensAtLabel || "Choisir une date"}
                    </span>
                    <Pencil className="w-3.5 h-3.5 text-gray-500" />
                  </button>
                </motion.div>

                {/* Compte à rebours */}
                {opensAt && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
                    className="rounded-2xl p-4"
                    style={{ background: "rgba(10,6,26,0.72)", border: "1px solid rgba(201,168,76,0.14)", backdropFilter: "blur(14px)" }}
                  >
                    <h3 className="text-white text-sm font-semibold mb-3">Compte à rebours</h3>
                    <CountdownRow targetDate={opensAt} />
                  </motion.div>
                )}

                {/* Timeline */}
                {opensAt && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}
                    className="rounded-2xl p-4"
                    style={{ background: "rgba(10,6,26,0.72)", border: "1px solid rgba(201,168,76,0.14)", backdropFilter: "blur(14px)" }}
                  >
                    <Timeline opensAt={opensAt} opensAtLabel={opensAtLabel} />
                  </motion.div>
                )}

                {/* Quote */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
                  className="rounded-2xl p-4 relative overflow-hidden"
                  style={{ background: "rgba(201,168,76,0.08)", border: "1px solid rgba(201,168,76,0.2)", backdropFilter: "blur(14px)" }}
                >
                  <Quote className="w-5 h-5 text-[#c9a84c]/60 mb-2" />
                  <p className="font-playfair italic text-sm leading-relaxed" style={{ color: "rgba(230,215,180,0.9)" }}>
                    « Le futur vous dira merci pour les souvenirs que vous avez choisis de préserver. »
                  </p>
                  <Sparkles className="w-3.5 h-3.5 text-[#c9a84c] absolute bottom-3 right-3" />
                </motion.div>
              </div>
            </div>

            {/* ───────── BOTTOM — Continue ───────── */}
            <div className="fixed bottom-0 left-0 right-0 z-30 flex flex-col items-center gap-1.5 pb-6 pt-12 pointer-events-none">
              {error && <p className="text-red-400/80 text-xs pointer-events-auto">{error}</p>}
              <motion.button
                onClick={() => (slug ? setOverlay("review") : requireDraft(() => setOverlay("review")))}
                disabled={creating}
                whileHover={{ scale: creating ? 1 : 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="pointer-events-auto flex items-center gap-2 font-bold text-black px-10 py-3.5 rounded-full text-sm disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #d9b458, #f0c060)", boxShadow: "0 0 40px rgba(201,168,76,0.4)" }}
              >
                {creating ? <><Sparkles className="w-4 h-4 animate-spin" /> Création…</> : <>Continuer <ArrowRight className="w-4 h-4" /></>}
              </motion.button>
              <p className="text-[11px] pointer-events-none" style={{ color: "rgba(180,165,205,0.5)" }}>
                Étape suivante : sceller votre capsule
              </p>
            </div>
          </motion.div>
        )}

        {/* ═══ SEALING CEREMONY ════════════════════════════════════ */}
        {phase === "sealing" && (
          <motion.div
            key="sealing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-10 flex flex-col items-center justify-center overflow-hidden"
          >
            {[0, 1, 2, 3].map(i => (
              <motion.div key={i}
                className="absolute rounded-full border border-[#c9a84c]/30 pointer-events-none"
                initial={{ width: 180, height: 180, opacity: 0.9 }}
                animate={{ width: 180 + i * 220, height: 180 + i * 220, opacity: 0 }}
                transition={{ duration: 2.5, delay: i * 0.5, repeat: Infinity, ease: "easeOut" }}
              />
            ))}
            {[0, 1].map(i => (
              <motion.div key={`p${i}`}
                className="absolute rounded-full border border-[#7c3fa0]/25 pointer-events-none"
                initial={{ width: 200, height: 200, opacity: 0.7 }}
                animate={{ width: 200 + i * 300, height: 200 + i * 300, opacity: 0 }}
                transition={{ duration: 3, delay: i * 0.7 + 0.3, repeat: Infinity, ease: "easeOut" }}
              />
            ))}
            <LivingCapsule items={items} glow={1} size={360} sealing={true} />
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
              className="text-center mt-10 space-y-3"
            >
              <motion.p
                className="font-playfair text-2xl md:text-3xl text-white"
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              >
                Vos souvenirs sont gravés dans le temps…
              </motion.p>
              <p className="text-sm" style={{ color: "rgba(201,168,76,0.8)" }}>
                Cette capsule s&apos;ouvrira le {opensAtLabel}
              </p>
            </motion.div>
          </motion.div>
        )}

        {/* ═══ SEALED — Redirect to capsule dashboard ════════════ */}
        {phase === "sealed" && slug && (
          <motion.div
            key="sealed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#020108]"
            onAnimationComplete={() => {
              setTimeout(() => router.push("/dashboard/capsules"), 1500);
            }}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="text-center space-y-4"
            >
              <div className="text-5xl">✨</div>
              <h2 className="text-2xl font-bold text-white">Capsule scellée</h2>
              <p className="text-gray-400 text-sm">Redirection vers votre sanctuaire…</p>
            </motion.div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* ═══ PREMIUM PAYMENT EXPERIENCE — Digital activation ═══ */}
      <AnimatePresence>
        {paymentRequired && !paymentConfirmed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] flex items-start justify-center bg-black/85 overflow-y-auto py-8 px-4"
          >
            <motion.div
              initial={{ scale: 0.92, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-lg rounded-3xl border border-white/[0.08] overflow-hidden"
              style={{ background: "linear-gradient(180deg, #0c0a1a 0%, #060412 100%)" }}
            >
              {/* Top accent */}
              <div className="h-[2px] bg-gradient-to-r from-transparent via-[#c9a84c] to-transparent" />

              <div className="p-6 md:p-8">
                {/* Header */}
                <div className="text-center mb-6">
                  <div className="w-14 h-14 mx-auto mb-4 rounded-full flex items-center justify-center border border-[#c9a84c]/30"
                    style={{ background: "radial-gradient(circle, rgba(201,168,76,0.12), transparent 70%)" }}>
                    <Lock className="w-6 h-6 text-[#c9a84c]" />
                  </div>
                  <h3 className="text-white text-xl font-bold mb-1">Activer votre Capsule</h3>
                  <p className="text-gray-500 text-sm">
                    Préservation sécurisée jusqu&apos;au{" "}
                    <span className="text-[#c9a84c]">
                      {sealData?.opensAt ? new Date(sealData.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—"}
                    </span>
                  </p>
                </div>

                {/* Capsule Summary */}
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 mb-5">
                  <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-medium mb-2">Votre capsule contient</p>
                  <p className="text-white text-sm font-medium">{sealData?.itemCount ?? 0} souvenirs préservés</p>
                </div>

                {/* Payment Methods */}
                <p className="text-xs text-gray-500 uppercase tracking-[0.15em] font-medium mb-3">Méthode de paiement</p>
                <div className="space-y-2.5 mb-5">
                  {[
                    { id: "d17", name: "D17", desc: "Paiement mobile rapide et sécurisé", logo: "/images/pay/D17.png" },
                    { id: "flouci", name: "Flouci", desc: "Paiement instantané via portefeuille mobile", logo: "/images/pay/flouci.png" },
                    { id: "virement", name: "Virement Bancaire", desc: "Paiement sécurisé via votre banque", logo: "/images/pay/BTE.jpg" },
                  ].map(m => (
                    <button
                      key={m.id}
                      onClick={() => setSelectedPayMethod(m.id)}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left ${
                        selectedPayMethod === m.id
                          ? "border-[#c9a84c]/50 bg-[#c9a84c]/[0.06]"
                          : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.15]"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-lg bg-white/[0.06] flex items-center justify-center flex-shrink-0 overflow-hidden">
                        <img src={m.logo} alt={m.name} className="w-8 h-8 object-contain" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold">{m.name}</p>
                        <p className="text-gray-500 text-[11px]">{m.desc}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        selectedPayMethod === m.id ? "border-[#c9a84c] bg-[#c9a84c]" : "border-white/20"
                      }`}>
                        {selectedPayMethod === m.id && <div className="w-2 h-2 rounded-full bg-black" />}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Payment Instructions */}
                {selectedPayMethod && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 mb-5"
                  >
                    {selectedPayMethod === "d17" && (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-400">Numéro D17 :</p>
                        <p className="text-white text-lg font-bold font-mono">54 059 246</p>
                        <p className="text-xs text-gray-400 mt-2">Référence :</p>
                        <p className="text-[#c9a84c] text-sm font-mono font-medium">{slug ?? "—"}</p>
                        <p className="text-gray-500 text-[11px] mt-3 leading-relaxed">
                          Après votre paiement, notre équipe vérifiera la transaction et activera votre capsule.
                        </p>
                      </div>
                    )}
                    {selectedPayMethod === "flouci" && (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-400">Numéro Flouci :</p>
                        <p className="text-white text-lg font-bold font-mono">54 059 246</p>
                        <p className="text-xs text-gray-400 mt-2">Référence :</p>
                        <p className="text-[#c9a84c] text-sm font-mono font-medium">{slug ?? "—"}</p>
                        <p className="text-gray-500 text-[11px] mt-3 leading-relaxed">
                          Après réception de votre paiement, notre équipe finance procédera à la validation et à l&apos;activation de votre capsule.
                        </p>
                      </div>
                    )}
                    {selectedPayMethod === "virement" && (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-400">RIB :</p>
                        <p className="text-white text-sm font-bold font-mono">24 031 170 0022 511101 34</p>
                        <p className="text-xs text-gray-400 mt-2">Référence :</p>
                        <p className="text-[#c9a84c] text-sm font-mono font-medium">{slug ?? "—"}</p>
                        <p className="text-gray-500 text-[11px] mt-3 leading-relaxed">
                          Veuillez indiquer votre référence de commande lors du virement. L&apos;activation de votre capsule sera effectuée après confirmation du paiement.
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Security */}
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center mb-5">
                  {[
                    "Données protégées",
                    "Capsule conservée",
                    "Validation humaine",
                  ].map(s => (
                    <span key={s} className="text-[10px] text-gray-500 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/60" />{s}
                    </span>
                  ))}
                </div>

                {/* Price + CTA */}
                <div className="flex items-center justify-between mb-4 px-1">
                  <span className="text-gray-400 text-sm">Total</span>
                  <div>
                    <span className="text-2xl font-bold text-white">{sealData?.price ?? 19}</span>
                    <span className="text-sm text-gray-400 ml-1">TND</span>
                  </div>
                </div>

                <button
                  disabled={!selectedPayMethod}
                  onClick={() => {
                    // Confirm payment and seal
                    fetch(`/api/capsules/${slug}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ paymentMethod: selectedPayMethod }),
                    }).then(() => {
                      setPaymentConfirmed(true);
                    });
                  }}
                  className="w-full py-4 rounded-2xl text-base font-bold text-black transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-[0_0_40px_rgba(201,168,76,0.3)]"
                  style={{ background: selectedPayMethod ? "linear-gradient(135deg, #c9a84c, #f0b429)" : "rgba(201,168,76,0.3)" }}
                >
                  Activer ma Capsule — {sealData?.price ?? 19} TND
                </button>

                <button
                  onClick={() => { setPaymentRequired(false); setSelectedPayMethod(null); }}
                  className="w-full py-3 mt-2 text-sm text-gray-500 hover:text-white transition-colors"
                >
                  Revenir plus tard
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* ═══ PAYMENT CONFIRMATION MODAL ═══ */}
        {paymentConfirmed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[310] flex items-center justify-center bg-black/85 px-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-md rounded-3xl border border-[#c9a84c]/20 p-8 text-center"
              style={{ background: "linear-gradient(180deg, #0c0a1a, #060412)" }}
            >
              <div className="w-16 h-16 mx-auto mb-5 rounded-full flex items-center justify-center bg-emerald-500/10 border border-emerald-500/20">
                <span className="text-2xl">✓</span>
              </div>
              <h3 className="text-white text-xl font-bold mb-2">Paiement en cours de vérification</h3>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 my-5">
                <p className="text-xs text-gray-400 mb-1">Référence :</p>
                <p className="text-[#c9a84c] font-mono font-bold">{slug}</p>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed mb-6">
                Notre équipe vérifiera votre transaction dans les meilleurs délais. Vous recevrez un email dès l&apos;activation de votre capsule.
              </p>
              <button
                onClick={() => {
                  setPaymentRequired(false);
                  setPaymentConfirmed(false);
                  setPhase("sealing");
                  setTimeout(() => setPhase("sealed"), 5500);
                }}
                className="w-full py-3.5 rounded-xl text-sm font-bold text-black"
                style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}
              >
                Terminé
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ OVERLAYS ══════════════════════════════════════════════ */}
      <AnimatePresence>
        {overlay === "voice" && (
          <VoiceRecorder
            recipientName={recipientName}
            opensAtLabel={opensAtLabel}
            onSave={saveVoice}
            onClose={() => setOverlay(null)}
          />
        )}
        {overlay === "letter" && (
          <ParchmentLetter
            recipientName={recipientName}
            onSave={saveLetter}
            onClose={() => setOverlay(null)}
          />
        )}

        {/* ── Details setup modal ── */}
        {overlay === "details" && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
            style={{ background: "rgba(3,2,10,0.9)", backdropFilter: "blur(10px)" }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="w-full max-w-md rounded-3xl p-6 md:p-7 space-y-4 my-8"
              initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              style={{ background: "rgba(12,7,28,0.97)", border: "1px solid rgba(201,168,76,0.25)", boxShadow: "0 40px 100px rgba(0,0,0,0.7)" }}>
              <div className="text-center">
                <div className="text-[10px] tracking-[0.4em] uppercase mb-1.5" style={{ color: "#c9a84c" }}>Avant de commencer</div>
                <h2 className="font-playfair text-2xl text-white font-bold">Les détails de votre capsule</h2>
              </div>
              {([
                { label: "Titre de la capsule",    val: title,          set: setTitle,          ph: "Notre amour éternel…", type: "text"  },
                { label: "Prénom du destinataire", val: recipientName,  set: setRecipientName,  ph: "Sarah, Léa…",          type: "text"  },
                { label: "Email du destinataire",  val: recipientEmail, set: setRecipientEmail, ph: "sarah@email.com",      type: "email" },
                { label: "Votre prénom",           val: senderName,     set: setSenderName,     ph: "Votre prénom",         type: "text"  },
              ] as { label: string; val: string; set: (v: string) => void; ph: string; type: string }[]).map(f => (
                <div key={f.label} className="space-y-1">
                  <label className="text-gray-500 text-[10px] tracking-widest uppercase">{f.label}</label>
                  <input value={f.val} onChange={e => f.set(e.target.value)} type={f.type} placeholder={f.ph}
                    className="w-full border border-white/[0.1] focus:border-[#c9a84c]/50 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 focus:outline-none text-sm transition-colors"
                    style={{ background: "rgba(255,255,255,0.04)" }} />
                </div>
              ))}
              <div className="space-y-2">
                <label className="text-gray-500 text-[10px] tracking-widest uppercase">Date d&apos;ouverture</label>
                <div className="grid grid-cols-4 gap-2">
                  {TIME_OPTS.map(opt => (
                    <button key={opt.label} onClick={() => selectYears(opt.years)}
                      className={`rounded-xl border py-2 text-xs font-medium transition-all ${
                        (selectedYears === opt.years && opt.years > 0) || (opt.years === 0 && showCal)
                          ? "border-[#c9a84c]/60 text-[#c9a84c]" : "border-white/[0.08] text-gray-400 hover:text-white"
                      }`}
                      style={{ background: (selectedYears === opt.years && opt.years > 0) || (opt.years === 0 && showCal) ? "rgba(201,168,76,0.1)" : "rgba(255,255,255,0.03)" }}>
                      {opt.label}
                    </button>
                  ))}
                </div>
                {showCal && <div className="flex justify-center pt-1"><ElegantCalendar value={opensAt} onChange={setOpensAt} /></div>}
                {opensAt && <div className="text-center text-[#c9a84c] text-xs">{opensAtLabel}</div>}
              </div>
              {error && <p className="text-red-400/80 text-xs text-center">{error}</p>}
              <div className="flex gap-3 pt-1">
                <button onClick={() => { setOverlay(null); pendingAction.current = null; setError(null); }}
                  className="px-5 py-3 text-gray-400 hover:text-white text-sm transition-colors">Annuler</button>
                <motion.button onClick={submitDetails} disabled={creating} whileTap={{ scale: 0.97 }}
                  className="flex-1 py-3 rounded-xl font-bold text-black text-sm disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: "linear-gradient(135deg,#d9b458,#f0c060)" }}>
                  {creating ? <><Sparkles className="w-4 h-4 animate-spin" /> Création…</> : "Créer ma capsule"}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* ── Date picker modal ── */}
        {overlay === "date" && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(3,2,10,0.9)", backdropFilter: "blur(10px)" }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="w-full max-w-sm rounded-3xl p-6 space-y-4"
              initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              style={{ background: "rgba(12,7,28,0.97)", border: "1px solid rgba(201,168,76,0.25)", boxShadow: "0 40px 100px rgba(0,0,0,0.7)" }}>
              <h2 className="font-playfair text-xl text-white font-bold text-center">Date d&apos;ouverture</h2>
              <div className="grid grid-cols-4 gap-2">
                {TIME_OPTS.map(opt => (
                  <button key={opt.label} onClick={() => selectYears(opt.years)}
                    className={`rounded-xl border py-2 text-xs font-medium transition-all ${
                      (selectedYears === opt.years && opt.years > 0) || (opt.years === 0 && showCal)
                        ? "border-[#c9a84c]/60 text-[#c9a84c]" : "border-white/[0.08] text-gray-400 hover:text-white"
                    }`}
                    style={{ background: (selectedYears === opt.years && opt.years > 0) || (opt.years === 0 && showCal) ? "rgba(201,168,76,0.1)" : "rgba(255,255,255,0.03)" }}>
                    {opt.label}
                  </button>
                ))}
              </div>
              {showCal && <div className="flex justify-center"><ElegantCalendar value={opensAt} onChange={(v) => { setOpensAt(v); void persistOpensAt(v); }} /></div>}
              {opensAt && <div className="text-center text-[#c9a84c] text-sm">{opensAtLabel}</div>}
              <button onClick={() => setOverlay(null)}
                className="w-full py-3 rounded-xl font-bold text-black text-sm"
                style={{ background: "linear-gradient(135deg,#d9b458,#f0c060)" }}>
                Confirmer
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* ── Review / seal modal ── */}
        {overlay === "review" && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
            style={{ background: "rgba(3,2,10,0.9)", backdropFilter: "blur(10px)" }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="w-full max-w-md rounded-3xl p-6 md:p-7 space-y-4 my-8"
              initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              style={{ background: "rgba(12,7,28,0.97)", border: "1px solid rgba(201,168,76,0.25)", boxShadow: "0 40px 100px rgba(0,0,0,0.7)" }}>
              <div className="text-center">
                <Lock className="w-7 h-7 text-[#c9a84c] mx-auto mb-2" />
                <h2 className="font-playfair text-2xl text-white font-bold">Sceller votre capsule</h2>
                <p className="text-gray-500 text-xs mt-1">Vérifiez avant de sceller pour l&apos;éternité</p>
              </div>
              <div className="space-y-2">
                {([
                  { l: "Titre",         v: title },
                  { l: "Pour",          v: recipientName },
                  { l: "De la part de", v: senderName },
                  { l: "Email",         v: recipientEmail },
                  { l: "S'ouvre le",    v: opensAtLabel },
                  { l: "Souvenirs",     v: `${items.length} préservé${items.length > 1 ? "s" : ""}` },
                ] as { l: string; v: string }[]).map(r => (
                  <div key={r.l} className="flex justify-between items-center px-4 py-2.5 rounded-xl border border-white/[0.06]"
                    style={{ background: "rgba(255,255,255,0.03)" }}>
                    <span className="text-gray-500 text-xs">{r.l}</span>
                    <span className="text-white text-sm font-medium text-right">{r.v || "—"}</span>
                  </div>
                ))}
              </div>
              <p className="text-gray-600 text-[11px] text-center leading-relaxed">
                Cette action est définitive. La capsule sera transmise à{" "}
                <span className="text-[#c9a84c]">{recipientEmail}</span> le {opensAtLabel}.
              </p>
              {error && <p className="text-red-400/80 text-xs text-center">{error}</p>}
              <div className="flex gap-3">
                <button onClick={() => setOverlay(null)}
                  className="px-5 py-3 text-gray-400 hover:text-white text-sm transition-colors">Retour</button>
                <motion.button onClick={() => { setOverlay(null); handleSeal(); }} whileTap={{ scale: 0.97 }}
                  className="flex-1 py-3 rounded-xl font-bold text-black text-sm flex items-center justify-center gap-2"
                  style={{ background: "linear-gradient(135deg,#d9b458,#f0c060)", boxShadow: "0 0 30px rgba(201,168,76,0.35)" }}>
                  <Lock className="w-4 h-4" /> Sceller pour l&apos;éternité
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function CapsuleCreate() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 bg-[#060312] flex items-center justify-center">
        <Sparkles className="w-8 h-8 text-[#c9a84c] animate-spin" />
      </div>
    }>
      <CapsuleCreateInner />
    </Suspense>
  );
}
