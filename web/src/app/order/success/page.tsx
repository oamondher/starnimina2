"use client";
import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Download, Telescope, Loader2, AlertCircle, PackageCheck, Share2, Heart, Sparkles, Clock, Building2, Wallet, CreditCard, Banknote } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import { useI18n } from "@/lib/i18n";

type PageStatus = "loading" | "paid" | "pending" | "pending_manual" | "cod" | "error";

function SuccessInner() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code") ?? "";
  const redirectStatus = searchParams.get("redirect_status"); // Stripe appends this
  const { t, lang, dir } = useI18n();
  const isAr = lang === "ar";
  const fontH = isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair";

  const [status, setStatus] = useState<PageStatus>("loading");
  const [deliveryType, setDeliveryType] = useState<string>("");
  const [orderPaymentMethod, setOrderPaymentMethod] = useState<string>("");

  const checkStatus = useCallback(async () => {
    if (!code) { setStatus("error"); return; }
    try {
      const res = await fetch(`/api/orders?code=${code}`);
      const data = await res.json();
      if (!data.registration) { setStatus("error"); return; }
      const reg = data.registration;
      setDeliveryType(reg.deliveryType);
      setOrderPaymentMethod(reg.paymentMethod || "");

      if (reg.deliveryType === "giftbox" && reg.paymentMethod === "cod") {
        setStatus("cod");
      } else if (reg.paymentStatus === "paid" || redirectStatus === "succeeded") {
        setStatus("paid");
      } else if (reg.paymentMethod && ["flouci", "binance", "virement"].includes(reg.paymentMethod)) {
        // Manual payment — waiting for admin verification
        setStatus("pending_manual");
      } else if (reg.deliveryType === "giftbox") {
        // Giftbox without specific payment method
        setStatus("cod");
      } else if (!reg.paymentIntentId) {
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
    <div className="relative min-h-screen vignette" dir={dir}>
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
              <div className="glass-panel rounded-3xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">{t("success.codeLabel")}</p>
                <p className="font-mono text-2xl font-bold text-gold">{code}</p>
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
              <div className="glass-panel rounded-3xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">{t("success.codeLabel")}</p>
                <p className="font-mono text-2xl font-bold text-gray-600">📦 {t("success.codeInBox")}</p>
                <p className="text-gray-500 text-xs mt-2">{t("success.codeInBoxDesc")}</p>
              </div>
            </>
          ) : status === "pending_manual" ? (
            <>
              {/* Success card image */}
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", delay: 0.2 }}
                className="mx-auto mb-6 max-w-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/pay/success-card.jpg" alt="Commande enregistrée" className="w-full rounded-2xl shadow-2xl shadow-amber-500/10" />
              </motion.div>

              <h1 className={`${fontH} text-3xl font-bold mb-3`}>Paiement en attente de vérification</h1>
              <p className="text-gray-400 text-base mb-6">
                {orderPaymentMethod === "virement"
                  ? "Votre virement bancaire sera validé dans un délai de 1 à 3 jours ouvrables selon votre banque."
                  : orderPaymentMethod === "cod"
                  ? "Votre commande est confirmée ! Notre équipe vous contactera pour organiser la livraison et le paiement en espèces."
                  : "Votre paiement sera vérifié dans les plus brefs délais. Vous recevrez un email dès la confirmation."
                }
              </p>

              {/* Payment method badge */}
              <div className="glass-panel rounded-2xl p-5 mb-6 space-y-4">
                <div className="flex items-center justify-center gap-3">
                  {orderPaymentMethod === "flouci" && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/images/pay/flouci.avif" alt="Flouci" className="w-8 h-8 rounded-lg object-contain" />
                      <span className="font-semibold text-[#FFD700]">Flouci</span>
                    </>
                  )}
                  {orderPaymentMethod === "binance" && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/images/pay/binance.svg" alt="Binance" className="w-8 h-8 rounded-lg object-contain" />
                      <span className="font-semibold text-[#F0B90B]">Binance Pay</span>
                    </>
                  )}
                  {orderPaymentMethod === "virement" && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/images/pay/banque.png" alt="Banque" className="w-8 h-8 rounded-lg object-contain" />
                      <span className="font-semibold text-blue-400">Virement Bancaire</span>
                    </>
                  )}
                  {orderPaymentMethod === "cod" && (
                    <>
                      <Banknote className="w-6 h-6 text-green-400" />
                      <span className="font-semibold text-green-400">Cash à la livraison</span>
                    </>
                  )}
                </div>
                <div className="border-t border-white/10 pt-3">
                  <p className="text-gray-400 text-sm mb-1">Code de commande</p>
                  <p className="font-mono text-xl font-bold text-gray-600 tracking-wider">••••••••••</p>
                  <p className="text-gray-600 text-xs mt-1">Votre code sera révélé après vérification du paiement</p>
                </div>
              </div>

              <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl px-5 py-3 mb-6 text-left">
                <p className="text-xs text-amber-400 font-semibold mb-1">📩 Que se passe-t-il ensuite ?</p>
                <ul className="text-xs text-amber-300/70 space-y-1">
                  <li>• Nous vérifions votre paiement</li>
                  <li>• Vous recevrez un email de confirmation</li>
                  <li>• Votre certificat et carte des étoiles seront générés</li>
                </ul>
              </div>
            </>
          ) : (
            <>
              <div className="w-24 h-24 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Loader2 className="w-12 h-12 text-yellow-400 animate-spin" />
              </div>
              <h1 className={`${fontH} text-3xl font-bold mb-3`}>{t("success.verifyTitle")}</h1>
              <p className="text-gray-400 text-base mb-8">{t("success.verifyDesc")}</p>
              <div className="glass-panel rounded-3xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">{t("success.codeLabel")}</p>
                <p className="font-mono text-2xl font-bold text-gray-600">••••••••••</p>
                <p className="text-gray-500 text-xs mt-2">{t("success.codeAfterPayment")}</p>
              </div>
            </>
          )}

          {/* Viral sharing section */}
          {(status === "paid" || status === "cod" || status === "pending_manual") && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
              className="glass-panel rounded-3xl p-6 mb-8 border-[var(--gold-start)]/15">
              <Sparkles className="w-6 h-6 text-[var(--gold-mid)] mx-auto mb-2" />
              <p className="text-white font-semibold mb-1">{t("success.shareHeadline")}</p>
              <p className="text-gray-400 text-sm mb-4">{t("success.shareSub")}</p>
              <button onClick={handleShare}
                className="btn-luxury-outline px-6 py-2.5 text-sm">
                <Share2 className="w-4 h-4" /> {t("success.shareBtn")}
              </button>
            </motion.div>
          )}

          <div className="flex flex-col gap-3">
            {status === "paid" && (
              <Link href={`/lookup?code=${code}`} className="btn-luxury px-8 py-4">
                <Telescope className="w-5 h-5" />
                {t("success.viewRegistry")}
              </Link>
            )}
            {status !== "cod" && (
              <Link href="/mobile" className="btn-luxury-outline px-8 py-4">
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
