"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Star, Lock, Plus, Clock, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

/* ═══════════════════════════════════════════════════════════
   CAPSULE SANCTUARY — Premium Immersive Dashboard
   Cover image background + Video capsule cards + Countdown
   Cinematic, Apple Vision Pro level luxury.
═══════════════════════════════════════════════════════════ */

/* ─── Types ───────────────────────────────────────────── */
interface Capsule {
  id: string;
  title: string;
  recipientName: string;
  senderName: string;
  slug: string;
  status: string;
  opensAt: string;
  _count: { items: number };
  createdAt: string;
}

/* ─── Countdown Hook ──────────────────────────────────── */
function useCountdown(targetDate: string) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);
  const diff = Math.max(0, new Date(targetDate).getTime() - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hours, minutes, seconds, isOpen: diff <= 0 };
}

/* ─── Countdown Display ───────────────────────────────── */
function CountdownDisplay({ targetDate }: { targetDate: string }) {
  const { days, hours, minutes, seconds, isOpen } = useCountdown(targetDate);
  if (isOpen) {
    return (
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-[#c9a84c]" />
        <span className="text-[#c9a84c] font-bold text-sm">Prête à ouvrir</span>
      </div>
    );
  }
  const cells = [
    { val: days, label: "JOURS" },
    { val: hours, label: "HEURES" },
    { val: minutes, label: "MIN" },
    { val: seconds, label: "SEC" },
  ];
  return (
    <div className="flex items-center gap-1.5">
      {cells.map((c, i) => (
        <div key={c.label} className="flex items-center gap-1.5">
          <div className="flex flex-col items-center">
            <div className="text-white font-bold text-lg tabular-nums leading-none"
              style={{ textShadow: "0 0 8px rgba(201,168,76,0.5)" }}>
              {String(c.val).padStart(2, "0")}
            </div>
            <div className="text-[9px] text-gray-500 tracking-widest mt-0.5">{c.label}</div>
          </div>
          {i < 3 && <span className="text-[#c9a84c]/50 font-light text-lg -mt-2.5">:</span>}
        </div>
      ))}
    </div>
  );
}

/* ─── Capsule Card with Video Background ──────────────── */
function CapsuleCard({ capsule, index }: { capsule: Capsule; index: number }) {
  const { isOpen } = useCountdown(capsule.opensAt);
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.3 + index * 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] hover:border-[#c9a84c]/30 transition-all duration-700"
        style={{ boxShadow: "0 8px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(201,168,76,0.05)" }}>

        {/* Video background */}
        <div className="relative w-full aspect-[16/10] overflow-hidden">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover scale-110 group-hover:scale-100 transition-transform duration-[2000ms]"
          >
            <source src="/capsule-video.mp4" type="video/mp4" />
          </video>
          {/* Dark cinematic overlay */}
          <div className="absolute inset-0" style={{
            background: "linear-gradient(180deg, rgba(2,1,8,0.3) 0%, rgba(2,1,8,0.1) 30%, rgba(2,1,8,0.6) 70%, rgba(2,1,8,0.95) 100%)",
          }} />
          {/* Golden vignette */}
          <div className="absolute inset-0 opacity-30" style={{
            background: "radial-gradient(ellipse at 50% 80%, rgba(201,168,76,0.15) 0%, transparent 60%)",
          }} />

          {/* Status badge */}
          <div className="absolute top-4 right-4 z-10">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border ${
              isOpen
                ? "border-[#c9a84c]/50 text-[#c9a84c] bg-[#c9a84c]/10"
                : "border-white/10 text-gray-300 bg-black/40"
            }`}>
              {isOpen ? <Sparkles className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              {isOpen ? "Ouverte" : "Scellée"}
            </div>
          </div>

          {/* Lock icon center (when sealed) */}
          {!isOpen && (
            <motion.div
              className="absolute inset-0 flex items-center justify-center z-10"
              animate={{ opacity: [0.4, 0.8, 0.4] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <div className="w-16 h-16 rounded-full border-2 border-[#c9a84c]/30 flex items-center justify-center backdrop-blur-sm bg-black/20">
                <Lock className="w-7 h-7 text-[#c9a84c]/70" />
              </div>
            </motion.div>
          )}
        </div>

        {/* Card content */}
        <div className="relative p-6 space-y-4" style={{ background: "rgba(4,2,12,0.95)" }}>
          {/* Title + story */}
          <div className="space-y-1">
            <h3 className="text-white font-bold text-lg tracking-wide">{capsule.title}</h3>
            <p className="text-gray-500 text-xs">
              Pour <span className="text-gray-300">{capsule.recipientName}</span>
            </p>
          </div>

          {/* Countdown */}
          <div className="pt-2 border-t border-white/[0.05]">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] text-gray-600 uppercase tracking-widest">Ouverture dans</p>
                <CountdownDisplay targetDate={capsule.opensAt} />
              </div>
              <div className="text-right space-y-0.5">
                <p className="text-[10px] text-gray-600 uppercase tracking-widest">Souvenirs</p>
                <p className="text-white font-bold text-lg">{capsule._count.items}</p>
              </div>
            </div>
          </div>

          {/* Opening date formatted */}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Clock className="w-3 h-3" />
            <span>
              {new Date(capsule.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
            </span>
          </div>
        </div>

        {/* Hover golden glow border */}
        <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
          style={{ boxShadow: "inset 0 0 0 1px rgba(201,168,76,0.2), 0 0 40px rgba(201,168,76,0.1)" }} />
      </div>
    </motion.div>
  );
}

/* ─── Main Page ───────────────────────────────────────── */
export default function CapsulePage() {
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/capsules")
      .then(r => r.ok ? r.json() : { capsules: [] })
      .then(data => setCapsules(data.capsules || []))
      .catch(() => setCapsules([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="relative min-h-screen bg-[#020108] overflow-x-hidden">

      {/* ═══ HERO — Full viewport cover image ══════════════════ */}
      <section className="relative w-full h-[70vh] min-h-[500px] overflow-hidden">
        {/* Cover image — the sanctuary artwork */}
        <Image
          src="/capsule-bg.png"
          alt="Le Sanctuaire des Capsules"
          fill
          priority
          className="object-cover object-center"
        />
        {/* Cinematic overlays */}
        <div className="absolute inset-0" style={{
          background: "linear-gradient(180deg, rgba(2,1,8,0.4) 0%, rgba(2,1,8,0.1) 30%, rgba(2,1,8,0.3) 60%, rgba(2,1,8,0.98) 100%)",
        }} />
        <div className="absolute inset-0" style={{
          background: "radial-gradient(ellipse at 50% 40%, transparent 30%, rgba(2,1,8,0.5) 80%)",
        }} />

        {/* Nav overlay */}
        <div className="absolute top-0 left-0 right-0 z-50 h-[72px] flex items-center px-6 md:px-10"
          style={{ background: "linear-gradient(180deg, rgba(2,1,8,0.8) 0%, transparent 100%)" }}>
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c9a84c] to-[#f0b429] flex items-center justify-center shadow-[0_0_20px_rgba(201,168,76,0.5)]">
              <Star className="w-4 h-4 text-black fill-black" />
            </div>
            <div>
              <div className="text-white font-bold text-[15px] tracking-wide leading-none">StarNomina</div>
              <div className="text-[#c9a84c]/50 text-[8px] tracking-[0.3em] uppercase leading-none mt-0.5">SANCTUAIRE</div>
            </div>
          </Link>
          <div className="ml-auto">
            <Link href="/account" className="text-gray-400 hover:text-white text-sm transition-colors">
              Mon compte
            </Link>
          </div>
        </div>

        {/* Hero text */}
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-16 z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            className="text-center space-y-4"
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white tracking-tight"
              style={{ textShadow: "0 4px 40px rgba(0,0,0,0.8)" }}>
              Le Sanctuaire
            </h1>
            <p className="text-gray-300/80 text-sm md:text-base max-w-md mx-auto leading-relaxed">
              Vos capsules temporelles attendent leur réveil.<br />
              Chaque souvenir voyage à travers le temps.
            </p>
          </motion.div>
        </div>

        {/* Floating particles over hero */}
        {Array.from({ length: 20 }, (_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-[#c9a84c] pointer-events-none"
            style={{
              left: `${10 + (i * 4.2) % 80}%`,
              top: `${20 + (i * 7.3) % 50}%`,
            }}
            animate={{
              y: [-5, -25, -5],
              opacity: [0, 0.6, 0],
            }}
            transition={{
              duration: 3 + (i % 4) * 0.8,
              repeat: Infinity,
              delay: (i * 0.5) % 3,
            }}
          />
        ))}
      </section>

      {/* ═══ CAPSULES SECTION ══════════════════════════════════ */}
      <section className="relative z-10 px-4 md:px-8 lg:px-12 -mt-8">
        {/* Header bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 rounded-full bg-gradient-to-b from-[#c9a84c] to-transparent" />
            <div>
              <h2 className="text-white font-bold text-xl tracking-wide">Mes Capsules</h2>
              <p className="text-gray-500 text-xs mt-0.5">
                {capsules.length} capsule{capsules.length !== 1 ? "s" : ""} en attente
              </p>
            </div>
          </div>

          <Link href="/capsule/create"
            className="group flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#c9a84c]/40 hover:border-[#c9a84c] transition-all duration-300"
            style={{ background: "linear-gradient(135deg, rgba(201,168,76,0.1) 0%, rgba(201,168,76,0.02) 100%)" }}>
            <Plus className="w-4 h-4 text-[#c9a84c]" />
            <span className="text-[#c9a84c] text-sm font-medium">Nouvelle capsule</span>
          </Link>
        </motion.div>

        {/* Loading state */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="w-8 h-8 border-2 border-[#c9a84c] border-t-transparent rounded-full"
            />
          </div>
        )}

        {/* Empty state */}
        {!loading && capsules.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="w-20 h-20 rounded-full border border-[#c9a84c]/20 flex items-center justify-center mb-6"
              style={{ background: "radial-gradient(circle, rgba(201,168,76,0.08) 0%, transparent 70%)" }}>
              <Lock className="w-8 h-8 text-[#c9a84c]/40" />
            </div>
            <h3 className="text-white font-bold text-lg mb-2">Aucune capsule</h3>
            <p className="text-gray-500 text-sm mb-8 max-w-xs">
              Créez votre première capsule temporelle et enfermez vos souvenirs dans le temps.
            </p>
            <Link href="/capsule/create"
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-bold text-black"
              style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
              <Sparkles className="w-4 h-4" />
              Créer ma première capsule
            </Link>
          </motion.div>
        )}

        {/* Capsule grid */}
        {!loading && capsules.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-20">
            {capsules.map((capsule, i) => (
              <CapsuleCard key={capsule.id} capsule={capsule} index={i} />
            ))}
          </div>
        )}
      </section>

      {/* ═══ BOTTOM CTA ═══════════════════════════════════════ */}
      {!loading && capsules.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
        >
          <Link href="/capsule/create"
            className="flex items-center gap-2.5 px-7 py-3.5 rounded-full text-sm font-bold text-black shadow-[0_8px_40px_rgba(201,168,76,0.3)]"
            style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
            <Plus className="w-4 h-4" />
            Nouvelle capsule
          </Link>
        </motion.div>
      )}
    </div>
  );
}
