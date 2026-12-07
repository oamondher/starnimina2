"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Wallet, ShoppingBag, Receipt, BadgePercent, PhoneCall, Clock, Truck, Package,
  ArrowUpRight, ArrowDownRight, RefreshCw, Star, CheckCircle2, CreditCard, MessageCircle, Phone, Minus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AreaChart, BarList } from "@/components/admin/charts";
import { timeAgo, type Activity } from "@/components/admin/NotificationCenter";

type Change = number | null;
type Dashboard = {
  range: number;
  generatedAt: string;
  kpis: {
    revenue: { value: number; change: Change; currency: string; otherCurrencies: string[] };
    orders: { value: number; change: Change };
    paidOrders: { value: number; change: Change };
    aov: { value: number; change: Change };
    paidRate: { value: number };
    capsules: { value: number; change: Change };
    stars: { named: number; available: number };
  };
  series: { date: string; revenue: number; orders: number; paid: number }[];
  byPackage: Breakdown[];
  byPayment: Breakdown[];
  byOccasion: Breakdown[];
  pipeline: { toConfirm: number; awaitingPayment: number; toShip: number; shipped: number; delivered: number; refunded: number; capsulesAwaitingPayment: number };
  recentOrders: RecentOrder[];
  activity: Activity[];
};
type Breakdown = { key: string; orders: number; revenue: number };
type RecentOrder = {
  id: string; registrationCode: string; starName: string; buyerName: string; buyerEmail: string; buyerPhone: string | null;
  packageType: string; price: number; currency: string; paymentStatus: string; paymentMethod: string | null;
  orderStatus: string; shippingCity: string | null; createdAt: string;
};

const PACKAGE: Record<string, string> = { standard: "Étoile", constellation: "Étoile + Carte du ciel", binary: "Étoile binaire", capsule: "Capsule" };
const PAYMENT: Record<string, string> = { cod: "Paiement à la livraison", flouci: "Flouci", stripe: "Carte bancaire", virement: "Virement", binance: "Binance", unknown: "Non renseigné" };
const OCCASION: Record<string, string> = {
  birthday: "Anniversaire", anniversary: "Anniversaire de couple", wedding: "Mariage", valentine: "Saint-Valentin",
  memorial: "En mémoire", newborn: "Naissance", graduation: "Diplôme", christmas: "Noël", other: "Juste pour eux", unknown: "Non renseigné",
};
const label = (map: Record<string, string>, k: string) => map[k] ?? k.charAt(0).toUpperCase() + k.slice(1);

const ORDER_STATUS: Record<string, { label: string; cls: string }> = {
  pending_confirmation: { label: "À confirmer", cls: "text-orange-300 bg-orange-400/10 border-orange-400/25" },
  processing: { label: "En préparation", cls: "text-sky-300 bg-sky-400/10 border-sky-400/25" },
  shipped: { label: "Expédiée", cls: "text-violet-300 bg-violet-400/10 border-violet-400/25" },
  delivered: { label: "Livrée", cls: "text-emerald-300 bg-emerald-400/10 border-emerald-400/25" },
};
const PAY_STATUS: Record<string, { label: string; cls: string }> = {
  paid: { label: "Payée", cls: "text-emerald-300" },
  pending: { label: "Non payée", cls: "text-amber-300" },
  refunded: { label: "Remboursée", cls: "text-red-300" },
};

const tnd = (v: number) => `${v.toLocaleString("fr-FR", { maximumFractionDigits: v < 100 ? 1 : 0 })} TND`;
const int = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 0 });

function waLink(phone: string) {
  let d = phone.replace(/\D/g, "");
  if (d.length === 8) d = `216${d}`; // Tunisian local number
  return `https://wa.me/${d}`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Bonne nuit" : h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
}

function ChangePill({ change, range }: { change: Change; range: number }) {
  if (change === null) return <span className="text-[11px] text-[#f0d78c]/80">nouveau vs {range} j préc.</span>;
  const flat = Math.abs(change) < 0.5;
  const up = change > 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[11px] font-medium", flat ? "text-white/45" : up ? "text-emerald-300" : "text-rose-300")}>
      <Icon className="w-3 h-3" />
      {flat ? "stable" : `${up ? "+" : ""}${change.toFixed(change > -10 && change < 10 ? 1 : 0)} %`}
      <span className="text-white/35 font-normal ms-1">vs {range} j préc.</span>
    </span>
  );
}

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("relative rounded-2xl border border-white/[0.07] bg-gradient-to-b from-white/[0.035] to-white/[0.012] backdrop-blur-sm", className)}>
      {children}
    </div>
  );
}

