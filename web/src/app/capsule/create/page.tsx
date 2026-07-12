"use client";

/* ─── Imports ─────────────────────────────────────────────────── */
import { useState, useRef, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock, Mic, Square, RotateCcw, Sparkles, Check, ArrowRight,
  Heart, Shield, Gift, HelpCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import ElegantCalendar from "@/components/ElegantCalendar";

/* ─── Types ───────────────────────────────────────────────────── */
type Phase      = "story" | "studio" | "sealing" | "sealed";
type StudioStep = 1 | 2 | 3 | 4;
type Overlay    = "voice" | "letter" | null;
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

/* ─── CSSChest ────────────────────────────────────────────────────
   Pure CSS animated treasure chest — no image file needed.
   Floats seamlessly inside the immersive space.
─────────────────────────────────────────────────────────────────── */
function CSSChest({ glow, pulsing }: { glow: number; pulsing: boolean }) {
  const g = Math.min(0.45 + glow * 0.55, 1);
  const starDots: [number, number][] = [[18,25],[35,18],[52,30],[68,22],[82,38],[28,55],[60,50],[75,65]];
  const bodyDots: [number, number][] = [[18,52],[32,38],[55,65],[72,45],[85,60]];
  return (
    <div className="relative flex flex-col items-center" style={{ width: 240, height: 270 }}>
      {/* Back glow */}
      <div className="absolute inset-[-25%] rounded-full pointer-events-none" style={{
        background: `radial-gradient(circle, rgba(201,168,76,${0.18 + glow * 0.38}) 0%, rgba(110,30,190,${0.1 + glow * 0.18}) 45%, transparent 70%)`,
        filter: "blur(18px)",
      }} />
      {/* Lid */}
      <div className="absolute" style={{
        top: "10%", left: "50%", transform: "translateX(-50%)",
        width: 196, height: 82,
        background: "linear-gradient(160deg, #1e0e3c 0%, #110820 60%, #0a0518 100%)",
        borderRadius: "98px 98px 6px 6px",
        border: `1.5px solid rgba(201,168,76,${g * 0.88})`,
        boxShadow: `0 -4px 28px rgba(201,168,76,${g * 0.22}), inset 0 0 30px rgba(201,168,76,0.04), inset 0 1px 0 rgba(255,255,255,0.06)`,
        overflow: "hidden",
      }}>
        <div className="absolute" style={{ top: "14%", left: "18%", width: "28%", height: "42%", background: "linear-gradient(135deg, rgba(255,255,255,0.10), transparent)", borderRadius: "50%" }} />
        {starDots.map(([x, y], i) => (
          <div key={i} className="absolute rounded-full bg-[#c9a84c]" style={{ left: `${x}%`, top: `${y}%`, width: 2, height: 2, opacity: 0.22 + glow * 0.45, boxShadow: `0 0 3px rgba(201,168,76,0.6)` }} />
        ))}
      </div>
      {/* Body */}
      <div className="absolute" style={{
        top: "43%", left: "50%", transform: "translateX(-50%)",
        width: 196, height: 128,
        background: "linear-gradient(180deg, #150a2a 0%, #09041a 55%, #060210 100%)",
        border: `1.5px solid rgba(201,168,76,${g * 0.88})`,
        borderRadius: "3px 3px 14px 14px",
        boxShadow: `0 14px 55px rgba(0,0,0,0.85), 0 0 22px rgba(201,168,76,${g * 0.18})`,
        overflow: "hidden",
      }}>
        <div className="absolute left-0 right-0" style={{ top: "30%", height: 3, background: `linear-gradient(90deg, transparent 4%, rgba(201,168,76,${g}) 28%, rgba(255,218,70,${g}) 50%, rgba(201,168,76,${g}) 72%, transparent 96%)` }} />
        {bodyDots.map(([x, y], i) => (
          <div key={i} className="absolute rounded-full bg-[#c9a84c]" style={{ left: `${x}%`, top: `${y}%`, width: 2, height: 2, opacity: 0.18 + glow * 0.38 }} />
        ))}
        {([[12,10],[12,106],[174,10],[174,106]] as [number,number][]).map(([x,y],i) => (
          <div key={i} className="absolute rounded-full" style={{ left: x, top: y, width: 9, height: 9, background: `rgba(201,168,76,${g * 0.92})`, boxShadow: `0 0 8px rgba(201,168,76,0.75)` }} />
        ))}
      </div>
      {/* Lock */}
      <div className="absolute flex flex-col items-center" style={{ top: "41%", left: "50%", transform: "translateX(-50%)", zIndex: 20 }}>
        <div style={{ width: 30, height: 18, border: `3px solid rgba(201,168,76,${g})`, borderBottom: "none", borderRadius: "15px 15px 0 0", boxShadow: `0 0 14px rgba(201,168,76,${g * 0.7})` }} />
        <div style={{ width: 44, height: 36, marginTop: -2, background: `linear-gradient(170deg, rgba(201,168,76,${g}), rgba(145,105,15,${g * 0.85}))`, borderRadius: 6, boxShadow: `0 0 22px rgba(201,168,76,${g * 0.8}), inset 0 1px 0 rgba(255,255,255,0.22)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 9, height: 13, background: "rgba(0,0,0,0.65)", borderRadius: "50% 50% 3px 3px" }} />
        </div>
      </div>
      {/* Chains */}
      {([-90, 90] as number[]).map((offset, si) => (
        <div key={si} className="absolute flex flex-col items-center" style={{ top: "43%", left: "50%", transform: `translateX(calc(-50% + ${offset}px))`, gap: 4, width: 20, height: 95 }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{ width: si === 0 ? (i % 2 === 0 ? 15 : 9) : (i % 2 === 0 ? 9 : 15), height: 7, borderRadius: 4, border: `1.5px solid rgba(201,168,76,${g * 0.68})`, background: "rgba(201,168,76,0.06)", transform: i % 2 === 0 ? "none" : "rotate(90deg) scaleX(0.82)", flexShrink: 0 }} />
          ))}
        </div>
      ))}
      {/* Absorption pulse */}
      <AnimatePresence>
        {pulsing && (
          <motion.div
            className="absolute inset-[-18%] rounded-full pointer-events-none"
            initial={{ opacity: 0, scale: 0.55 }}
            animate={{ opacity: [0, 0.75, 0], scale: [0.55, 1.25, 1.7] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            style={{ background: "radial-gradient(circle, rgba(255,210,75,0.55) 0%, rgba(150,50,220,0.22) 45%, transparent 70%)" }}
          />
        )}
      </AnimatePresence>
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

      {/* ── Memory orbs orbiting in 3D perspective ── */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <AnimatePresence>
          {orbiting.map((item, i) => {
            const angle = (i / Math.max(orbiting.length, 1)) * 2 * Math.PI - Math.PI / 2;
            const rx = 210, ry = 78;
            const x = Math.cos(angle) * rx;
            // Orbit center is 70px below container center (at ring level)
            const y = Math.sin(angle) * ry + 85;
            // Depth: items at front (bottom of ellipse) bigger and brighter
            const depth = (Math.sin(angle) + 1) / 2; // 0=back, 1=front
            const orbSize = 40 + depth * 22;
            const orbOpacity = 0.5 + depth * 0.5;
            return (
              <motion.div key={item._tempId}
                className="absolute rounded-full overflow-hidden"
                style={{
                  width: orbSize, height: orbSize,
                  border: `${1 + depth}px solid rgba(201,168,76,${0.28 + depth * 0.55})`,
                  boxShadow: `0 0 ${12 + depth * 24}px rgba(201,168,76,${0.25 + depth * 0.45}), inset 0 0 8px rgba(0,0,0,0.6)`,
                  zIndex: Math.round(depth * 20),
                }}
                initial={{ x: 0, y: -60, scale: 0, opacity: 0 }}
                animate={{ x, y, scale: 1, opacity: orbOpacity }}
                exit={{ x: 0, y: -60, scale: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 100, damping: 16, delay: i * 0.07 }}
              >
                <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(8,4,22,0.9)" }}>
                  {item.previewUrl
                    ? <Image src={item.previewUrl} alt="" fill className="object-cover" />
                    : <span style={{ fontSize: orbSize * 0.44 }}>
                        {item.type === "audio" ? "🎙" : item.type === "letter" ? "✉️" : "🎬"}
                      </span>}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* ── THE CHEST — hero ── */}
      <motion.div
        className="relative z-30"
        animate={pulseChest ? { scale: [1, 1.09, 0.95, 1.04, 1] } : { y: [0, -14, 0] }}
        transition={
          pulseChest
            ? { duration: 0.65, ease: "easeInOut" }
            : { duration: 5.5, repeat: Infinity, ease: "easeInOut" }
        }
      >
        <CSSChest glow={glow} pulsing={pulseChest} />
      </motion.div>

      {/* ── Engraved title + recipient floating below chest ── */}
      <AnimatePresence>
        {(title || recipientName) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute z-20 text-center pointer-events-none"
            style={{ bottom: "13%" }}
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
  const [state, setState] = useState<"idle" | "requesting" | "recording" | "done">("idle");
  const [time, setTime] = useState(0);
  const [bars, setBars] = useState(Array(30).fill(3));
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const blobRef = useRef<Blob | null>(null);

  const start = async () => {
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
      timerRef.current = setInterval(() => setTime(t => t + 1), 1000);
      animRef.current = setInterval(() => setBars(Array(30).fill(0).map(() => 3 + Math.random() * 36)), 75);
    } catch {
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
    setState("idle");
  };
  const save = () => { if (blobRef.current) onSave(blobRef.current); };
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
          <p className="text-gray-500 text-sm">Appuyez pour commencer l&apos;enregistrement</p>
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
            <p className="font-mono text-4xl text-white tabular-nums">{fmt(time)}</p>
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
export default function CapsuleCreate() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("story");
  const [studioStep, setStudioStep] = useState<StudioStep>(1);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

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

  /* Computed */
  const orbiting = items.filter(it => it.uploaded || it.type === "letter" || it.type === "audio");
  const glow = Math.min(orbiting.length / 6, 1);
  const opensAtLabel = opensAt
    ? new Date(opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    : "";
  const daysUntil = opensAt ? Math.ceil((new Date(opensAt).getTime() - Date.now()) / 86400000) : 0;
  const sealPct = daysUntil > 0 ? Math.max(1, Math.round((1 - daysUntil / (daysUntil + 1)) * 100)) : 0;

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
    setOpensAt(d.toISOString().split("T")[0]);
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
        body: JSON.stringify({ title, recipientName, recipientEmail, senderName, opensAt }),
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
    setPhase("sealing");
    const res = await fetch(`/api/capsules/${slug}/lock`, { method: "POST" });
    const data = await safeJson(res);
    if (!res.ok) { setError(data.error ?? "Erreur"); setPhase("studio"); setStudioStep(4); return; }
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

            {/* Simple buttons anchored at bottom — sit under the background image domes */}
            <div className="absolute bottom-0 left-0 right-0 pb-8 flex items-end justify-center gap-2 xl:gap-4 z-10 px-4">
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
          </motion.div>
        )}

        {/* ═══ STUDIO ══════════════════════════════════════════════ */}
        {phase === "studio" && (
          <motion.div
            key="studio"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-10 flex flex-col"
          >
            {/* TOP HEADER */}
            <div
              className="flex items-center gap-4 px-6 py-3.5 border-b border-white/[0.07] flex-shrink-0"
              style={{ background: "rgba(6,3,18,0.75)", backdropFilter: "blur(16px)" }}
            >
              <Link href="/" className="font-playfair font-bold text-lg mr-2" style={{ color: "#c9a84c" }}>
                Starnomina
              </Link>
              {/* Step progress */}
              <div className="flex-1 flex items-center">
                {STEP_LABELS.map((label, i) => {
                  const step = (i + 1) as StudioStep;
                  const active = studioStep === step;
                  const done   = studioStep > step;
                  return (
                    <div key={label} className="flex items-center flex-1">
                      <div className="flex flex-col items-center gap-1 flex-1">
                        <div className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold transition-all ${
                          done   ? "bg-[#c9a84c] border-[#c9a84c] text-black"
                                 : active ? "border-[#c9a84c] text-[#c9a84c] bg-[#c9a84c]/10"
                                          : "border-white/20 text-gray-600"
                        }`}>
                          {done ? <Check className="w-3 h-3" /> : step}
                        </div>
                        <span className={`text-[10px] whitespace-nowrap transition-colors ${
                          active ? "text-[#c9a84c]" : done ? "text-gray-400" : "text-gray-600"
                        }`}>{label}</span>
                      </div>
                      {i < STEP_LABELS.length - 1 && (
                        <div className={`h-px flex-1 mx-1 mb-4 transition-colors ${done ? "bg-[#c9a84c]/40" : "bg-white/[0.08]"}`} />
                      )}
                    </div>
                  );
                })}
              </div>
              <button className="text-gray-500 hover:text-gray-300 text-xs transition-colors whitespace-nowrap hidden md:block">
                Enregistrer le brouillon
              </button>
              <div className="w-8 h-8 rounded-full border border-[#c9a84c]/30 flex items-center justify-center text-xs font-bold flex-shrink-0"
                style={{ background: "rgba(201,168,76,0.15)", color: "#c9a84c" }}>
                {senderName ? senderName[0].toUpperCase() : "?"}
              </div>
            </div>

            {/* 3-COLUMN BODY */}
            <div className="flex-1 flex overflow-hidden">

              {/* LEFT PANEL */}
              <div
                className="w-[300px] xl:w-[340px] flex flex-col border-r border-white/[0.07] flex-shrink-0"
                style={{ background: "rgba(6,3,18,0.6)", backdropFilter: "blur(12px)" }}
              >
                <div className="flex-1 overflow-y-auto p-6 space-y-5">

                  {/* Step 1 — Histoire */}
                  {studioStep === 1 && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="font-playfair text-xl text-white font-bold">Votre histoire</h2>
                        <p className="text-gray-600 text-xs mt-0.5">Remplissez les détails de la capsule</p>
                      </div>
                      {([
                        { label: "Titre de la capsule",   val: title,          set: setTitle,          ph: "Notre amour éternel…", big: true,  type: "text"  },
                        { label: "Prénom du destinataire", val: recipientName,  set: setRecipientName,  ph: "Sarah, Léa…",          big: false, type: "text"  },
                        { label: "Email du destinataire",  val: recipientEmail, set: setRecipientEmail, ph: "sarah@email.com",       big: false, type: "email" },
                        { label: "Votre prénom",           val: senderName,     set: setSenderName,     ph: "Votre prénom",         big: false, type: "text"  },
                      ] as { label: string; val: string; set: (v: string) => void; ph: string; big: boolean; type: string }[]).map(f => (
                        <div key={f.label} className="space-y-1">
                          <label className="text-gray-500 text-[10px] tracking-widest uppercase">{f.label}</label>
                          <input
                            value={f.val}
                            onChange={e => f.set(e.target.value)}
                            type={f.type}
                            placeholder={f.ph}
                            className={`w-full border border-white/[0.08] focus:border-[#c9a84c]/50 rounded-xl px-4 py-2.5 text-white placeholder-gray-700 focus:outline-none transition-colors ${f.big ? "font-playfair text-lg" : "text-sm"}`}
                            style={{ background: "rgba(255,255,255,0.04)" }}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Step 2 — Souvenirs */}
                  {studioStep === 2 && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="font-playfair text-xl text-white font-bold">Vos souvenirs</h2>
                        <p className="text-gray-600 text-xs mt-0.5">Déposez des mémoires dans la capsule</p>
                      </div>
                      <div className="space-y-2.5">
                        {[
                          { label: "Photos & Vidéos",   sub: "Images et clips",        emoji: "📷", fn: pickPhotos },
                          { label: "Messages vocaux",    sub: "Enregistrer votre voix", emoji: "🎙", fn: () => setOverlay("voice") },
                          { label: "Lettres au futur",   sub: "Écrire un message",      emoji: "✉️", fn: () => setOverlay("letter") },
                        ].map(b => (
                          <motion.button key={b.label} onClick={b.fn}
                            className="w-full flex items-center gap-4 border border-white/[0.07] hover:border-[#c9a84c]/25 rounded-2xl px-4 py-3.5 transition-all text-left"
                            style={{ background: "rgba(255,255,255,0.03)" }}
                            whileHover={{ scale: 1.01, background: "rgba(255,255,255,0.055)" }}
                            whileTap={{ scale: 0.98 }}>
                            <div className="text-2xl">{b.emoji}</div>
                            <div className="flex-1">
                              <div className="text-white text-sm font-medium">{b.label}</div>
                              <div className="text-gray-600 text-xs">{b.sub}</div>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-gray-600" />
                          </motion.button>
                        ))}
                      </div>
                      {items.length > 0 && (
                        <div className="space-y-2 pt-2">
                          <div className="text-gray-600 text-[10px] uppercase tracking-wider">Ajoutés</div>
                          {items.map(item => (
                            <div key={item._tempId}
                              className="flex items-center gap-3 rounded-xl px-3 py-2.5 border border-white/[0.05]"
                              style={{ background: "rgba(255,255,255,0.03)" }}>
                              <div className="w-7 h-7 rounded-full bg-white/[0.05] flex items-center justify-center flex-shrink-0">
                                {item.previewUrl
                                  ? <Image src={item.previewUrl} alt="" width={28} height={28} className="object-cover rounded-full" />
                                  : <span className="text-sm">{item.type === "audio" ? "🎙" : item.type === "letter" ? "✉️" : "🎬"}</span>}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-white text-xs truncate">{item.title}</div>
                              </div>
                              {item.uploading && <Sparkles className="w-3 h-3 text-[#c9a84c] animate-spin flex-shrink-0" />}
                              {item.uploaded  && <Check    className="w-3 h-3 text-emerald-400 flex-shrink-0" />}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Step 3 — Date */}
                  {studioStep === 3 && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="font-playfair text-xl text-white font-bold">Date d&apos;ouverture</h2>
                        <p className="text-gray-600 text-xs mt-0.5">Votre capsule sera déverrouillée à cette date</p>
                      </div>
                      <div className="rounded-2xl p-5 text-center space-y-2 border border-[#c9a84c]/20"
                        style={{ background: "rgba(201,168,76,0.07)" }}>
                        <Lock className="w-6 h-6 text-[#c9a84c] mx-auto" />
                        <div className="text-white font-playfair text-xl font-bold">{opensAtLabel}</div>
                        <div className="text-gray-500 text-xs">dans {daysUntil} jours</div>
                      </div>
                      {opensAt && <LiveCountdown targetDate={opensAt} />}
                    </div>
                  )}

                  {/* Step 4 — Scellement */}
                  {studioStep === 4 && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="font-playfair text-xl text-white font-bold">Scellement final</h2>
                        <p className="text-gray-600 text-xs mt-0.5">Vérifiez avant de sceller pour l&apos;éternité</p>
                      </div>
                      <div className="space-y-2">
                        {([
                          { l: "Titre",          v: title },
                          { l: "Pour",           v: recipientName },
                          { l: "De la part de",  v: senderName },
                          { l: "Email",          v: recipientEmail },
                          { l: "S'ouvre le",     v: opensAtLabel },
                          { l: "Souvenirs",      v: `${items.length} préservé${items.length > 1 ? "s" : ""}` },
                        ] as { l: string; v: string }[]).map(r => (
                          <div key={r.l}
                            className="flex justify-between items-center px-4 py-2.5 rounded-xl border border-white/[0.05]"
                            style={{ background: "rgba(255,255,255,0.03)" }}>
                            <span className="text-gray-500 text-xs">{r.l}</span>
                            <span className="text-white text-sm font-medium">{r.v}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-gray-600 text-xs text-center leading-relaxed">
                        Cette action est définitive et irréversible.<br />
                        La capsule sera transmise à{" "}
                        <span className="text-[#c9a84c]">{recipientEmail}</span>{" "}
                        le {opensAtLabel}.
                      </p>
                    </div>
                  )}
                </div>

                {/* Continuer button */}
                <div className="p-5 border-t border-white/[0.06] flex flex-col gap-2 flex-shrink-0">
                  {error && <p className="text-red-400/70 text-xs text-center">{error}</p>}
                  <motion.button
                    onClick={nextStep}
                    disabled={creating}
                    className={`w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-2xl text-sm transition-all disabled:opacity-40 ${
                      studioStep === 4
                        ? "text-black shadow-[0_0_30px_rgba(201,168,76,0.35)]"
                        : "text-white"
                    }`}
                    style={{
                      background: studioStep === 4
                        ? "linear-gradient(135deg, #c9a84c, #f0b429)"
                        : "linear-gradient(135deg, rgba(124,63,160,0.8), rgba(201,168,76,0.75))",
                    }}
                    whileHover={{ scale: creating ? 1 : 1.01 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {creating
                      ? <><Sparkles className="w-4 h-4 animate-spin" /> Création…</>
                      : studioStep === 4
                      ? <><Lock className="w-4 h-4" /> Sceller pour l&apos;éternité</>
                      : <>Continuer <ArrowRight className="w-4 h-4" /></>}
                  </motion.button>
                  {studioStep > 1 && (
                    <button
                      onClick={() => { setStudioStep(prev => (prev - 1) as StudioStep); setError(null); }}
                      className="text-gray-600 hover:text-gray-400 text-xs text-center transition-colors"
                    >
                      ← Étape précédente
                    </button>
                  )}
                </div>
              </div>

              {/* CENTER PANEL — immersive 3D capsule world */}
              <div className="flex-1 relative overflow-hidden" style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(8,4,22,0.82) 0%, rgba(6,3,16,0.55) 55%, rgba(4,2,12,0.18) 100%)" }}>
                <ImmersiveCapsule
                  items={items}
                  glow={glow}
                  title={title}
                  recipientName={recipientName}
                />
              </div>

              {/* RIGHT PANEL */}
              <div
                className="w-[260px] xl:w-[300px] flex flex-col border-l border-white/[0.07] flex-shrink-0"
                style={{ background: "rgba(6,3,18,0.6)", backdropFilter: "blur(12px)" }}
              >
                <div className="flex-1 p-5 overflow-y-auto space-y-4">

                  {/* Step 1 right — date picker */}
                  {studioStep === 1 && (
                    <>
                      <div>
                        <h3 className="text-white text-sm font-semibold">Quand s&apos;ouvrira-t-elle&nbsp;?</h3>
                        <p className="text-gray-600 text-xs mt-0.5">Date de révélation</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {TIME_OPTS.map(opt => (
                          <motion.button key={opt.label}
                            onClick={() => selectYears(opt.years)}
                            className={`rounded-xl border py-2.5 text-sm font-medium transition-all ${
                              (selectedYears === opt.years && opt.years > 0) || (opt.years === 0 && showCal)
                                ? "border-[#c9a84c]/60 text-[#c9a84c]"
                                : "border-white/[0.07] text-gray-400 hover:border-[#c9a84c]/30 hover:text-white"
                            }`}
                            style={{
                              background: (selectedYears === opt.years && opt.years > 0) || (opt.years === 0 && showCal)
                                ? "rgba(201,168,76,0.1)"
                                : "rgba(255,255,255,0.03)",
                            }}
                            whileTap={{ scale: 0.96 }}>
                            {opt.label}
                          </motion.button>
                        ))}
                      </div>
                      {showCal && (
                        <div className="flex justify-center">
                          <ElegantCalendar value={opensAt} onChange={setOpensAt} />
                        </div>
                      )}
                      {opensAt && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                          className="rounded-xl p-3 text-center border border-[#c9a84c]/20"
                          style={{ background: "rgba(201,168,76,0.06)" }}>
                          <div className="text-[#c9a84c] text-xs font-medium">{opensAtLabel}</div>
                          <div className="text-gray-600 text-[10px] mt-0.5">dans {daysUntil} jours</div>
                        </motion.div>
                      )}
                    </>
                  )}

                  {/* Steps 2-4 right — countdown + progress */}
                  {studioStep > 1 && opensAt && (
                    <>
                      <div className="rounded-xl p-3 text-center border border-[#c9a84c]/20"
                        style={{ background: "rgba(201,168,76,0.06)" }}>
                        <div className="text-gray-500 text-[9px] uppercase tracking-widest mb-1">S&apos;ouvre le</div>
                        <div className="text-white font-playfair text-sm font-bold">{opensAtLabel}</div>
                      </div>
                      <LiveCountdown targetDate={opensAt} />
                      <div className="flex justify-center pt-2">
                        <CircularProgress pct={sealPct} label="scellée" />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* BOTTOM BAR */}
            <div
              className="flex items-center justify-between px-8 py-3 border-t border-white/[0.05] flex-shrink-0"
              style={{ background: "rgba(6,3,18,0.75)", backdropFilter: "blur(12px)" }}
            >
              <div className="flex items-center gap-6 md:gap-8">
                <div className="flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-[#c9a84c]" />
                  <span className="text-gray-500 text-[11px] hidden sm:inline">Sécurisé à 100%</span>
                </div>
                <div className="flex items-center gap-2">
                  <Gift className="w-3.5 h-3.5 text-[#c9a84c]" />
                  <span className="text-gray-500 text-[11px] hidden sm:inline">Un cadeau unique</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-[#c9a84c]" />
                  <span className="text-gray-500 text-[11px] hidden sm:inline">Privé et confidentiel</span>
                </div>
              </div>
              <button className="flex items-center gap-1.5 text-gray-600 hover:text-gray-400 text-xs transition-colors">
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Besoin d&apos;aide</span>
              </button>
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
      </AnimatePresence>
    </div>
  );
}
