"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Star, Lock, Plus, Clock, Sparkles, ExternalLink, Copy, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface Capsule {
  id: string;
  title: string;
  recipientName: string;
  senderName: string;
  slug: string;
  status: string;
  paymentStatus: string;
  opensAt: string;
  _count: { items: number };
  createdAt: string;
}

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

function CapsuleCard({ capsule, index }: { capsule: Capsule; index: number }) {
  const { isOpen } = useCountdown(capsule.opensAt);
  const [copied, setCopied] = useState(false);
  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/capsule/open/${capsule.slug}`;

  const copyLink = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const isPending = capsule.paymentStatus === "pending_payment" && capsule.status === "draft";

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.3 + index * 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] hover:border-[#c9a84c]/30 transition-all duration-700"
        style={{ boxShadow: "0 8px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(201,168,76,0.05)" }}>

        {/* Top visual */}
        <div className="relative w-full aspect-[16/10] overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #0a0520 0%, #120830 50%, #0a0520 100%)" }}>
            <div className="relative">
              <div className="w-24 h-24 rounded-full border border-[#c9a84c]/20 flex items-center justify-center"
                style={{ background: "radial-gradient(circle, rgba(201,168,76,0.08) 0%, transparent 70%)" }}>
                {isOpen
                  ? <Sparkles className="w-10 h-10 text-[#c9a84c]" />
                  : <Lock className="w-10 h-10 text-[#c9a84c]/60" />}
              </div>
              {!isOpen && (
                <motion.div
                  className="absolute inset-0 rounded-full border border-[#c9a84c]/20"
                  animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0, 0.3] }}
                  transition={{ duration: 3, repeat: Infinity }}
                />
              )}
            </div>
          </div>

          {/* Status badge */}
          <div className="absolute top-4 right-4 z-10">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border ${
              isPending
                ? "border-amber-500/50 text-amber-400 bg-amber-500/10"
                : isOpen
                  ? "border-[#c9a84c]/50 text-[#c9a84c] bg-[#c9a84c]/10"
                  : "border-white/10 text-gray-300 bg-black/40"
            }`}>
              {isPending ? <Clock className="w-3 h-3" /> : isOpen ? <Sparkles className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              {isPending ? "En attente" : isOpen ? "Ouverte" : "Scellée"}
            </div>
          </div>
        </div>

        {/* Card content */}
        <div className="relative p-6 space-y-4" style={{ background: "rgba(4,2,12,0.95)" }}>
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

          {/* Opening date */}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Clock className="w-3 h-3" />
            <span>
              {new Date(capsule.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1">
            {isOpen && (
              <Link href={`/capsule/open/${capsule.slug}`}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-black"
                style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
                <ExternalLink className="w-3.5 h-3.5" />
                Ouvrir
              </Link>
            )}
            <button
              onClick={copyLink}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium text-gray-300 border border-white/10 hover:border-[#c9a84c]/30 transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copié" : "Lien"}
            </button>
          </div>
        </div>

        {/* Hover glow */}
        <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
          style={{ boxShadow: "inset 0 0 0 1px rgba(201,168,76,0.2), 0 0 40px rgba(201,168,76,0.1)" }} />
      </div>
    </motion.div>
  );
}

export default function CapsuleDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin?callbackUrl=/dashboard/capsules");
      return;
    }
    if (status === "authenticated") {
      fetch("/api/capsules")
        .then(r => r.ok ? r.json() : { capsules: [] })
        .then(data => setCapsules(data.capsules || []))
        .catch(() => setCapsules([]))
        .finally(() => setLoading(false));
    }
  }, [status, router]);

  if (status === "loading" || (status === "unauthenticated")) {
    return (
      <div className="fixed inset-0 bg-[#020108] flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          className="w-8 h-8 border-2 border-[#c9a84c] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#020108] overflow-x-hidden">
      <Navbar />

      {/* Hero */}
      <section className="relative w-full pt-24 pb-16 overflow-hidden">
        <div className="absolute inset-0" style={{
          background: "radial-gradient(ellipse at 50% 20%, rgba(201,168,76,0.06) 0%, transparent 60%)",
        }} />
        <div className="relative z-10 text-center px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-[#c9a84c] text-[10px] tracking-[0.4em] uppercase mb-3">Mon sanctuaire</p>
            <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
              Mes Capsules Temporelles
            </h1>
            <p className="text-gray-400 text-sm mt-3 max-w-md mx-auto">
              Vos capsules temporelles attendent leur réveil. Chaque souvenir voyage à travers le temps.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="relative z-10 px-4 md:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 rounded-full bg-gradient-to-b from-[#c9a84c] to-transparent" />
            <div>
              <h2 className="text-white font-bold text-xl tracking-wide">Mes Capsules</h2>
              <p className="text-gray-500 text-xs mt-0.5">
                {capsules.length} capsule{capsules.length !== 1 ? "s" : ""}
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

        {loading && (
          <div className="flex items-center justify-center py-20">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="w-8 h-8 border-2 border-[#c9a84c] border-t-transparent rounded-full" />
          </div>
        )}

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

        {!loading && capsules.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-20">
            {capsules.map((capsule, i) => (
              <CapsuleCard key={capsule.id} capsule={capsule} index={i} />
            ))}
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}