export default function AdminDashboard() {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [, tick] = useState(0);

  const load = useCallback(() => {
    fetch(`/api/admin/dashboard?range=${range}`, { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Dashboard) => { setData(d); setError(false); })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [range]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  // re-render "updated x min ago"
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30_000); return () => clearInterval(t); }, []);

  if (!data && loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-16 rounded-2xl bg-white/[0.03]" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 rounded-2xl bg-white/[0.03]" />)}</div>
        <div className="h-80 rounded-2xl bg-white/[0.03]" />
      </div>
    );
  }
  if (!data) {
    return (
      <Card className="p-10 text-center">
        <p className="text-rose-300 text-sm">Impossible de charger le tableau de bord.</p>
        <button onClick={load} className="mt-4 px-4 py-2 rounded-xl text-sm border border-white/10 hover:bg-white/5">Réessayer</button>
      </Card>
    );
  }

  const { kpis, pipeline } = data;
  const r = data.range;

  const todo = [
    { label: "À confirmer par téléphone", hint: "Commandes paiement à la livraison", value: pipeline.toConfirm, icon: PhoneCall, href: "/admin/orders?orderStatus=pending_confirmation", tone: "orange" },
    { label: "Paiement en attente", hint: "Commandes non encore payées", value: pipeline.awaitingPayment, icon: Clock, href: "/admin/orders?status=pending", tone: "amber" },
    { label: "À expédier", hint: "Payées, en préparation", value: pipeline.toShip, icon: Truck, href: "/admin/orders?orderStatus=processing&status=paid", tone: "sky" },
    { label: "Capsules à valider", hint: "Paiement de capsule à approuver", value: pipeline.capsulesAwaitingPayment, icon: Package, href: "/admin/capsules", tone: "violet" },
  ] as const;
  const toneCls: Record<string, string> = {
    orange: "text-orange-300 bg-orange-400/10 border-orange-400/25",
    amber: "text-amber-300 bg-amber-400/10 border-amber-400/25",
    sky: "text-sky-300 bg-sky-400/10 border-sky-400/25",
    violet: "text-violet-300 bg-violet-400/10 border-violet-400/25",
  };
  const totalTodo = todo.reduce((s, t) => s + t.value, 0);

  const tiles = [
    { label: "Chiffre d'affaires encaissé", value: tnd(kpis.revenue.value), change: kpis.revenue.change, icon: Wallet, note: kpis.revenue.otherCurrencies.length ? `+ ventes en ${kpis.revenue.otherCurrencies.join(", ")}` : null },
    { label: "Commandes", value: int(kpis.orders.value), change: kpis.orders.change, icon: ShoppingBag, note: `${int(kpis.paidOrders.value)} payées` },
    { label: "Panier moyen", value: kpis.paidOrders.value ? tnd(kpis.aov.value) : "—", change: kpis.paidOrders.value ? kpis.aov.change : 0, icon: Receipt, note: "sur commandes payées" },
    { label: "Taux de paiement", value: kpis.orders.value ? `${kpis.paidRate.value.toFixed(0)} %` : "—", change: undefined, icon: BadgePercent, note: "commandes payées / passées" },
  ];

  const series = data.series.map((d) => ({ date: d.date, value: metric === "revenue" ? d.revenue : d.orders }));

  return (
    <div className="space-y-6 max-w-[1500px]">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-[#c9a84c]/80">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h2 className="font-playfair text-2xl sm:text-3xl text-white mt-1">
            {greeting()} <span className="text-[#f0d78c]">✦</span>
          </h2>
          <p className="text-[13px] text-white/50 mt-1">
            {totalTodo > 0 ? <>Vous avez <span className="text-white font-medium">{totalTodo} action{totalTodo > 1 ? "s" : ""}</span> en attente.</> : "Tout est à jour, aucune action en attente."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-xl bg-white/[0.03] border border-white/[0.07]" role="tablist" aria-label="Période">
            {([7, 30, 90] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={range === v}
                onClick={() => { if (v !== range) { setLoading(true); setRange(v); } }}
                className={cn("px-3.5 py-1.5 rounded-lg text-[12.5px] transition-all", range === v ? "bg-gradient-to-b from-[#f0d78c] to-[#c9a84c] text-[#0b0b12] font-semibold shadow" : "text-white/55 hover:text-white")}
              >
                {v} j
              </button>
            ))}
          </div>
          <button onClick={() => { setLoading(true); load(); }} title={`Mis à jour ${timeAgo(data.generatedAt)}`} aria-label="Actualiser" className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/[0.03] border border-white/[0.07] text-white/55 hover:text-white">
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>
      {error && <p className="text-[12px] text-rose-300">Dernière actualisation échouée, données affichées : {timeAgo(data.generatedAt)}.</p>}

      {/* ── To do now ── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {todo.map((t, i) => (
          <motion.div key={t.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Link href={t.href} className="group block h-full">
              <Card className={cn("p-4 h-full transition-all group-hover:border-white/15 group-hover:-translate-y-0.5", t.value > 0 && "border-[#c9a84c]/20")}>
                <div className="flex items-start justify-between gap-2">
                  <div className={cn("w-9 h-9 rounded-xl border flex items-center justify-center", toneCls[t.tone])}>
                    <t.icon className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-white/20 group-hover:text-white/60 transition-colors" />
                </div>
                <p className={cn("text-2xl font-semibold mt-3 tabular-nums", t.value > 0 ? "text-white" : "text-white/35")}>{t.value}</p>
                <p className="text-[12.5px] text-white/80 mt-0.5 leading-tight">{t.label}</p>
                <p className="text-[11px] text-white/35 mt-0.5 hidden sm:block">{t.hint}</p>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* ── KPI tiles ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {tiles.map((k) => (
          <Card key={k.label} className="p-5 overflow-hidden">
            <div aria-hidden className="absolute -top-10 -end-10 w-32 h-32 rounded-full bg-[#c9a84c]/[0.06] blur-2xl" />
            <div className="flex items-center gap-2 text-white/50">
              <k.icon className="w-4 h-4 text-[#d9b85c]" />
              <span className="text-[12px]">{k.label}</span>
            </div>
            <p className="text-[26px] font-semibold text-white mt-2 tabular-nums tracking-tight">{k.value}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {k.change !== undefined && <ChangePill change={k.change} range={r} />}
              {k.note && <span className="text-[11px] text-white/35">{k.note}</span>}
            </div>
          </Card>
        ))}
      </div>

      {/* ── Chart + activity ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">{metric === "revenue" ? "Chiffre d'affaires encaissé par jour" : "Commandes par jour"}</h3>
              <p className="text-[12px] text-white/40 mt-0.5">{r} derniers jours · {metric === "revenue" ? `total ${tnd(kpis.revenue.value)}` : `total ${int(kpis.orders.value)}`}</p>
            </div>
            <div className="flex p-1 rounded-lg bg-white/[0.03] border border-white/[0.07]">
              {(["revenue", "orders"] as const).map((m) => (
                <button key={m} onClick={() => setMetric(m)} className={cn("px-3 py-1 rounded-md text-[12px] transition-colors", metric === m ? "bg-white/[0.09] text-white" : "text-white/45 hover:text-white")}>
                  {m === "revenue" ? "Revenus" : "Commandes"}
                </button>
              ))}
            </div>
          </div>
          <AreaChart data={series} format={metric === "revenue" ? (v) => `${int(v)}` : (v) => int(v)} emptyLabel="Aucune vente sur la période" />
        </Card>

        <Card className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Activité récente</h3>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300/80">
              <span className="relative flex w-1.5 h-1.5"><span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70 animate-ping" /><span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-400" /></span>
              en direct
            </span>
          </div>
          {data.activity.length === 0 ? (
            <p className="text-[12.5px] text-white/40 py-10 text-center">Aucune activité pour l&apos;instant.</p>
          ) : (
            <ol className="relative flex-1 space-y-1 overflow-y-auto max-h-[300px] pe-1">
              {data.activity.map((a) => {
                const Icon = { order: ShoppingBag, paid: CreditCard, shipped: Truck, delivered: CheckCircle2, capsule: Package }[a.type];
                return (
                  <li key={a.id}>
                    <Link href={a.href} className="flex gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.03]">
                      <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5 text-[#d9b85c]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12.5px] text-white truncate">{a.title}</p>
                        <p className="text-[11px] text-white/40 truncate">{a.detail}</p>
                      </div>
                      <span className="text-[10.5px] text-white/35 whitespace-nowrap">{timeAgo(a.at)}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>

      {/* ── Breakdowns ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white">Ventes par formule</h3>
          <p className="text-[12px] text-white/40 mb-4">commandes · {r} j</p>
          <BarList rows={data.byPackage.map((b) => ({ label: label(PACKAGE, b.key), value: b.orders, sub: b.revenue ? tnd(b.revenue) : undefined }))} format={int} />
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white">Moyens de paiement</h3>
          <p className="text-[12px] text-white/40 mb-4">commandes · {r} j</p>
          <BarList rows={data.byPayment.map((b) => ({ label: label(PAYMENT, b.key), value: b.orders }))} format={int} />
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white">Occasions</h3>
          <p className="text-[12px] text-white/40 mb-4">commandes · {r} j</p>
          <BarList rows={data.byOccasion.map((b) => ({ label: label(OCCASION, b.key), value: b.orders }))} format={int} />
        </Card>
      </div>

      {/* ── Recent orders ── */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
          <div>
            <h3 className="text-sm font-semibold text-white">Dernières commandes</h3>
            <p className="text-[12px] text-white/40">Contact client en un clic</p>
          </div>
          <Link href="/admin/orders" className="text-[12.5px] text-[#f0d78c] hover:text-white inline-flex items-center gap-1">Toutes les commandes <ArrowUpRight className="w-3.5 h-3.5" /></Link>
        </div>
        {data.recentOrders.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <Star className="w-7 h-7 mx-auto text-white/15" />
            <p className="text-[13px] text-white/45 mt-2">Aucune commande pour l&apos;instant. Elles apparaîtront ici en temps réel.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {data.recentOrders.map((o) => {
              const os = ORDER_STATUS[o.orderStatus] ?? { label: o.orderStatus, cls: "text-white/60 bg-white/5 border-white/10" };
              const ps = PAY_STATUS[o.paymentStatus] ?? { label: o.paymentStatus, cls: "text-white/60" };
              return (
                <div key={o.id} className="flex flex-col md:grid md:grid-cols-[1.3fr_1.2fr_1fr_0.9fr_72px] gap-2 md:gap-4 md:items-center px-5 py-3.5 hover:bg-white/[0.02]">
                  <Link href={`/admin/orders?search=${encodeURIComponent(o.registrationCode)}`} className="min-w-0">
                    <p className="font-mono text-[12px] text-[#f0d78c]">{o.registrationCode}</p>
                    <p className="text-[12.5px] text-white/80 truncate">★ {o.starName} · <span className="text-white/45">{label(PACKAGE, o.packageType)}</span></p>
                  </Link>
                  <div className="min-w-0">
                    <p className="text-[13px] text-white truncate">{o.buyerName}</p>
                    <p className="text-[11px] text-white/40 truncate">{o.buyerEmail}{o.shippingCity ? ` · ${o.shippingCity}` : ""}</p>
                  </div>
                  <div className="flex md:flex-col gap-2 md:gap-1 items-center md:items-start">
                    <span className={cn("text-[11px] px-2 py-0.5 rounded-full border w-fit", os.cls)}>{os.label}</span>
                    <span className={cn("text-[11px]", ps.cls)}>{ps.label}{o.paymentMethod ? ` · ${label(PAYMENT, o.paymentMethod)}` : ""}</span>
                  </div>
                  <div>
                    <p className="text-[13.5px] font-semibold text-white tabular-nums">{o.price} {o.currency}</p>
                    <p className="text-[11px] text-white/35">{timeAgo(o.createdAt)}</p>
                  </div>
                  <div className="flex gap-1.5 md:justify-end">
                    {o.buyerPhone && (
                      <>
                        <a href={`tel:${o.buyerPhone}`} title={`Appeler ${o.buyerPhone}`} className="w-8 h-8 rounded-lg flex items-center justify-center border border-white/[0.08] text-white/55 hover:text-white hover:border-white/20"><Phone className="w-3.5 h-3.5" /></a>
                        <a href={waLink(o.buyerPhone)} target="_blank" rel="noopener noreferrer" title="WhatsApp" className="w-8 h-8 rounded-lg flex items-center justify-center border border-emerald-400/25 text-emerald-300 hover:bg-emerald-400/10"><MessageCircle className="w-3.5 h-3.5" /></a>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* ── Footer facts ── */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-white/40 pb-4">
        <span>★ {int(kpis.stars.named)} étoiles nommées · {int(kpis.stars.available)} disponibles</span>
        <span>✉ Capsules créées ({r} j) : {int(kpis.capsules.value)}</span>
        <span>Expédiées : {pipeline.shipped} · Livrées : {pipeline.delivered}{pipeline.refunded ? ` · Remboursées : ${pipeline.refunded}` : ""}</span>
        <span className="ms-auto">Mis à jour {timeAgo(data.generatedAt)}</span>
      </div>
    </div>
  );
}
