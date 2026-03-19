"use client";
import { Star } from "lucide-react";

interface Review {
  name: string;
  rating: number;
  content: string;
  occasion: string;
}

export default function ReviewCard({ review, index }: { review: Review; index: number }) {
  return (
    <div
      className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-yellow-400/20 transition-colors"
    >
      <div className="flex items-center gap-1 mb-3">
        {Array.from({ length: review.rating }).map((_, i) => (
          <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
        ))}
      </div>
      <p className="text-gray-300 text-sm leading-relaxed mb-4">&ldquo;{review.content}&rdquo;</p>
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm">{review.name}</span>
        <span className="text-xs text-gray-500 bg-white/5 px-2 py-1 rounded-full">{review.occasion}</span>
      </div>
    </div>
  );
}
