"use client";
import { useState, Suspense, lazy, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, ChevronRight, ChevronLeft, MapPin, Sparkles, Star,
  Palette, MessageSquare, User, Telescope, CreditCard, Lock, ShieldCheck,
  Map, Clock, Phone, Gift, Rocket, Heart, PackageCheck,
} from "lucide-react";
import { loadStripe, type Stripe as StripeType } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import { PACKAGES, OCCASIONS, CERTIFICATE_FRAMES, CERTIFICATE_BACKGROUNDS, CONSTELLATIONS, PackageType } from "@/lib/packages";
import type { CertFrame, CertBg } from "@/lib/packages";
import { constellationFullName } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { type DeliveryType, getEffectivePrice } from "@/lib/shop-products";
import type { CertDesign } from "@/components/CertificatePreview";
import type { CertOrientation } from "@/components/CertificatePreview";
import type { MapDesign } from "@/components/CircularStarMap";
import { useI18n } from "@/lib/i18n";

// Lazy-load heavy canvas components
const SkyStarPicker = lazy(() => import("@/components/SkyStarPicker"));
const CircularStarMap = lazy(() => import("@/components/CircularStarMap"));
const CertificatePreview = lazy(() => import("@/components/CertificatePreview"));

// Stripe promise (only load once)
const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
let stripePromise: Promise<StripeType | null> | null = null;
function getStripe() {
  if (!stripePromise && stripeKey) stripePromise = loadStripe(stripeKey);
  return stripePromise;
}

