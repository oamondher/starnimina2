"use client";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Star, Package, Clock, CheckCircle, Truck, Eye, LogOut, ChevronRight, Phone, Lock, Unlock, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";

type Order = {
  id: string;
  registrationCode: string;
  starName: string;
  dedicatedTo: string | null;
  occasion: string;
  packageType: string;
  deliveryType: string;
  price: number;
  currency: string;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
  star: {
    ra: number;
    dec: number;
    mag: number;
    constellation: string | null;
  };
};

type CapsuleCard = {
  id: string;
  slug: string;
  title: string;
  recipientName: string;
  status: string;
  paymentStatus?: string;
  packageType?: string;
  price?: number;
  currency?: string;
  opensAt: string;
  storageUsedBytes: number;
  _count: { items: number };
};

type Tab = "orders" | "capsules" | "commandes";

const statusConfig: Record<string, { icon: React.ElementType; color: string; bg: string; border: string }> = {
  pending_confirmation: { icon: Phone, color: "text-orange-400", bg: "bg-orange-400/10", border: "border-orange-400/20" },
  processing: { icon: Clock, color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" },
  shipped: { icon: Truck, color: "text-purple-400", bg: "bg-purple-400/10", border: "border-purple-400/20" },
  delivered: { icon: CheckCircle, color: "text-green-400", bg: "bg-green-400/10", border: "border-green-400/20" },
};

const capsuleStatusLabel: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  draft:     { label: "Brouillon", color: "text-gray-400", icon: Package },
  scheduled: { label: "Scellée", color: "text-[#c9a84c]", icon: Lock },
  opened:    { label: "Ouverte", color: "text-green-400", icon: Unlock },
  expired:   { label: "Expirée", color: "text-red-400", icon: Clock },
  disabled:  { label: "Désactivée", color: "text-red-400", icon: Clock },
};

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

function daysUntil(date: string) {
  const diff = new Date(date).getTime() - Date.now();
  if (diff <= 0) return null;
  return Math.ceil(diff / 86400000);
}

