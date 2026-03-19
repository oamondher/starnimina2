"use client";
import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingBag, Star, Sparkles, ArrowRight, Filter, Heart, Package } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarField from "@/components/StarField";
import { SHOP_PRODUCTS, SHOP_CATEGORIES, type ShopCategory, type ShopProduct } from "@/lib/shop-products";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function ProductCard({ product }: { product: ShopProduct }) {
  const { t, formatPrice } = useI18n();
  const discount = Math.round((1 - product.price / product.originalPrice) * 100);

  return (
    <Link href={`/shop/${product.slug}`} className="group block">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="relative bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden hover:border-yellow-400/30 hover:bg-white/[0.06] transition-all duration-300 hover:shadow-[0_0_40px_rgba(251,191,36,0.08)]"
      >
        {/* Badge */}
        {product.badge && (
          <div className="absolute top-3 left-3 z-10 bg-gradient-to-r from-yellow-400 to-amber-400 text-black text-[10px] font-bold px-2.5 py-1 rounded-full">
            {product.badge}
          </div>
        )}

        {/* Discount badge */}
        <div className="absolute top-3 right-3 z-10 bg-red-500/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
          -{discount}%
        </div>

        {/* Product visual */}
        <div className="relative h-52 flex items-center justify-center bg-gradient-to-b from-indigo-950/50 to-transparent">
          <div className="text-6xl group-hover:scale-110 transition-transform duration-300">{product.icon}</div>
          {/* Glow effect */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-32 h-32 bg-yellow-400/5 rounded-full blur-3xl group-hover:bg-yellow-400/10 transition-colors" />
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          <div>
            <h3 className="font-semibold text-white text-sm group-hover:text-yellow-300 transition-colors">
              {t(`shop.${product.id}.name`)}
            </h3>
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{t(`shop.${product.id}.desc`)}</p>
          </div>

          {/* Personalizable tag */}
          {product.personalizable && (
            <div className="flex items-center gap-1.5 text-[10px] text-yellow-400/70">
              <Sparkles className="w-3 h-3" />
              {t("shop.personalizable")}
            </div>
          )}

          {/* Price */}
          <div className="flex items-end gap-2">
            <span className="text-lg font-bold text-yellow-400">{formatPrice(product.price)}</span>
            <span className="text-xs text-gray-500 line-through mb-0.5">{formatPrice(product.originalPrice)}</span>
          </div>

          {/* Social proof */}
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
              ))}
              <span className="text-[10px] text-gray-500 ml-1">({product.soldCount.toLocaleString()})</span>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-yellow-400 group-hover:translate-x-1 transition-all" />
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

export default function ShopPage() {
  const [activeCategory, setActiveCategory] = useState<ShopCategory | "all">("all");
  const { t, dir } = useI18n();

  const filtered = activeCategory === "all"
    ? SHOP_PRODUCTS
    : SHOP_PRODUCTS.filter(p => p.category === activeCategory);

  return (
    <div className="relative min-h-screen" dir={dir}>
      <StarField />
      <Navbar />

      {/* Hero */}
      <div className="relative z-10 pt-28 pb-10 text-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-flex items-center gap-2 bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 px-4 py-1.5 rounded-full text-xs font-semibold mb-4">
            <ShoppingBag className="w-3.5 h-3.5" />
            {t("shop.badge")}
          </span>
          <h1 className="font-playfair text-4xl md:text-5xl font-bold text-white mb-3">
            {t("shop.title")}
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto text-sm md:text-base">
            {t("shop.subtitle")}
          </p>
        </motion.div>

        {/* Trust badges */}
        <div className="flex flex-wrap items-center justify-center gap-4 mt-6 text-xs text-gray-500">
          <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-red-400" /> {t("shop.trustHandmade")}</span>
          <span className="flex items-center gap-1"><Package className="w-3.5 h-3.5 text-blue-400" /> {t("shop.trustShipping")}</span>
          <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-yellow-400" /> {t("shop.trustPersonalized")}</span>
        </div>
      </div>

      {/* Category filter */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 mb-8">
        <div className="flex items-center gap-2 justify-center flex-wrap">
          <button
            onClick={() => setActiveCategory("all")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all border",
              activeCategory === "all"
                ? "bg-yellow-400 text-black border-yellow-400 shadow-[0_0_16px_rgba(251,191,36,0.3)]"
                : "border-white/10 bg-white/5 text-gray-400 hover:border-white/30 hover:text-white"
            )}
          >
            <Filter className="w-3.5 h-3.5" />
            {t("shop.allProducts")}
          </button>
          {SHOP_CATEGORIES.map(cat => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all border",
                activeCategory === cat.key
                  ? "bg-yellow-400 text-black border-yellow-400 shadow-[0_0_16px_rgba(251,191,36,0.3)]"
                  : "border-white/10 bg-white/5 text-gray-400 hover:border-white/30 hover:text-white"
              )}
            >
              <span>{cat.icon}</span>
              {t(`shop.cat.${cat.key}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 pb-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >
            {filtered.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </motion.div>
        </AnimatePresence>

        {filtered.length === 0 && (
          <div className="text-center py-20 text-gray-500">
            <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>{t("shop.noProducts")}</p>
          </div>
        )}
      </div>

      {/* CTA Banner: Combine with star naming */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 pb-20">
        <div className="bg-gradient-to-r from-yellow-400/5 to-amber-400/5 border border-yellow-400/20 rounded-2xl p-8 md:p-12 text-center">
          <h2 className="font-playfair text-2xl md:text-3xl font-bold text-white mb-3">{t("shop.ctaTitle")}</h2>
          <p className="text-gray-400 text-sm md:text-base max-w-lg mx-auto mb-6">{t("shop.ctaSubtitle")}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/collections/stars"
              className="bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3 rounded-full hover:shadow-[0_0_24px_rgba(251,191,36,0.4)] transition-all flex items-center gap-2"
            >
              <Star className="w-4 h-4" />
              {t("shop.ctaNameStar")}
            </Link>
            <span className="text-gray-600 text-sm">{t("shop.ctaOr")}</span>
            <Link
              href="/shop/romantic-gift-bundle"
              className="border border-yellow-400/40 text-yellow-400 font-semibold px-8 py-3 rounded-full hover:bg-yellow-400/10 transition-all flex items-center gap-2"
            >
              <Package className="w-4 h-4" />
              {t("shop.ctaBundle")}
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