// ——— Schema ———————————————————————————————————————————
const schema = z.object({
  starName: z.string().min(2, "At least 2 characters").max(60),
  secondStarName: z.string().max(60).optional(),
  dedicatedTo: z.string().optional(),
  occasion: z.string().min(1, "Please select an occasion"),
  dedicationDate: z.string().min(1, "Please select a date"),
  personalMessage: z.string().max(500).optional(),
  lat: z.number(),
  lng: z.number(),
  locationName: z.string().optional(),
  constellation: z.string().optional(),
  minMag: z.number(),
  maxMag: z.number(),
  certificateDesign: z.string(),
  certificateFrame: z.string().optional(),
  certificateBg: z.string().optional(),
  certificateOrientation: z.string().optional(),
  buyerName: z.string().min(2, "Required"),
  buyerEmail: z.string().email("Valid email required"),
  buyerPhone: z.string().optional(),
  shippingName: z.string().optional(),
  shippingAddress: z.string().optional(),
  shippingCity: z.string().optional(),
  shippingCountry: z.string().optional(),
  shippingZip: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

type StarResult = {
  id: string;
  ra: number;
  dec: number;
  mag: number;
  spect: string | null;
  constellation: string | null;
  properName: string | null;
  dist: number | null;
  isBinary: boolean;
  hipId: number | null;
  isAvailable?: boolean;
};

// ——— Step config ———————————————————————————————————————
type StepKey = "name" | "sky" | "constellation" | "design" | "starmap" | "confirm" | "payment";
type StepDef = { key: StepKey; label: string; short: string; icon: React.ElementType };

function buildSteps(packageId: PackageType, t: (k: string) => string): StepDef[] {
  return [
    { key: "name", label: t("step.nameFull"), short: t("step.name"), icon: Star },
    { key: "sky", label: t("step.skyFull"), short: t("step.sky"), icon: Telescope },
    ...(packageId === "constellation"
      ? [{ key: "constellation" as StepKey, label: t("step.constellationFull"), short: t("step.constellation"), icon: Star }]
      : []),
    { key: "design", label: t("step.designFull"), short: t("step.design"), icon: Palette },
    { key: "starmap", label: t("step.starmapFull"), short: t("step.starmapShort"), icon: Map },
    { key: "confirm", label: t("step.detailsFull"), short: t("step.details"), icon: User },
    { key: "payment", label: "Payment", short: "Pay", icon: CreditCard },
  ];
}

const inputCls =
  "w-full bg-[#0d0d24] border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400/50 transition-colors";

// ——— Stripe Payment Form (inside Elements context) ———
function StripePaymentForm({ registrationCode }: { registrationCode: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const handlePay = async () => {
    if (!stripe || !elements) return;
    setPaying(true);
    setPayError(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/order/success?code=${registrationCode}`,
      },
    });

    if (error) {
      setPayError(error.message ?? "Payment failed. Please try again.");
      setPaying(false);
    }
    // If successful, Stripe redirects — no code runs after this
  };

  return (
    <div className="space-y-4">
      <PaymentElement options={{ layout: "tabs" }} />
      {payError && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
          {payError}
        </div>
      )}
      <button
        type="button"
        onClick={handlePay}
        disabled={paying || !stripe}
        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-4 rounded-full hover:shadow-[0_0_24px_rgba(251,191,36,0.4)] transition-all disabled:opacity-50"
      >
        {paying ? (
          <><Sparkles className="w-4 h-4 animate-spin" /> Processing payment...</>
        ) : (
          <><ShieldCheck className="w-5 h-5" /> Pay securely</>
        )}
      </button>
    </div>
  );
}

// ——— Star Map preview inside order step ——————————————————
function StarMapPreviewInOrder({
  mapStars, mapStarsLoaded, setMapStars, setMapStarsLoaded,
  lat, lng, date, time, topText, bottomText, locationLabel, design,
  highlightStar, intimateMessage,
}: {
  mapStars: { ra: number; dec: number; mag: number; spect: string | null; constellation: string | null; properName: string | null }[];
  mapStarsLoaded: boolean;
  setMapStars: (s: typeof mapStars) => void;
  setMapStarsLoaded: (v: boolean) => void;
  lat: number; lng: number; date: string; time: string;
  topText: string; bottomText: string; locationLabel: string;
  design: "midnight" | "navy" | "warm";
  highlightStar?: { ra: number; dec: number; name: string } | null;
  intimateMessage?: string;
}) {
  useEffect(() => {
    if (mapStarsLoaded) return;
    fetch("/api/stars?mode=sky&minMag=0&maxMag=6.5")
      .then(r => r.json())
      .then(data => {
        setMapStars(data.stars || []);
        setMapStarsLoaded(true);
      })
      .catch(() => setMapStarsLoaded(true));
  }, [mapStarsLoaded, setMapStars, setMapStarsLoaded]);

  if (!mapStarsLoaded || mapStars.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 text-sm">
        <Sparkles className="w-4 h-4 animate-spin mr-2" /> Loading star data…
      </div>
    );
  }

  return (
    <CircularStarMap
      stars={mapStars}
      lat={lat}
      lng={lng}
      date={date}
      time={time}
      topText={topText}
      bottomText={bottomText}
      locationLabel={locationLabel}
      design={design}
      highlightStar={highlightStar}
      intimateMessage={intimateMessage}
    />
  );
}

// ——— Main inner component ——————————————————————————————
function OrderPageInner() {
  const searchParams = useSearchParams();
  const packageId = (searchParams.get("package") ?? "standard") as PackageType;
  const pkg = PACKAGES[packageId] ?? PACKAGES.standard;
  const { t, lang, formatPrice, dir } = useI18n();
  const isAr = lang === "ar";
  const steps = buildSteps(packageId, t);

  const [step, setStep] = useState(0);
  const [selectedStar, setSelectedStar] = useState<StarResult | null>(null);
  const [selectedSecondStar, setSelectedSecondStar] = useState<StarResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [registrationCode, setRegistrationCode] = useState<string | null>(null);

  // Star map customization (for the printed map in the box)
  const [mapDate, setMapDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mapTime, setMapTime] = useState("22:00");
  const [mapTopText, setMapTopText] = useState("");
  const [mapBottomText, setMapBottomText] = useState("");
  const [mapDesign, setMapDesign] = useState<MapDesign>("midnight");
  const [mapIntimateMsg, setMapIntimateMsg] = useState("");
  const [mapStars, setMapStars] = useState<{ ra: number; dec: number; mag: number; spect: string | null; constellation: string | null; properName: string | null }[]>([]);
  const [mapStarsLoaded, setMapStarsLoaded] = useState(false);

  // Delivery type: digital (-50%, online payment) or giftbox (COD, full price)
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("giftbox");

  // COD storytelling state
  const [codPhone, setCodPhone] = useState("");
  const [codPhoneError, setCodPhoneError] = useState<string | null>(null);
  const [codStoryStep, setCodStoryStep] = useState(0);
  const [codAnimating, setCodAnimating] = useState(false);

  // Trigger COD story animation when registrationCode arrives (must be at top level, not inside renderStep)
  useEffect(() => {
    if (registrationCode && deliveryType === "giftbox" && codStoryStep === 0) {
      setCodAnimating(true);
      setCodStoryStep(0);
      let s = 0;
      const iv = setInterval(() => {
        s++;
        setCodStoryStep(s);
        if (s >= 5) {
          clearInterval(iv);
          setCodAnimating(false);
        }
      }, 2200);
      return () => clearInterval(iv);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registrationCode]);

  const MAP_LOCATIONS = [
    { label: "Tunis, Tunisia", lat: 36.81, lng: 10.18 },
    { label: "Riyadh, Saudi Arabia", lat: 24.77, lng: 46.74 },
    { label: "Paris, France", lat: 48.86, lng: 2.35 },
    { label: "Dubai, UAE", lat: 25.20, lng: 55.27 },
    { label: "New York, USA", lat: 40.71, lng: -74.01 },
    { label: "London, UK", lat: 51.51, lng: -0.13 },
    { label: "Tokyo, Japan", lat: 35.68, lng: 139.69 },
  ];
  const [mapLocationIdx, setMapLocationIdx] = useState(0);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { lat: 48, lng: 2, minMag: 1, maxMag: 6.5, certificateDesign: "modern", certificateFrame: "none", certificateBg: "default", certificateOrientation: "portrait" },
  });

  const watchedValues = watch();
  const certDesign = (watchedValues.certificateDesign ?? "classic") as CertDesign;
  const certFrame = (watchedValues.certificateFrame ?? "none") as CertFrame;
  const certBg = (watchedValues.certificateBg ?? "default") as CertBg;
  const certOrientation = (watchedValues.certificateOrientation ?? "portrait") as CertOrientation;
  const isPremiumCert = certBg === "premium";
  const premiumSurcharge = isPremiumCert ? 14 : 0;
  const finalPrice = getEffectivePrice(pkg.price, deliveryType) + premiumSurcharge;

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setValue("lat", parseFloat(pos.coords.latitude.toFixed(4)));
        setValue("lng", parseFloat(pos.coords.longitude.toFixed(4)));
      });
    }
  };

  const onSubmit = async (data: FormData) => {
    if (!selectedStar) {
      setSubmitError(t("order.noStarError"));
      return;
    }
    if (packageId === "binary" && !selectedSecondStar) {
      setSubmitError("Binary Star package requires selecting 2 stars");
      return;
    }
    setLoading(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          starId: selectedStar.id,
          ...(packageId === "binary" && selectedSecondStar ? { secondStarId: selectedSecondStar.id, secondStarName: data.secondStarName } : {}),
          packageType: packageId,
          deliveryType,
          price: finalPrice,
          currency: "TND",
        }),
      });
      const result = await res.json();
      if (result.registrationCode) {
        setRegistrationCode(result.registrationCode);
        if (deliveryType === "giftbox") {
          // COD — no online payment needed, go to payment step showing confirmation
          setStep(steps.length - 1);
        } else if (result.clientSecret) {
          // Digital — Stripe is configured, go to payment step
          setClientSecret(result.clientSecret);
          setStep(steps.length - 1);
        } else {
          // No Stripe — go directly to success (dev mode)
          window.location.href = `/order/success?code=${result.registrationCode}`;
        }
      } else {
        setSubmitError(result.error ?? t("order.networkError"));
      }
    } catch {
      setSubmitError(t("order.networkError"));
    } finally {
      setLoading(false);
    }
  };

  // ——— Step contents ——————————————————————————————————
  const renderStep = () => {
    const key = steps[step].key;

    if (key === "name") return (
      <div className="space-y-5">
        <div>
          <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>{t("order.nameTitle")}</h2>
          <p className="text-gray-400 text-sm">{t("order.nameDesc")}</p>
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-2">{packageId === "binary" ? "First Star Name" : t("order.starNameLabel")}</label>
          <input {...register("starName")} placeholder={packageId === "binary" ? "e.g. Luna" : t("order.starNamePlaceholder")} className={inputCls} />
          {errors.starName && <p className="text-red-400 text-xs mt-1">{errors.starName.message}</p>}
        </div>
        {packageId === "binary" && (
          <div>
            <label className="block text-sm text-gray-400 mb-2">Second Star Name</label>
            <input {...register("secondStarName")} placeholder="e.g. Sol" className={inputCls} />
            <p className="text-[10px] text-purple-400/60 mt-1 flex items-center gap-1">
              <Heart className="w-3 h-3" /> Binary stars orbit each other — name both to make them yours
            </p>
          </div>
        )}
        <div>
          <label className="block text-sm text-gray-400 mb-2">{t("order.dedicatedLabel")}</label>
          <input {...register("dedicatedTo")} placeholder={t("order.dedicatedPlaceholder")} className={inputCls} />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-2">{t("order.occasionLabel")}</label>
          <select {...register("occasion")} className={inputCls}>
            <option value="">{t("order.occasionPlaceholder")}</option>
            {OCCASIONS.map(o => <option key={o.value} value={o.value}>{t(`occ.${o.value}`)}</option>)}
          </select>
          {errors.occasion && <p className="text-red-400 text-xs mt-1">{errors.occasion.message}</p>}
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-2">{t("order.dateLabel")}</label>
          <input type="date" {...register("dedicationDate")} className={inputCls} />
          {errors.dedicationDate && <p className="text-red-400 text-xs mt-1">{errors.dedicationDate.message}</p>}
        </div>
      </div>
    );

    if (key === "sky") return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>{t("order.skyTitle")}</h2>
            <p className="text-gray-400 text-sm">
              {t("order.skyDesc").split(/<hl>|<\/hl>/).map((part, i) =>
                i === 1 ? <span key={i} className="text-yellow-400">{part}</span> : <span key={i}>{part}</span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={getLocation}
              className="flex items-center gap-2 bg-yellow-400/10 border border-yellow-400/30 rounded-xl px-3 py-1.5 text-yellow-400 hover:bg-yellow-400/20 transition-colors text-xs">
              <MapPin className="w-3.5 h-3.5" /> {t("order.myLocation")}
            </button>
            <input type="number" step="0.01" {...register("lat", { valueAsNumber: true })}
              placeholder="Lat" className="w-20 bg-[#0d0d24] border border-white/20 rounded-lg px-2 py-1.5 text-white text-xs focus:outline-none focus:border-yellow-400/50" />
            <input type="number" step="0.01" {...register("lng", { valueAsNumber: true })}
              placeholder="Lng" className="w-20 bg-[#0d0d24] border border-white/20 rounded-lg px-2 py-1.5 text-white text-xs focus:outline-none focus:border-yellow-400/50" />
          </div>
        </div>

        {/* Brightness filter */}
        <div className="flex gap-2 flex-wrap">
          <span className="text-xs text-gray-500 self-center">{t("order.starsFilter")}</span>
          {[
            { label: t("order.brightest"), min: 1, max: 2.5 },
            { label: t("order.bright"), min: 1, max: 4 },
            { label: t("order.allVisible"), min: 1, max: 6.5 },
          ].map(b => (
            <button key={b.label} type="button"
              onClick={() => { setValue("minMag", b.min); setValue("maxMag", b.max); }}
              className={cn(
                "py-1 px-3 rounded-full border text-xs transition-all",
                Math.abs((watchedValues.maxMag ?? 6.5) - b.max) < 0.1
                  ? "border-yellow-400 bg-yellow-400/10 text-yellow-400"
                  : "border-white/10 bg-white/5 text-gray-400 hover:border-white/30"
              )}>
              {b.label}
            </button>
          ))}
        </div>

        {/* 3D Sky Viewer for star selection */}
        <Suspense fallback={
          <div className="flex items-center justify-center h-[60vh] rounded-xl bg-indigo-950/30 border border-indigo-500/20 text-gray-400 text-sm gap-2">
            <span className="animate-spin">✦</span> {t("order.skyLoading")}
          </div>
        }>
          <SkyStarPicker
            lat={watchedValues.lat ?? 48}
            lng={watchedValues.lng ?? 2}
            minMag={watchedValues.minMag ?? 1}
            maxMag={watchedValues.maxMag ?? 6.5}
            constellation={watchedValues.constellation}
            packageType={packageId}
            selected={selectedStar}
            onSelect={setSelectedStar}
            selectedSecond={selectedSecondStar}
            onSelectSecond={setSelectedSecondStar}
          />
        </Suspense>
      </div>
    );

    if (key === "constellation") return (
      <div className="space-y-5">
        <div>
          <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>{t("order.constTitle")}</h2>
          <p className="text-gray-400 text-sm">{t("order.constDesc")}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
          {CONSTELLATIONS.map(c => (
            <button key={c} type="button" onClick={() => setValue("constellation", c)}
              className={cn(
                "py-2 px-3 rounded-lg border text-sm transition-all text-left",
                watchedValues.constellation === c
                  ? "border-yellow-400 bg-yellow-400/10 text-yellow-400"
                  : "border-white/10 bg-white/5 text-gray-300 hover:border-white/30"
              )}>
              {constellationFullName(c)}
            </button>
          ))}
        </div>
      </div>
    );

    if (key === "design") return (
      <div className="space-y-5">
        <div>
          <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>{t("order.designTitle")}</h2>
        </div>

        {/* ── Personal Message (moved here from separate step) ── */}
        <div>
          <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-lg font-semibold mb-1`}>
            ✉️ Message Personnel
          </h3>
          <p className="text-gray-500 text-xs mb-2">Ce message apparaîtra en évidence sur le certificat</p>
          <textarea
            {...register("personalMessage")}
            rows={3}
            placeholder={t("order.messagePlaceholder")}
            className="w-full bg-[#0d0d24] border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400/50 resize-none font-mono"
          />
          <p className="text-gray-500 text-xs text-right mt-1">{watchedValues.personalMessage?.length ?? 0} / 500</p>
        </div>

        {/* ── Orientation A4 picker ── */}
        <div>
          <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-lg font-semibold mb-1`}>
            📐 Format du Certificat
          </h3>
          <p className="text-gray-500 text-xs mb-3">Format A4 — choisissez l&apos;orientation</p>
          <div className="grid grid-cols-2 gap-3">
            {([
              { value: "portrait", label: "Portrait", icon: "▯", desc: "Vertical (A4)" },
              { value: "landscape", label: "Paysage", icon: "▭", desc: "Horizontal (A4)" },
            ] as const).map(o => (
              <button key={o.value} type="button"
                onClick={() => setValue("certificateOrientation", o.value)}
                className={cn(
                  "relative rounded-xl border-2 p-4 transition-all text-center",
                  watchedValues.certificateOrientation === o.value
                    ? "border-yellow-400 bg-yellow-400/10 shadow-[0_0_15px_rgba(251,191,36,0.2)]"
                    : "border-white/10 bg-white/5 hover:border-white/25"
                )}>
                <div className="text-3xl mb-1">{o.icon}</div>
                <div className="text-sm font-bold text-white">{o.label}</div>
                <div className="text-[10px] text-gray-400 mt-0.5">{o.desc}</div>
                {watchedValues.certificateOrientation === o.value && (
                  <div className="absolute top-2 right-2 bg-yellow-400 rounded-full p-0.5">
                    <Check className="w-2.5 h-2.5 text-black" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>



        {/* ── Frame selector ── */}
        <div className="mt-6">
          <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-lg font-semibold mb-1`}>
            ❖ Choose a Frame
          </h3>
          <p className="text-gray-500 text-xs mb-3">Add an elegant frame border to your certificate</p>
          <div className="grid grid-cols-3 gap-2">
            {CERTIFICATE_FRAMES.map(f => (
              <button key={f.value} type="button"
                onClick={() => setValue("certificateFrame", f.value)}
                className={cn(
                  "relative rounded-lg border-2 p-3 transition-all text-center",
                  watchedValues.certificateFrame === f.value
                    ? "border-yellow-400 bg-yellow-400/10 shadow-[0_0_15px_rgba(251,191,36,0.2)]"
                    : "border-white/10 bg-white/5 hover:border-white/25"
                )}>
                <div className="text-2xl mb-1">{f.icon}</div>
                <div className="text-xs font-bold text-white">{f.label}</div>
                <div className="text-[9px] text-gray-400 mt-0.5">{f.desc}</div>
                {watchedValues.certificateFrame === f.value && (
                  <div className="absolute top-1 right-1 bg-yellow-400 rounded-full p-0.5">
                    <Check className="w-2.5 h-2.5 text-black" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Background selector ── */}
        <div className="mt-6">
          <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-lg font-semibold mb-1`}>
            🖼️ Certificate Background
          </h3>
          <p className="text-gray-500 text-xs mb-3">Choose a background photo for your certificate</p>
          <div className="grid grid-cols-4 gap-2">
            {CERTIFICATE_BACKGROUNDS.map(bg => (
              <button key={bg.value} type="button"
                onClick={() => setValue("certificateBg", bg.value)}
                className={cn(
                  "relative rounded-lg border-2 overflow-hidden transition-all aspect-[3/4]",
                  watchedValues.certificateBg === bg.value
                    ? "border-yellow-400 shadow-[0_0_15px_rgba(251,191,36,0.3)] scale-[1.02]"
                    : "border-white/10 hover:border-white/25 opacity-70 hover:opacity-100"
                )}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bg.thumb} alt={bg.label} className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-1.5">
                  <div className="text-[9px] font-bold text-white text-center drop-shadow">{bg.label}</div>
                  {bg.premium && (
                    <div className="text-[8px] font-bold text-yellow-400 text-center mt-0.5">+14 DT</div>
                  )}
                </div>
                {bg.premium && watchedValues.certificateBg !== bg.value && (
                  <div className="absolute top-1 left-1 bg-gradient-to-r from-yellow-400 to-amber-500 rounded px-1 py-0.5">
                    <span className="text-[7px] font-bold text-black">PREMIUM</span>
                  </div>
                )}
                {watchedValues.certificateBg === bg.value && (
                  <div className="absolute top-1 right-1 bg-yellow-400 rounded-full p-0.5">
                    <Check className="w-2.5 h-2.5 text-black" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile-only preview */}
        <div className="xl:hidden mt-4 border border-white/10 rounded-xl overflow-hidden">
          <p className="text-[10px] text-gray-500 text-center py-2">{t("order.livePreview")}</p>
          <Suspense fallback={null}>
            <CertificatePreview
              design={certDesign}
              frame={certFrame}
              certBg={certBg}
              orientation={certOrientation}
              starName={watchedValues.starName}
              secondStarName={watchedValues.secondStarName}
              dedicatedTo={watchedValues.dedicatedTo}
              occasion={watchedValues.occasion}
              dedicationDate={watchedValues.dedicationDate}
              personalMessage={watchedValues.personalMessage}
              star={selectedStar}
              secondStar={selectedSecondStar}
              packageType={packageId}
            />
          </Suspense>
        </div>
      </div>
    );

    if (key === "starmap") return (
      <div className="space-y-6">
        {/* Header with selected star info */}
        <div>
          <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>{t("order.starmapTitle")}</h2>
          <p className="text-gray-400 text-sm">{t("order.starmapDesc")}</p>
        </div>

        {/* Selected star badge */}
        {selectedStar && (
          <div className="flex items-center gap-3 bg-gradient-to-r from-yellow-400/5 to-amber-400/5 border border-yellow-400/20 rounded-xl px-4 py-3">
            <div className="text-yellow-400 text-xl">★</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-yellow-300">
                {selectedStar.properName ?? `HIP ${selectedStar.hipId ?? selectedStar.id.slice(0, 8)}`}
                {packageId === "binary" && selectedSecondStar && (
                  <span className="text-purple-300"> &amp; {selectedSecondStar.properName ?? `HIP ${selectedSecondStar.hipId ?? selectedSecondStar.id.slice(0, 6)}`}</span>
                )}
              </p>
              <p className="text-[10px] text-gray-500">
                RA {selectedStar.ra.toFixed(4)}h · Dec {selectedStar.dec.toFixed(4)}°
                {selectedStar.constellation ? ` · ${constellationFullName(selectedStar.constellation)}` : ""}
              </p>
            </div>
            <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">Highlighted on map</span>
          </div>
        )}

        {/* ── Intimate Message ── */}
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-yellow-400 text-sm">✦</span>
            <label className="text-sm font-medium text-gray-300">{t("order.starmapMsgLabel")}</label>
          </div>
          <div className="relative">
            <textarea
              value={mapIntimateMsg}
              onChange={e => setMapIntimateMsg(e.target.value)}
              rows={3}
              maxLength={150}
              placeholder={t("order.starmapMsgPlaceholder")}
              className="w-full bg-[#0a0a1e] border border-white/15 rounded-xl px-4 py-3 text-white/90 placeholder-gray-600 focus:outline-none focus:border-yellow-400/40 focus:shadow-[0_0_20px_rgba(251,191,36,0.08)] resize-none text-sm italic font-[family-name:var(--font-playfair)] leading-relaxed transition-all"
            />
            <div className="absolute bottom-2 right-3 flex items-center gap-2">
              <span className="text-[10px] text-gray-600">{mapIntimateMsg.length}/150</span>
            </div>
          </div>
          <p className="text-[10px] text-gray-600 mt-1 italic">{t("order.starmapMsgHint")}</p>
        </div>

        {/* ── Two-column: Settings + Preview ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Settings */}
          <div className="space-y-4">
            {/* Date & Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">{t("order.starmapDate")}</label>
                <input type="date" value={mapDate} onChange={e => setMapDate(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">{t("order.starmapTime")}</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                  <input type="time" value={mapTime} onChange={e => setMapTime(e.target.value)}
                    className={`${inputCls} pl-10`} />
                </div>
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs text-gray-500 mb-1">{t("order.starmapLocation")}</label>
              <select value={mapLocationIdx} onChange={e => setMapLocationIdx(Number(e.target.value))} className={inputCls}>
                {MAP_LOCATIONS.map((loc, i) => (
                  <option key={i} value={i} className="bg-[#0a0a1a] text-white">{loc.label}</option>
                ))}
              </select>
            </div>

            {/* Personalization texts */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">{t("order.starmapTopText")}</label>
                <input type="text" value={mapTopText} onChange={e => setMapTopText(e.target.value)}
                  placeholder={t("order.starmapTopPlaceholder")} className={inputCls} maxLength={60} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">{t("order.starmapBottomText")}</label>
                <input type="text" value={mapBottomText} onChange={e => setMapBottomText(e.target.value)}
                  placeholder={t("order.starmapBottomPlaceholder")} className={inputCls} maxLength={60} />
              </div>
            </div>

            {/* Map Design */}
            <div>
              <label className="block text-xs text-gray-500 mb-2">{t("order.starmapDesign")}</label>
              <div className="grid grid-cols-3 gap-2">
                {(["midnight", "navy", "warm"] as MapDesign[]).map(d => {
                  const labels: Record<MapDesign, { name: string; colors: string[] }> = {
                    midnight: { name: "Midnight", colors: ["#0c0c1e", "#8aa8e0"] },
                    navy: { name: "Ocean Navy", colors: ["#081428", "#5a8ec0"] },
                    warm: { name: "Golden Night", colors: ["#12100e", "#c8a870"] },
                  };
                  return (
                    <button key={d} type="button" onClick={() => setMapDesign(d)}
                      className={cn(
                        "relative h-14 rounded-lg border-2 transition-all overflow-hidden flex items-center justify-center",
                        mapDesign === d
                          ? "border-yellow-400 shadow-[0_0_12px_rgba(251,191,36,0.3)]"
                          : "border-white/10 hover:border-white/30"
                      )}
                      style={{ background: `linear-gradient(135deg, ${labels[d].colors[0]}, ${labels[d].colors[1]})` }}
                    >
                      <span className="text-[11px] font-medium text-white/80">{labels[d].name}</span>
                      {mapDesign === d && (
                        <div className="absolute top-1 right-1 bg-yellow-400 rounded-full p-0.5">
                          <Check className="w-2 h-2 text-black" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live Preview */}
          <div>
            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="text-yellow-400/60 text-xs">✦</span>
              <p className="text-[10px] text-gray-500 uppercase tracking-widest">{t("order.starmapPreview")}</p>
              <span className="text-yellow-400/60 text-xs">✦</span>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/10 bg-black/30 shadow-[0_0_40px_rgba(0,0,0,0.5)]">
              <Suspense fallback={
                <div className="h-64 flex items-center justify-center text-gray-500 text-sm">
                  <Sparkles className="w-4 h-4 animate-spin mr-2" /> Loading map…
                </div>
              }>
                <StarMapPreviewInOrder
                  mapStars={mapStars}
                  mapStarsLoaded={mapStarsLoaded}
                  setMapStars={setMapStars}
                  setMapStarsLoaded={setMapStarsLoaded}
                  lat={MAP_LOCATIONS[mapLocationIdx].lat}
                  lng={MAP_LOCATIONS[mapLocationIdx].lng}
                  date={mapDate}
                  time={mapTime}
                  topText={mapTopText}
                  bottomText={mapBottomText}
                  locationLabel={MAP_LOCATIONS[mapLocationIdx].label}
                  design={mapDesign}
                  highlightStar={selectedStar ? {
                    ra: selectedStar.ra,
                    dec: selectedStar.dec,
                    name: watchedValues.starName || selectedStar.properName || `HIP ${selectedStar.hipId}`,
                  } : null}
                  intimateMessage={mapIntimateMsg}
                />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    );

    if (key === "confirm") return (
      <div className="space-y-5">
        <div>
          <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>{t("order.detailsTitle")}</h2>
          <p className="text-gray-400 text-sm">{t("order.detailsDesc")}</p>
        </div>

        {selectedStar ? (
          <div className="bg-indigo-950/50 rounded-xl p-3 border border-indigo-400/20 flex items-start gap-3">
            <div className="text-yellow-400 text-xl mt-0.5">★</div>
            <div>
              <p className="font-bold text-yellow-300 text-sm">
                {selectedStar.properName ?? `HIP ${selectedStar.hipId ?? selectedStar.id.slice(0, 8)}`}
                <span className="ml-2 text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">{t("order.starSelected")}</span>
              </p>
              <p className="text-xs text-gray-400">
                RA {selectedStar.ra.toFixed(4)}h · Dec {selectedStar.dec.toFixed(4)}°
                {selectedStar.constellation ? ` · ${constellationFullName(selectedStar.constellation)}` : ""}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
            {t("order.noStar")}
          </div>
        )}

        <div className="grid gap-3">
          <div>
            <input {...register("buyerName")} placeholder={`${t("order.fullName")} *`} className={inputCls} />
            {errors.buyerName && <p className="text-red-400 text-xs mt-1">{errors.buyerName.message}</p>}
          </div>
          <div>
            <input {...register("buyerEmail")} type="email" placeholder={`${t("order.email")} *`} className={inputCls} />
            {errors.buyerEmail && <p className="text-red-400 text-xs mt-1">{errors.buyerEmail.message}</p>}
          </div>
          <div>
            <input {...register("buyerPhone")} type="tel" placeholder={t("order.phone")} className={inputCls} />
          </div>
        </div>

        {/* ——— Delivery Type Choice ——— */}
        <div className="space-y-3 pt-1 border-t border-white/10">
          <p className="text-sm font-semibold text-white pt-3">{t("order.deliveryChoice")}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Gift Box — COD */}
            <button type="button" onClick={() => setDeliveryType("giftbox")}
              className={cn(
                "relative p-4 rounded-xl border-2 text-left transition-all",
                deliveryType === "giftbox"
                  ? "border-yellow-400 bg-yellow-400/5 shadow-[0_0_20px_rgba(251,191,36,0.15)]"
                  : "border-white/10 bg-white/[0.02] hover:border-white/30"
              )}>
              {deliveryType === "giftbox" && (
                <div className="absolute top-2 right-2 bg-yellow-400 rounded-full p-0.5"><Check className="w-3 h-3 text-black" /></div>
              )}
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-lg">📦</span>
                <span className="font-semibold text-white text-sm">{t("order.giftBoxLabel")}</span>
              </div>
              <p className="text-[11px] text-gray-500 mb-2">{t("order.giftBoxDesc")}</p>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-yellow-400">{formatPrice(pkg.price)}</span>
                <span className="text-[10px] bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full">{t("order.cod")}</span>
              </div>
            </button>
            {/* Digital Only */}
            <button type="button" onClick={() => setDeliveryType("digital")}
              className={cn(
                "relative p-4 rounded-xl border-2 text-left transition-all",
                deliveryType === "digital"
                  ? "border-blue-400 bg-blue-400/5 shadow-[0_0_20px_rgba(96,165,250,0.15)]"
                  : "border-white/10 bg-white/[0.02] hover:border-white/30"
              )}>
              {deliveryType === "digital" && (
                <div className="absolute top-2 right-2 bg-blue-400 rounded-full p-0.5"><Check className="w-3 h-3 text-black" /></div>
              )}
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-lg">⚡</span>
                <span className="font-semibold text-white text-sm">{t("order.digitalLabel")}</span>
              </div>
              <p className="text-[11px] text-gray-500 mb-2">{t("order.digitalDesc")}</p>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-blue-400">{formatPrice(getEffectivePrice(pkg.price, "digital"))}</span>
                <span className="text-xs text-gray-500 line-through">{formatPrice(pkg.price)}</span>
                <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full">-50%</span>
              </div>
            </button>
          </div>
        </div>

        {/* Price block */}
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <div className="flex justify-between text-sm text-gray-400 mb-2">
            <span>{t(`pkg.${packageId}.name`)}</span>
            <span className="line-through opacity-60">{formatPrice(pkg.originalPrice)}</span>
          </div>
          {deliveryType === "digital" && (
            <div className="flex justify-between text-sm text-blue-400 mb-2">
              <span>{t("order.digitalDiscount")}</span>
              <span>-50%</span>
            </div>
          )}
          {isPremiumCert && (
            <div className="flex justify-between text-sm text-amber-400 mb-2">
              <span>✨ Premium Certificate</span>
              <span>+{formatPrice(14)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg">
            <span>{t("order.total")}</span>
            <span className={deliveryType === "digital" ? "text-blue-400" : "text-yellow-400"}>{formatPrice(finalPrice)}</span>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {deliveryType === "giftbox" ? t("order.codNote") : t("order.digitalNote")}
          </p>
        </div>
      </div>
    );

    if (key === "payment") {
      // ——— Digital payment flow ———
      if (deliveryType === "digital") return (
        <div className="space-y-5">
          <div>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>
              {t("order.paymentTitle")}
            </h2>
            <p className="text-gray-400 text-sm">{t("order.paymentDesc")}</p>
          </div>
          <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">{t(`pkg.${packageId}.name`)}</span>
              <span className="text-white font-bold">{formatPrice(pkg.price)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">{t("order.starLabel")}</span>
              <span className="text-yellow-400">{watchedValues.starName}</span>
            </div>
            <div className="flex justify-between text-sm text-blue-400">
              <span>{t("order.digitalDiscount")}</span>
              <span>-50%</span>
            </div>
            {isPremiumCert && (
              <div className="flex justify-between text-sm text-amber-400">
                <span>✨ Premium Certificate</span>
                <span>+{formatPrice(14)}</span>
              </div>
            )}
            <div className="border-t border-white/10 pt-2 mt-2 flex justify-between font-bold text-lg">
              <span>{t("order.total")}</span>
              <span className="text-blue-400">{formatPrice(finalPrice)}</span>
            </div>
          </div>
          {clientSecret ? (
            <Elements
              stripe={getStripe()}
              options={{
                clientSecret,
                appearance: {
                  theme: "night",
                  variables: {
                    colorPrimary: "#f5c842",
                    colorBackground: "#0d0d24",
                    colorText: "#ffffff",
                    colorDanger: "#ef4444",
                    fontFamily: "system-ui, sans-serif",
                    borderRadius: "12px",
                  },
                  rules: {
                    ".Input": { border: "1px solid rgba(255,255,255,0.2)", padding: "12px 16px" },
                    ".Input:focus": { border: "1px solid rgba(245,200,66,0.5)" },
                    ".Label": { color: "#9ca3af" },
                  },
                },
              }}
            >
              <StripePaymentForm registrationCode={registrationCode!} />
            </Elements>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Sparkles className="w-6 h-6 animate-spin mx-auto mb-2" />
              {t("order.settingUpPayment")}
            </div>
          )}
          <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
            <Lock className="w-3 h-3" />
            <span>{t("order.stripeSecure")}</span>
          </div>
        </div>
      );

      // ——— Gift Box (COD) — Character-driven storytelling ———

      // Character avatars
      const characters = {
        sami:  { emoji: "👨‍💼", name: t("order.charSami"),  role: t("order.charSamiRole"),  color: "from-blue-500/20 to-indigo-500/20",  border: "border-blue-400/30",  text: "text-blue-300",  bubble: "bg-blue-500/10 border-blue-500/20" },
        nour:  { emoji: "👩‍🎨", name: t("order.charNour"),  role: t("order.charNourRole"),  color: "from-purple-500/20 to-pink-500/20",  border: "border-purple-400/30", text: "text-purple-300", bubble: "bg-purple-500/10 border-purple-500/20" },
        mehdi: { emoji: "🚚",   name: t("order.charMehdi"), role: t("order.charMehdiRole"), color: "from-green-500/20 to-emerald-500/20", border: "border-green-400/30",  text: "text-green-300",  bubble: "bg-green-500/10 border-green-500/20" },
        you:   { emoji: "🌟",   name: t("order.charYou"),   role: t("order.charYouRole"),   color: "from-yellow-500/20 to-amber-500/20",  border: "border-yellow-400/30", text: "text-yellow-300", bubble: "bg-yellow-500/10 border-yellow-500/20" },
      };

      type CharKey = keyof typeof characters;

      // Chat bubble component
      const ChatBubble = ({ charKey, message, delay, isUser = false }: { charKey: CharKey; message: string; delay: number; isUser?: boolean }) => {
        const char = characters[charKey];
        return (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay, duration: 0.4, type: "spring", bounce: 0.3 }}
            className={cn("flex gap-3 items-start", isUser && "flex-row-reverse")}
          >
            <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0 bg-gradient-to-br border", char.color, char.border)}>
              {char.emoji}
            </div>
            <div className={cn("max-w-[80%] rounded-2xl border px-4 py-3 space-y-1", char.bubble, isUser ? "rounded-tr-sm" : "rounded-tl-sm")}>
              <div className="flex items-center gap-2">
                <span className={cn("text-xs font-bold", char.text)}>{char.name}</span>
                <span className="text-[9px] text-gray-600">{char.role}</span>
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">{message}</p>
            </div>
          </motion.div>
        );
      };

      const storyStages = [
        { icon: Star, color: "text-yellow-400", bg: "bg-yellow-400/10", border: "border-yellow-400/30" },
        { icon: Gift, color: "text-purple-400", bg: "bg-purple-400/10", border: "border-purple-400/30" },
        { icon: Rocket, color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/30" },
        { icon: Phone, color: "text-green-400", bg: "bg-green-400/10", border: "border-green-400/30" },
        { icon: Heart, color: "text-pink-400", bg: "bg-pink-400/10", border: "border-pink-400/30" },
      ];

      // ——— PRE-SUBMISSION: Character story + phone collection ———
      if (!registrationCode) return (
        <div className="space-y-5">
          {/* Story header */}
          <div className="text-center space-y-2">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }}>
              <span className="text-5xl">🌟</span>
            </motion.div>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl md:text-3xl font-bold text-white`}>
              {t("order.codStoryTitle")}
            </h2>
            <p className="text-gray-500 text-xs">{t("order.codStoryIntro")}</p>
          </div>

          {/* ── Chat-style story ── */}
          <div className="space-y-4 py-2">
            {/* Scene 1: Sami registers the star */}
            <ChatBubble charKey="sami" delay={0.2}
              message={t("order.chat1Sami").replace("{star}", watchedValues.starName || "—")} />

            {/* Scene 2: Nour crafts the gift */}
            <ChatBubble charKey="nour" delay={0.5}
              message={t("order.chat2Nour")} />

            {/* Scene 3: Sami will call you */}
            <ChatBubble charKey="sami" delay={0.8}
              message={t("order.chat3Sami")} />

            {/* Scene 4: Mehdi delivers */}
            <ChatBubble charKey="mehdi" delay={1.1}
              message={t("order.chat5Mehdi")} />
          </div>

          {/* ── Phone number collection — the key moment ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.7 }}
          >
            {/* Sami asks for the phone */}
            <div className="flex gap-3 items-start mb-4">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0 bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-400/30">
                👨‍💼
              </div>
              <div className="flex-1 space-y-3">
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-blue-300">{characters.sami.name}</span>
                    <span className="text-[9px] text-gray-600">{characters.sami.role}</span>
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed">{t("order.chat6SamiPhone")}</p>
                </div>

                {/* Phone input styled like a reply */}
                <div className="bg-gradient-to-br from-green-500/5 to-emerald-500/5 border border-green-500/20 rounded-2xl p-4 space-y-3">
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-green-400/60 pointer-events-none" />
                    <input
                      type="tel"
                      value={codPhone}
                      onChange={e => { setCodPhone(e.target.value); setCodPhoneError(null); }}
                      placeholder={t("order.codPhonePlaceholder")}
                      className="w-full bg-[#0a0a1e] border border-green-500/30 rounded-xl pl-11 pr-4 py-3.5 text-white text-lg tracking-wide placeholder-gray-600 focus:outline-none focus:border-green-400/60 focus:shadow-[0_0_20px_rgba(74,222,128,0.1)] transition-all"
                      dir="ltr"
                    />
                  </div>
                  {codPhoneError && (
                    <p className="text-red-400 text-xs flex items-center gap-1">⚠ {codPhoneError}</p>
                  )}
                  <p className="text-[10px] text-gray-600 italic flex items-center gap-1">
                    <Lock className="w-3 h-3" /> {t("order.codPhoneNote")}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Order summary */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.0 }}
            className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-2"
          >
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">{t(`pkg.${packageId}.name`)}</span>
              <span className="text-white font-bold">{formatPrice(pkg.price)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">{t("order.starLabel")}</span>
              <span className="text-yellow-400">{watchedValues.starName || "—"}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">{t("order.deliveryLabel")}</span>
              <span className="text-green-400">{t("order.giftBoxLabel")}</span>
            </div>
            {isPremiumCert && (
              <div className="flex justify-between text-sm text-amber-400">
                <span>✨ Premium Certificate</span>
                <span>+{formatPrice(14)}</span>
              </div>
            )}
            <div className="border-t border-white/10 pt-2 mt-2 flex justify-between font-bold text-lg">
              <span>{t("order.total")}</span>
              <span className="text-yellow-400">{formatPrice(finalPrice)}</span>
            </div>
            <p className="text-[10px] text-gray-600">{t("order.codNote")}</p>
          </motion.div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.2 }}
          >
            <button
              type="button"
              onClick={async () => {
                const cleaned = codPhone.replace(/\s/g, "");
                if (cleaned.length < 8) {
                  setCodPhoneError(t("order.codPhoneRequired"));
                  return;
                }
                setValue("buyerPhone", codPhone);
                // Directly call onSubmit with current form values (bypasses react-hook-form validation
                // since all required fields were already filled in previous steps)
                const formData = watch();
                await onSubmit({ ...formData, buyerPhone: codPhone } as FormData);
              }}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold py-4 rounded-full hover:shadow-[0_0_24px_rgba(251,191,36,0.4)] transition-all disabled:opacity-50 text-sm"
            >
              {loading ? (
                <><Sparkles className="w-4 h-4 animate-spin" /> {t("order.processing")}</>
              ) : (
                <><PackageCheck className="w-5 h-5" /> {t("order.codSubmitBtn")} — {formatPrice(finalPrice)}</>
              )}
            </button>
            {submitError && (
              <div className="mt-3 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                {submitError}
              </div>
            )}
            <p className="text-center text-[10px] text-gray-600 mt-2">{t("order.codSecure")}</p>
          </motion.div>
        </div>
      );

      // ——— POST-SUBMISSION: Animated character story reveal ———
      return (
        <div className="space-y-5">
          {/* Header */}
          <div className="text-center space-y-2">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.5 }} className="text-5xl">
              {codAnimating ? "✨" : "🎉"}
            </motion.div>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold text-white`}>
              {codAnimating ? t("order.codAnimTitle") : t("order.codDoneTitle")}
            </h2>
          </div>

          {/* Animated story — each card is a "scene" with a character */}
          <div className="space-y-3">
            {[
              { charKey: "sami" as CharKey,  icon: Star,   title: t("order.codAnim1"),     desc: t("order.codAnim1Desc"),  color: "blue" },
              { charKey: "nour" as CharKey,  icon: Gift,   title: t("order.codAnim2"),     desc: t("order.codAnim2Desc"),  color: "purple" },
              { charKey: "nour" as CharKey,  icon: Rocket, title: t("order.codAnim3"),     desc: t("order.codAnim3Desc"),  color: "blue" },
              { charKey: "sami" as CharKey,  icon: Phone,  title: t("order.codAnim4"),     desc: t("order.codAnim4Desc"),  color: "green" },
              { charKey: "mehdi" as CharKey, icon: Heart,  title: t("order.codAnim5"),     desc: t("order.codAnim5Desc"),  color: "pink" },
            ].map((s, i) => {
              const Icon = s.icon;
              const char = characters[s.charKey];
              const reached = codStoryStep >= i;
              const active = codStoryStep === i && codAnimating;
              const colorMap: Record<string, { text: string; bg: string; border: string; glow: string }> = {
                blue:   { text: "text-blue-400",   bg: "bg-blue-400/10",   border: "border-blue-400/30",   glow: "shadow-[0_0_20px_rgba(96,165,250,0.2)]" },
                purple: { text: "text-purple-400", bg: "bg-purple-400/10", border: "border-purple-400/30", glow: "shadow-[0_0_20px_rgba(168,85,247,0.2)]" },
                green:  { text: "text-green-400",  bg: "bg-green-400/10",  border: "border-green-400/30",  glow: "shadow-[0_0_20px_rgba(74,222,128,0.2)]" },
                pink:   { text: "text-pink-400",   bg: "bg-pink-400/10",   border: "border-pink-400/30",   glow: "shadow-[0_0_20px_rgba(244,114,182,0.2)]" },
                yellow: { text: "text-yellow-400", bg: "bg-yellow-400/10", border: "border-yellow-400/30", glow: "shadow-[0_0_20px_rgba(251,191,36,0.2)]" },
              };
              const c = colorMap[s.color] ?? colorMap.blue;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{
                    opacity: reached ? 1 : 0.25,
                    y: reached ? 0 : 20,
                    scale: active ? 1.02 : 1,
                  }}
                  transition={{ duration: 0.5 }}
                  className={cn(
                    "flex items-start gap-3 rounded-xl p-4 border transition-all",
                    reached ? `${c.bg} ${c.border} ${active ? c.glow : ""}` : "bg-white/[0.02] border-white/5"
                  )}
                >
                  {/* Character avatar */}
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-lg transition-all",
                    reached ? `bg-gradient-to-br ${characters[s.charKey].color} ${characters[s.charKey].border} border` : "bg-white/5"
                  )}>
                    {reached ? char.emoji : <Icon className="w-5 h-5 text-gray-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={cn("text-sm font-semibold", reached ? c.text : "text-gray-600")}>{s.title}</p>
                      {reached && <span className={cn("text-[9px] px-1.5 py-0.5 rounded-full", c.bg, c.text)}>{char.name}</span>}
                    </div>
                    <p className={cn("text-xs mt-0.5", reached ? "text-gray-400" : "text-gray-700")}>{s.desc}</p>
                  </div>
                  {reached && !active && (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className={`self-center ${c.text}`}>
                      <Check className="w-4 h-4" />
                    </motion.div>
                  )}
                  {active && (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }} className={`self-center ${c.text}`}>
                      <Sparkles className="w-4 h-4" />
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* ── Final success card with character send-off ── */}
          <AnimatePresence>
            {!codAnimating && codStoryStep >= storyStages.length && (
              <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", bounce: 0.4 }}
                className="space-y-4"
              >
                {/* Character farewell messages */}
                <div className="space-y-3">
                  <ChatBubble charKey="sami" delay={0.2}
                    message={t("order.codFarewellSami").replace("{name}", watchedValues.buyerName || "")} />
                  <ChatBubble charKey="nour" delay={0.6}
                    message={t("order.codFarewellNour")} />
                  <ChatBubble charKey="mehdi" delay={1.0}
                    message={t("order.codFarewellMehdi")} />
                </div>

                {/* Registration card */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.4, type: "spring" }}
                  className="bg-gradient-to-br from-yellow-400/5 via-amber-400/5 to-green-400/5 border border-yellow-400/20 rounded-2xl p-6 text-center space-y-4"
                >
                  <div className="text-5xl">🌠</div>
                  <h3 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-xl font-bold text-white`}>
                    {t("order.codFinalTitle")}
                  </h3>
                  <p className="text-sm text-gray-400 max-w-sm mx-auto">
                    {t("order.codFinalDesc").replace("{phone}", codPhone || watchedValues.buyerPhone || "")}
                  </p>

                  {/* Character avatars row */}
                  <div className="flex items-center justify-center gap-3">
                    {(["sami", "nour", "mehdi"] as CharKey[]).map(k => (
                      <div key={k} className="flex flex-col items-center gap-1">
                        <div className={cn("w-12 h-12 rounded-full flex items-center justify-center text-xl bg-gradient-to-br border", characters[k].color, characters[k].border)}>
                          {characters[k].emoji}
                        </div>
                        <span className="text-[9px] text-gray-500">{characters[k].name}</span>
                      </div>
                    ))}
                  </div>

                  <div className="inline-block bg-black/40 rounded-xl px-6 py-3 border border-yellow-400/20">
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest">{t("order.registrationCode")}</span>
                    <p className="text-2xl font-mono font-bold text-yellow-400 tracking-widest mt-0.5">{registrationCode}</p>
                  </div>

                  <Link href={`/order/success?code=${registrationCode}`}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold py-3.5 rounded-full hover:shadow-[0_0_24px_rgba(251,191,36,0.4)] transition-all text-sm">
                    <Sparkles className="w-4 h-4" /> {t("order.viewRegistration")}
                  </Link>

                  <p className="text-[10px] text-gray-600 italic">{t("order.codFinalNote")}</p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
            <Lock className="w-3 h-3" />
            <span>{t("order.codSecure")}</span>
          </div>
        </div>
      );
    }

    return null;
  };

  const isLastStep = step === steps.length - 1;
  const isConfirmStep = steps[step]?.key === "confirm";
  const isPaymentStep = steps[step]?.key === "payment";
  const isStarmapStep = steps[step]?.key === "starmap";

  return (
    <div className="relative min-h-screen" dir={dir}>
      <StarField />
      <Navbar />

      <div className="relative z-10 max-w-7xl mx-auto px-4 pt-28 pb-20">
        {/* Package badge */}
        <div className="text-center mb-6">
          <span className="bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 px-5 py-2 rounded-full text-sm font-semibold">
            {t(`pkg.${packageId}.name`)} — {formatPrice(pkg.price)}
          </span>
        </div>

        {/* Step indicators — clickable for completed steps */}
        <div className="flex items-center justify-center gap-1 mb-8 flex-wrap">
          {steps.map((s, i) => {
            const Icon = s.icon;
            const canClick = i < step; // can go back to any completed step
            return (
              <div key={s.key} className="flex items-center">
                <button
                  type="button"
                  onClick={() => canClick && setStep(i)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                    i < step ? "bg-yellow-400/20 border border-yellow-400/40 text-yellow-400 cursor-pointer hover:bg-yellow-400/30" :
                      i === step ? "bg-yellow-400 text-black shadow-[0_0_16px_rgba(251,191,36,0.6)]" :
                        "bg-white/5 border border-white/10 text-gray-500 cursor-default"
                  )}
                  disabled={!canClick}
                >
                  {i < step ? <Check className="w-3 h-3" /> : <Icon className="w-3 h-3" />}
                  <span className="hidden sm:inline">{s.short}</span>
                  <span className="sm:hidden">{i + 1}</span>
                </button>
                {i < steps.length - 1 && (
                  <div className={cn("w-5 h-px mx-0.5", i < step ? "bg-yellow-400/40" : "bg-white/10")} />
                )}
              </div>
            );
          })}
        </div>

        {/* ——— Two-column grid (full-width on starmap step) ——— */}
        <div className={cn(
          "grid gap-8 items-start",
          isStarmapStep ? "grid-cols-1" : "xl:grid-cols-[1fr_500px]"
        )}>

          {/* ——— LEFT: Form ——— */}
          <div>
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -28 }}
                transition={{ duration: 0.2 }}
                className="bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8"
              >
                {renderStep()}
              </motion.div>
            </AnimatePresence>

            {/* Error banner */}
            {submitError && (
              <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                {submitError}
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex gap-3 mt-5">
              {step > 0 && (
                <button type="button" onClick={() => { setSubmitError(null); setStep(s => s - 1); }}
                  className="flex items-center gap-2 px-6 py-3 border border-white/20 rounded-full text-gray-300 hover:bg-white/10 transition-colors">
                  <ChevronLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} /> {t("order.back")}
                </button>
              )}
              {!isPaymentStep && (
                <button
                  type="button"
                  onClick={() => {
                    // Validate star selection on the sky step
                    const currentKey = steps[step]?.key;
                    if (currentKey === "name" && packageId === "binary") {
                      if (!watchedValues.secondStarName?.trim()) {
                        setSubmitError("Please enter a name for the second star");
                        return;
                      }
                      setSubmitError(null);
                    }
                    if (currentKey === "sky") {
                      if (!selectedStar) {
                        setSubmitError(t("order.noStarError"));
                        return;
                      }
                      if (packageId === "binary" && !selectedSecondStar) {
                        setSubmitError("Binary Star package requires selecting 2 stars");
                        return;
                      }
                      setSubmitError(null);
                    }
                    if (isConfirmStep) {
                      // Validate required fields for ALL delivery types
                      const name = watchedValues.buyerName?.trim();
                      const email = watchedValues.buyerEmail?.trim();
                      if (!name || name.length < 2) {
                        setSubmitError(t("order.nameRequired") || "Full name is required");
                        return;
                      }
                      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                        setSubmitError(t("order.emailRequired") || "Valid email is required");
                        return;
                      }
                      setSubmitError(null);
                      if (deliveryType === "digital") {
                        handleSubmit(onSubmit, (formErrors) => {
                          console.error("Form validation errors:", formErrors);
                          const firstError = Object.values(formErrors)[0];
                          if (firstError?.message) {
                            setSubmitError(String(firstError.message));
                          }
                        })();
                      } else {
                        setStep(s => s + 1);
                      }
                    } else {
                      setStep(s => s + 1);
                    }
                  }}
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3 rounded-full hover:shadow-[0_0_24px_rgba(251,191,36,0.4)] transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <><Sparkles className="w-4 h-4 animate-spin" /> {t("order.processing")}</>
                  ) : isConfirmStep ? (
                    deliveryType === "digital"
                      ? <><CreditCard className="w-4 h-4" /> {t("order.proceedPayment")} — {formatPrice(finalPrice)}</>
                      : <><ChevronRight className="w-4 h-4" /> {t("order.continue")}</>
                  ) : (
                    <>{t("order.continue")} <ChevronRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} /></>
                  )}
                </button>
              )}
            </div>

            {/* Trust bar under navigation */}
            <div className="flex flex-wrap items-center justify-center gap-4 mt-4 text-[11px] text-gray-500">
              <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> {t("order.trustSecure")}</span>
              <span className="text-white/10">·</span>
              <span className="flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-emerald-400/60" /> {t("order.trustGuarantee")}</span>
              <span className="text-white/10">·</span>
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {t("order.trustPdf")}</span>
            </div>
          </div>

          {/* ——— RIGHT: Live Certificate Preview (desktop, hidden on starmap step) ——— */}
          <div className={cn("hidden xl:block sticky top-28", isStarmapStep && "!hidden")}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500">{t("order.previewLabel")}</p>

            </div>

            <div className="rounded-xl overflow-hidden border border-white/10 shadow-2xl">
              <Suspense fallback={
                <div className="h-72 flex items-center justify-center bg-white/5 text-gray-500 text-sm">
                  Loading preview…
                </div>
              }>
                <CertificatePreview
                  design={certDesign}
                  frame={certFrame}
                  certBg={certBg}
                  orientation={certOrientation}
                  starName={watchedValues.starName}
                  secondStarName={watchedValues.secondStarName}
                  dedicatedTo={watchedValues.dedicatedTo}
                  occasion={watchedValues.occasion}
                  dedicationDate={watchedValues.dedicationDate}
                  personalMessage={watchedValues.personalMessage}
                  star={selectedStar}
                  secondStar={selectedSecondStar}
                  packageType={packageId}
                />
              </Suspense>
            </div>

            <p className="text-center text-[10px] text-gray-600 mt-2">
              {t("order.previewUpdates")}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading…</div>}>
      <OrderPageInner />
    </Suspense>
  );
}
