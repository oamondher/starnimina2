"use client";
import { Star, CheckCircle2 } from "lucide-react";

interface Review {
  name: string;
  rating: number;
  content: string;
  occasion: string;
  verified?: boolean;
  verifiedLabel?: string;
}

export default function ReviewCard({ review, index: _index }: { review: Review; index: number }) {
  return (
    <div
      className="luxury-card glass-panel rounded-3xl p-6 relative overflow-hidden group"
    >
      {/* Subtle hover glow */}
      <div className="absolute -top-12 -right-12 w-32 h-32 bg-[var(--gold-start)]/[0.04] rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Verified badge */}
      {review.verified && (
        <div className="absolute top-4 right-4 flex items-center gap-1 text-emerald-400 text-[10px] font-semibold bg-emerald-400/10 backdrop-blur-sm px-2.5 py-1 rounded-full border border-emerald-400/20">
          <CheckCircle2 className="w-3 h-3" />
          {review.verifiedLabel ?? "Verified"}
        </div>
      )}
      <div className="flex items-center gap-1 mb-3">
        {Array.from({ length: review.rating }).map((_, i) => (
          <Star key={i} className="w-4 h-4 fill-[var(--gold-mid)] text-[var(--gold-mid)]" />
        ))}
      </div>
      <p className="text-gray-300 text-sm leading-relaxed mb-4">&ldquo;{review.content}&rdquo;</p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {/* Avatar circle */}
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--gold-start)]/20 to-[var(--gold-end)]/10 border border-[var(--gold-start)]/30 flex items-center justify-center text-[var(--gold-mid)] text-xs font-bold">
            {review.name.charAt(0)}
          </div>
          <span className="font-semibold text-sm text-white/90">{review.name}</span>
        </div>
        <span className="text-xs text-gray-500 bg-white/[0.04] backdrop-blur-sm px-2.5 py-1 rounded-full border border-white/[0.06]">{review.occasion}</span>
      </div>
    </div>
  );
}
