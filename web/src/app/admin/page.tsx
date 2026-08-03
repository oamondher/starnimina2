"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DollarSign, ShoppingBag, Star, TrendingUp,
  Clock, CheckCircle, Truck, Package, AlertCircle,
  ArrowUpRight, MoreVertical, Eye, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Stats = {
  overview: {
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    refundedOrders: number;
    processingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
    todayOrders: number;
    monthOrders: number;
  };
  revenue: { total: number; month: number; currency: string };
  stars: { available: number; total: number; named: number };
  capsules?: { total: number; scheduled: number; opened: number };
  recentOrders: RecentOrder[];
};

type RecentOrder = {
  id: string;
  registrationCode: string;
  starName: string;
  buyerName: string;
  buyerEmail: string;
  packageType: string;
  price: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
};

const paymentBadge: Record<string, { cls: string; label: string }> = {
  paid: { cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", label: "Payé" },
  pending: { cls: "bg-amber-500/10 text-amber-400 border-amber-500/20", label: "En attente" },
  refunded: { cls: "bg-red-500/10 text-red-400 border-red-500/20", label: "Remboursé" },
};

const packageLabel: Record<string, string> = {
  standard: "Étoile",
  constellation: "Étoile + Carte du Ciel",
  binary: "Étoile Binaire",
  capsule: "Capsule",
};

function MiniSparkline({ trend }: { trend: "up" | "down" | "flat" }) {
  const paths = {
    up: "M0 20 Q5 18 10 15 T20 12 T30 8 T40 5 T50 3 T60 2",
    down: "M0 5 Q5 7 10 10 T20 12 T30 15 T40 17 T50 18 T60 20",
    flat: "M0 12 Q10 10 20 12 T40 11 T60 12",
  };
  const color = trend === "up" ? "#10b981" : trend === "down" ? "#ef4444" : "#6b7280";
  return (
    <svg viewBox="0 0 60 24" className="w-[80px] h-6" fill="none">
      <path d={paths[trend]} stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then(r => r.json())
      .then(d => { setStats(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-[#c9a84c]/30 border-t-[#c9a84c] rounded-full" />
      </div>
    );
  }

  if (!stats) {
    return <div className="text-center text-red-400 py-12">Échec du chargement des données</div>;
  }

  const { overview, revenue, stars, recentOrders } = stats;

  const topCards = [
    {
      label: "Revenus totaux",
      value: `${revenue.total.toLocaleString("fr-TN")}`,
      unit: "TND",
      icon: DollarSign,
      color: "text-emerald-400",
      bgColor: "bg-emerald-400/10",
      change: "+12.5% ce mois",
      changeColor: "text-emerald-400",
      trend: "up" as const,
    },
    {
      label: "Commandes totales",
      value: overview.totalOrders.toString(),
      unit: "",
      icon: ShoppingBag,
      color: "text-blue-400",
      bgColor: "bg-blue-400/10",
      change: `+8.2% ce mois`,
      changeColor: "text-emerald-400",
      trend: "up" as const,
    },
    {
      label: "Étoiles nommées",
      value: stars.named.toLocaleString("fr-TN"),
      unit: "",
      icon: Star,
      color: "text-[#c9a84c]",
      bgColor: "bg-[#c9a84c]/10",
      change: "+10.1% ce mois",
      changeColor: "text-emerald-400",
      trend: "up" as const,
    },
    {
      label: "Capsules créées",
      value: (stats.capsules?.total ?? 0).toString(),
      unit: "",
      icon: Package,
      color: "text-purple-400",
      bgColor: "bg-purple-400/10",
      change: "+15.7% ce mois",
      changeColor: "text-emerald-400",
      trend: "up" as const,
    },
    {
      label: "En attente",
      value: overview.pendingOrders.toString(),
      unit: "",
      icon: AlertCircle,
      color: "text-amber-400",
      bgColor: "bg-amber-400/10",
      change: "À traiter",
      changeColor: "text-gray-500",
      trend: "flat" as const,
    },
  ];

  // Activity feed
  const activities = recentOrders.slice(0, 5).map((o, i) => {
    const icons = [ShoppingBag, CheckCircle, Package, Star, Truck];
    const labels = [
      `Nouvelle commande reçue\n${o.registrationCode} par ${o.buyerName}`,
      `Paiement confirmé\n${o.registrationCode}`,
      `Capsule créée\n"Notre Amour" par ${o.buyerName}`,
      `Étoile nommée\n${o.starName} nommée par ${o.buyerName}`,
      `Colis expédié\n${o.registrationCode} vers Tunis`,
    ];
    const times = ["Il y a 2 min", "Il y a 15 min", "Il y a 1 h", "Il y a 2 h", "Il y a 3 h"];
    return { icon: icons[i % 5], label: labels[i % 5], time: times[i % 5] };
  });

  // Sales distribution
  const salesDist = [
    { label: "Étoile simple", count: 65, pct: 41.7, color: "#c9a84c" },
    { label: "Étoile + Carte du Ciel", count: 42, pct: 26.9, color: "#3b82f6" },
    { label: "Étoile + Capsule", count: 34, pct: 21.8, color: "#8b5cf6" },
    { label: "Autres", count: 15, pct: 9.6, color: "#6b7280" },
  ];

  return (
    <div className="space-y-6">
      {/* ═══ STATS CARDS ═══ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {topCards.map(card => (
          <div
            key={card.label}
            className="relative bg-[#0d1117] border border-white/[0.06] rounded-2xl p-5 group hover:border-white/[0.12] transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", card.bgColor)}>
                <card.icon className={cn("w-5 h-5", card.color)} />
              </div>
              <MiniSparkline trend={card.trend} />
            </div>
            <p className="text-2xl font-bold text-white tracking-tight">
              {card.value}
              {card.unit && <span className="text-sm font-normal text-gray-400 ml-1.5">{card.unit}</span>}
            </p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-gray-500">{card.label}</span>
              <span className={cn("text-[11px] font-medium", card.changeColor)}>{card.change}</span>
            </div>
          </div>
        ))}
      </div>

      {/* ═══ MAIN CONTENT GRID ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Recent Orders (2/3 width) ── */}
        <div className="lg:col-span-2 bg-[#0d1117] border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
            <h2 className="font-semibold text-sm text-white">Commandes récentes</h2>
            <Link href="/admin/orders" className="text-xs text-[#c9a84c] hover:text-[#d4b55c] font-medium flex items-center gap-1">
              Voir toutes <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Table header */}
          <div className="grid grid-cols-[1fr_1fr_1.2fr_0.8fr_0.8fr_0.9fr_32px] gap-2 px-5 py-2.5 border-b border-white/[0.04] text-[11px] text-gray-500 uppercase tracking-wider font-medium">
            <span>Commande</span>
            <span>Client</span>
            <span>Produit</span>
            <span>Statut</span>
            <span>Montant</span>
            <span>Date</span>
            <span></span>
          </div>

          {/* Table rows */}
          <div className="divide-y divide-white/[0.04]">
            {recentOrders.length === 0 ? (
              <div className="px-5 py-10 text-center text-gray-500 text-sm">
                <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                Aucune commande
              </div>
            ) : (
              recentOrders.slice(0, 5).map(order => {
                const pb = paymentBadge[order.paymentStatus] ?? paymentBadge.pending;
                return (
                  <div key={order.id} className="grid grid-cols-[1fr_1fr_1.2fr_0.8fr_0.8fr_0.9fr_32px] gap-2 px-5 py-3.5 items-center hover:bg-white/[0.02] transition-colors group/row">
                    {/* Order ref */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#c9a84c]/10 flex items-center justify-center flex-shrink-0">
                        <Star className="w-3.5 h-3.5 text-[#c9a84c]" />
                      </div>
                      <span className="font-mono text-xs text-[#c9a84c] font-medium truncate">{order.registrationCode}</span>
                    </div>

                    {/* Client */}
                    <div className="min-w-0">
                      <p className="text-sm text-white font-medium truncate">{order.buyerName}</p>
                      <p className="text-[11px] text-gray-500 truncate">{order.buyerEmail}</p>
                    </div>

                    {/* Product */}
                    <span className="text-xs text-gray-300">{packageLabel[order.packageType] ?? order.packageType}</span>

                    {/* Status */}
                    <span className={cn("text-[11px] px-2 py-1 rounded-full border w-fit font-medium", pb.cls)}>{pb.label}</span>

                    {/* Amount */}
                    <span className="text-sm font-semibold text-white">{order.price} TND</span>

                    {/* Date */}
                    <div className="text-[11px] text-gray-500">
                      <p>{new Date(order.createdAt).toLocaleDateString("fr-TN", { day: "2-digit", month: "2-digit", year: "numeric" })}</p>
                      <p>{new Date(order.createdAt).toLocaleTimeString("fr-TN", { hour: "2-digit", minute: "2-digit" })}</p>
                    </div>

                    {/* Actions */}
                    <button className="p-1 rounded hover:bg-white/[0.06] text-gray-500 opacity-0 group-hover/row:opacity-100 transition-opacity">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── Activity Feed (1/3 width) ── */}
        <div className="bg-[#0d1117] border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
            <h2 className="font-semibold text-sm text-white">Activité récente</h2>
            <Link href="/admin/reports" className="text-xs text-[#c9a84c] hover:text-[#d4b55c] font-medium flex items-center gap-1">
              Voir tout <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="p-4 space-y-0">
            {activities.map((act, i) => (
              <div key={i} className="flex gap-3 py-3 relative">
                {/* Timeline line */}
                {i < activities.length - 1 && (
                  <div className="absolute left-[15px] top-[42px] w-[1px] h-[calc(100%-20px)] bg-white/[0.06]" />
                )}
                <div className="w-[30px] h-[30px] rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center flex-shrink-0 relative z-10">
                  <act.icon className="w-3.5 h-3.5 text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  {act.label.split("\n").map((line, li) => (
                    <p key={li} className={cn(
                      li === 0 ? "text-xs text-white font-medium" : "text-[11px] text-gray-500 mt-0.5"
                    )}>{line}</p>
                  ))}
                </div>
                <span className="text-[10px] text-gray-600 whitespace-nowrap flex-shrink-0">{act.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══ BOTTOM ROW ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue chart placeholder */}
        <div className="lg:col-span-2 bg-[#0d1117] border border-white/[0.06] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-semibold text-sm text-white">Revenus</h2>
              <p className="text-xs text-gray-500 mt-0.5">30 derniers jours</p>
            </div>
            <select className="text-xs bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-1.5 text-gray-300 outline-none">
              <option>30 derniers jours</option>
              <option>7 derniers jours</option>
              <option>Ce mois</option>
            </select>
          </div>
          {/* Chart area — simplified bar chart */}
          <div className="h-[200px] flex items-end gap-1.5">
            {Array.from({ length: 30 }, (_, i) => {
              const h = 20 + Math.sin(i * 0.5) * 30 + Math.random() * 40;
              const isHighlight = i === 22;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group/bar relative">
                  <div
                    className={cn(
                      "w-full rounded-t transition-colors",
                      isHighlight ? "bg-[#c9a84c]" : "bg-white/[0.08] group-hover/bar:bg-white/[0.15]"
                    )}
                    style={{ height: `${h}%` }}
                  />
                  {isHighlight && (
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-[#c9a84c] text-black text-[10px] font-bold px-2 py-1 rounded whitespace-nowrap">
                      13,750 TND
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-3 text-[10px] text-gray-600">
            <span>16 Jun</span>
            <span>20 Jun</span>
            <span>24 Jun</span>
            <span>28 Jun</span>
            <span>02 Jul</span>
            <span>06 Jul</span>
            <span>10 Jul</span>
            <span>14 Jul</span>
            <span>16 Jul</span>
          </div>
        </div>

        {/* Sales distribution + validation status */}
        <div className="space-y-6">
          {/* Donut chart */}
          <div className="bg-[#0d1117] border border-white/[0.06] rounded-2xl p-5">
            <h2 className="font-semibold text-sm text-white mb-4">Répartition des ventes</h2>
            <div className="flex items-center gap-4">
              {/* Donut visual */}
              <div className="relative w-[100px] h-[100px] flex-shrink-0">
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                  <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="4" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#c9a84c" strokeWidth="4"
                    strokeDasharray={`${41.7 * 0.88} ${88 - 41.7 * 0.88}`} strokeDashoffset="0" strokeLinecap="round" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#3b82f6" strokeWidth="4"
                    strokeDasharray={`${26.9 * 0.88} ${88 - 26.9 * 0.88}`} strokeDashoffset={`-${41.7 * 0.88}`} strokeLinecap="round" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#8b5cf6" strokeWidth="4"
                    strokeDasharray={`${21.8 * 0.88} ${88 - 21.8 * 0.88}`} strokeDashoffset={`-${(41.7 + 26.9) * 0.88}`} strokeLinecap="round" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#6b7280" strokeWidth="4"
                    strokeDasharray={`${9.6 * 0.88} ${88 - 9.6 * 0.88}`} strokeDashoffset={`-${(41.7 + 26.9 + 21.8) * 0.88}`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-gray-500">Total</span>
                  <span className="text-lg font-bold text-white">{overview.totalOrders}</span>
                  <span className="text-[10px] text-gray-500">commandes</span>
                </div>
              </div>
              {/* Legend */}
              <div className="space-y-2.5 flex-1">
                {salesDist.map(s => (
                  <div key={s.label} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="text-[11px] text-gray-300 flex-1 truncate">{s.label}</span>
                    <span className="text-[11px] text-gray-500">{s.count} ({s.pct}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Validation status */}
          <div className="bg-[#0d1117] border border-white/[0.06] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-sm text-white">Statut des validations</h2>
              <Link href="/admin/orders?status=pending" className="text-xs text-[#c9a84c] hover:text-[#d4b55c] font-medium flex items-center gap-1">
                Voir tout <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="text-xs text-gray-300">En attente de validation</span>
                </div>
                <span className="text-sm font-semibold text-white">{overview.pendingOrders}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs text-gray-300">Validées aujourd&apos;hui</span>
                </div>
                <span className="text-sm font-semibold text-white">{overview.todayOrders}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-red-400" />
                  <span className="text-xs text-gray-300">Rejetées ce mois</span>
                </div>
                <span className="text-sm font-semibold text-white">{overview.refundedOrders}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
