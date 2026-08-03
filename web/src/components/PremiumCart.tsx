"use client";
import { useState, useEffect, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Star, Lock, FileText, Check, Clock, Truck, ShieldCheck, ChevronRight, ShoppingBag } from "lucide-react";
import Link from "next/link";

/* ═══════════════════════════════════════════════════════════
   PremiumCart — Luxury slide-over cart panel
   Inspired by Apple, Hermès, Tesla checkout experiences
═══════════════════════════════════════════════════════════ */

type OrderItem = {
  id: string;
  type: "star" | "capsule" | "starmap";
  name: string;
  price: number;
  currency: string;
  status: "paid" | "pending" | "validating" | "unpaid";
  orderRef?: string;
  createdAt: string;
  // Star-specific
  starName?: string;
  constellation?: string;
  // Capsule-specific
  opensAt?: string;
  packageType?: string;
  // Order lifecycle
  timeline?: { step: string; done: boolean; date?: string }[];
};

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  paid: { label: "Payée", color: "text-emerald-400", bg: "bg-emerald-400/10" },
  pending: { label: "En attente de paiement", color: "text-amber-400", bg: "bg-amber-400/10" },
  validating: { label: "En validation", color: "text-blue-400", bg: "bg-blue-400/10" },
  unpaid: { label: "Non payée", color: "text-red-400", bg: "bg-red-400/10" },
};

const TYPE_ICON: Record<string, { icon: typeof Star; emoji: string; label: string }> = {
  star: { icon: Star, emoji: "⭐", label: "Votre Étoile" },
  capsule: { icon: Lock, emoji: "🔒", label: "Votre Capsule Temporelle" },
  starmap: { icon: FileText, emoji: "📜", label: "Votre Carte du Ciel" },
};

/* ─── Timeline Step ───────────────────────────────────── */
function TimelineStep({ step, done, isLast }: { step: string; done: boolean; isLast: boolean }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="flex flex-col items-center">
        <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
          done ? "bg-[#c9a84c]" : "border border-white/20 bg-transparent"
        }`}>
          {done && <Check className="w-2.5 h-2.5 text-black" />}
        </div>
        {!isLast && (
          <div className={`w-px h-5 mt-1 ${done ? "bg-[#c9a84c]/40" : "bg-white/10"}`} />
        )}
      </div>
      <span className={`text-[11px] font-medium -mt-0.5 ${done ? "text-white" : "text-gray-500"}`}>
        {step}
      </span>
    </div>
  );
}

/* ─── Order Card ──────────────────────────────────────── */
function OrderCard({ item }: { item: OrderItem }) {
  const typeInfo = TYPE_ICON[item.type];
  const statusInfo = STATUS_MAP[item.status];
  const TypeIcon = typeInfo.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative rounded-2xl border border-white/[0.08] p-5 overflow-hidden group hover:border-[#c9a84c]/20 transition-all duration-300"
      style={{ background: "linear-gradient(135deg, rgba(15,10,35,0.9) 0%, rgba(8,4,20,0.95) 100%)" }}
    >
      {/* Subtle glow on hover */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at top right, rgba(201,168,76,0.05) 0%, transparent 70%)" }} />

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-[#c9a84c]/20"
            style={{ background: "linear-gradient(135deg, rgba(201,168,76,0.1), rgba(201,168,76,0.03))" }}>
            <TypeIcon className="w-4.5 h-4.5 text-[#c9a84c]" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm">{typeInfo.label}</p>
            <p className="text-gray-400 text-[10px] mt-0.5">{item.name}</p>
          </div>
        </div>
        <div className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${statusInfo.color} ${statusInfo.bg}`}>
          {statusInfo.label}
        </div>
      </div>

      {/* Details row */}
      <div className="flex items-center justify-between mb-4 py-2 border-y border-white/[0.05]">
        <div className="flex items-center gap-4">
          {item.orderRef && (
            <span className="text-gray-500 text-[10px] font-mono">{item.orderRef}</span>
          )}
          {item.type === "capsule" && item.opensAt && (
            <span className="text-gray-500 text-[10px] flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Ouverture: {new Date(item.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          )}
          {item.type === "star" && item.constellation && (
            <span className="text-gray-500 text-[10px]">✦ {item.constellation}</span>
          )}
        </div>
        <span className="text-white font-bold text-sm">{item.price} <span className="text-gray-500 text-[10px] font-normal">{item.currency}</span></span>
      </div>

      {/* Timeline */}
      {item.timeline && (
        <div className="space-y-0">
          {item.timeline.map((t, i) => (
            <TimelineStep key={t.step} step={t.step} done={t.done} isLast={i === item.timeline!.length - 1} />
          ))}
        </div>
      )}
    </motion.div>
  );
}

