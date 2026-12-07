"use client";
/**
 * ╭─────────────────────────────────────────────────────────╮
 * │  MagicOrderFlow — The new 3-step gift experience         │
 * │  Step 1 · Pour qui ?    (recipient, occasion, message)   │
 * │  Step 2 · Votre étoile  (auto-pick + visual theme)       │
 * │  Step 3 · Livraison     (address, COD, payment)          │
 * ╰─────────────────────────────────────────────────────────╯
 */

import { useState, useEffect, useRef, useCallback, useMemo, Suspense, lazy } from "react";
import Link from "next/link";
import Image from "next/image";
import { useVoiceGuide } from "@/components/voice/VoiceGuide";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Gift, Check, ChevronRight, Star,
  MapPin, Phone, Mail, User, ShieldCheck,
  Banknote, Wallet, CreditCard, ArrowRight,
  Eye, Zap, RefreshCw, X as XIcon,
  Calendar as CalendarIcon, Pencil, CalendarDays, PenLine, Users, Lock, Clock, Headphones, Palette,
} from "lucide-react";
import { validateEmail, suggestEmail } from "@/lib/email-validation";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import { PACKAGES, CERTIFICATE_BACKGROUNDS, type PackageType } from "@/lib/packages";
import { type DeliveryType, getEffectivePrice } from "@/lib/shop-products";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { constellationFullName } from "@/lib/utils";

import {
  type GiftContext, type ThemeKey, type AutoStar, type AddonKey, type AddonState,
  THEMES, OCCASION_CHIPS, chipLabel, ADDONS,
  getOccasionMessage, zodiacForDate, defaultOrientation, defaultAddons, addonsTotal,
  isoToLongFr, maskTnPhone, isValidTnPhone, TN_CITIES, STARMAP_CITIES,
  saveDraft, loadDraft, clearDraft, fetchAutoStar,
} from "./utils";

import ElegantCalendar from "@/components/ElegantCalendar";
import { STARMAP_MODELS, type StarMapModel } from "@/lib/starmap-poster";

const CertificatePreview = lazy(() => import("@/components/CertificatePreview"));
const PremiumStarMap = lazy(() => import("@/components/PremiumStarMap"));

/* ─────────────────────────────────────────────────────────
 * Helpers
 * ───────────────────────────────────────────────────────── */
const inputBase =
  "w-full bg-[#0d0d24] border border-white/15 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400/60 focus:shadow-[0_0_18px_rgba(251,191,36,0.12)] transition-all";

function FieldLabel({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-center justify-between mb-1.5">
      <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">{children}</label>
      {hint && <span className="text-[10px] text-gray-500 italic">{hint}</span>}
    </div>
  );
}

const goldInput =
  "w-full bg-[#0a0b16]/80 border border-white/[0.12] rounded-2xl text-white placeholder-white/40 focus:outline-none focus:border-[#e8c66a]/80 focus:shadow-[0_0_24px_rgba(232,198,106,0.15)] transition-all";

/** Black glass card with a warm gold edge glow (order form sections) */
function GoldCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "relative rounded-[28px] border border-[#c9a84c]/45 bg-gradient-to-b from-[#11121c]/90 via-[#0b0c15]/90 to-[#08090f]/95 backdrop-blur-md p-5 sm:p-7",
        "shadow-[0_0_0_1px_rgba(232,198,106,0.06),0_0_40px_-10px_rgba(232,198,106,0.35),inset_0_1px_0_rgba(255,255,255,0.06)]",
        className,
      )}
    >
      <span aria-hidden className="pointer-events-none absolute inset-x-10 -bottom-px h-px bg-gradient-to-r from-transparent via-[#f3d98b] to-transparent opacity-70" />
      {children}
    </section>
  );
}

function CardTitle({ icon, children, aside }: { icon: React.ReactNode; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <h3 className="flex items-center gap-3 font-playfair text-[20px] sm:text-[22px] text-[#f3d98b]">
        <span className="text-[#e8c66a]">{icon}</span>
        <span>{children}</span>
      </h3>
      {aside && <span className="text-[12px] sm:text-[13px] italic text-white/65">{aside}</span>}
    </div>
  );
}

function SubLabel({ icon, children, hint, htmlFor }: { icon: React.ReactNode; children: React.ReactNode; hint?: string; htmlFor: string }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-2.5">
      <label htmlFor={htmlFor} className="flex shrink-0 items-center gap-2.5 font-playfair text-[17px] sm:text-[18px] text-white whitespace-nowrap">
        <span className="text-[#e8c66a]">{icon}</span>{children}
      </label>
      {hint && <span className="min-w-0 text-[11.5px] sm:text-[12px] leading-snug italic text-white/60 text-end">{hint}</span>}
    </div>
  );
}

