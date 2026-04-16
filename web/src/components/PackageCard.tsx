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

export default function PackageCard({ pkg, index }: Props) {
  const isPopular = pkg.badge === "MOST POPULAR";
  const { t, lang, formatPrice, dir } = useI18n();
  const isAr = lang === "ar";

  // Get translated name/tagline
  const name = t(`pkg.${pkg.id}.name`);
  const tagline = t(`pkg.${pkg.id}.tagline`);

  return (
    <div
      dir={dir}
      className={cn(
        "luxury-card relative flex flex-col rounded-3xl p-6 border backdrop-blur-xl overflow-hidden",
        isPopular
          ? "border-[var(--gold-start)]/40 bg-gradient-to-b from-[var(--gold-start)]/[0.08] via-white/[0.03] to-transparent shadow-[0_0_60px_rgba(207,174,93,0.12)]"
          : "border-white/[0.06] bg-white/[0.03] hover:border-white/[0.12]"
      )}
    >
      {pkg.badge && (
        <div className={cn(
          "absolute -top-3 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-full text-xs font-bold tracking-wide",
          isPopular
            ? "bg-gradient-to-r from-[var(--gold-start)] to-[var(--gold-end)] text-[#060B18] shadow-[0_4px_15px_rgba(207,174,93,0.3)]"
            : "bg-purple-600 text-white shadow-[0_4px_15px_rgba(147,51,234,0.3)]"
        )}>
          {pkg.badge}
        </div>
      )}

      <div className="text-center mb-4">
        <div className={cn(
          "relative w-36 h-36 mx-auto mb-4 rounded-2xl p-1.5",
          "bg-gradient-to-b shadow-lg",
          isPopular
            ? "from-[var(--gold-start)]/40 via-[var(--gold-start)]/20 to-[var(--gold-start)]/5 shadow-[0_8px_30px_rgba(207,174,93,0.2)]"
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
          <div className="text-2xl font-bold text-gold">{formatPrice(pkg.price)}</div>
          <span className="text-emerald-400 text-xs font-semibold">{t("pkg.save")} {pkg.discount}</span>
        </div>
      </div>

      <ul className="space-y-1.5 mb-5 flex-1">
        {pkg.features.map((f) => (
          <li key={f} className="flex items-start gap-1.5 text-xs text-gray-300">
            <Check className="w-3.5 h-3.5 text-[var(--gold-mid)] shrink-0 mt-0.5" />
            {f}
          </li>
        ))}
      </ul>

      <Link
        href={`/order?package=${pkg.id}`}
        className={cn(
          "w-full text-center py-3 px-6 rounded-full font-bold transition-all duration-300",
          isPopular
            ? "btn-luxury"
            : "btn-luxury-outline"
        )}
      >
        {t("pkg.cta")}
      </Link>
    </div>
  );
}