/* ─── Cart Icon (for Navbar) ──────────────────────────── */
export function CartIcon({ onClick, count }: { onClick: () => void; count: number }) {
  return (
    <button
      onClick={onClick}
      className="relative w-9 h-9 flex items-center justify-center text-gray-300 hover:text-white transition-colors group"
      aria-label="Mon panier"
    >
      <ShoppingBag className="w-[18px] h-[18px] group-hover:scale-105 transition-transform" />
      {count > 0 && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-black"
          style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}
        >
          {count}
        </motion.span>
      )}
    </button>
  );
}

/* ─── Main Cart Panel ─────────────────────────────────── */
export default function PremiumCart({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      fetch("/api/account/cart")
        .then(r => r.json())
        .then(data => setItems(data.items ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [open]);

  const totalPending = items.filter(i => i.status !== "paid").length;

  return (
    <AnimatePresence>
      {open && (
        <Fragment>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed top-0 right-0 bottom-0 z-[201] w-full max-w-[440px] flex flex-col overflow-hidden"
            style={{
              background: "linear-gradient(180deg, rgba(8,4,28,0.97) 0%, rgba(4,2,14,0.99) 100%)",
              borderLeft: "1px solid rgba(255,255,255,0.06)",
              boxShadow: "-20px 0 60px rgba(0,0,0,0.5)",
            }}
          >
            {/* Glass header */}
            <div className="relative px-6 pt-6 pb-4 border-b border-white/[0.06]"
              style={{ background: "linear-gradient(180deg, rgba(201,168,76,0.03) 0%, transparent 100%)" }}>
              {/* Floating particles */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-0.5 h-0.5 rounded-full bg-[#c9a84c]/40"
                    style={{ left: `${20 + i * 15}%`, top: `${30 + i * 10}%` }}
                    animate={{ opacity: [0, 0.5, 0], y: [0, -10, -20] }}
                    transition={{ duration: 3, repeat: Infinity, delay: i * 0.7 }}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-white font-bold text-lg">Mes Commandes</h2>
                  <p className="text-gray-500 text-[11px] mt-0.5">
                    {items.length} {items.length === 1 ? "expérience" : "expériences"} • {totalPending > 0 && `${totalPending} en attente`}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:border-white/20 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10">
              {loading ? (
                <div className="flex items-center justify-center h-40">
                  <div className="w-6 h-6 border-2 border-[#c9a84c]/30 border-t-[#c9a84c] rounded-full animate-spin" />
                </div>
              ) : items.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full border border-white/10 flex items-center justify-center">
                    <Star className="w-6 h-6 text-[#c9a84c]/40" />
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">Votre univers est vide</p>
                    <p className="text-gray-500 text-xs mt-1">Commencez par nommer une étoile ou créer une capsule</p>
                  </div>
                  <Link
                    href="/#packages"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold text-black"
                    style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}
                  >
                    Explorer
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>
              ) : (
                items.map((item) => <OrderCard key={item.id} item={item} />)
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="px-6 py-4 border-t border-white/[0.06]"
                style={{ background: "linear-gradient(180deg, transparent, rgba(201,168,76,0.02))" }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-400 text-xs">Total</span>
                  <span className="text-white font-bold text-lg">
                    {items.reduce((sum, i) => sum + i.price, 0)} <span className="text-gray-500 text-xs font-normal">TND</span>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-gray-500">
                  <ShieldCheck className="w-3 h-3 text-[#c9a84c]/50" />
                  <span>Paiement sécurisé • Données chiffrées</span>
                </div>
              </div>
            )}
          </motion.aside>
        </Fragment>
      )}
    </AnimatePresence>
  );
}
