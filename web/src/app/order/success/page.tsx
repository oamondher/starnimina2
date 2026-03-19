"use client";
import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Download, Telescope, Loader2, AlertCircle, PackageCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";

type PageStatus = "loading" | "paid" | "pending" | "cod" | "error";

function SuccessInner() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code") ?? "";
  const redirectStatus = searchParams.get("redirect_status"); // Stripe appends this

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
  return (
    <div className="relative min-h-screen">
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
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Check className="w-10 h-10 text-green-400" />
              </div>
              <h1 className="font-playfair text-4xl font-bold mb-3">Your Star is Registered!</h1>
              <p className="text-gray-400 text-lg mb-8">
                Payment confirmed! Your certificate and star map will arrive by email shortly.
              </p>
              <div className="bg-indigo-950/50 border border-indigo-400/20 rounded-2xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">Your Registration Code</p>
                <p className="font-mono text-2xl font-bold text-yellow-400">{code}</p>
                <p className="text-gray-500 text-xs mt-2">Save this code — you&apos;ll need it to find your star in the app</p>
              </div>
            </>
          ) : status === "cod" ? (
            <>
              <div className="w-20 h-20 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <PackageCheck className="w-10 h-10 text-purple-400" />
              </div>
              <h1 className="font-playfair text-4xl font-bold mb-3">Order Placed!</h1>
              <p className="text-gray-400 text-lg mb-8">
                Your gift box is being prepared and will be delivered to you soon.
                Your registration code and certificate will be inside the box — scan it when it arrives!
              </p>
              <div className="bg-indigo-950/50 border border-indigo-400/20 rounded-2xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">Your Registration Code</p>
                <p className="font-mono text-2xl font-bold text-gray-600">📦 Inside your Gift Box</p>
                <p className="text-gray-500 text-xs mt-2">You&apos;ll find your code and certificate when your gift box is delivered</p>
              </div>
            </>
          ) : (
            <>
              <div className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Loader2 className="w-10 h-10 text-yellow-400 animate-spin" />
              </div>
              <h1 className="font-playfair text-4xl font-bold mb-3">Verifying Payment…</h1>
              <p className="text-gray-400 text-lg mb-8">
                We&apos;re confirming your payment. This usually takes just a few seconds.
                Your registration code will appear here once confirmed.
              </p>
              <div className="bg-indigo-950/50 border border-indigo-400/20 rounded-2xl p-6 mb-8">
                <p className="text-gray-400 text-sm mb-2">Your Registration Code</p>
                <p className="font-mono text-2xl font-bold text-gray-600">••••••••••</p>
                <p className="text-gray-500 text-xs mt-2">Will be revealed after payment confirmation</p>
              </div>
            </>
          )}

          <div className="flex flex-col gap-3">
            {status === "paid" && (
              <Link href={`/lookup?code=${code}`} className="flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-4 rounded-full hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all">
                <Telescope className="w-5 h-5" />
                View in Registry
              </Link>
            )}
            {status !== "cod" && (
              <Link href="/mobile" className="flex items-center justify-center gap-2 border border-white/20 text-white px-8 py-4 rounded-full hover:bg-white/10 transition-all">
                <Download className="w-5 h-5" />
                Download the App
              </Link>
            )}
            <Link href="/" className="text-gray-500 hover:text-gray-300 text-sm py-2 transition-colors">
              Back to Homepage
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
