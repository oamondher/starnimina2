"use client";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { PACKAGES, PackageType } from "@/lib/packages";
import { Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface Props {
  pkg: typeof PACKAGES[PackageType];
  index: number;
}

export default function PackageCard({ pkg, index: _index }: Props) {
  const isPopular = pkg.badge === "MOST POPULAR";
  const { t, lang, formatPrice, dir } = useI18n();
  const isAr = lang === "ar";

  // Get translated name/tagline
  const name = t(`pkg.${pkg.id}.name`);
  const tagline = t(`pkg.${pkg.id}.tagline`);

  // Localized badge label (was hard-coded English before)
  const badgeLabel = !pkg.badge
    ? null
    : isPopular
    ? (isAr ? "الأكثر طلبًا" : lang === "fr" ? "LE PLUS POPULAIRE" : "MOST POPULAR")
    : (isAr ? "بريميوم" : "PREMIUM");

  return (
    <div
      dir={dir}
      className={cn(
        "relative flex flex-col rounded-2xl p-5 border transition-all",
        isPopular
          ? "border-yellow-400/60 bg-gradient-to-b from-yellow-400/10 to-transparent shadow-[0_0_40px_rgba(251,191,36,0.15)]"
          : "border-white/10 bg-white/5 hover:border-white/20"
      )}
    >
      {badgeLabel && (
        <div className={cn(
          "absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold",
          isPopular ? "bg-yellow-400 text-black" : "bg-purple-600 text-white"
        )}>
          {badgeLabel}
        </div>
      )}

      <div className="text-center mb-4">
        <div className={cn(
          "relative w-36 h-36 mx-auto mb-4 rounded-2xl p-1.5",
          "bg-gradient-to-b shadow-lg",
          isPopular
            ? "from-yellow-400/40 via-yellow-400/20 to-yellow-400/5 shadow-yellow-400/20"
            : pkg.badge === "PREMIUM"
            ? "from-purple-400/40 via-purple-400/20 to-purple-400/5 shadow-purple-400/20"
            : "from-blue-400/30 via-blue-400/15 to-blue-400/5 shadow-blue-400/15"
        )}>
          <div className="relative w-full h-full rounded-xl overflow-hidden bg-[#0c0c24]">
            <Image
              src={pkg.image}
              alt={name}
              fill
              className="object-cover"
              sizes="144px"
            />
          </div>
        </div>
        <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-lg font-bold mb-1`}>{name}</h3>
        <p className="text-gray-400 text-xs">{tagline}</p>
        <div className="mt-3">
          <span className="text-gray-500 line-through text-sm">{formatPrice(pkg.originalPrice)}</span>
          <div className="text-2xl font-bold text-yellow-400">{formatPrice(pkg.price)}</div>
          <span className="text-emerald-400 text-xs font-semibold">{t("pkg.save")} {pkg.discount}</span>
        </div>
      </div>

      <ul className="space-y-1.5 mb-5 flex-1">
        {pkg.features.map((featKey) => (
          <li key={featKey} className="flex items-start gap-1.5 text-xs text-gray-300">
            <Check className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
            {t(featKey)}
          </li>
        ))}
      </ul>

      <Link
        href={`/order?package=${pkg.id}`}
        className={cn(
          "w-full text-center py-3 px-6 rounded-full font-bold transition-all",
          isPopular
            ? "bg-gradient-to-r from-yellow-400 to-amber-400 text-black hover:shadow-[0_0_20px_rgba(251,191,36,0.5)]"
            : "border border-yellow-400/50 text-yellow-400 hover:bg-yellow-400/10"
        )}
      >
        {t("pkg.cta")}
      </Link>
    </div>
  );
}
