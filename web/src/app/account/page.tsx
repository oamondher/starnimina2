"use client";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Star, Package, Clock, CheckCircle, Truck, Eye, LogOut, ChevronRight, Phone } from "lucide-react";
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

const statusConfig: Record<string, { icon: React.ElementType; color: string; bg: string; border: string }> = {
  pending_confirmation: { icon: Phone, color: "text-orange-400", bg: "bg-orange-400/10", border: "border-orange-400/20" },
  processing: { icon: Clock, color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" },
  shipped: { icon: Truck, color: "text-purple-400", bg: "bg-purple-400/10", border: "border-purple-400/20" },
  delivered: { icon: CheckCircle, color: "text-green-400", bg: "bg-green-400/10", border: "border-green-400/20" },
};

export default function AccountPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { t, dir } = useI18n();
  const isAr = dir === "rtl";
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin?callbackUrl=/account");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/account/orders")
        .then(r => r.json())
        .then(data => setOrders(data.orders ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-yellow-400">{orders.length}</p>
            <p className="text-xs text-gray-500 mt-1">{t("account.totalOrders")}</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{orders.filter(o => o.orderStatus === "processing" || o.orderStatus === "pending_confirmation").length}</p>
            <p className="text-xs text-gray-500 mt-1">{t("account.activeOrders")}</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-400">{orders.filter(o => o.orderStatus === "delivered").length}</p>
            <p className="text-xs text-gray-500 mt-1">{t("account.delivered")}</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-purple-400">{orders.filter(o => o.orderStatus === "shipped").length}</p>
            <p className="text-xs text-gray-500 mt-1">{t("account.shipped")}</p>
          </div>
        </div>

        {/* Orders */}
        <div className="space-y-4">
          <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-xl font-bold text-white`}>
            {t("account.myOrders")}
          </h2>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full" />
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center space-y-4">
              <Star className="w-12 h-12 text-gray-600 mx-auto" />
              <p className="text-gray-400">{t("account.noOrders")}</p>
              <Link
                href="/collections/stars"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-6 py-3 rounded-full text-sm hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all"
              >
                {t("account.nameAStar")} <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map(order => {
                const sc = statusConfig[order.orderStatus] ?? statusConfig.processing;
                const StatusIcon = sc.icon;
                return (
                  <div
                    key={order.id}
                    className="bg-white/5 border border-white/10 rounded-xl p-4 sm:p-5 hover:bg-white/[0.07] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={cn("w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0", sc.bg, sc.border, "border")}>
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
                          {order.dedicatedTo && (
                            <p className="text-xs text-gray-500 mt-1">{t("account.dedicatedTo")}: {order.dedicatedTo}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", sc.bg, sc.border, sc.color)}>
                          {t(`account.status.${order.orderStatus}`)}
                        </span>
                        <span className="text-sm font-bold text-white">{order.price} {order.currency}</span>
                        <span className="text-[10px] text-gray-600">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {/* Star info */}
                    <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-4 text-[11px] text-gray-500">
                        <span>RA {order.star.ra.toFixed(2)}h</span>
                        <span>Dec {order.star.dec.toFixed(2)}°</span>
                        <span>Mag {order.star.mag.toFixed(1)}</span>
                        {order.star.constellation && <span>{order.star.constellation}</span>}
                      </div>
                      <Link
                        href={`/order/success?code=${order.registrationCode}`}
                        className="flex items-center gap-1 text-yellow-400 hover:text-yellow-300 text-xs transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        {t("account.viewOrder")}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Name another star CTA */}
        {orders.length > 0 && (
          <div className="mt-8 text-center">
            <Link
              href="/collections/stars"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3.5 rounded-full text-sm hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all"
            >
              <Star className="w-4 h-4" />
              {t("account.nameAnother")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
