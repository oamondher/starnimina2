"use client";
import { Star, CheckCircle2 } from "lucide-react";

interface Review {
  name: string;
  rating: number;
  content: string;
  occasion: string;
  verified?: boolean;
}

export default function ReviewCard({ review, index }: { review: Review; index: number }) {
  return (
    <div
      className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-yellow-400/20 transition-colors relative"
    >
      {/* Verified badge */}
      {review.verified && (
        <div className="absolute top-4 right-4 flex items-center gap-1 text-emerald-400 text-[10px] font-semibold bg-emerald-400/10 px-2 py-0.5 rounded-full">
          <CheckCircle2 className="w-3 h-3" />
          Verified
        </div>
      )}
      <div className="flex items-center gap-1 mb-3">
        {Array.from({ length: review.rating }).map((_, i) => (
          <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
        ))}
      </div>
      <p className="text-gray-300 text-sm leading-relaxed mb-4">&ldquo;{review.content}&rdquo;</p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Avatar circle */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-400/20 to-amber-600/20 border border-yellow-400/30 flex items-center justify-center text-yellow-400 text-xs font-bold">
            {review.name.charAt(0)}
          </div>
          <span className="font-semibold text-sm">{review.name}</span>
        </div>
        <span className="text-xs text-gray-500 bg-white/5 px-2 py-1 rounded-full">{review.occasion}</span>
      </div>
    </div>
  );
}
