"use client";
import { useState, use } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft, ShoppingBag, Star, Sparkles, Check, Truck, Zap,
  Shield, Heart, Package, CreditCard, ChevronRight,
  Compass, MousePointerClick, ArrowRight,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarField from "@/components/StarField";
import { getProductBySlug, getEffectivePrice, SHOP_PRODUCTS, type DeliveryType } from "@/lib/shop-products";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Live 3D sky — client-side only (WebGL). Shows the universe behind every package.
const SkyViewer = dynamic(() => import("@/components/SkyViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#060612]">
      <div className="w-10 h-10 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
    </div>
  ),
});

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const product = getProductBySlug(slug);
  const router = useRouter();
  const { t, formatPrice, dir, lang } = useI18n();
  const isAr = lang === "ar";

  const [deliveryType, setDeliveryType] = useState<DeliveryType>("giftbox");
  const [personalization, setPersonalization] = useState<Record<string, string>>({});
  const [liked, setLiked] = useState(false);

  if (!product) {
    return (
      <div className="relative min-h-screen flex items-center justify-center" dir={dir}>
        <StarField />
        <Navbar />
        <div className="relative z-10 text-center">
          <p className="text-gray-400 text-lg mb-4">{t("shop.notFound")}</p>
          <Link href="/shop" className="text-yellow-400 hover:underline flex items-center gap-2 justify-center">
            <ArrowLeft className="w-4 h-4" /> {t("shop.backToShop")}
          </Link>
        </div>
      </div>
    );
  }

  const effectivePrice = getEffectivePrice(product.price, deliveryType);
  const discount = Math.round((1 - effectivePrice / product.originalPrice) * 100);

  // Other products for "You may also like"
  const relatedProducts = SHOP_PRODUCTS
    .filter(p => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const handleAddToOrder = () => {
    // Navigate to the order page with the product as an addon
    const params = new URLSearchParams({
      addon: product.id,
      delivery: deliveryType,
      ...personalization,
    });
    router.push(`/order?${params.toString()}`);
  };

  return (
    <div className="relative min-h-screen" dir={dir}>
      <StarField />
      <Navbar />

      <div className="relative z-10 max-w-6xl mx-auto px-4 pt-28 pb-20">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-6">
          <Link href="/shop" className="hover:text-yellow-400 transition-colors">{t("shop.title")}</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-400">{t(`shop.cat.${product.category}`)}</span>
          <ChevronRight className="w-3 h-3" />
          <span className="text-white">{t(`shop.${product.id}.name`)}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* ——— LEFT: Product Visual ——— */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="relative aspect-square rounded-2xl bg-gradient-to-b from-indigo-950/60 to-[#060612] border border-white/10 flex items-center justify-center overflow-hidden">
              {/* Badges */}
              {product.badge && (
                <div className="absolute top-4 left-4 z-10 bg-gradient-to-r from-yellow-400 to-amber-400 text-black text-xs font-bold px-3 py-1.5 rounded-full">
                  {product.badge}
                </div>
              )}
              <button
                onClick={() => setLiked(!liked)}
                className={cn("absolute top-4 right-4 z-10 p-2 rounded-full border transition-all",
                  liked
                    ? "bg-red-500/20 border-red-500/40 text-red-400"
                    : "bg-white/5 border-white/10 text-gray-500 hover:text-red-400 hover:border-red-500/30"
                )}
              >
                <Heart className={cn("w-5 h-5", liked && "fill-red-400")} />
              </button>

              {/* Icon */}
              <div className="text-[120px] md:text-[160px]">{product.icon}</div>

              {/* Glow */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-72 h-72 bg-yellow-400/5 rounded-full blur-3xl" />
              </div>

              {/* Discount badge */}
              <div className="absolute bottom-4 right-4 bg-red-500/90 text-white text-sm font-bold px-3 py-1.5 rounded-full">
                -{discount}%
              </div>
            </div>

            {/* Trust features */}
            <div className="grid grid-cols-3 gap-3 mt-4">
              {[
                { icon: Shield, text: t("shop.trustGuarantee") },
                { icon: Truck, text: t("shop.trustFastShip") },
                { icon: Sparkles, text: t("shop.trustQuality") },
              ].map(({ icon: Icon, text }, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5 p-3 bg-white/[0.03] border border-white/5 rounded-xl text-center">
                  <Icon className="w-4 h-4 text-yellow-400/60" />
                  <span className="text-[10px] text-gray-500">{text}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* ——— RIGHT: Product Info ——— */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-6"
          >
            {/* Title & rating */}
            <div>
              <h1 className={cn("text-3xl font-bold text-white mb-2", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
                {t(`shop.${product.id}.name`)}
              </h1>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <span className="text-sm text-gray-500">({product.soldCount.toLocaleString()} {t("shop.sold")})</span>
              </div>
            </div>

            {/* Description */}
            <p className="text-gray-400 text-sm leading-relaxed">{t(`shop.${product.id}.longDesc`)}</p>

            {/* What's included (for bundles) */}
            {product.category === "bundles" && (
              <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4 space-y-2">
                <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">{t("shop.bundleIncludes")}</p>
                {(t(`shop.${product.id}.includes`) || "").split("|").map((item, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                    <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                    <span>{item.trim()}</span>
                  </div>
                ))}
              </div>
            )}

            {/* ——— Delivery Option ——— */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-white">{t("shop.deliveryChoice")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Gift Box - COD */}
                <button
                  type="button"
                  onClick={() => setDeliveryType("giftbox")}
                  className={cn(
                    "relative p-4 rounded-xl border-2 text-left transition-all",
                    deliveryType === "giftbox"
                      ? "border-yellow-400 bg-yellow-400/5 shadow-[0_0_20px_rgba(251,191,36,0.15)]"
                      : "border-white/10 bg-white/[0.02] hover:border-white/30"
                  )}
                >
                  {deliveryType === "giftbox" && (
                    <div className="absolute top-2 right-2 bg-yellow-400 rounded-full p-0.5">
                      <Check className="w-3 h-3 text-black" />
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    <Package className="w-5 h-5 text-yellow-400" />
                    <span className="font-semibold text-white text-sm">{t("shop.giftBoxLabel")}</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mb-2">{t("shop.giftBoxDesc")}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-yellow-400">{formatPrice(product.price)}</span>
                    <span className="text-[10px] bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full">{t("shop.cod")}</span>
                  </div>
                </button>

                {/* Digital Only */}
                <button
                  type="button"
                  onClick={() => setDeliveryType("digital")}
                  className={cn(
                    "relative p-4 rounded-xl border-2 text-left transition-all",
                    deliveryType === "digital"
                      ? "border-blue-400 bg-blue-400/5 shadow-[0_0_20px_rgba(96,165,250,0.15)]"
                      : "border-white/10 bg-white/[0.02] hover:border-white/30"
                  )}
                >
                  {deliveryType === "digital" && (
                    <div className="absolute top-2 right-2 bg-blue-400 rounded-full p-0.5">
                      <Check className="w-3 h-3 text-black" />
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-5 h-5 text-blue-400" />
                    <span className="font-semibold text-white text-sm">{t("shop.digitalLabel")}</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mb-2">{t("shop.digitalDesc")}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-blue-400">{formatPrice(getEffectivePrice(product.price, "digital"))}</span>
                    <span className="text-xs text-gray-500 line-through">{formatPrice(product.price)}</span>
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full">-50%</span>
                  </div>
                </button>
              </div>
            </div>

            {/* ——— Personalization ——— */}
            {product.personalizable && product.personalizationFields && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-yellow-400" />
                  <p className="text-sm font-semibold text-white">{t("shop.personalize")}</p>
                </div>
                <div className="space-y-3 bg-white/[0.03] border border-white/10 rounded-xl p-4">
                  {product.personalizationFields.map(field => (
                    <div key={field.key}>
                      <label className="block text-xs text-gray-500 mb-1.5">{t(`shop.field.${field.key}`)}</label>
                      {field.type === "select" ? (
                        <select
                          value={personalization[field.key] ?? ""}
                          onChange={e => setPersonalization(prev => ({ ...prev, [field.key]: e.target.value }))}
                          className="w-full bg-[#0d0d24] border border-white/20 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-yellow-400/50 transition-colors"
                        >
                          <option value="">{t("shop.selectOption")}</option>
                          {field.options?.map(opt => (
                            <option key={opt} value={opt} className="bg-[#0a0a1a]">{opt}</option>
                          ))}
                        </select>
                      ) : field.type === "date" ? (
                        <input
                          type="date"
                          value={personalization[field.key] ?? ""}
                          onChange={e => setPersonalization(prev => ({ ...prev, [field.key]: e.target.value }))}
                          className="w-full bg-[#0d0d24] border border-white/20 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-yellow-400/50 transition-colors"
                        />
                      ) : (
                        <input
                          type="text"
                          value={personalization[field.key] ?? ""}
                          onChange={e => setPersonalization(prev => ({ ...prev, [field.key]: e.target.value }))}
                          maxLength={field.maxLength}
                          placeholder={t(`shop.field.${field.key}Placeholder`)}
                          className="w-full bg-[#0d0d24] border border-white/20 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-yellow-400/50 transition-colors"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ——— Price summary & CTA ——— */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-sm text-gray-400">
                <span>{t(`shop.${product.id}.name`)}</span>
                <span className="line-through opacity-60">{formatPrice(product.originalPrice)}</span>
              </div>
              {deliveryType === "digital" && (
                <div className="flex justify-between text-sm text-blue-400">
                  <span>{t("shop.digitalDiscount")}</span>
                  <span>-50%</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg border-t border-white/10 pt-2">
                <span className="text-white">{t("order.total")}</span>
                <span className="text-yellow-400">{formatPrice(effectivePrice)}</span>
              </div>
              <p className="text-[10px] text-gray-600">
                {deliveryType === "giftbox" ? t("shop.codNote") : t("shop.digitalNote")}
              </p>
            </div>

            {/* CTA buttons */}
            <div className="space-y-3">
              <button
                onClick={handleAddToOrder}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold py-4 rounded-full hover:shadow-[0_0_24px_rgba(251,191,36,0.4)] transition-all text-sm"
              >
                <ShoppingBag className="w-5 h-5" />
                {deliveryType === "giftbox" ? t("shop.orderCOD") : t("shop.orderOnline")} — {formatPrice(effectivePrice)}
              </button>
              <p className="text-center text-[10px] text-gray-600">{t("shop.secureNote")}</p>
            </div>
          </motion.div>
        </div>

        {/* ——— Explore the living sky ——— */}
        <div className="mt-20">
          <div className="text-center mb-6">
            <p className="text-[var(--gold-mid)] text-xs font-semibold tracking-[0.3em] uppercase mb-2">
              {isAr ? "شاهدها في السماء" : lang === "fr" ? "Voyez-la dans le ciel" : "See It In The Sky"}
            </p>
            <h2 className={cn("text-2xl md:text-3xl font-bold", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
              {isAr ? "استكشف الكون الذي تنتمي إليه نجمتك" : lang === "fr" ? "Explorez l’univers auquel appartient votre étoile" : "Explore the universe your star belongs to"}
            </h2>
          </div>
          <div className="relative rounded-3xl overflow-hidden border border-[var(--gold-start)]/20 shadow-[0_30px_120px_-30px_rgba(120,80,220,0.5)]">
            <div className="relative h-[50vh] min-h-[340px] md:h-[58vh] md:min-h-[440px] bg-[#060612]">
              <SkyViewer className="w-full h-full" showControls={false} defaultPanelOpen={false} showMilkyWay={false} />
              <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: "inset 0 0 130px 36px rgba(2,1,8,0.75)" }} />
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/15 rounded-full px-4 py-1.5">
                  <MousePointerClick className="w-3.5 h-3.5 text-[var(--gold-mid)]" />
                  <span className="text-white/80 text-[11px] font-medium tracking-wide">
                    {isAr ? "اسحب لاستكشاف السماء" : lang === "fr" ? "Glissez pour explorer le ciel" : "Drag to explore the sky"}
                  </span>
                </div>
              </div>
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20">
                <Link href="/sky-view"
                  className="group inline-flex items-center gap-2 bg-gradient-to-r from-[var(--gold-start)] to-[var(--gold-end)] text-black font-bold text-xs md:text-sm px-6 py-3 rounded-full shadow-[0_10px_40px_-8px_rgba(251,191,36,0.6)] hover:scale-[1.04] transition-transform">
                  <Compass className="w-4 h-4" />
                  {isAr ? "ادخل السماء الكاملة" : lang === "fr" ? "Entrer dans le ciel complet" : "Enter the full sky"}
                  <ArrowRight className={cn("w-4 h-4 group-hover:translate-x-1 transition-transform", isAr && "rotate-180")} />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* ——— Related Products ——— */}
        {relatedProducts.length > 0 && (
          <div className="mt-20">
            <h2 className={cn("text-xl font-bold text-white mb-6", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
              {t("shop.youMayLike")}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map(p => (
                <Link key={p.id} href={`/shop/${p.slug}`}
                  className="group bg-white/[0.03] border border-white/10 rounded-xl p-4 hover:border-yellow-400/20 transition-all">
                  <div className="text-4xl text-center mb-3 group-hover:scale-110 transition-transform">{p.icon}</div>
                  <h3 className="text-sm font-medium text-white group-hover:text-yellow-300 transition-colors truncate">{t(`shop.${p.id}.name`)}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm font-bold text-yellow-400">{formatPrice(p.price)}</span>
                    <span className="text-[10px] text-gray-500 line-through">{formatPrice(p.originalPrice)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
