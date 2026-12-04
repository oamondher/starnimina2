"use client";
import { useState, Suspense, lazy, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, ChevronRight, ChevronLeft, MapPin, Sparkles, Star,
  Palette, MessageSquare, User, Telescope, CreditCard, Lock, ShieldCheck,
  Map, Clock, Phone, Gift, Rocket, Heart, PackageCheck, Copy, Banknote, Wallet, Building2, ArrowRight,
  Volume2, VolumeX, X as XIcon,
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
const SkyViewer = dynamic(() => import("@/components/SkyViewer"), { ssr: false });
const CircularStarMap = lazy(() => import("@/components/CircularStarMap"));
const CertificatePreview = lazy(() => import("@/components/CertificatePreview"));

const SKY_AUDIO_SRC = "/media/diff_style-space-vessel-background-noise-350616.mp3";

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
type StepKey = "name" | "sky" | "constellation" | "design" | "starmap" | "review" | "confirm" | "payment";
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
    { key: "review", label: "Preview Your Pack", short: "Preview", icon: PackageCheck },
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
  highlightStar, intimateMessage, bgImage,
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
  bgImage?: string;
}) {
  // Mark stars as loaded immediately (no longer needed for rendering)
  useEffect(() => {
    if (!mapStarsLoaded) {
      setMapStarsLoaded(true);
    }
  }, [mapStarsLoaded, setMapStarsLoaded]);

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
      bgImage={bgImage}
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

  // ── Sky audio (ambient music for sky step, same as sky-view page) ──
  const skyAudioRef = useRef<HTMLAudioElement | null>(null);
  const [skyMuted, setSkyMuted] = useState(false);
  const [skyVolume, setSkyVolume] = useState(0.45);
  const [skyAudioReady, setSkyAudioReady] = useState(false);

  useEffect(() => {
    const audio = new Audio(SKY_AUDIO_SRC);
    audio.loop = true;
    audio.volume = 0;
    audio.preload = "auto";
    skyAudioRef.current = audio;
    return () => { audio.pause(); audio.src = ""; skyAudioRef.current = null; };
  }, []);

  // Start/stop music when entering/leaving sky step
  const currentStepKey = steps[step]?.key;
  useEffect(() => {
    const audio = skyAudioRef.current;
    if (!audio) return;
    if (currentStepKey === "sky") {
      audio.play().then(() => {
        setSkyAudioReady(true);
        // fade in
        const target = skyMuted ? 0 : skyVolume;
        const steps2 = 30; const ms = 1200 / steps2; let s = 0;
        const iv = setInterval(() => {
          s++;
          const tt = s / steps2;
          const ease = tt < 0.5 ? 2 * tt * tt : 1 - Math.pow(-2 * tt + 2, 2) / 2;
          if (audio) audio.volume = Math.min(1, target * ease);
          if (s >= steps2) clearInterval(iv);
        }, ms);
      }).catch(() => {});
    } else {
      // fade out when leaving sky step
      if (!audio.paused) {
        const start = audio.volume;
        const steps2 = 20; const ms = 800 / steps2; let s = 0;
        const iv = setInterval(() => {
          s++;
          if (audio) audio.volume = Math.max(0, start * (1 - s / steps2));
          if (s >= steps2) { clearInterval(iv); audio.pause(); }
        }, ms);
      }
    }
  }, [currentStepKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSkyMusic = useCallback(() => {
    const audio = skyAudioRef.current;
    if (!audio) return;
    if (skyMuted) {
      audio.play().catch(() => {});
      // fade in
      const target = skyVolume;
      const steps2 = 30; const ms = 1200 / steps2; let s = 0;
      const iv = setInterval(() => {
        s++; const tt = s / steps2;
        const ease = tt < 0.5 ? 2 * tt * tt : 1 - Math.pow(-2 * tt + 2, 2) / 2;
        if (audio) audio.volume = Math.min(1, target * ease);
        if (s >= steps2) clearInterval(iv);
      }, ms);
      setSkyMuted(false);
    } else {
      const start = audio.volume;
      const steps2 = 20; const ms = 800 / steps2; let s = 0;
      const iv = setInterval(() => {
        s++; if (audio) audio.volume = Math.max(0, start * (1 - s / steps2));
        if (s >= steps2) { clearInterval(iv); audio.pause(); }
      }, ms);
      setSkyMuted(true);
    }
  }, [skyMuted, skyVolume]);

  const handleSkyVolume = useCallback((val: number) => {
    setSkyVolume(val);
    if (!skyMuted && skyAudioRef.current) skyAudioRef.current.volume = val;
  }, [skyMuted]);

  // Star map customization (for the printed map in the box)
  const [mapDate, setMapDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mapTime, setMapTime] = useState("22:00");
  const [mapTopText, setMapTopText] = useState("");
  const [mapBottomText, setMapBottomText] = useState("");
  const [mapDesign, setMapDesign] = useState<MapDesign>("midnight");
  const [mapIntimateMsg, setMapIntimateMsg] = useState("");
  const mapBgSrc = "/media/starmap-old-bg.jpeg";
  const [mapStars, setMapStars] = useState<{ ra: number; dec: number; mag: number; spect: string | null; constellation: string | null; properName: string | null }[]>([]);
  const [mapStarsLoaded, setMapStarsLoaded] = useState(false);

  // Delivery type: digital (-50%, online payment) or giftbox (COD, full price)
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("giftbox");

  // Manual payment method for digital orders
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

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
          // Digital — No Stripe, show manual payment methods
          setStep(steps.length - 1);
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
      <div className="space-y-0 -mx-4 sm:-mx-6 md:-mx-8">
        {/* Full-bleed sky viewer — cloned from sky-view page */}
        <div className="relative w-full" style={{ height: "80vh", minHeight: 500 }}>
          <SkyViewer
            className="w-full h-full"
            location={{ lat: watchedValues.lat ?? 48, lon: watchedValues.lng ?? 2 }}
            onStarSelect={(meta) => {
              if (!meta.isAvailable) return;
              const starResult: StarResult = {
                id: meta.id, ra: meta.ra, dec: meta.dec, mag: meta.mag,
                spect: meta.spect, constellation: meta.constellation,
                properName: meta.properName, dist: meta.dist,
                isBinary: meta.isBinary, hipId: meta.hipId,
                isAvailable: meta.isAvailable,
              };
              if (packageId === "binary") {
                if (!selectedStar) {
                  setSelectedStar(starResult);
                } else if (!selectedSecondStar) {
                  if (starResult.id === selectedStar.id) return;
                  setSelectedSecondStar(starResult);
                } else {
                  setSelectedStar(starResult);
                  setSelectedSecondStar(null);
                }
              } else {
                setSelectedStar(starResult);
              }
            }}
          />

          {/* Selected star overlay */}
          {selectedStar && (
            <div className="absolute top-3 left-3 right-3 z-20">
              <div className="bg-black/70 backdrop-blur-md border border-yellow-400/30 rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="text-yellow-400 text-lg">★</div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-yellow-300 text-sm truncate">
                    {selectedStar.properName ?? `HIP ${selectedStar.hipId ?? selectedStar.id.slice(0, 8)}`}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    RA {selectedStar.ra.toFixed(4)}h · Dec {selectedStar.dec.toFixed(4)}°
                    · Mag {selectedStar.mag.toFixed(2)}
                    {selectedStar.constellation ? ` · ${constellationFullName(selectedStar.constellation)}` : ""}
                  </p>
                </div>
                {selectedStar.isAvailable ? (
                  <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full whitespace-nowrap">✓ Available</span>
                ) : (
                  <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full whitespace-nowrap">Taken</span>
                )}
                <button type="button" onClick={() => { setSelectedStar(null); setSelectedSecondStar(null); }}
                  className="text-white/40 hover:text-white/80 transition-colors">
                  <XIcon className="w-4 h-4" />
                </button>
              </div>
              {/* Binary second star */}
              {packageId === "binary" && selectedSecondStar && (
                <div className="mt-2 bg-black/70 backdrop-blur-md border border-purple-400/30 rounded-xl px-4 py-3 flex items-center gap-3">
                  <div className="text-purple-400 text-lg">★</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-purple-300 text-sm truncate">
                      {selectedSecondStar.properName ?? `HIP ${selectedSecondStar.hipId ?? selectedSecondStar.id.slice(0, 8)}`}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      RA {selectedSecondStar.ra.toFixed(4)}h · Dec {selectedSecondStar.dec.toFixed(4)}°
                      · Mag {selectedSecondStar.mag.toFixed(2)}
                    </p>
                  </div>
                  <button type="button" onClick={() => setSelectedSecondStar(null)}
                    className="text-white/40 hover:text-white/80 transition-colors">
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Music controls (same as sky-view page) */}
          <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2">
            {!skyMuted && (
              <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-3 py-1.5 flex items-center gap-2">
                <input type="range" min={0} max={1} step={0.01} value={skyVolume}
                  onChange={(e) => handleSkyVolume(parseFloat(e.target.value))}
                  className="w-20 h-1 accent-amber-400 cursor-pointer appearance-none bg-white/10 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-400" />
                <span className="text-[10px] text-white/40 tabular-nums w-7 text-right">{Math.round(skyVolume * 100)}%</span>
              </div>
            )}
            <button type="button" onClick={toggleSkyMusic}
              className={`group relative p-2.5 rounded-full border transition-all duration-300 ${skyMuted ? "bg-black/50 backdrop-blur-sm border-white/10 hover:border-amber-400/30" : "bg-amber-400/10 backdrop-blur-sm border-amber-400/30 hover:border-amber-400/50"}`}>
              {skyMuted
                ? <VolumeX className="w-4 h-4 text-white/50 group-hover:text-white/80 transition-colors" />
                : <><Volume2 className="w-4 h-4 text-amber-400" /><span className="absolute inset-0 rounded-full bg-amber-400/10 animate-ping" /></>
              }
            </button>
          </div>
        </div>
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
            ðŸ“ Format du Certificat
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
            â– Choose a Frame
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

        {/* Mobile-only preview — prominent */}
        <div className="xl:hidden mt-6">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="text-yellow-400/60 text-xs">✦</span>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">{t("order.livePreview")}</p>
            <span className="text-yellow-400/60 text-xs">✦</span>
          </div>
          <div className="border border-white/10 rounded-xl overflow-hidden shadow-2xl bg-black/20">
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
          <p className="text-center text-[10px] text-gray-600 mt-2">
            {t("order.previewUpdates")}
          </p>
        </div>
      </div>
    );

    if (key === "starmap") return (
      <div className="flex flex-col xl:flex-row gap-6 xl:gap-8 -mx-2 md:-mx-4">
        {/* â•â•â• LEFT: Controls Panel â•â•â• */}
        <div className="w-full xl:w-[38%] xl:min-w-[340px] space-y-5 px-2 md:px-4">
          {/* Header */}
          <div>
            <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>{t("order.starmapTitle")}</h2>
            <p className="text-gray-400 text-sm">{t("order.starmapDesc")}</p>
          </div>

          {/* Selected star badge */}
          {selectedStar && (
            <div className="flex items-center gap-3 bg-gradient-to-r from-yellow-400/5 to-amber-400/5 border border-yellow-400/20 rounded-xl px-3 py-2.5">
              <div className="text-yellow-400 text-lg">★</div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-yellow-300 truncate">
                  {selectedStar.properName ?? `HIP ${selectedStar.hipId ?? selectedStar.id.slice(0, 8)}`}
                  {packageId === "binary" && selectedSecondStar && (
                    <span className="text-purple-300"> &amp; {selectedSecondStar.properName ?? `HIP ${selectedSecondStar.hipId ?? selectedSecondStar.id.slice(0, 6)}`}</span>
                  )}
                </p>
                <p className="text-[9px] text-gray-500">
                  RA {selectedStar.ra.toFixed(4)}h · Dec {selectedStar.dec.toFixed(4)}°
                  {selectedStar.constellation ? ` · ${constellationFullName(selectedStar.constellation)}` : ""}
                </p>
              </div>
            </div>
          )}

          {/* ── Intimate Message ── */}
          <div className="relative">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-yellow-400 text-sm">✦</span>
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">{t("order.starmapMsgLabel")}</label>
            </div>
            <div className="relative">
              <textarea
                value={mapIntimateMsg}
                onChange={e => setMapIntimateMsg(e.target.value)}
                rows={2}
                maxLength={150}
                placeholder={t("order.starmapMsgPlaceholder")}
                className="w-full bg-[#0a0a1e] border border-white/15 rounded-xl px-4 py-2.5 text-white/90 placeholder-gray-600 focus:outline-none focus:border-yellow-400/40 focus:shadow-[0_0_15px_rgba(251,191,36,0.08)] resize-none text-sm italic font-[family-name:var(--font-playfair)] leading-relaxed transition-all"
              />
              <div className="absolute bottom-1.5 right-3">
                <span className="text-[9px] text-gray-600">{mapIntimateMsg.length}/150</span>
              </div>
            </div>
            <p className="text-[9px] text-gray-600 mt-0.5 italic">{t("order.starmapMsgHint")}</p>
          </div>

          {/* ── Date & Time ── */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              <Clock className="w-3 h-3 inline-block mr-1.5 text-yellow-400/60 -mt-0.5" />{t("order.starmapDate")} & {t("order.starmapTime")}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={mapDate} onChange={e => setMapDate(e.target.value)} className={inputCls} />
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none" />
                <input type="time" value={mapTime} onChange={e => setMapTime(e.target.value)}
                  className={`${inputCls} pl-9`} />
              </div>
            </div>
          </div>

          {/* ── Location ── */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              <MapPin className="w-3 h-3 inline-block mr-1.5 text-yellow-400/60 -mt-0.5" />{t("order.starmapLocation")}
            </label>
            <select value={mapLocationIdx} onChange={e => setMapLocationIdx(Number(e.target.value))} className={inputCls}>
              {MAP_LOCATIONS.map((loc, i) => (
                <option key={i} value={i} className="bg-[#0a0a1a] text-white">{loc.label}</option>
              ))}
            </select>
          </div>

          {/* ── Personalization Texts ── */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              <MessageSquare className="w-3 h-3 inline-block mr-1.5 text-yellow-400/60 -mt-0.5" />{t("order.starmapTopText")} & {t("order.starmapBottomText")}
            </label>
            <div className="space-y-2">
              <input type="text" value={mapTopText} onChange={e => setMapTopText(e.target.value)}
                placeholder={t("order.starmapTopPlaceholder")} className={inputCls} maxLength={60} />
              <input type="text" value={mapBottomText} onChange={e => setMapBottomText(e.target.value)}
                placeholder={t("order.starmapBottomPlaceholder")} className={inputCls} maxLength={60} />
            </div>
          </div>

          {/* ── Map Design Theme ── */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              <Palette className="w-3 h-3 inline-block mr-1.5 text-yellow-400/60 -mt-0.5" />{t("order.starmapDesign")}
            </label>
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
                      "relative h-12 rounded-lg border-2 transition-all overflow-hidden flex items-center justify-center",
                      mapDesign === d
                        ? "border-yellow-400 shadow-[0_0_12px_rgba(251,191,36,0.3)]"
                        : "border-white/10 hover:border-white/30"
                    )}
                    style={{ background: `linear-gradient(135deg, ${labels[d].colors[0]}, ${labels[d].colors[1]})` }}
                  >
                    <span className="text-[10px] font-medium text-white/80">{labels[d].name}</span>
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

          {/* Mobile-only preview (below controls on small screens) */}
          <div className="xl:hidden mt-2">
            <div className="flex items-center justify-center gap-2 mb-3">
              <span className="text-yellow-400/60 text-xs">✦</span>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t("order.starmapPreview")}</p>
              <span className="text-yellow-400/60 text-xs">✦</span>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/10 bg-black/30 shadow-2xl">
              <Suspense fallback={
                <div className="h-64 flex items-center justify-center text-gray-500 text-sm">
                  <Sparkles className="w-4 h-4 animate-spin mr-2" /> Loading map…
                </div>
              }>
                <StarMapPreviewInOrder
                  mapStars={mapStars} mapStarsLoaded={mapStarsLoaded}
                  setMapStars={setMapStars} setMapStarsLoaded={setMapStarsLoaded}
                  lat={MAP_LOCATIONS[mapLocationIdx].lat} lng={MAP_LOCATIONS[mapLocationIdx].lng}
                  date={mapDate} time={mapTime} topText={mapTopText} bottomText={mapBottomText}
                  locationLabel={MAP_LOCATIONS[mapLocationIdx].label} design={mapDesign}
                  highlightStar={selectedStar ? { ra: selectedStar.ra, dec: selectedStar.dec, name: watchedValues.starName || selectedStar.properName || `HIP ${selectedStar.hipId}` } : null}
                  intimateMessage={mapIntimateMsg}
                  bgImage={mapBgSrc}
                />
              </Suspense>
            </div>
          </div>
        </div>

        {/* â•â•â• RIGHT: A3 Poster Preview (desktop) â•â•â• */}
        <div className="hidden xl:flex flex-1 flex-col items-center justify-start sticky top-24">
          {/* Label */}
          <div className="flex items-center gap-2 mb-4">
            <span className="text-yellow-400/50 text-xs">✦</span>
            <p className="text-[10px] text-gray-500 uppercase tracking-[0.25em] font-medium">{t("order.starmapPreview")}</p>
            <span className="text-yellow-400/50 text-xs">✦</span>
          </div>

          {/* A3 Poster card — white border, elegant shadow, full height */}
          <div className="relative w-full max-w-[520px]">
            <div className="bg-[#080814] rounded-2xl shadow-[0_8px_60px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.06)] overflow-hidden">
              {/* White poster border */}
              <div className="p-5 bg-white/[0.03]">
                <div className="rounded-lg overflow-hidden ring-1 ring-white/10">
                  <Suspense fallback={
                    <div className="aspect-square flex items-center justify-center text-gray-500 text-sm bg-[#0a0a18]">
                      <Sparkles className="w-4 h-4 animate-spin mr-2" /> Loading map…
                    </div>
                  }>
                    <StarMapPreviewInOrder
                      mapStars={mapStars} mapStarsLoaded={mapStarsLoaded}
                      setMapStars={setMapStars} setMapStarsLoaded={setMapStarsLoaded}
                      lat={MAP_LOCATIONS[mapLocationIdx].lat} lng={MAP_LOCATIONS[mapLocationIdx].lng}
                      date={mapDate} time={mapTime} topText={mapTopText} bottomText={mapBottomText}
                      locationLabel={MAP_LOCATIONS[mapLocationIdx].label} design={mapDesign}
                      highlightStar={selectedStar ? { ra: selectedStar.ra, dec: selectedStar.dec, name: watchedValues.starName || selectedStar.properName || `HIP ${selectedStar.hipId}` } : null}
                      intimateMessage={mapIntimateMsg}
                      bgImage={mapBgSrc}
                    />
                  </Suspense>
                </div>
              </div>
            </div>

            {/* Poster info below */}
            <div className="flex items-center justify-center gap-4 mt-4 text-[10px] text-gray-500">
              <span className="flex items-center gap-1"><Map className="w-3 h-3 text-yellow-400/40" /> A3 Format</span>
              <span className="w-1 h-1 rounded-full bg-gray-700" />
              <span className="capitalize">{mapDesign} {t("order.starmapDesign").toLowerCase()}</span>
              <span className="w-1 h-1 rounded-full bg-gray-700" />
              <span className="text-yellow-400/70">{t("order.starmapPreview")}</span>
            </div>
          </div>
        </div>
      </div>
    );

    if (key === "review") return (
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center">
          <h2 className={cn("text-2xl md:text-3xl font-bold mb-2", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
            ✨ Preview Your Pack
          </h2>
          <p className="text-gray-400 text-sm max-w-lg mx-auto">
            Voici un aperçu complet de votre commande. Vérifiez que tout est parfait avant de confirmer.
          </p>
        </div>

        {/* Order Summary Card */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5 md:p-6">
          <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-4 flex items-center gap-2">
            <PackageCheck className="w-4 h-4 text-yellow-400" /> Résumé de la commande
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex justify-between sm:flex-col gap-1">
              <span className="text-gray-500">Package</span>
              <span className="text-white font-semibold">{t(`pkg.${packageId}.name`)}</span>
            </div>
            <div className="flex justify-between sm:flex-col gap-1">
              <span className="text-gray-500">Étoile</span>
              <span className="text-yellow-400 font-semibold">{watchedValues.starName || "—"}</span>
            </div>
            {packageId === "binary" && watchedValues.secondStarName && (
              <div className="flex justify-between sm:flex-col gap-1">
                <span className="text-gray-500">2ème étoile</span>
                <span className="text-purple-400 font-semibold">{watchedValues.secondStarName}</span>
              </div>
            )}
            <div className="flex justify-between sm:flex-col gap-1">
              <span className="text-gray-500">Dédié à</span>
              <span className="text-white">{watchedValues.dedicatedTo || "—"}</span>
            </div>
            <div className="flex justify-between sm:flex-col gap-1">
              <span className="text-gray-500">Occasion</span>
              <span className="text-white">{watchedValues.occasion ? t(`occ.${watchedValues.occasion}`) : "—"}</span>
            </div>
            <div className="flex justify-between sm:flex-col gap-1">
              <span className="text-gray-500">Date</span>
              <span className="text-white">{watchedValues.dedicationDate || "—"}</span>
            </div>
            {watchedValues.personalMessage && (
              <div className="sm:col-span-2 flex flex-col gap-1">
                <span className="text-gray-500">Message personnel</span>
                <span className="text-white/80 italic text-xs">&ldquo;{watchedValues.personalMessage}&rdquo;</span>
              </div>
            )}
          </div>
        </div>

        {/* Certificate + Star Map side by side on desktop, stacked on mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Certificate Preview */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-yellow-400">📜</span>
              <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">Certificat</h3>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/10 shadow-2xl bg-black/30">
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
              Format A4 · {certOrientation === "portrait" ? "Portrait" : "Paysage"} · Design {certDesign}
            </p>
          </div>

          {/* Star Map Preview */}
          <div className="max-w-md mx-auto lg:max-w-none">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-yellow-400">🗺️</span>
              <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">Star Map</h3>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/10 shadow-2xl bg-black/30">
              <Suspense fallback={
                <div className="h-72 flex items-center justify-center bg-white/5 text-gray-500 text-sm">
                  <Sparkles className="w-4 h-4 animate-spin mr-2" /> Loading map…
                </div>
              }>
                <StarMapPreviewInOrder
                  mapStars={mapStars} mapStarsLoaded={mapStarsLoaded}
                  setMapStars={setMapStars} setMapStarsLoaded={setMapStarsLoaded}
                  lat={MAP_LOCATIONS[mapLocationIdx].lat} lng={MAP_LOCATIONS[mapLocationIdx].lng}
                  date={mapDate} time={mapTime} topText={mapTopText} bottomText={mapBottomText}
                  locationLabel={MAP_LOCATIONS[mapLocationIdx].label} design={mapDesign}
                  highlightStar={selectedStar ? { ra: selectedStar.ra, dec: selectedStar.dec, name: watchedValues.starName || selectedStar.properName || `HIP ${selectedStar.hipId}` } : null}
                  intimateMessage={mapIntimateMsg}
                  bgImage={mapBgSrc}
                />
              </Suspense>
            </div>
            <p className="text-center text-[10px] text-gray-600 mt-2">
              Format A3 · Design {mapDesign}
            </p>
          </div>
        </div>

        {/* Keepsake Card Preview */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-yellow-400">💳</span>
            <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">Keepsake Card</h3>
          </div>
          <div className="bg-gradient-to-br from-[#0c0c24] via-[#111133] to-[#0c0c24] border border-white/10 rounded-2xl p-6 md:p-8 max-w-md mx-auto shadow-2xl">
            <div className="text-center space-y-3">
              <div className="text-3xl">⭐</div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-gray-500">Official Star Registration</p>
              <h4 className={cn("text-xl md:text-2xl font-bold text-yellow-400", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
                {watchedValues.starName || "Your Star"}
                {packageId === "binary" && watchedValues.secondStarName && (
                  <span className="text-purple-300"> & {watchedValues.secondStarName}</span>
                )}
              </h4>
              {watchedValues.dedicatedTo && (
                <p className="text-gray-400 text-sm italic">Dedicated to {watchedValues.dedicatedTo}</p>
              )}
              {selectedStar && (
                <div className="text-[10px] text-gray-500 space-y-0.5 pt-2 border-t border-white/10">
                  <p>RA {selectedStar.ra.toFixed(4)}h · Dec {selectedStar.dec.toFixed(4)}°</p>
                  {selectedStar.constellation && <p>{constellationFullName(selectedStar.constellation)}</p>}
                  <p>Magnitude {selectedStar.mag.toFixed(2)}</p>
                </div>
              )}
              <div className="pt-3">
                <div className="inline-block bg-white/5 border border-white/10 rounded-lg px-4 py-2">
                  <p className="text-[9px] text-gray-500 uppercase tracking-wider">Registration Code</p>
                  <p className="text-sm font-mono text-yellow-400/60">SN-XXXXXX</p>
                </div>
              </div>
              <p className="text-[9px] text-gray-600 italic">starnomina.com</p>
            </div>
          </div>
          <p className="text-center text-[10px] text-gray-600 mt-2">
            Carte générée automatiquement avec vos informations
          </p>
        </div>

        {/* Validation message */}
        <div className="bg-emerald-500/5 border border-emerald-400/20 rounded-xl p-4 text-center">
          <p className="text-emerald-400 text-sm font-semibold flex items-center justify-center gap-2">
            <Check className="w-4 h-4" /> Tout est prêt !
          </p>
          <p className="text-gray-500 text-xs mt-1">
            Si tout vous convient, cliquez sur Continuer pour finaliser votre commande.
          </p>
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
      // ——— Payment methods for ALL orders ———
      {
        // Copy helper
        const copyToClipboard = (text: string) => {
          navigator.clipboard.writeText(text);
        };

        // Payment method definitions
        const PAYMENT_METHODS = [
          {
            id: "flouci",
            name: "Flouci",
            icon: "/images/pay/flouci.avif",
            color: "from-[#FFD700]/20 to-[#FF8C00]/20",
            border: "border-[#FFD700]/40",
            activeBorder: "border-[#FFD700]",
            textColor: "text-[#FFD700]",
            badge: "Instantané",
            badgeBg: "bg-green-500/10 text-green-400",
          },
          {
            id: "binance",
            name: "Binance Pay",
            icon: "/images/pay/binance.svg",
            color: "from-[#F0B90B]/20 to-[#F0B90B]/10",
            border: "border-[#F0B90B]/40",
            activeBorder: "border-[#F0B90B]",
            textColor: "text-[#F0B90B]",
            badge: "Crypto",
            badgeBg: "bg-yellow-500/10 text-yellow-400",
          },
          {
            id: "virement",
            name: "Virement Bancaire",
            icon: "/images/pay/banque.png",
            color: "from-blue-500/20 to-indigo-500/20",
            border: "border-blue-400/40",
            activeBorder: "border-blue-400",
            textColor: "text-blue-400",
            badge: "1-3 jours",
            badgeBg: "bg-blue-500/10 text-blue-400",
          },
          {
            id: "cod",
            name: "Cash à la livraison",
            icon: null,
            lucideIcon: Banknote,
            color: "from-green-500/20 to-emerald-500/20",
            border: "border-green-400/40",
            activeBorder: "border-green-400",
            textColor: "text-green-400",
            badge: "Paiement à la réception",
            badgeBg: "bg-green-500/10 text-green-400",
          },
        ];

        // If payment confirmed, show success
        if (paymentConfirmed) return (
          <div className="space-y-6">
            {/* Keepsake Card Preview */}
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
              <div className="bg-gradient-to-br from-[#0c0c24] via-[#111133] to-[#0c0c24] border border-white/10 rounded-2xl p-6 md:p-8 max-w-md mx-auto shadow-[0_0_40px_rgba(251,191,36,0.1)]">
                <div className="text-center space-y-3">
                  <div className="text-3xl">⭐</div>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-gray-500">Official Star Registration</p>
                  <h4 className={cn("text-xl md:text-2xl font-bold text-yellow-400", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
                    {watchedValues.starName || "Your Star"}
                    {packageId === "binary" && watchedValues.secondStarName && (
                      <span className="text-purple-300"> & {watchedValues.secondStarName}</span>
                    )}
                  </h4>
                  {watchedValues.dedicatedTo && (
                    <p className="text-gray-400 text-sm italic">Dedicated to {watchedValues.dedicatedTo}</p>
                  )}
                  {selectedStar && (
                    <div className="text-[10px] text-gray-500 space-y-0.5 pt-2 border-t border-white/10">
                      <p>RA {selectedStar.ra.toFixed(4)}h · Dec {selectedStar.dec.toFixed(4)}°</p>
                      {selectedStar.constellation && <p>{constellationFullName(selectedStar.constellation)}</p>}
                      <p>Magnitude {selectedStar.mag.toFixed(2)}</p>
                    </div>
                  )}
                  <div className="pt-3">
                    <div className="inline-block bg-white/5 border border-white/10 rounded-lg px-4 py-2">
                      <p className="text-[9px] text-gray-500 uppercase tracking-wider">Registration Code</p>
                      <p className="text-sm font-mono text-yellow-400/60">{registrationCode || "SN-XXXXXX"}</p>
                    </div>
                  </div>
                  <p className="text-[9px] text-gray-600 italic">starnomina.com</p>
                </div>
              </div>
            </motion.div>

            <div className="text-center space-y-3">
              <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold text-white`}>Commande enregistrée !</h2>
              <p className="text-gray-400 text-sm max-w-md mx-auto">
                {paymentMethod === "virement"
                  ? "Votre commande sera traitée dès réception du virement. Délai de validation : 1 à 3 jours ouvrables selon votre banque."
                  : paymentMethod === "cod"
                  ? "Votre commande est confirmée ! Vous paierez à la réception de votre colis. Notre équipe vous contactera pour confirmer la livraison."
                  : "Votre paiement sera vérifié dans les plus brefs délais. Vous recevrez un email de confirmation."
                }
              </p>
            </div>
            <Link href={`/order/success?code=${registrationCode}`}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold py-4 rounded-full hover:shadow-[0_0_24px_rgba(251,191,36,0.4)] transition-all">
              <Sparkles className="w-5 h-5" /> Suivre ma commande
            </Link>
          </div>
        );

        return (
          <div className="space-y-5">
            {/* Header */}
            <div>
              <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-2xl font-bold mb-1`}>Choisissez votre moyen de paiement</h2>
              <p className="text-gray-400 text-sm">Sélectionnez une méthode pour finaliser votre commande</p>
            </div>

            {/* Order summary */}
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

            {/* Payment method selector */}
            <div className="space-y-3">
              {PAYMENT_METHODS.map(pm => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={cn(
                    "relative w-full p-4 rounded-xl border-2 text-left transition-all",
                    paymentMethod === pm.id
                      ? `${pm.activeBorder} bg-gradient-to-r ${pm.color} shadow-lg`
                      : "border-white/10 bg-white/[0.02] hover:border-white/25"
                  )}
                >
                  {paymentMethod === pm.id && (
                    <div className={`absolute top-3 ${isAr ? 'left-3' : 'right-3'} bg-green-500 rounded-full p-0.5`}>
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    {pm.icon ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={pm.icon} alt={pm.name} className="w-10 h-10 rounded-lg object-contain" />
                    ) : pm.lucideIcon ? (
                      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${pm.color} border ${pm.border} flex items-center justify-center`}>
                        <pm.lucideIcon className={`w-5 h-5 ${pm.textColor}`} />
                      </div>
                    ) : null}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{pm.name}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${pm.badgeBg}`}>{pm.badge}</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Payment details — shown after method selection */}
            <AnimatePresence mode="wait">
              {paymentMethod === "flouci" && (
                <motion.div key="flouci" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="bg-gradient-to-br from-[#FFD700]/5 to-[#FF8C00]/5 rounded-2xl border border-[#FFD700]/20 p-5 space-y-4">
                  {/* Flouci header */}
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/pay/flouci.avif" alt="Flouci" className="w-8 h-8 rounded-lg object-contain" />
                    <div>
                      <h3 className="font-bold text-white text-sm">Paiement via Flouci</h3>
                      <p className="text-[11px] text-gray-500">Envoyez le montant exact sur notre wallet</p>
                    </div>
                  </div>
                  {/* Steps */}
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-[#FFD700]">1</span>
                      </div>
                      <div>
                        <p className="text-sm text-white">Ouvrez l&apos;application <strong className="text-[#FFD700]">Flouci</strong></p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-[#FFD700]">2</span>
                      </div>
                      <div>
                        <p className="text-sm text-white">Envoyez <strong className="text-[#FFD700]">{formatPrice(finalPrice)}</strong> au wallet :</p>
                        <button type="button" onClick={() => copyToClipboard("54059246")}
                          className="mt-2 flex items-center gap-2 bg-black/40 rounded-xl px-4 py-2.5 border border-[#FFD700]/20 hover:border-[#FFD700]/40 transition-colors group">
                          <Wallet className="w-4 h-4 text-[#FFD700]" />
                          <span className="text-lg font-mono font-bold text-white tracking-wider">54 059 246</span>
                          <Copy className="w-3.5 h-3.5 text-gray-500 group-hover:text-[#FFD700] transition-colors" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-[#FFD700]">3</span>
                      </div>
                      <div>
                        <p className="text-sm text-white">Indiquez votre <strong>code de commande</strong> en note :</p>
                        <div className="mt-1 bg-black/30 rounded-lg px-3 py-1.5 inline-block">
                          <span className="text-sm font-mono text-yellow-400">{registrationCode}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-green-500/5 border border-green-500/20 rounded-xl px-4 py-2.5">
                    <p className="text-xs text-green-400">⚡ Paiement vérifié sous quelques minutes</p>
                  </div>
                </motion.div>
              )}

              {paymentMethod === "binance" && (
                <motion.div key="binance" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="bg-gradient-to-br from-[#F0B90B]/5 to-[#F0B90B]/[0.02] rounded-2xl border border-[#F0B90B]/20 p-5 space-y-4">
                  {/* Binance header */}
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/pay/binance.svg" alt="Binance" className="w-8 h-8 rounded-lg object-contain" />
                    <div>
                      <h3 className="font-bold text-white text-sm">Paiement via Binance Pay</h3>
                      <p className="text-[11px] text-gray-500">Envoyez le montant via Binance Pay ID</p>
                    </div>
                  </div>
                  {/* Steps */}
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#F0B90B]/10 border border-[#F0B90B]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-[#F0B90B]">1</span>
                      </div>
                      <div>
                        <p className="text-sm text-white">Ouvrez <strong className="text-[#F0B90B]">Binance</strong> → Pay → Envoyer</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#F0B90B]/10 border border-[#F0B90B]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-[#F0B90B]">2</span>
                      </div>
                      <div>
                        <p className="text-sm text-white">Envoyez <strong className="text-[#F0B90B]">{formatPrice(finalPrice)}</strong> au Pay ID :</p>
                        <button type="button" onClick={() => copyToClipboard("1107769059")}
                          className="mt-2 flex items-center gap-2 bg-black/40 rounded-xl px-4 py-2.5 border border-[#F0B90B]/20 hover:border-[#F0B90B]/40 transition-colors group">
                          <CreditCard className="w-4 h-4 text-[#F0B90B]" />
                          <span className="text-lg font-mono font-bold text-white tracking-wider">1107769059</span>
                          <Copy className="w-3.5 h-3.5 text-gray-500 group-hover:text-[#F0B90B] transition-colors" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#F0B90B]/10 border border-[#F0B90B]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-[#F0B90B]">3</span>
                      </div>
                      <div>
                        <p className="text-sm text-white">Ajoutez en note votre <strong>code de commande</strong> :</p>
                        <div className="mt-1 bg-black/30 rounded-lg px-3 py-1.5 inline-block">
                          <span className="text-sm font-mono text-yellow-400">{registrationCode}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-green-500/5 border border-green-500/20 rounded-xl px-4 py-2.5">
                    <p className="text-xs text-green-400">⚡ Paiement vérifié sous quelques minutes</p>
                  </div>
                </motion.div>
              )}

              {paymentMethod === "virement" && (
                <motion.div key="virement" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="bg-gradient-to-br from-blue-500/5 to-indigo-500/5 rounded-2xl border border-blue-400/20 p-5 space-y-4">
                  {/* Bank header */}
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/pay/banque.png" alt="Banque" className="w-8 h-8 rounded-lg object-contain" />
                    <div>
                      <h3 className="font-bold text-white text-sm">Virement Bancaire</h3>
                      <p className="text-[11px] text-gray-500">Effectuez un virement sur notre compte</p>
                    </div>
                  </div>
                  {/* Bank details */}
                  <div className="bg-black/30 rounded-xl p-4 space-y-3 border border-white/5">
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">RIB (Relevé d&apos;Identité Bancaire)</p>
                      <button type="button" onClick={() => copyToClipboard("24 031 170 0022 511101 34")}
                        className="flex items-center gap-2 group">
                        <span className="text-base font-mono font-bold text-white tracking-wider">24 031 170 0022 511101 34</span>
                        <Copy className="w-3.5 h-3.5 text-gray-500 group-hover:text-blue-400 transition-colors" />
                      </button>
                    </div>
                    <div className="border-t border-white/5 pt-3">
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Montant exact</p>
                      <p className="text-lg font-bold text-blue-400">{formatPrice(finalPrice)}</p>
                    </div>
                    <div className="border-t border-white/5 pt-3">
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Motif du virement</p>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm text-yellow-400">{registrationCode}</span>
                        <button type="button" onClick={() => copyToClipboard(registrationCode || "")}
                          className="text-gray-500 hover:text-blue-400 transition-colors">
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3 space-y-1">
                    <p className="text-xs text-amber-400 font-semibold flex items-center gap-1.5">
                      <Clock className="w-3 h-3" /> Délai de validation
                    </p>
                    <p className="text-xs text-amber-300/70">
                      Les virements bancaires prennent entre <strong>1 et 3 jours ouvrables</strong> selon votre banque pour être validés. Votre commande sera traitée dès réception du virement.
                    </p>
                  </div>
                </motion.div>
              )}

              {paymentMethod === "cod" && (
                <motion.div key="cod" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="bg-gradient-to-br from-green-500/5 to-emerald-500/5 rounded-2xl border border-green-400/20 p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-green-500/10 border border-green-400/30 flex items-center justify-center">
                      <Banknote className="w-4 h-4 text-green-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-sm">Cash à la livraison</h3>
                      <p className="text-[11px] text-gray-500">Payez en espèces à la réception de votre colis</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-green-500/10 border border-green-400/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-green-400">1</span>
                      </div>
                      <p className="text-sm text-white">Confirmez votre commande ci-dessous</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-green-500/10 border border-green-400/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-green-400">2</span>
                      </div>
                      <p className="text-sm text-white">Notre équipe vous contacte pour confirmer la livraison</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-green-500/10 border border-green-400/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-green-400">3</span>
                      </div>
                      <p className="text-sm text-white">Payez <strong className="text-green-400">{formatPrice(finalPrice)}</strong> en espèces à la réception</p>
                    </div>
                  </div>
                  <div className="bg-green-500/5 border border-green-500/20 rounded-xl px-4 py-2.5">
                    <p className="text-xs text-green-400">📦 Livraison à domicile — Vous ne payez qu&apos;à la réception</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Confirm button */}
            {paymentMethod && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <button
                  type="button"
                  onClick={async () => {
                    // Save payment method to order
                    try {
                      await fetch("/api/orders", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          registrationCode,
                          paymentMethod,
                        }),
                      });
                    } catch { /* non-blocking */ }
                    setPaymentConfirmed(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold py-4 rounded-full hover:shadow-[0_0_24px_rgba(34,197,94,0.3)] transition-all"
                >
                  <Check className="w-5 h-5" />
                  {paymentMethod === "virement"
                    ? "J'ai effectué le virement"
                    : paymentMethod === "cod"
                    ? "Confirmer ma commande — Cash à la livraison"
                    : "J'ai envoyé le paiement"
                  }
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-center text-[11px] text-gray-600 mt-2">
                  <Lock className="w-3 h-3 inline-block mr-1" />
                  Paiement sécurisé — Votre commande est réservée
                </p>
              </motion.div>
            )}
          </div>
        );
      }
    }

    return null;
  };

  const isLastStep = step === steps.length - 1;
  const isConfirmStep = steps[step]?.key === "confirm";
  const isPaymentStep = steps[step]?.key === "payment";
  const isStarmapStep = steps[step]?.key === "starmap";
  const isReviewStep = steps[step]?.key === "review";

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
          (isStarmapStep || isReviewStep) ? "grid-cols-1" : "xl:grid-cols-[1fr_500px]"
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
                className={cn(
                  isStarmapStep
                    ? "bg-white/[0.03] border border-white/[0.06] rounded-2xl p-4 md:p-6"
                    : "bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8"
                )}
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
          <div className={cn("hidden xl:block sticky top-28", (isStarmapStep || isReviewStep) && "!hidden")}>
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

export default function ClassicOrderFlow() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading…</div>}>
      <OrderPageInner />
    </Suspense>
  );
}