function StepDot({ index, current, label }: { index: number; current: number; label: string }) {
  const done = index < current;
  const active = index === current;
  return (
    <div className="flex items-center gap-2">
      <div className={cn(
        "w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all",
        done && "bg-[#e8c66a] text-[#1a1408] shadow-[0_0_14px_rgba(232,198,106,0.4)]",
        active && "bg-[#0b0a14] border-2 border-[#e8c66a] text-[#f3d98b] shadow-[0_0_24px_rgba(232,198,106,0.6)] scale-110",
        !done && !active && "bg-black/40 border border-white/35 text-white/85",
      )}>
        {done ? <Check className="w-4 h-4" /> : index + 1}
      </div>
      <span className={cn(
        "hidden sm:inline font-playfair text-[15px] transition-colors",
        active ? "text-[#f3d98b]" : done ? "text-[#f3d98b]/80" : "text-white/70",
      )}>{label}</span>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════
 * Main Component
 * ═════════════════════════════════════════════════════════ */
export default function MagicOrderFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, formatPrice, dir, t } = useI18n();
  const isAr = lang === "ar";
  const isRtl = dir === "rtl";

  const packageId = (searchParams.get("package") ?? "constellation") as PackageType;
  const withCapsule = searchParams.get("capsule") === "true";
  const pkg = PACKAGES[packageId] ?? PACKAGES.constellation;

  /* ─── State ─────────────────────────────────────────── */
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [showRestore, setShowRestore] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);

  const [ctx, setCtx] = useState<GiftContext>({
    starName: "",
    secondStarName: "",
    recipientName: "",
    // Pre-select the occasion chosen on the homepage (?occasion=birthday…)
    occasion: (OCCASION_CHIPS.find((c) => c.value === searchParams.get("occasion"))?.value ?? "") as GiftContext["occasion"],
    dedicationDate: "",
    personalMessage: "",
    buyerName: "",
    buyerEmail: "",
    buyerPhone: "",
    shippingAddress: "",
    shippingCity: "",
    theme: "royal",
    premiumBg: false,
    addons: defaultAddons(),
    mapCity: STARMAP_CITIES[0].label,
    mapLat: STARMAP_CITIES[0].lat,
    mapLng: STARMAP_CITIES[0].lng,
    mapTime: "21:00",
    mapNote: "",
    starMapModel: "celeste",
  });

  const [phoneMasked, setPhoneMasked] = useState("");
  const [autoStar, setAutoStar] = useState<AutoStar | null>(null);
  const [autoStarLoading, setAutoStarLoading] = useState(false);
  const [autoStarSecond, setAutoStarSecond] = useState<AutoStar | null>(null);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("giftbox");
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [registrationCode, setRegistrationCode] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

  // Show/hide live preview drawer (mobile)
  const [previewOpen, setPreviewOpen] = useState(false);

  // Voice guide: tell the visitor what to do at each step, then congratulate
  const { say } = useVoiceGuide();
  useEffect(() => {
    if (paymentConfirmed && registrationCode) { say("order_done"); return; }
    say((["order_step1", "order_step2", "order_step3", "order_step4"] as const)[step]);
  }, [step, paymentConfirmed, registrationCode, say]);

  // Whether user manually edited the personal message — stop auto-overwriting
  const messageEditedRef = useRef(false);

  /* ─── Derived ───────────────────────────────────────── */
  const theme = THEMES[ctx.theme];
  const orientation = useMemo(() => defaultOrientation(ctx.occasion), [ctx.occasion]);
  const zodiac = useMemo(() => zodiacForDate(ctx.dedicationDate), [ctx.dedicationDate]);

  const premiumSurcharge = ctx.premiumBg ? 14 : 0;
  const addonsSurcharge = useMemo(() => {
    // Filter out giftbox-only addons when delivery is digital
    const filtered: AddonState = { ...ctx.addons };
    if (deliveryType === "digital") {
      filtered.giftWrap = false;
      filtered.rush24h = false;
    }
    return addonsTotal(filtered);
  }, [ctx.addons, deliveryType]);
  const finalPrice = getEffectivePrice(pkg.price, deliveryType) + premiumSurcharge + addonsSurcharge;

  /* ─── Draft restore on mount ────────────────────────── */
  useEffect(() => {
    const draft = loadDraft();
    if (draft && draft.packageId === packageId && draft.ctx?.starName) {
      setShowRestore(true);
    }
    setDraftLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const acceptRestore = () => {
    const draft = loadDraft();
    if (draft) {
      setCtx(c => ({ ...c, ...draft.ctx }));
      if (draft.ctx.buyerPhone) setPhoneMasked(maskTnPhone(draft.ctx.buyerPhone));
      setStep((draft.step ?? 0) as 0 | 1 | 2 | 3);
      messageEditedRef.current = !!draft.ctx.personalMessage;
    }
    setShowRestore(false);
  };
  const dismissRestore = () => { clearDraft(); setShowRestore(false); };

  /* ─── Draft auto-save (debounced) ───────────────────── */
  useEffect(() => {
    if (!draftLoaded || paymentConfirmed) return;
    const id = setTimeout(() => saveDraft({ ctx, packageId, step }), 600);
    return () => clearTimeout(id);
  }, [ctx, step, packageId, draftLoaded, paymentConfirmed]);

  /* ─── Auto-message generation when occasion/recipient changes ── */
  useEffect(() => {
    if (messageEditedRef.current) return;
    if (!ctx.occasion) return;
    const msg = getOccasionMessage(ctx.occasion, lang, ctx.recipientName);
    setCtx(c => ({ ...c, personalMessage: msg }));
  }, [ctx.occasion, ctx.recipientName, lang]);

  /* ─── Auto-pick star when entering step 2 ───────────── */
  const seenStarIds = useRef<string[]>([]);
  const triggerAutoStar = useCallback(async () => {
    setAutoStarLoading(true);
    const base = { packageId, constellation: zodiac?.constellation ?? null, binary: packageId === "binary" };
    // "Autre" must really show another star: skip every star already proposed,
    // and start over once the list is exhausted.
    let star = await fetchAutoStar({ ...base, excludeIds: seenStarIds.current });
    if (!star && seenStarIds.current.length) {
      seenStarIds.current = [];
      star = await fetchAutoStar(base);
    }
    if (star) seenStarIds.current.push(star.id);
    setAutoStar(star);
    if (packageId === "binary") {
      const star2 = await fetchAutoStar({ ...base, excludeIds: [...seenStarIds.current] });
      if (star2) seenStarIds.current.push(star2.id);
      setAutoStarSecond(star2);
    }
    setAutoStarLoading(false);
  }, [packageId, zodiac]);

  useEffect(() => {
    if (step === 1 && !autoStar && !autoStarLoading) {
      triggerAutoStar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  /* ─── Update helper ─────────────────────────────────── */
  const update = useCallback(<K extends keyof GiftContext>(key: K, value: GiftContext[K]) => {
    setCtx(c => ({ ...c, [key]: value }));
  }, []);

  /* ─── Validation per step ───────────────────────────── */
  const validateStep = (s: number): string | null => {
    if (s === 0) {
      if (!ctx.starName.trim() || ctx.starName.trim().length < 2) return "Donnez un nom à votre étoile (au moins 2 caractères) ✦";
      if (packageId === "binary" && (!ctx.secondStarName?.trim() || ctx.secondStarName.trim().length < 2)) return "Donnez un nom aux deux étoiles ★★";
      if (!ctx.occasion) return "Choisissez une occasion 🎁";
      if (!ctx.dedicationDate) return "Choisissez la date de dédicace 📅";
      if (ctx.buyerName.trim().length < 2) return "Indiquez votre nom dans « De la part de »";
      { const e = validateEmail(ctx.buyerEmail); if (e) return e; }
    }
    if (s === 1) {
      if (!autoStar) return "Veuillez patienter — nous sélectionnons votre étoile…";
    }
    if (s === 2) {
      // Star-map step — location + date are already guaranteed; nothing blocking.
      if (!ctx.mapCity) return "Choisissez un lieu pour votre carte du ciel 🗺️";
    }
    if (s === 3) {
      if (!ctx.buyerName.trim()) return "Votre nom est requis";
      { const e = validateEmail(ctx.buyerEmail); if (e) return e; }
      if (!isValidTnPhone(phoneMasked)) return "Numéro de téléphone tunisien invalide (+216 XX XXX XXX)";
      if (deliveryType === "giftbox") {
        if (!ctx.shippingAddress.trim()) return "Adresse de livraison requise";
        if (!ctx.shippingCity.trim()) return "Ville requise";
      }
      if (!paymentMethod) return "Choisissez un moyen de paiement";
    }
    return null;
  };

  const goNext = async () => {
    const err = validateStep(step);
    if (err) { setSubmitError(err); return; }
    setSubmitError(null);
    if (step < 3) {
      setStep(s => (s + 1) as 0 | 1 | 2 | 3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      // Submit order
      await submitOrder();
    }
  };

  const goBack = () => {
    setSubmitError(null);
    if (step > 0) setStep(s => (s - 1) as 0 | 1 | 2 | 3);
  };

  /* ─── Submit ────────────────────────────────────────── */
  const submitOrder = async () => {
    if (!autoStar) { setSubmitError("Étoile non sélectionnée"); return; }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          starId: autoStar.id,
          packageType: packageId,
          starName: ctx.starName,
          ...(packageId === "binary" && autoStarSecond ? {
            secondStarId: autoStarSecond.id,
            secondStarName: ctx.secondStarName,
          } : {}),
          dedicatedTo: ctx.recipientName,
          personalMessage: ctx.personalMessage,
          dedicationDate: ctx.dedicationDate,
          occasion: ctx.occasion,
          buyerName: ctx.buyerName,
          buyerEmail: ctx.buyerEmail,
          buyerPhone: phoneMasked,
          certificateDesign: theme.certDesign,
          certificateFrame: theme.certFrame,
          certificateBg: theme.certBg === "royal" ? "royal" : (ctx.premiumBg ? "premium" : theme.certBg),
          certificateOrientation: orientation,
          starMapBg: ctx.starMapModel,
          shippingName: ctx.buyerName,
          shippingAddress: ctx.shippingAddress,
          shippingCity: ctx.shippingCity,
          shippingCountry: "Tunisia",
          deliveryType,
          price: finalPrice,
          currency: "TND",
          // Add-ons summary (stored in personalMessage trail / phone notes for backend visibility)
          addons: ctx.addons,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.registrationCode) {
        setSubmitError(data.error ?? "Erreur réseau. Veuillez réessayer.");
        setSubmitting(false);
        return;
      }
      setRegistrationCode(data.registrationCode);
      // Persist payment method
      try {
        await fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ registrationCode: data.registrationCode, paymentMethod }),
        });
      } catch { /* noop */ }
      clearDraft();
      // If capsule combo, redirect to capsule creation with star reference
      if (withCapsule) {
        router.push(`/capsule/create?starRef=${data.registrationCode}`);
        return;
      }
      setPaymentConfirmed(true);
    } catch {
      setSubmitError("Erreur réseau. Vérifiez votre connexion.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ─── Render preview component ──────────────────────── */
  const previewStar = useMemo(() => autoStar ? {
    ra: autoStar.ra, dec: autoStar.dec, mag: autoStar.mag,
    constellation: autoStar.constellation, properName: autoStar.properName,
    spect: autoStar.spect, dist: autoStar.dist, isBinary: autoStar.isBinary,
  } : null, [autoStar]);

  const livePreview = (
    <Suspense fallback={
      <div className="aspect-[3/4] flex items-center justify-center bg-black/30 rounded-xl text-gray-500 text-sm">
        <Sparkles className="w-4 h-4 animate-spin mr-2" /> Préparation…
      </div>
    }>
      <CertificatePreview
        design={theme.certDesign}
        frame={theme.certFrame}
        certBg={theme.certBg === "royal" ? "royal" : (ctx.premiumBg ? "premium" : theme.certBg)}
        orientation={orientation}
        starName={ctx.starName || "Votre étoile"}
        secondStarName={ctx.secondStarName}
        dedicatedTo={ctx.recipientName}
        occasion={ctx.occasion || undefined}
        dedicationDate={ctx.dedicationDate}
        personalMessage={ctx.personalMessage}
        star={previewStar}
        packageType={packageId}
      />
    </Suspense>
  );

  const mapPreview = (
    <Suspense fallback={
      <div className="aspect-[3/4] flex items-center justify-center bg-black/30 rounded-xl text-gray-500 text-sm">
        <Sparkles className="w-4 h-4 animate-spin mr-2" /> Préparation du ciel…
      </div>
    }>
      <PremiumStarMap
        date={ctx.dedicationDate || new Date().toISOString().slice(0, 10)}
        starName={ctx.starName || "Votre étoile"}
        personalMessage={ctx.personalMessage}
        highlight={autoStar ? { ra: autoStar.ra, dec: autoStar.dec } : null}
        mag={autoStar?.mag ?? null}
        distPc={autoStar?.dist ?? null}
        constellation={autoStar?.constellation ?? null}
        hipId={autoStar?.hipId ?? null}
        model={ctx.starMapModel}
        isPaid={false}
      />
    </Suspense>
  );

  /* ════════════════════════════════════════════════════════
   * SUCCESS SCREEN
   * ════════════════════════════════════════════════════════ */
  if (paymentConfirmed && registrationCode) {
    return (
      <div className="relative min-h-screen" dir={dir}>
        <StarField />
        <Navbar />
        <div className="relative z-10 max-w-2xl mx-auto px-4 pt-32 pb-20 text-center">
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6 }}>
            <div className="text-6xl mb-4">✨</div>
            <h1 className={cn("text-4xl font-bold mb-3 bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-300 bg-clip-text text-transparent", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
              Votre étoile est née !
            </h1>
            <p className="text-gray-300 max-w-md mx-auto mb-8">
              <span className="text-yellow-300 font-semibold">{ctx.starName}</span> brille désormais dans la constellation de <span className="text-yellow-300 font-semibold">{autoStar?.constellation ? constellationFullName(autoStar.constellation) : "—"}</span>.
              Code d&apos;enregistrement : <span className="font-mono text-yellow-300">{registrationCode}</span>
            </p>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6 text-left max-w-sm mx-auto">
              <p className="text-sm text-gray-300 mb-2">📞 Notre équipe vous appelle dans <strong className="text-yellow-300">moins de 2h</strong> au {phoneMasked} pour confirmer la livraison.</p>
              <p className="text-sm text-gray-400">📧 Un email de confirmation a été envoyé à <strong>{ctx.buyerEmail}</strong>.</p>
            </div>
            <Link href={`/order/success?code=${registrationCode}`}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-4 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.4)] transition-all">
              <Sparkles className="w-5 h-5" /> Suivre ma commande <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </div>
    );
  }

  /* ════════════════════════════════════════════════════════
   * MAIN LAYOUT
   * ════════════════════════════════════════════════════════ */
  return (
    <div className="relative min-h-screen" dir={dir}>
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
        <Image src="/media/order/sky-bg.webp" alt="" fill priority className="object-cover object-[60%_35%]" sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#03040c]/55 via-[#03040c]/70 to-[#03040c]/90" />
      </div>
      <StarField />
      <Navbar />

      <div className="relative z-10 max-w-7xl mx-auto px-4 pt-24 md:pt-28 pb-32 md:pb-20">
        {/* ── Restore draft banner ── */}
        <AnimatePresence>
          {showRestore && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="mb-5 bg-gradient-to-r from-yellow-400/10 to-amber-400/10 border border-yellow-400/30 rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
              <RefreshCw className="w-4 h-4 text-yellow-400 flex-shrink-0" />
              <span className="text-sm text-yellow-100 flex-1 min-w-0">
                Reprendre votre commande pour <strong>{loadDraft()?.ctx.starName ?? "votre étoile"}</strong> ?
              </span>
              <button onClick={acceptRestore} className="bg-yellow-400 text-black text-xs font-bold px-3 py-1.5 rounded-full hover:bg-yellow-300 transition-colors">
                Reprendre
              </button>
              <button onClick={dismissRestore} className="text-xs text-gray-400 hover:text-white px-3 py-1.5 transition-colors">
                Recommencer
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Package badge + classic-mode link ── */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-2.5 bg-black/40 backdrop-blur-sm border border-[#c9a84c]/60 text-[#f3d98b] px-5 py-2 rounded-full text-sm md:text-base font-semibold shadow-[0_0_30px_-8px_rgba(201,168,76,0.5)]">
            <Star className="w-4 h-4" /> {t(`pkg.${pkg.id}.name`)} · {formatPrice(getEffectivePrice(pkg.price, deliveryType))}
          </div>
          <div className="mt-2">
            <button
              type="button"
              onClick={() => router.push(`/order?package=${packageId}&mode=classic`)}
              className="text-[11px] text-gray-500 hover:text-yellow-400/80 transition-colors underline-offset-2 hover:underline"
            >
              Mode avancé (choisir mon étoile manuellement) →
            </button>
          </div>
        </div>

        {/* ── Step indicator (4 dots) ── */}
        <div className="flex items-center justify-center gap-3 md:gap-5 mb-6">
          <StepDot index={0} current={step} label="Pour qui ?" />
          <div className={cn("h-px w-5 md:w-10 transition-colors", step >= 1 ? "bg-[#e8c66a]/70" : "bg-white/25")} />
          <StepDot index={1} current={step} label="Votre étoile" />
          <div className={cn("h-px w-5 md:w-10 transition-colors", step >= 2 ? "bg-[#e8c66a]/70" : "bg-white/25")} />
          <StepDot index={2} current={step} label="Carte du ciel" />
          <div className={cn("h-px w-5 md:w-10 transition-colors", step >= 3 ? "bg-[#e8c66a]/70" : "bg-white/25")} />
          <StepDot index={3} current={step} label="Livraison" />
        </div>

        {/* ── Progress bar ── */}
        <div className="max-w-md mx-auto mb-8">
          <p className="text-center text-[11px] text-white/70 uppercase tracking-[0.2em]">
            Étape {step + 1} sur 4 · Encore ~{step === 0 ? "2.5" : step === 1 ? "2" : step === 2 ? "1" : "1"} min
          </p>
        </div>

        {/* ── Two-column layout (form + sticky preview) ── */}
        <div className="grid gap-6 lg:gap-8 lg:grid-cols-[1fr_420px] items-start">

          {/* LEFT: Form */}
          <div className="min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
                className="bg-[#07070f]/75 backdrop-blur-md border border-[#c9a84c]/25 rounded-3xl p-5 md:p-8 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.85)]"
              >
                {step === 0 && (
                  <Step1Recipient
                    ctx={ctx}
                    update={update}
                    packageId={packageId}
                    isAr={isAr}
                    onMessageEdit={() => { messageEditedRef.current = true; }}
                  />
                )}
                {step === 1 && (
                  <Step2StarDesign
                    ctx={ctx}
                    update={update}
                    autoStar={autoStar}
                    autoStarSecond={autoStarSecond}
                    autoStarLoading={autoStarLoading}
                    onRetryStar={triggerAutoStar}
                    zodiac={zodiac}
                    isAr={isAr}
                    formatPrice={formatPrice}
                    packageId={packageId}
                    onUpgradePackage={() => router.push("/order?package=constellation")}
                    deliveryType={deliveryType}
                  />
                )}
                {step === 2 && (
                  <StepStarMap
                    ctx={ctx}
                    update={update}
                    isAr={isAr}
                  />
                )}
                {step === 3 && (
                  <Step3Delivery
                    ctx={ctx}
                    update={update}
                    phoneMasked={phoneMasked}
                    setPhoneMasked={setPhoneMasked}
                    deliveryType={deliveryType}
                    setDeliveryType={setDeliveryType}
                    paymentMethod={paymentMethod}
                    setPaymentMethod={setPaymentMethod}
                    pkg={pkg}
                    finalPrice={finalPrice}
                    formatPrice={formatPrice}
                    isAr={isAr}
                    registrationCode={registrationCode}
                  />
                )}
              </motion.div>
            </AnimatePresence>

            {/* Error banner */}
            {submitError && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                className="mt-4 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-300 text-sm flex items-center gap-2">
                <span>⚠️</span> {submitError}
              </motion.div>
            )}

            {/* Trust bar */}
            <TrustBar />

            {/* Navigation */}
            <div className="mt-5 flex flex-col sm:flex-row gap-3">
              {step > 0 && (
                <button type="button" onClick={goBack}
                  className="flex items-center justify-center gap-3 px-8 py-4 md:py-[18px] border border-[#c9a84c]/60 bg-black/40 backdrop-blur-sm rounded-full font-playfair text-[18px] md:text-[20px] text-white hover:bg-[#c9a84c]/10 hover:border-[#e8c66a] transition-colors">
                  <ArrowRight className={`w-5 h-5 ${isRtl ? '' : 'rotate-180'}`} /> Retour
                </button>
              )}
              <button
                type="button"
                onClick={goNext}
                disabled={submitting || (step === 1 && autoStarLoading)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-3 bg-gradient-to-b from-[#f0d68f] via-[#d6b062] to-[#a8823a] text-[#1a1408] font-playfair text-[19px] md:text-[22px] font-semibold py-4 md:py-[18px] rounded-full border border-[#f6e2a6]/70 shadow-[0_0_30px_-4px_rgba(232,198,106,0.55),0_12px_40px_-14px_rgba(212,174,92,0.9)] hover:shadow-[0_0_44px_-2px_rgba(232,198,106,0.7),0_16px_50px_-12px_rgba(212,174,92,1)] hover:brightness-105 transition-all disabled:opacity-50",
                  step === 0 && "sm:max-w-[560px] sm:mx-auto",
                )}
              >
                {submitting ? (
                  <><Sparkles className="w-4 h-4 animate-spin" /> Envoi…</>
                ) : step < 3 ? (
                  <>{step === 0 ? "Voir mon étoile" : step === 1 ? "Voir ma carte du ciel" : "Continuer"} <ArrowRight className={`w-5 h-5 ${isRtl ? 'rotate-180' : ''}`} /></>
                ) : (
                  <><ShieldCheck className="w-5 h-5" /> Valider ma commande · {formatPrice(finalPrice)}</>
                )}
              </button>
            </div>

            {/* Mobile preview drawer trigger */}
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="lg:hidden fixed bottom-4 inset-x-4 z-30 bg-gradient-to-r from-[#13133a] to-[#0c0c24] border border-yellow-400/30 rounded-full px-5 py-3 flex items-center justify-between shadow-[0_8px_30px_rgba(0,0,0,0.6)]"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-yellow-300">
                <Eye className="w-4 h-4" /> {step === 2 ? "Voir ma carte du ciel" : "Voir mon certificat"}
              </span>
              <span className="text-[10px] text-gray-500">Aperçu en temps réel ✦</span>
            </button>
          </div>

          {/* RIGHT: Sticky live preview (desktop) */}
          <aside className="hidden lg:block sticky top-24">
            <div className="relative rounded-[28px] border border-[#c9a84c]/45 bg-gradient-to-b from-[#11121c]/90 via-[#0b0c15]/90 to-[#08090f]/95 backdrop-blur-md p-4 shadow-[0_0_40px_-12px_rgba(232,198,106,0.35),inset_0_1px_0_rgba(255,255,255,0.06)]">
              <div className="flex items-center justify-between mb-3.5 px-1">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#e8c66a]" />
                  <p className="text-[12px] uppercase tracking-[0.12em] text-white font-semibold">{step === 2 ? "Votre carte du ciel" : "Aperçu en temps réel"}</p>
                </div>
                <span className="text-[12px] text-white/55">{theme.label}</span>
              </div>
              <div className="rounded-2xl overflow-hidden ring-1 ring-[#c9a84c]/25 bg-black/40">
                {step === 2 ? mapPreview : livePreview}
              </div>
              <p className="text-center text-[11px] text-white/45 mt-3 italic">
                Il se met à jour pendant que vous écrivez ✨
              </p>
            </div>

            {/* Mini summary card under preview */}
            <SummaryMini ctx={ctx} pkg={pkg} finalPrice={finalPrice} formatPrice={formatPrice} deliveryType={deliveryType} />
          </aside>
        </div>

        {/* Mobile preview drawer */}
        <AnimatePresence>
          {previewOpen && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end"
              onClick={() => setPreviewOpen(false)}
            >
              <motion.div
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-[#0a0a1a] rounded-t-3xl border-t border-yellow-400/20 max-h-[88vh] overflow-y-auto"
              >
                <div className="sticky top-0 bg-[#0a0a1a]/95 backdrop-blur z-10 px-5 py-3 flex items-center justify-between border-b border-white/5">
                  <p className="text-sm font-bold text-yellow-300">{step === 2 ? "Votre carte du ciel ✦" : "Votre certificat ✦"}</p>
                  <button onClick={() => setPreviewOpen(false)} className="p-1.5 rounded-full hover:bg-white/10">
                    <XIcon className="w-5 h-5 text-gray-400" />
                  </button>
                </div>
                <div className="p-4">
                  <div className="rounded-xl overflow-hidden ring-1 ring-white/10 bg-black/40">
                    {step === 2 ? mapPreview : livePreview}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════
 * STEP 1 — Pour qui ?
 * ═════════════════════════════════════════════════════════ */
function Step1Recipient({
  ctx, update, packageId, isAr, onMessageEdit,
}: {
  ctx: GiftContext;
  update: <K extends keyof GiftContext>(k: K, v: GiftContext[K]) => void;
  packageId: PackageType;
  isAr: boolean;
  onMessageEdit: () => void;
}) {
  const [emailTouched, setEmailTouched] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const emailErr = validateEmail(ctx.buyerEmail);
  // show the error once the field was left, or as soon as an "@" was typed
  const emailError = (emailTouched || ctx.buyerEmail.includes("@")) && ctx.buyerEmail ? emailErr : emailTouched ? emailErr : null;
  const emailOk = !emailErr;
  const emailSuggestion = ctx.buyerEmail ? suggestEmail(ctx.buyerEmail) : null;
  const nameError = nameTouched && ctx.buyerName.trim().length < 2 ? "Indiquez votre nom (au moins 2 caractères)" : null;
  return (
    <div className="space-y-6">
      <div>
        <h2 className={cn("text-3xl md:text-4xl font-semibold text-white mb-2", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
          Pour qui cette étoile ? <span className="text-[#f3d98b]">✦</span>
        </h2>
        <p className="text-white/75 text-sm md:text-base">
          Tout commence par un nom et une intention. Le reste se remplit tout seul.
        </p>
      </div>

      {/* Star name — primary field */}
      <div>
        <FieldLabel hint="Apparaîtra en grand sur le certificat">
          {packageId === "binary" ? "Nom de la 1ère étoile" : "Nom à donner à l'étoile"} *
        </FieldLabel>
        <div className="relative">
          <Pencil className="absolute start-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#e8c66a]/80 pointer-events-none" />
          <input
            type="text"
            value={ctx.starName}
            onChange={e => update("starName", e.target.value)}
            placeholder="Ex : Yasmine, Maman, Notre Amour…"
            maxLength={60}
            className="w-full bg-black/30 border border-[#c9a84c]/60 rounded-full ps-12 pe-5 py-4 text-white text-lg placeholder-white/40 focus:outline-none focus:border-[#e8c66a] focus:shadow-[0_0_24px_rgba(232,198,106,0.2)] transition-all"
            autoFocus
          />
        </div>
      </div>

      {/* Binary 2nd star */}
      {packageId === "binary" && (
        <div>
          <FieldLabel hint="Une 2ème étoile de la même constellation, nommée avec la première 💫">Nom de la 2ème étoile *</FieldLabel>
          <div className="relative">
            <Pencil className="absolute start-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#e8c66a]/80 pointer-events-none" />
            <input
              type="text"
              value={ctx.secondStarName ?? ""}
              onChange={e => update("secondStarName", e.target.value)}
              placeholder="Ex : Mehdi, Papa…"
              maxLength={60}
              className="w-full bg-black/30 border border-[#c9a84c]/60 rounded-full ps-12 pe-5 py-4 text-white text-lg placeholder-white/40 focus:outline-none focus:border-[#e8c66a] focus:shadow-[0_0_24px_rgba(232,198,106,0.2)] transition-all"
            />
          </div>
        </div>
      )}

      {/* Occasion chips */}
      <div>
        <FieldLabel>Occasion *</FieldLabel>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 md:gap-3">
          {OCCASION_CHIPS.map(c => {
            const selected = ctx.occasion === c.value;
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={selected}
                onClick={() => { update("occasion", c.value); }}
                className={cn(
                  "group relative h-[84px] sm:h-[100px] rounded-2xl overflow-hidden transition-all hover:-translate-y-0.5",
                  selected
                    ? "border-2 border-[#e8c66a] shadow-[0_0_26px_rgba(232,198,106,0.4)]"
                    : "border border-[#c9a84c]/35 hover:border-[#c9a84c]/75"
                )}
              >
                <Image
                  src={`/media/order/${c.value}.webp`}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 50vw, 240px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <span className={cn(
                  "absolute inset-x-1 bottom-2 text-center text-[13px] sm:text-[15px] font-semibold leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]",
                  selected ? "text-[#f3d98b]" : "text-white"
                )}>
                  {chipLabel(c, isAr ? "ar" : "fr")}
                </span>
                {selected && (
                  <span className="absolute top-2 end-2 bg-[#e8c66a] rounded-full p-1 shadow">
                    <Check className="w-3 h-3 text-[#1a1408]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date — gold glass card */}
      <GoldCard className="lg:max-w-[560px]">
        <CardTitle
          icon={<CalendarDays className="w-6 h-6" />}
          aside={ctx.dedicationDate ? <span className="capitalize">{isoToLongFr(ctx.dedicationDate)}</span> : "Mois et année au choix"}
        >
          Date de dédicace <span className="text-[#e8c66a]/70">*</span>
        </CardTitle>
        <ElegantCalendar
          value={ctx.dedicationDate}
          onChange={(iso) => update("dedicationDate", iso)}
          className="mt-4"
        />
        {ctx.dedicationDate && (() => {
          const z = zodiacForDate(ctx.dedicationDate);
          return z ? (
            <p className="text-xs text-[#f3d98b]/85 mt-3 flex items-center gap-1.5">
              <span>{z.emoji}</span>
              <span>Signe <strong>{z.sign}</strong> · Nous chercherons une étoile dans la constellation correspondante</span>
            </p>
          ) : null;
        })()}
      </GoldCard>

      {/* Message + signature & contact — gold glass card */}
      <GoldCard>
        <CardTitle
          icon={<PenLine className="w-6 h-6" />}
          aside={ctx.occasion ? "Pré-rempli — modifiable à votre guise" : "Choisissez d'abord une occasion"}
        >
          Message personnel <span className="text-white/60 font-normal">(apparaît sur le certificat)</span>
        </CardTitle>
        <div className="relative mt-4">
          <textarea
            value={ctx.personalMessage}
            onChange={e => { update("personalMessage", e.target.value); onMessageEdit(); }}
            rows={3}
            maxLength={500}
            placeholder="Le message s'affichera ici dès que vous choisissez une occasion…"
            aria-label="Message personnel"
            className={cn(goldInput, "px-5 pt-4 pb-8 italic font-playfair text-[17px] md:text-lg leading-relaxed resize-none")}
          />
          <div className="absolute bottom-2.5 end-4 text-[12px] text-white/40 tabular-nums">
            {ctx.personalMessage.length} / 500
          </div>
        </div>

        <div className="my-6 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <CardTitle icon={<Users className="w-6 h-6" />}>Signature &amp; Contact</CardTitle>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 mt-4">
          <div>
            <SubLabel icon={<User className="w-5 h-5" />} hint="Apparaît en bas du certificat" htmlFor="buyer-name">De la part de *</SubLabel>
            <div className="relative">
              <User className="absolute start-5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/45 pointer-events-none" />
              <input
                id="buyer-name"
                type="text"
                value={ctx.buyerName}
                onChange={e => update("buyerName", e.target.value)}
                onBlur={() => setNameTouched(true)}
                placeholder="Votre nom complet"
                maxLength={60}
                aria-invalid={!!nameError}
                className={cn(goldInput, "h-[60px] ps-14 pe-5 text-[17px]", nameError && "border-red-400/70 focus:border-red-400")}
                autoComplete="name"
              />
            </div>
            {nameError && <p className="text-[12px] text-red-300 mt-1.5">{nameError}</p>}
          </div>
          <div>
            <SubLabel icon={<Mail className="w-5 h-5" />} hint="Pour recevoir le certificat HD" htmlFor="buyer-email">Email *</SubLabel>
            <div className="relative">
              <Mail className="absolute start-5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/45 pointer-events-none" />
              <input
                id="buyer-email"
                type="email"
                value={ctx.buyerEmail}
                onChange={e => update("buyerEmail", e.target.value.replace(/\s+/g, ""))}
                onBlur={() => setEmailTouched(true)}
                placeholder="vous@exemple.tn"
                aria-invalid={!!emailError}
                aria-describedby="buyer-email-msg"
                className={cn(
                  goldInput, "h-[60px] ps-14 pe-12 text-[17px]",
                  emailError ? "border-red-400/70 focus:border-red-400" : emailOk && "border-emerald-400/50",
                )}
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
              />
              {emailOk && <Check className="absolute end-5 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-400" aria-hidden />}
            </div>
            <div id="buyer-email-msg" aria-live="polite">
              {emailError && <p className="text-[12px] text-red-300 mt-1.5">{emailError}</p>}
              {emailSuggestion && (
                <button
                  type="button"
                  onClick={() => { update("buyerEmail", emailSuggestion); setEmailTouched(true); }}
                  className="text-[12px] text-[#f3d98b] mt-1.5 hover:underline text-start"
                >
                  Vouliez-vous dire <strong>{emailSuggestion}</strong> ?
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="text-[13px] text-white/70 mt-5 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-[#e8c66a] shrink-0" />
          Votre email reste confidentiel – nous l&apos;utilisons uniquement pour vous envoyer le certificat
        </p>
      </GoldCard>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════
 * STEP 2 — Votre étoile & design
 * ═════════════════════════════════════════════════════════ */
/** Thumbnail of each visual theme: the real certificate background it uses. */
function themeThumb(key: ThemeKey): string {
  const bg = THEMES[key].certBg;
  return CERTIFICATE_BACKGROUNDS.find(b => b.value === bg)?.thumb ?? "/media/certificate-bg.png";
}

/** Crop of each thumbnail on the most telling part of the artwork (seal, nebula, Milky Way, moon). */
const THEME_THUMB_CROP: Partial<Record<ThemeKey, React.CSSProperties>> = {
  royal: { objectPosition: "12% 92%", transform: "scale(1.9)", transformOrigin: "12% 92%" },
  midnight: { objectPosition: "50% 100%", transform: "scale(1.3)", transformOrigin: "50% 100%" },
  navy: { objectPosition: "50% 45%", transform: "scale(1.25)" },
  warm: { objectPosition: "50% 55%", transform: "scale(1.2)" },
};

function SectionHeading({ icon, children, hint }: { icon: React.ReactNode; children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mb-3.5">
      <h3 className="flex items-center gap-3 text-[13px] sm:text-[14px] font-semibold uppercase tracking-[0.12em] text-white">
        <span className="text-[#e8c66a]">{icon}</span>{children}
      </h3>
      {hint && <span className="text-[11.5px] italic text-white/50">{hint}</span>}
    </div>
  );
}

/** Round toggle at the end of an option row (gold check when on). */
function RowCheck({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all",
        on
          ? "bg-gradient-to-b from-[#f3d98b] to-[#c9a84c] shadow-[0_0_14px_rgba(232,198,106,0.55)]"
          : "border-2 border-white/45",
      )}
    >
      {on && <Check className="w-4 h-4 text-[#1a1408]" strokeWidth={3} />}
    </span>
  );
}

/** Selectable option row (add-ons and upsells). */
function OptionRow({
  emoji, title, desc, price, on, disabled, badge, onClick,
}: {
  emoji: string; title: string; desc: string; price: React.ReactNode;
  on: boolean; disabled?: boolean; badge?: React.ReactNode; onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative w-full text-start rounded-2xl border px-4 sm:px-5 py-3.5 flex items-center gap-3.5 sm:gap-4 transition-all",
        on
          ? "border-[#e8c66a]/80 bg-gradient-to-r from-[#1a1508]/80 via-[#0d0c10]/85 to-[#0b0b12]/85 shadow-[0_0_22px_-6px_rgba(232,198,106,0.55),inset_0_1px_0_rgba(255,255,255,0.05)]"
          : "border-white/[0.12] bg-[#0b0c15]/70 hover:border-[#c9a84c]/45",
        disabled && "opacity-45 cursor-not-allowed hover:border-white/[0.12]",
      )}
    >
      <span className="text-[22px] sm:text-[26px] leading-none shrink-0 w-7 sm:w-8 text-center" aria-hidden>{emoji}</span>
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-2 flex-wrap">
          <span className="font-playfair text-[16px] sm:text-[17px] text-white">{title}</span>
          {badge}
        </span>
        <span className="block text-[12.5px] sm:text-[13px] text-white/65 mt-0.5 leading-snug">{desc}</span>
        <span className="sm:hidden mt-1.5 flex">{price}</span>
      </span>
      <span className="shrink-0 flex items-center gap-3 sm:gap-4">
        <span className="hidden sm:flex">{price}</span>
        <RowCheck on={on} />
      </span>
    </button>
  );
}

function Step2StarDesign({
  ctx, update, autoStar, autoStarSecond, autoStarLoading, onRetryStar, zodiac, isAr, formatPrice,
  packageId, onUpgradePackage, deliveryType,
}: {
  ctx: GiftContext;
  update: <K extends keyof GiftContext>(k: K, v: GiftContext[K]) => void;
  autoStar: AutoStar | null;
  autoStarSecond: AutoStar | null;
  autoStarLoading: boolean;
  onRetryStar: () => void;
  zodiac: ReturnType<typeof zodiacForDate>;
  isAr: boolean;
  formatPrice: (n: number) => string;
  packageId: PackageType;
  onUpgradePackage: () => void;
  deliveryType: DeliveryType;
}) {
  const toggleAddon = (key: AddonKey) => {
    update("addons", { ...ctx.addons, [key]: !ctx.addons[key] });
  };

  const starRef = (s: AutoStar) => s.properName ?? `HIP ${s.hipId ?? s.id.slice(0, 8)}`;
  const starFacts = (s: AutoStar) => (
    <p className="text-[13.5px] sm:text-[15px] text-white/85 mt-1.5">
      Constellation : <strong className="font-semibold text-white">{s.constellation ? constellationFullName(s.constellation) : "—"}</strong>
      <span className="text-[#e8c66a]/70 mx-1.5">•</span>
      Magnitude : <strong className="font-semibold text-white">{s.mag.toFixed(2)}</strong>
      {s.dist && s.dist < 100000 ? (
        <><span className="text-[#e8c66a]/70 mx-1.5">•</span>{Math.round(s.dist * 3.2616).toLocaleString("fr-FR")} années-lumière</>
      ) : null}
    </p>
  );

  return (
    <div className="space-y-7">
      <div>
        <h2 className={cn(
          "flex items-center gap-3 text-[28px] md:text-[38px] leading-tight text-white mb-2",
          isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair",
        )}>
          <Sparkles className="hidden sm:block w-7 h-7 text-[#e8c66a] shrink-0" />
          Votre étoile &amp; son design
          <span className="text-[#f3d98b]" aria-hidden>✨</span>
        </h2>
        <p className="text-white/80 text-[14px] md:text-[15px]">
          {packageId === "binary"
            ? <>Nous avons choisi pour vous les deux plus brillantes étoiles encore disponibles. Choisissez maintenant leur ambiance.</>
            : <>Nous avons choisi pour vous la plus brillante étoile encore disponible. Choisissez maintenant son ambiance.</>}
        </p>
      </div>

      {/* ── Auto-picked star ── */}
      <div className="relative overflow-hidden rounded-[22px] border border-[#e8c66a]/75 bg-gradient-to-br from-[#14110a]/90 via-[#0a0a12]/90 to-[#08080e]/95 shadow-[0_0_34px_-8px_rgba(232,198,106,0.55),inset_0_1px_0_rgba(255,255,255,0.06)]">
        <span aria-hidden className="pointer-events-none absolute inset-x-12 -bottom-px h-px bg-gradient-to-r from-transparent via-[#f3d98b] to-transparent" />
        {autoStarLoading ? (
          <div className="flex items-center gap-4 p-5 sm:p-6 text-white/85">
            <Sparkles className="w-6 h-6 animate-spin text-[#e8c66a]" />
            <div>
              <p className="text-[15px] font-semibold">Nous cherchons l&apos;étoile parfaite{zodiac ? ` dans ${zodiac.sign}` : ""}…</p>
              <p className="text-xs text-white/50">Cela prend ~2 secondes ✦</p>
            </div>
          </div>
        ) : autoStar ? (
          <div className="flex items-stretch">
            {/* glowing star */}
            <div aria-hidden className="relative hidden sm:block w-[150px] shrink-0">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,214,130,0.35),rgba(255,190,90,0.08)_38%,transparent_65%)]" />
              <motion.div
                initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", damping: 12 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <svg viewBox="0 0 100 100" className="w-[92px] h-[92px] drop-shadow-[0_0_18px_rgba(255,210,120,0.9)]">
                  <defs>
                    <radialGradient id="starCore" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#fffbe8" />
                      <stop offset="35%" stopColor="#ffe3a0" />
                      <stop offset="100%" stopColor="#e8b04a" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <path d="M50 2 L53 47 L98 50 L53 53 L50 98 L47 53 L2 50 L47 47 Z" fill="#ffe6a8" opacity="0.95" />
                  <path d="M50 22 L52 48 L78 50 L52 52 L50 78 L48 52 L22 50 L48 48 Z" fill="#fff6d8" transform="rotate(45 50 50)" opacity="0.7" />
                  <circle cx="50" cy="50" r="13" fill="url(#starCore)" />
                </svg>
              </motion.div>
            </div>

            <div className="flex-1 min-w-0 p-5 sm:py-6 sm:ps-0 sm:pe-6">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-[11.5px] sm:text-[12.5px] uppercase tracking-[0.12em] font-semibold text-[#e8c66a]">Étoile sélectionnée pour vous</p>
                  <h3 className="font-playfair text-[24px] sm:text-[28px] leading-tight text-[#f3d98b] mt-1 break-words">
                    {ctx.starName?.trim() ? <>« {ctx.starName.trim()} »</> : starRef(autoStar)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onRetryStar}
                  title="Choisir une autre étoile"
                  aria-label="Choisir une autre étoile"
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#e8c66a]/60 p-2 sm:px-3.5 sm:py-1.5 text-[12.5px] text-[#f3d98b] hover:bg-[#e8c66a]/10 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Autre étoile</span>
                </button>
              </div>
              {starFacts(autoStar)}
              {ctx.starName?.trim() && (
                <p className="text-[11.5px] text-white/45 mt-1 tracking-wide">Référence astronomique : {starRef(autoStar)}</p>
              )}

              {packageId === "binary" && autoStarSecond && (
                <div className="mt-4 pt-4 border-t border-[#e8c66a]/15">
                  <p className="text-[11.5px] uppercase tracking-[0.12em] font-semibold text-[#e8c66a]">2ème étoile</p>
                  <h3 className="font-playfair text-[22px] leading-tight text-[#f3d98b] mt-1 break-words">
                    {ctx.secondStarName?.trim() ? <>« {ctx.secondStarName.trim()} »</> : starRef(autoStarSecond)}
                  </h3>
                  {starFacts(autoStarSecond)}
                  {ctx.secondStarName?.trim() && (
                    <p className="text-[11.5px] text-white/45 mt-1 tracking-wide">Référence astronomique : {starRef(autoStarSecond)}</p>
                  )}
                </div>
              )}

              <p className="text-[12.5px] italic text-white/60 mt-3">
                Véritable étoile du catalogue
                {autoStar.mag <= 6 && <><span className="text-[#e8c66a]/70 mx-1.5">•</span>Visible à l&apos;œil nu</>}
                <span className="text-[#e8c66a]/70 mx-1.5">•</span>Enregistrée à votre nom au registre StarNomina
              </p>
            </div>
          </div>
        ) : (
          <div className="p-5">
            <button onClick={onRetryStar} className="text-sm text-[#f3d98b] hover:underline">
              Recharger l&apos;étoile
            </button>
          </div>
        )}
      </div>

      {/* ── Theme picker ── */}
      <div>
        <SectionHeading icon={<Palette className="w-5 h-5" />} hint="Certificat et carte du ciel assortis">
          Choisissez l&apos;ambiance visuelle
        </SectionHeading>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(Object.keys(THEMES) as ThemeKey[]).map(key => {
            const th = THEMES[key];
            const active = ctx.theme === key;
            const soon = th.comingSoon;
            return (
              <button
                key={key}
                type="button"
                disabled={soon}
                aria-pressed={active}
                title={th.description}
                onClick={() => { if (!soon) update("theme", key); }}
                className={cn(
                  "group relative aspect-[4/3] rounded-2xl overflow-hidden text-start transition-all",
                  active
                    ? "ring-2 ring-[#e8c66a] shadow-[0_0_26px_-4px_rgba(232,198,106,0.65)]"
                    : "ring-1 ring-white/15",
                  soon ? "cursor-not-allowed" : !active && "hover:ring-[#c9a84c]/60",
                )}
              >
                <Image
                  src={themeThumb(key)}
                  alt=""
                  fill
                  sizes="(min-width: 640px) 360px, 90vw"
                  style={THEME_THUMB_CROP[key]}
                  className={cn("object-cover brightness-125 saturate-[1.15]", soon && "opacity-75")}
                />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 px-2 pb-2.5 text-center font-playfair text-[14px] sm:text-[15px] text-white drop-shadow">
                  {th.label}
                </span>
                {active && !soon && (
                  <span className="absolute top-2 end-2 w-6 h-6 rounded-full bg-gradient-to-b from-[#f3d98b] to-[#c9a84c] flex items-center justify-center shadow-[0_0_12px_rgba(232,198,106,0.7)]">
                    <Check className="w-3.5 h-3.5 text-[#1a1408]" strokeWidth={3} />
                  </span>
                )}
                {soon && (
                  <span className="absolute top-2 inset-x-0 flex justify-center">
                    <span className="text-[9.5px] font-semibold tracking-[0.14em] text-[#f3d98b] border border-[#e8c66a]/40 rounded-full px-2.5 py-0.5 bg-black/60 backdrop-blur-sm">
                      BIENTÔT
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Add-ons & upsells ── */}
      <div>
        <SectionHeading icon={<Gift className="w-5 h-5" />} hint="Optionnel">Compléter votre cadeau</SectionHeading>
        <div className="grid grid-cols-1 gap-3">
          {/* Premium background — hidden for the Royal edition (already premium) */}
          {THEMES[ctx.theme].certBg !== "royal" && (
            <OptionRow
              emoji="✨"
              title="Fond Premium"
              desc="Image cinématographique haute résolution"
              on={ctx.premiumBg}
              onClick={() => update("premiumBg", !ctx.premiumBg)}
              price={<span className={cn("text-[15px] font-semibold tabular-nums", ctx.premiumBg ? "text-[#f3d98b]" : "text-white")}>+ {formatPrice(14)}</span>}
            />
          )}

          {/* Standard → Constellation upsell */}
          {packageId === "standard" && (
            <OptionRow
              emoji="🌟"
              title="Passer au pack Constellation"
              desc="Étoile dans une constellation célèbre — beaucoup plus facile à retrouver dans le ciel"
              on={false}
              onClick={onUpgradePackage}
              price={<span className="text-[15px] font-semibold tabular-nums text-white">+ {formatPrice(11)}</span>}
            />
          )}

          {(Object.keys(ADDONS) as AddonKey[]).map(key => {
            const a = ADDONS[key];
            const disabled = a.giftboxOnly && deliveryType !== "giftbox";
            const active = ctx.addons[key] && !disabled;
            return (
              <OptionRow
                key={key}
                emoji={a.emoji}
                title={a.label}
                desc={a.description}
                on={!!active}
                disabled={disabled}
                onClick={() => toggleAddon(key)}
                badge={disabled ? <span className="text-[10px] bg-white/10 text-white/60 px-2 py-0.5 rounded-full">Coffret uniquement</span> : undefined}
                price={a.price > 0 ? (
                  <span className={cn("text-[15px] font-semibold tabular-nums", active ? "text-[#f3d98b]" : "text-white")}>+ {formatPrice(a.price)}</span>
                ) : (
                  <span className="text-[11px] font-bold tracking-wide text-emerald-300 px-2.5 py-1 bg-emerald-500/15 border border-emerald-400/30 rounded-md">GRATUIT</span>
                )}
              />
            );
          })}
        </div>
        {(ctx.addons.giftWrap || ctx.addons.rush24h || ctx.addons.greetingCard) && (
          <p className="text-[13px] text-[#f3d98b] mt-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#e8c66a]" /> Excellente idée ! Votre cadeau sera inoubliable <span aria-hidden>✨</span>
          </p>
        )}
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════
 * STEP 3 — Livraison & paiement
 * ═════════════════════════════════════════════════════════ */
function StepStarMap({
  ctx, update, isAr,
}: {
  ctx: GiftContext;
  update: <K extends keyof GiftContext>(k: K, v: GiftContext[K]) => void;
  isAr: boolean;
}) {
  const onCity = (label: string) => {
    const city = STARMAP_CITIES.find(c => c.label === label);
    if (!city) return;
    update("mapCity", city.label);
    update("mapLat", city.lat);
    update("mapLng", city.lng);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className={cn("text-2xl font-bold text-white mb-1", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
          La carte de votre ciel <span className="text-yellow-300">✦</span>
        </h2>
        <p className="text-sm text-gray-400">
          Une carte céleste d&apos;art, gravée aux coordonnées de votre étoile. Choisissez le lieu et l&apos;instant — nous y inscrivons automatiquement le nom, les coordonnées et la date.
        </p>
      </div>

      {/* Artwork model */}
      <div>
        <FieldLabel hint="le ciel réel de votre étoile, gravé sur l'œuvre">Modèle de carte</FieldLabel>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(STARMAP_MODELS) as StarMapModel[]).map(key => {
            const m = STARMAP_MODELS[key];
            const active = ctx.starMapModel === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => update("starMapModel", key)}
                className={cn(
                  "group relative aspect-[4/3] overflow-hidden rounded-2xl text-start transition-all",
                  active ? "ring-2 ring-[#e8c66a] shadow-[0_0_26px_-4px_rgba(232,198,106,0.65)]" : "ring-1 ring-white/15 hover:ring-[#c9a84c]/60",
                )}
              >
                <Image
                  src={m.bgPublic}
                  alt=""
                  fill
                  sizes="(min-width: 640px) 280px, 45vw"
                  className="object-cover object-[50%_42%] transition-transform duration-500 group-hover:scale-105"
                />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 pb-2.5 text-center font-playfair text-[15px] text-white drop-shadow">{m.label}</span>
                {active && (
                  <span className="absolute top-2 end-2 w-6 h-6 rounded-full bg-gradient-to-b from-[#f3d98b] to-[#c9a84c] flex items-center justify-center shadow-[0_0_12px_rgba(232,198,106,0.7)]">
                    <Check className="w-3.5 h-3.5 text-[#1a1408]" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Location */}
      <div>
        <FieldLabel hint="d'où regardait-on le ciel ?">Lieu</FieldLabel>
        <div className="relative">
          <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-yellow-400/70 pointer-events-none" />
          <select
            value={ctx.mapCity}
            onChange={(e) => onCity(e.target.value)}
            className={cn(inputBase, "pl-10 appearance-none cursor-pointer")}
          >
            {STARMAP_CITIES.map(c => (
              <option key={c.label} value={c.label} className="bg-[#0d0d24] text-white">{c.label}</option>
            ))}
          </select>
          <ChevronRight className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 rotate-90 pointer-events-none" />
        </div>
      </div>

      {/* Date (read-only echo) + time */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel>Date</FieldLabel>
          <div className={cn(inputBase, "flex items-center gap-2 text-gray-300")}>
            <CalendarIcon className="w-4 h-4 text-yellow-400/70" />
            <span className="truncate">{ctx.dedicationDate ? isoToLongFr(ctx.dedicationDate) : "—"}</span>
          </div>
          <p className="text-[10px] text-gray-500 mt-1 italic">Reprise de l&apos;étape 1</p>
        </div>
        <div>
          <FieldLabel hint="heure locale">Heure</FieldLabel>
          {(() => {
            const [hh = "21", mm = "00"] = (ctx.mapTime || "21:00").split(":");
            const minutes = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));
            if (!minutes.includes(mm)) minutes.push(mm);
            return (
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Heure"
                  value={hh}
                  onChange={(e) => update("mapTime", `${e.target.value}:${mm}`)}
                  className={cn(inputBase, "cursor-pointer appearance-none text-center px-2")}
                >
                  {Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0")).map((h) => (
                    <option key={h} value={h} className="bg-[#0a0a1a]">{h}</option>
                  ))}
                </select>
                <span className="text-gray-400 font-semibold">:</span>
                <select
                  aria-label="Minutes"
                  value={mm}
                  onChange={(e) => update("mapTime", `${hh}:${e.target.value}`)}
                  className={cn(inputBase, "cursor-pointer appearance-none text-center px-2")}
                >
                  {minutes.map((m) => (
                    <option key={m} value={m} className="bg-[#0a0a1a]">{m}</option>
                  ))}
                </select>
              </div>
            );
          })()}
          <p className="text-[10px] text-gray-500 mt-1 italic">L&apos;instant magique 🌙</p>
        </div>
      </div>

      {/* Custom caption */}
      <div>
        <FieldLabel hint="optionnel · ex. « Sous ce ciel, pour toujours »">Petit texte personnalisé</FieldLabel>
        <textarea
          value={ctx.mapNote}
          onChange={(e) => update("mapNote", e.target.value.slice(0, 90))}
          rows={2}
          maxLength={90}
          placeholder="Ajoutez une courte dédicace à graver sous votre carte…"
          className={cn(inputBase, "resize-none")}
        />
        <p className="text-[10px] text-gray-500 mt-1 italic text-right">{ctx.mapNote.length}/90</p>
      </div>

      <div className="bg-yellow-400/5 border border-yellow-400/15 rounded-xl px-4 py-3 flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-yellow-400/80 flex-shrink-0 mt-0.5" />
        <p className="text-[11px] text-gray-400 leading-relaxed">
          Le nom de votre étoile, ses coordonnées célestes et la date sont gravés automatiquement sous la carte. Ajoutez votre petit texte pour la rendre unique.
        </p>
      </div>

      <p className="lg:hidden text-center text-[11px] text-gray-500 italic">
        Ouvrez l&apos;aperçu ci-dessous pour admirer votre ciel ✨
      </p>
    </div>
  );
}

function Step3Delivery({
  ctx, update, phoneMasked, setPhoneMasked, deliveryType, setDeliveryType,
  paymentMethod, setPaymentMethod, pkg, finalPrice, formatPrice, isAr, registrationCode,
}: {
  ctx: GiftContext;
  update: <K extends keyof GiftContext>(k: K, v: GiftContext[K]) => void;
  phoneMasked: string;
  setPhoneMasked: (v: string) => void;
  deliveryType: DeliveryType;
  setDeliveryType: (d: DeliveryType) => void;
  paymentMethod: string | null;
  setPaymentMethod: (m: string) => void;
  pkg: typeof PACKAGES[PackageType];
  finalPrice: number;
  formatPrice: (n: number) => string;
  isAr: boolean;
  registrationCode: string | null;
}) {
  const { t } = useI18n();
  const [cityFocus, setCityFocus] = useState(false);
  const cityMatches = useMemo(() =>
    !ctx.shippingCity ? TN_CITIES.slice(0, 8) :
    TN_CITIES.filter(c => c.toLowerCase().startsWith(ctx.shippingCity.toLowerCase())).slice(0, 8),
    [ctx.shippingCity]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className={cn("text-2xl md:text-3xl font-bold mb-1.5", isAr ? "font-[family-name:var(--font-arabic)]" : "font-playfair")}>
          Livraison & paiement 📦
        </h2>
        <p className="text-gray-400 text-sm">
          Dernière étape ! Notre équipe vous appellera pour confirmer.
        </p>
      </div>

      {/* Delivery type */}
      <div>
        <FieldLabel>Comment recevoir votre cadeau ?</FieldLabel>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => setDeliveryType("giftbox")}
            className={cn(
              "relative p-4 rounded-2xl border-2 text-left transition-all",
              deliveryType === "giftbox"
                ? "border-yellow-400 bg-yellow-400/8 shadow-[0_0_22px_rgba(251,191,36,0.18)]"
                : "border-white/10 bg-white/[0.02] hover:border-white/30"
            )}>
            {deliveryType === "giftbox" && (
              <div className="absolute top-2.5 right-2.5 bg-yellow-400 rounded-full p-0.5"><Check className="w-3 h-3 text-black" /></div>
            )}
            <div className="flex items-center gap-2 mb-1.5">
              <Gift className="w-5 h-5 text-yellow-400" />
              <span className="font-bold text-white text-sm">Coffret cadeau physique</span>
            </div>
            <p className="text-[11px] text-gray-400 mb-2">Coffret luxe + certificat imprimé · livré 48h en Tunisie</p>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-yellow-300">{formatPrice(pkg.price)}</span>
              <span className="text-[10px] bg-green-500/15 text-green-400 px-2 py-0.5 rounded-full">Cash à la livraison ✓</span>
            </div>
          </button>
          <button type="button" onClick={() => setDeliveryType("digital")}
            className={cn(
              "relative p-4 rounded-2xl border-2 text-left transition-all",
              deliveryType === "digital"
                ? "border-blue-400 bg-blue-400/8 shadow-[0_0_22px_rgba(96,165,250,0.18)]"
                : "border-white/10 bg-white/[0.02] hover:border-white/30"
            )}>
            {deliveryType === "digital" && (
              <div className="absolute top-2.5 right-2.5 bg-blue-400 rounded-full p-0.5"><Check className="w-3 h-3 text-black" /></div>
            )}
            <div className="flex items-center gap-2 mb-1.5">
              <Zap className="w-5 h-5 text-blue-400" />
              <span className="font-bold text-white text-sm">PDF instantané</span>
            </div>
            <p className="text-[11px] text-gray-400 mb-2">Certificat HD par email en 20 minutes · -50%</p>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-blue-300">{formatPrice(getEffectivePrice(pkg.price, "digital"))}</span>
              <span className="text-xs text-gray-500 line-through">{formatPrice(pkg.price)}</span>
            </div>
          </button>
        </div>
      </div>

      {/* Buyer info — recap (already captured in step 1) */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
        <div className="w-8 h-8 rounded-full bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center">
          <User className="w-4 h-4 text-yellow-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-500">Commande au nom de</p>
          <p className="text-sm text-white font-semibold truncate">{ctx.buyerName} <span className="text-gray-500 font-normal">·</span> <span className="text-gray-300">{ctx.buyerEmail}</span></p>
        </div>
      </div>

      {/* Phone with mask */}
      <div>
        <FieldLabel hint="Pour confirmer la livraison">Téléphone (Tunisie) *</FieldLabel>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          <input
            type="tel"
            inputMode="numeric"
            value={phoneMasked}
            onChange={e => {
              const masked = maskTnPhone(e.target.value);
              setPhoneMasked(masked);
              update("buyerPhone", masked);
            }}
            placeholder="+216 XX XXX XXX"
            className={cn(inputBase, "pl-10 font-mono")}
            autoComplete="tel"
          />
        </div>
      </div>

      {/* Address (giftbox only) */}
      <AnimatePresence>
        {deliveryType === "giftbox" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 overflow-visible"
          >
            <div>
              <FieldLabel>Adresse de livraison *</FieldLabel>
              <div className="relative">
                <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-gray-500 pointer-events-none" />
                <input
                  type="text"
                  value={ctx.shippingAddress}
                  onChange={e => update("shippingAddress", e.target.value)}
                  placeholder="Rue, numéro, bâtiment, étage…"
                  className={cn(inputBase, "pl-10")}
                  autoComplete="street-address"
                />
              </div>
            </div>
            <div className="relative">
              <FieldLabel>Ville *</FieldLabel>
              <input
                type="text"
                value={ctx.shippingCity}
                onChange={e => update("shippingCity", e.target.value)}
                onFocus={() => setCityFocus(true)}
                onBlur={() => setTimeout(() => setCityFocus(false), 150)}
                placeholder="Tunis, Sfax, Sousse…"
                className={inputBase}
                autoComplete="address-level2"
              />
              {cityFocus && cityMatches.length > 0 && ctx.shippingCity !== cityMatches[0] && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-[#0d0d24] border border-white/15 rounded-xl shadow-2xl overflow-hidden">
                  {cityMatches.map(c => (
                    <button
                      key={c}
                      type="button"
                      onMouseDown={() => update("shippingCity", c)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-yellow-400/10 hover:text-yellow-300 transition-colors"
                    >
                      <MapPin className="w-3 h-3 inline-block mr-2 text-gray-500" />
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Payment methods */}
      <div>
        <FieldLabel>Moyen de paiement *</FieldLabel>
        <PaymentMethodPicker
          deliveryType={deliveryType}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          finalPrice={finalPrice}
          formatPrice={formatPrice}
          registrationCode={registrationCode}
        />
      </div>

      {/* Final price block */}
      <div className="bg-gradient-to-br from-yellow-400/5 to-amber-400/5 border border-yellow-400/20 rounded-2xl p-5">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-gray-300">
            <span>{t(`pkg.${pkg.id}.name`)}</span>
            <span>{formatPrice(pkg.price)}</span>
          </div>
          {deliveryType === "digital" && (
            <div className="flex justify-between text-blue-400">
              <span>Format PDF (-50%)</span>
              <span>-{formatPrice(pkg.price - getEffectivePrice(pkg.price, "digital"))}</span>
            </div>
          )}
          {ctx.premiumBg && (
            <div className="flex justify-between text-amber-300">
              <span>✨ Fond Premium</span>
              <span>+{formatPrice(14)}</span>
            </div>
          )}
          {(Object.keys(ADDONS) as AddonKey[]).map(k => {
            const a = ADDONS[k];
            const disabled = a.giftboxOnly && deliveryType !== "giftbox";
            if (!ctx.addons[k] || disabled || a.price === 0) return null;
            return (
              <div key={k} className="flex justify-between text-emerald-300">
                <span>{a.emoji} {a.label}</span>
                <span>+{formatPrice(a.price)}</span>
              </div>
            );
          })}
          <div className="border-t border-white/10 pt-2 mt-2 flex justify-between items-center">
            <span className="text-base font-bold text-white">Total à payer</span>
            <span className="text-2xl font-bold text-yellow-300">{formatPrice(finalPrice)}</span>
          </div>
          <p className="text-[11px] text-gray-500 italic mt-1">
            {deliveryType === "giftbox"
              ? "💵 Vous payez à la réception du colis — zéro risque."
              : "⚡ Téléchargement instantané après confirmation du paiement."
            }
          </p>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════
 * Sub-components
 * ═════════════════════════════════════════════════════════ */

function PaymentMethodPicker({
  deliveryType, paymentMethod, setPaymentMethod, finalPrice, formatPrice, registrationCode,
}: {
  deliveryType: DeliveryType;
  paymentMethod: string | null;
  setPaymentMethod: (m: string) => void;
  finalPrice: number;
  formatPrice: (n: number) => string;
  registrationCode: string | null;
}) {
  const methods = useMemo(() => {
    const all = [
      { id: "cod", name: "Cash à la livraison", icon: Banknote, badge: "Recommandé · Zéro risque", color: "green" as const, available: deliveryType === "giftbox" },
      { id: "flouci", name: "Flouci", icon: Wallet, badge: "Instantané", color: "amber" as const, available: true },
      { id: "binance", name: "Binance Pay", icon: CreditCard, badge: "Crypto", color: "yellow" as const, available: true },
      { id: "virement", name: "Virement bancaire", icon: CreditCard, badge: "1-3 jours", color: "blue" as const, available: true },
    ];
    return all.filter(m => m.available);
  }, [deliveryType]);

  return (
    <div className="space-y-2.5">
      {methods.map(m => {
        const Icon = m.icon;
        const active = paymentMethod === m.id;
        const colorMap = {
          green: { border: "border-green-400", bg: "bg-green-400/8", text: "text-green-300", dot: "bg-green-500/15 text-green-300" },
          amber: { border: "border-amber-400", bg: "bg-amber-400/8", text: "text-amber-300", dot: "bg-amber-500/15 text-amber-300" },
          yellow: { border: "border-yellow-400", bg: "bg-yellow-400/8", text: "text-yellow-300", dot: "bg-yellow-500/15 text-yellow-300" },
          blue: { border: "border-blue-400", bg: "bg-blue-400/8", text: "text-blue-300", dot: "bg-blue-500/15 text-blue-300" },
        }[m.color];
        return (
          <button key={m.id} type="button" onClick={() => setPaymentMethod(m.id)}
            className={cn(
              "w-full p-3.5 rounded-xl border-2 text-left transition-all flex items-center gap-3",
              active ? `${colorMap.border} ${colorMap.bg}` : "border-white/10 bg-white/[0.02] hover:border-white/25"
            )}>
            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0", colorMap.bg, "border", colorMap.border)}>
              <Icon className={cn("w-5 h-5", colorMap.text)} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-white text-sm">{m.name}</span>
                <span className={cn("text-[10px] px-2 py-0.5 rounded-full", colorMap.dot)}>{m.badge}</span>
              </div>
            </div>
            {active && <Check className={cn("w-5 h-5", colorMap.text)} />}
          </button>
        );
      })}

      {/* Inline payment instructions for non-COD methods (after submit, will show real code) */}
      {paymentMethod && paymentMethod !== "cod" && registrationCode && (
        <div className="mt-3 bg-white/5 border border-white/10 rounded-xl p-4 text-xs text-gray-400 space-y-2">
          <p className="text-yellow-300 font-semibold flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Après validation, vous recevrez les instructions précises pour {paymentMethod === "flouci" ? "Flouci" : paymentMethod === "binance" ? "Binance Pay" : "le virement bancaire"}.
          </p>
          <p>Le montant exact ({formatPrice(finalPrice)}) et votre code de commande vous seront affichés.</p>
        </div>
      )}
    </div>
  );
}

function TrustBar() {
  const items = [
    { icon: ShieldCheck, label: "Paiement à la livraison" },
    { icon: Clock, label: "Livraison 48h en Tunisie" },
    { icon: Headphones, label: "Appel de confirmation", sub: "sous 24h" },
    { icon: Gift, label: "Erreur de notre part ?", sub: "Corrigée gratuitement" },
  ];
  return (
    <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3">
      {items.map(i => (
        <div key={i.label} className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0b0c15]/75 backdrop-blur-sm px-3.5 sm:px-4 py-3.5">
          <i.icon className="w-7 h-7 sm:w-8 sm:h-8 text-[#e8c66a] shrink-0" strokeWidth={1.6} />
          <span className="text-[12.5px] sm:text-[13.5px] text-white leading-snug">
            {i.label}
            {i.sub && <span className="block text-white/75">{i.sub}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

function SummaryMini({
  ctx, pkg, finalPrice, formatPrice, deliveryType,
}: {
  ctx: GiftContext;
  pkg: typeof PACKAGES[PackageType];
  finalPrice: number;
  formatPrice: (n: number) => string;
  deliveryType: DeliveryType;
}) {
  const { t } = useI18n();
  return (
    <div className="mt-4 rounded-[22px] border border-white/[0.12] bg-[#0b0c15]/80 backdrop-blur-md px-5 py-4 text-[13.5px] space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <p className="text-[13px] uppercase tracking-[0.12em] text-white font-semibold mb-3">Récapitulatif</p>
      <div className="flex justify-between gap-3"><span className="text-white/65">Pack</span><span className="text-white">{t(`pkg.${pkg.id}.name`)}</span></div>
      {ctx.starName && <div className="flex justify-between gap-3"><span className="text-white/65">Étoile</span><span className="text-[#f3d98b] truncate max-w-[60%] text-end">{ctx.starName}</span></div>}
      {ctx.recipientName && <div className="flex justify-between gap-3"><span className="text-white/65">Pour</span><span className="text-white truncate max-w-[60%] text-end">{ctx.recipientName}</span></div>}
      {ctx.dedicationDate && <div className="flex justify-between gap-3"><span className="text-white/65">Date</span><span className="text-white">{isoToLongFr(ctx.dedicationDate)}</span></div>}
      <div className="flex justify-between gap-3"><span className="text-white/65">Livraison</span><span className="text-white">{deliveryType === "giftbox" ? "Coffret 48h" : "PDF instantané"}</span></div>
      <div className="border-t border-white/10 pt-3.5 mt-2 flex justify-between items-center">
        <span className="font-playfair text-[18px] text-white">Total</span>
        <span className="font-playfair text-[24px] font-semibold text-[#f3d98b] tabular-nums">{formatPrice(finalPrice)}</span>
      </div>
    </div>
  );
}