export default function AccountPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { t, dir } = useI18n();
  const isAr = dir === "rtl";
  const [orders, setOrders] = useState<Order[]>([]);
  const [capsules, setCapsules] = useState<CapsuleCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("orders");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin?callbackUrl=/account");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") {
      Promise.all([
        fetch("/api/account/orders").then(r => r.json()),
        fetch("/api/capsules").then(r => r.json()),
      ]).then(([ordersData, capsulesData]) => {
        setOrders(ordersData.orders ?? []);
        setCapsules(capsulesData.capsules ?? []);
      }).catch(() => {}).finally(() => setLoading(false));
    }
  }, [status]);

  if (status === "loading" || status === "unauthenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  const user = session?.user;

  return (
    <div className="relative min-h-screen" dir={dir}>
      <StarField />
      <Navbar />
      <div className="relative z-10 max-w-4xl mx-auto px-4 pt-28 pb-20">
        {/* Profile header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            {user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt="" className="w-14 h-14 rounded-full border-2 border-yellow-400/30" />
            ) : (
              <div className="w-14 h-14 rounded-full bg-yellow-400/10 border-2 border-yellow-400/30 flex items-center justify-center text-xl">
                {user?.name?.[0] ?? "⭐"}
              </div>
            )}
            <div>
              <h1 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold text-white`}>
                {t("account.welcome").replace("{name}", user?.name?.split(" ")[0] ?? "")}
              </h1>
              <p className="text-gray-500 text-sm">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex items-center gap-2 text-gray-400 hover:text-red-400 text-sm transition-colors border border-white/10 rounded-lg px-3 py-2 hover:border-red-400/30"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">{t("account.signOut")}</span>
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-yellow-400">{orders.length}</p>
            <p className="text-xs text-gray-500 mt-1">{t("account.totalOrders")}</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{orders.filter(o => ["processing","pending_confirmation"].includes(o.orderStatus)).length}</p>
            <p className="text-xs text-gray-500 mt-1">{t("account.activeOrders")}</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-400">{orders.filter(o => o.orderStatus === "delivered").length}</p>
            <p className="text-xs text-gray-500 mt-1">{t("account.delivered")}</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-[#c9a84c]">{capsules.length}</p>
            <p className="text-xs text-gray-500 mt-1">Capsules</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 mb-6 border-b border-white/10">
          {([["orders", "Mes Étoiles"], ["capsules", "Mes Capsules"], ["commandes", "Mes Commandes"]] as [Tab, string][]).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={cn("px-5 py-2.5 text-sm font-semibold transition-all border-b-2 -mb-px",
                tab === id ? "border-[#c9a84c] text-[#c9a84c]" : "border-transparent text-gray-500 hover:text-gray-300"
              )}>
              {label}
            </button>
          ))}
        </div>

        {/* ── TAB: ORDERS ─────────────────────────────────── */}
        {tab === "orders" && (
          <div className="space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full" />
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center space-y-4">
                <Star className="w-12 h-12 text-gray-600 mx-auto" />
                <p className="text-gray-400">{t("account.noOrders")}</p>
                <Link href="/#packages"
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-6 py-3 rounded-full text-sm">
                  {t("account.nameAStar")} <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map(order => {
                  const sc = statusConfig[order.orderStatus] ?? statusConfig.processing;
                  const StatusIcon = sc.icon;
                  return (
                    <div key={order.id} className="bg-white/5 border border-white/10 rounded-xl p-4 sm:p-5 hover:bg-white/[0.07] transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className={cn("w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border", sc.bg, sc.border)}>
                            <StatusIcon className={cn("w-5 h-5", sc.color)} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-white truncate">{order.starName}</h3>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="font-mono text-[10px] text-yellow-400/80">{order.registrationCode}</span>
                              <span className="text-[10px] text-gray-600">•</span>
                              <span className="capitalize text-xs text-gray-500">{order.packageType}</span>
                              {order.deliveryType === "giftbox" && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">COD</span>
                              )}
                            </div>
                            {order.dedicatedTo && <p className="text-xs text-gray-500 mt-1">{t("account.dedicatedTo")}: {order.dedicatedTo}</p>}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2 flex-shrink-0">
                          <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", sc.bg, sc.border, sc.color)}>
                            {t(`account.status.${order.orderStatus}`)}
                          </span>
                          <span className="text-sm font-bold text-white">{order.price} {order.currency}</span>
                          <span className="text-[10px] text-gray-600">{new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-4 text-[11px] text-gray-500">
                          <span>RA {order.star.ra.toFixed(2)}h</span>
                          <span>Dec {order.star.dec.toFixed(2)}°</span>
                          <span>Mag {order.star.mag.toFixed(1)}</span>
                          {order.star.constellation && <span>{order.star.constellation}</span>}
                        </div>
                        <Link href={`/order/success?code=${order.registrationCode}`}
                          className="flex items-center gap-1 text-yellow-400 hover:text-yellow-300 text-xs transition-colors">
                          <Eye className="w-3 h-3" /> {t("account.viewOrder")}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {orders.length > 0 && (
              <div className="pt-4 text-center">
                <Link href="/#packages"
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3.5 rounded-full text-sm hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all">
                  <Star className="w-4 h-4" /> {t("account.nameAnother")}
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: CAPSULES ────────────────────────────────── */}
        {tab === "capsules" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-400">{capsules.length} capsule{capsules.length !== 1 ? "s" : ""}</p>
              <Link href="/capsule/create"
                className="flex items-center gap-2 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold text-sm px-4 py-2 rounded-xl hover:opacity-90 transition-all">
                <Sparkles className="w-4 h-4" /> Nouvelle capsule
              </Link>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-6 h-6 border-2 border-[#c9a84c] border-t-transparent rounded-full" />
              </div>
            ) : capsules.length === 0 ? (
              <div className="bg-white/[0.03] border border-dashed border-white/10 rounded-2xl p-12 text-center space-y-4">
                <div className="text-5xl">📦</div>
                <p className="text-white font-semibold font-playfair text-xl">Aucune capsule pour l'instant</p>
                <p className="text-gray-500 text-sm max-w-xs mx-auto">Préservez vos souvenirs les plus précieux et offrez-les à travers le temps.</p>
                <Link href="/capsule/create"
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold px-6 py-3 rounded-full text-sm">
                  Créer ma première capsule
                </Link>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {capsules.map(cap => {
                  const s = capsuleStatusLabel[cap.status] ?? capsuleStatusLabel.draft;
                  const StatusIcon = s.icon;
                  const days = daysUntil(cap.opensAt);
                  return (
                    <div key={cap.id} className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 hover:border-[#c9a84c]/30 transition-all">
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <h3 className="font-semibold text-white text-sm line-clamp-1">{cap.title}</h3>
                          <p className="text-xs text-gray-500 mt-0.5">Pour {cap.recipientName}</p>
                        </div>
                        <span className={cn("flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full bg-white/5 border border-white/10 flex-shrink-0", s.color)}>
                          <StatusIcon className="w-3 h-3" /> {s.label}
                        </span>
                      </div>
                      <div className="space-y-1.5 mb-4">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Ouverture</span>
                          <span className="text-gray-300">{new Date(cap.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span>
                        </div>
                        {days !== null && (
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-500">Dans</span>
                            <span className="text-[#c9a84c] font-semibold">{days} jour{days !== 1 ? "s" : ""}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Souvenirs</span>
                          <span className="text-gray-300">{cap._count.items}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Stockage</span>
                          <span className="text-gray-300">{formatBytes(cap.storageUsedBytes)}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {cap.status === "draft" && (
                          <Link href={`/capsule/create?resume=${cap.slug}`}
                            className="flex-1 text-center text-xs font-semibold py-2 bg-[#c9a84c]/10 border border-[#c9a84c]/20 text-[#c9a84c] rounded-xl hover:bg-[#c9a84c]/20 transition-all">
                            Continuer
                          </Link>
                        )}
                        {cap.status === "opened" && (
                          <Link href={`/capsule/open/${cap.slug}`}
                            className="flex-1 text-center text-xs font-semibold py-2 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl hover:bg-green-500/20 transition-all">
                            Voir la capsule
                          </Link>
                        )}
                        {cap.status === "scheduled" && (
                          <div className="flex-1 text-center text-xs py-2 text-[#c9a84c] bg-[#c9a84c]/5 border border-[#c9a84c]/15 rounded-xl">
                            🔒 Scellée
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TAB: COMMANDES (Unified Timeline) ─────────── */}
        {tab === "commandes" && (
          <div className="space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-6 h-6 border-2 border-[#c9a84c] border-t-transparent rounded-full" />
              </div>
            ) : orders.length === 0 && capsules.length === 0 ? (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center space-y-4">
                <Package className="w-12 h-12 text-gray-600 mx-auto" />
                <p className="text-gray-400">Aucune commande</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Star orders */}
                {orders.map(order => {
                  const payLabel = order.paymentStatus === "paid" ? "Payée" : order.paymentStatus === "refunded" ? "Remboursée" : "En attente";
                  const payColor = order.paymentStatus === "paid" ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" : "text-amber-400 bg-amber-400/10 border-amber-400/20";
                  const timeline = [
                    { step: "Commandé", done: true },
                    { step: "Paiement", done: order.paymentStatus === "paid" },
                    { step: "Validation", done: order.orderStatus !== "pending_confirmation" && order.paymentStatus === "paid" },
                    { step: "Livraison", done: order.orderStatus === "shipped" || order.orderStatus === "delivered" },
                  ];
                  return (
                    <div key={order.id} className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 hover:border-[#c9a84c]/20 transition-all">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-[#c9a84c]/20 bg-[#c9a84c]/5">
                            <Star className="w-4 h-4 text-[#c9a84c]" />
                          </div>
                          <div>
                            <p className="text-white font-semibold text-sm">Votre Étoile — {order.starName}</p>
                            <p className="text-gray-500 text-[10px] font-mono mt-0.5">{order.registrationCode}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={cn("text-[10px] px-2 py-0.5 rounded-full border font-bold", payColor)}>
                            {payLabel}
                          </span>
                          <p className="text-white font-bold text-sm mt-1">{order.price} {order.currency}</p>
                        </div>
                      </div>
                      {/* Timeline */}
                      <div className="flex items-center gap-0 mt-3 pt-3 border-t border-white/5">
                        {timeline.map((t, i) => (
                          <div key={t.step} className="flex items-center flex-1">
                            <div className="flex flex-col items-center flex-1">
                              <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[9px]",
                                t.done ? "bg-[#c9a84c] text-black" : "border border-white/20 text-gray-600"
                              )}>
                                {t.done ? "✓" : i + 1}
                              </div>
                              <span className={cn("text-[9px] mt-1", t.done ? "text-white" : "text-gray-600")}>{t.step}</span>
                            </div>
                            {i < timeline.length - 1 && (
                              <div className={cn("h-px flex-1 -mt-3", t.done ? "bg-[#c9a84c]/40" : "bg-white/10")} />
                            )}
                          </div>
                        ))}
                      </div>
                      <p className="text-[10px] text-gray-600 mt-3">
                        {new Date(order.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                      </p>
                    </div>
                  );
                })}

                {/* Capsule orders */}
                {capsules.map(cap => {
                  const payStatus = (cap as CapsuleCard).paymentStatus ?? "pending_payment";
                  const payLabel = payStatus === "paid" ? "Payée" : payStatus === "unpaid" ? "Non payée" : "En attente";
                  const payColor = payStatus === "paid" ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" : payStatus === "unpaid" ? "text-red-400 bg-red-400/10 border-red-400/20" : "text-amber-400 bg-amber-400/10 border-amber-400/20";
                  const timeline = [
                    { step: "Commandé", done: true },
                    { step: "Paiement", done: payStatus === "paid" },
                    { step: "Validation", done: payStatus === "paid" },
                    { step: "Activation", done: cap.status === "scheduled" || cap.status === "opened" },
                  ];
                  return (
                    <div key={cap.id} className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 hover:border-[#c9a84c]/20 transition-all">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-purple-500/20 bg-purple-500/5">
                            <Lock className="w-4 h-4 text-purple-400" />
                          </div>
                          <div>
                            <p className="text-white font-semibold text-sm">Votre Capsule Temporelle</p>
                            <p className="text-gray-500 text-[10px] mt-0.5">{cap.title} — pour {cap.recipientName}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={cn("text-[10px] px-2 py-0.5 rounded-full border font-bold", payColor)}>
                            {payLabel}
                          </span>
                          <p className="text-white font-bold text-sm mt-1">{(cap as CapsuleCard).price ?? 19} TND</p>
                        </div>
                      </div>
                      {/* Timeline */}
                      <div className="flex items-center gap-0 mt-3 pt-3 border-t border-white/5">
                        {timeline.map((t, i) => (
                          <div key={t.step} className="flex items-center flex-1">
                            <div className="flex flex-col items-center flex-1">
                              <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[9px]",
                                t.done ? "bg-[#c9a84c] text-black" : "border border-white/20 text-gray-600"
                              )}>
                                {t.done ? "✓" : i + 1}
                              </div>
                              <span className={cn("text-[9px] mt-1", t.done ? "text-white" : "text-gray-600")}>{t.step}</span>
                            </div>
                            {i < timeline.length - 1 && (
                              <div className={cn("h-px flex-1 -mt-3", t.done ? "bg-[#c9a84c]/40" : "bg-white/10")} />
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between mt-3 text-[10px] text-gray-600">
                        <span>Ouverture: {new Date(cap.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span>
                        <span className="font-mono">{cap.slug}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
