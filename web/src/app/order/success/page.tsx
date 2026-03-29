"use client";
import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Download, Telescope, Loader2, AlertCircle, PackageCheck, Share2, Heart, Sparkles } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import { useI18n } from "@/lib/i18n";

type PageStatus = "loading" | "paid" | "pending" | "cod" | "error";

function SuccessInner() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code") ?? "";
  const redirectStatus = searchParams.get("redirect_status"); // Stripe appends this
  const { t, lang, dir } = useI18n();
  const isAr = lang === "ar";
  const fontH = isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair";

  const [status, setStatus] = useState<PageStatus>("loading");
  const [deliveryType, setDeliveryType] = useState<string>("");

  const checkStatus = useCallback(async () => {
    if (!code) { setStatus("error"); return; }
    try {
      const res = await fetch(`/api/orders?code=${code}`);
      const data = await res.json();
      if (!data.registration) { setStatus("error"); return; }
      const reg = data.registration;
      setDeliveryType(reg.deliveryType);

      if (reg.deliveryType === "giftbox") {
        // COD — don't show code; customer will receive it in the delivered gift box
        setDeliveryType("giftbox");
        setStatus("cod");
      } else if (reg.paymentStatus === "paid" || redirectStatus === "succeeded") {
        // Stripe payment confirmed (via webhook or redirect)
        setStatus("paid");
      } else if (!reg.paymentIntentId) {
        // No Stripe configured (dev mode) — treat as paid
        setStatus("paid");
      } else {
        setStatus("pending");
      }
    } catch {
      setStatus("error");
    }
  }, [code, redirectStatus]);

  useEffect(() => { checkStatus(); }, [checkStatus]);

  // Poll every 3 s while waiting for payment confirmation
  useEffect(() => {
    if (status !== "pending") return;
    const id = setInterval(checkStatus, 3000);
    return () => clearInterval(id);
  }, [status, checkStatus]);

  /* ---------- loading ---------- */
  if (status === "loading") {
    return (
      <div className="relative min-h-screen">
        <StarField />
        <Navbar />
        <div className="relative z-10 flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 text-yellow-400 animate-spin" />
        </div>
      </div>
    );
  }

  /* ---------- error ---------- */
  if (status === "error") {
    return (
      <div className="relative min-h-screen">
        <StarField />
        <Navbar />
        <div className="relative z-10 max-w-lg mx-auto px-4 pt-28 pb-20 text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h1 className="font-playfair text-2xl font-bold mb-2">Order Not Found</h1>
          <p className="text-gray-400 mb-6">We couldn&apos;t find your order. Please check your email for confirmation.</p>
          <Link href="/" className="text-yellow-400 hover:underline">Back to Homepage</Link>
        </div>
      </div>
    );
  }

  /* ---------- main ---------- */
  const shareText = t("success.shareText");
  const shareUrl = "https://starnomina.tn";

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: t("success.shareTitle"), text: shareText, url: shareUrl });
      } catch { /* user cancelled */ }
    } else {
      navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
    }
  };

  return (
    <div className="relative min-h-screen" dir={dir}>
      <StarField />
      <Navbar />
      <div className="relative z-10 max-w-lg mx-auto px-4 pt-28 pb-20 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
        >
          {status === "paid" ? (
            <>
              {/* Celebration animation */}
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}
                className="relative w-24 h-24 mx-auto mb-6">
                <div className="absolute inset-0 bg-green-500/20 rounded-full animate-ping" />
                <div className="relative w-full h-full bg-green-500/20 rounded-full flex items-center justify-center">
                  <Check className="w-12 h-12 text-green-400" />
                </div>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                className="text-3xl mb-2">✨</motion.div>
              <h1 className={`${fontH} text-3xl font-bold mb-3`}>{t("success.paidTitle")}</h1>
              <p className="text-gray-400 text-base mb-8">{t("success.paidDesc")}</p>
              <div className="bg-indigo-950/50 border border-indigo-400/20 rounded-2xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">{t("success.codeLabel")}</p>
                <p className="font-mono text-2xl font-bold text-yellow-400">{code}</p>
                <p className="text-gray-500 text-xs mt-2">{t("success.codeSave")}</p>
              </div>
            </>
          ) : status === "cod" ? (
            <>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}
                className="w-24 h-24 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <PackageCheck className="w-12 h-12 text-purple-400" />
              </motion.div>
              <h1 className={`${fontH} text-3xl font-bold mb-3`}>{t("success.codTitle")}</h1>
              <p className="text-gray-400 text-base mb-8">{t("success.codDesc")}</p>
              <div className="bg-indigo-950/50 border border-indigo-400/20 rounded-2xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">{t("success.codeLabel")}</p>
                <p className="font-mono text-2xl font-bold text-gray-600">📦 {t("success.codeInBox")}</p>
                <p className="text-gray-500 text-xs mt-2">{t("success.codeInBoxDesc")}</p>
              </div>
            </>
          ) : (
            <>
              <div className="w-24 h-24 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Loader2 className="w-12 h-12 text-yellow-400 animate-spin" />
              </div>
              <h1 className={`${fontH} text-3xl font-bold mb-3`}>{t("success.verifyTitle")}</h1>
              <p className="text-gray-400 text-base mb-8">{t("success.verifyDesc")}</p>
              <div className="bg-indigo-950/50 border border-indigo-400/20 rounded-2xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">{t("success.codeLabel")}</p>
                <p className="font-mono text-2xl font-bold text-gray-600">••••••••••</p>
                <p className="text-gray-500 text-xs mt-2">{t("success.codeAfterPayment")}</p>
              </div>
            </>
          )}

          {/* Viral sharing section */}
          {(status === "paid" || status === "cod") && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
              className="bg-gradient-to-br from-yellow-400/5 to-amber-400/5 border border-yellow-400/20 rounded-2xl p-6 mb-8">
              <Sparkles className="w-6 h-6 text-yellow-400 mx-auto mb-2" />
              <p className="text-white font-semibold mb-1">{t("success.shareHeadline")}</p>
              <p className="text-gray-400 text-sm mb-4">{t("success.shareSub")}</p>
              <button onClick={handleShare}
                className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-white px-6 py-2.5 rounded-full hover:bg-white/15 transition-all text-sm">
                <Share2 className="w-4 h-4" /> {t("success.shareBtn")}
              </button>
            </motion.div>
          )}

          <div className="flex flex-col gap-3">
            {status === "paid" && (
              <Link href={`/lookup?code=${code}`} className="flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-4 rounded-full hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all">
                <Telescope className="w-5 h-5" />
                {t("success.viewRegistry")}
              </Link>
            )}
            {status !== "cod" && (
              <Link href="/mobile" className="flex items-center justify-center gap-2 border border-white/20 text-white px-8 py-4 rounded-full hover:bg-white/10 transition-all">
                <Download className="w-5 h-5" />
                {t("success.downloadApp")}
              </Link>
            )}
            <Link href="/" className="text-gray-500 hover:text-gray-300 text-sm py-2 transition-colors">
              {t("success.backHome")}
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading...</div>}>
      <SuccessInner />
    </Suspense>
  );
}
