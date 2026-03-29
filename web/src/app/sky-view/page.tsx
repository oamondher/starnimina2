"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Star, Volume2, VolumeX, Sparkles, Eye, Bell, Smartphone, ChevronDown, Package, QrCode, MapPin, Maximize2, X } from "lucide-react";
import { useRef, useState, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

// Dynamic import to avoid SSR issues with Three.js / WebGL
const SkyViewer = dynamic(() => import("@/components/SkyViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#060612]">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white/70 text-sm font-light tracking-wider">Initializing sky engine…</p>
      </div>
    </div>
  ),
});

const AUDIO_SRC = "/media/diff_style-space-vessel-background-noise-350616.mp3";

/* ── Animated star dots for hero background ── */
function HeroStars() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 60 }).map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            width: `${Math.random() * 2 + 1}px`,
            height: `${Math.random() * 2 + 1}px`,
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            opacity: Math.random() * 0.6 + 0.2,
            animation: `twinkle ${2 + Math.random() * 4}s ease-in-out infinite`,
            animationDelay: `${Math.random() * 4}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function SkyViewPage() {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);

  // Create audio element once
  useEffect(() => {
    const audio = new Audio(AUDIO_SRC);
    audio.loop = true;
    audio.volume = 0;
    audio.preload = "auto";
    audioRef.current = audio;

    const onInteraction = () => {
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play().then(() => {
          const target = 0.45;
          const steps = 30;
          const stepMs = 1200 / steps;
          let step = 0;
          const iv = setInterval(() => {
            step++;
            const tt = step / steps;
            const ease = tt < 0.5 ? 2 * tt * tt : 1 - Math.pow(-2 * tt + 2, 2) / 2;
            if (audioRef.current) audioRef.current.volume = Math.min(1, target * ease);
            if (step >= steps) clearInterval(iv);
          }, stepMs);
          setHasInteracted(true);
        }).catch(() => {});
      }
      document.removeEventListener("click", onInteraction);
      document.removeEventListener("touchstart", onInteraction);
    };

    document.addEventListener("click", onInteraction, { once: true });
    document.addEventListener("touchstart", onInteraction, { once: true });

    return () => {
      audio.pause();
      audio.src = "";
      audioRef.current = null;
      document.removeEventListener("click", onInteraction);
      document.removeEventListener("touchstart", onInteraction);
    };
  }, []);

  const fadeTo = useCallback((target: number, durationMs = 1200) => {
    const audio = audioRef.current;
    if (!audio) return;
    const start = audio.volume;
    const diff = target - start;
    if (Math.abs(diff) < 0.01) { audio.volume = target; return; }
    const steps = 30;
    const stepMs = durationMs / steps;
    let step = 0;
    const iv = setInterval(() => {
      step++;
      const tt = step / steps;
      const ease = tt < 0.5 ? 2 * tt * tt : 1 - Math.pow(-2 * tt + 2, 2) / 2;
      audio.volume = Math.max(0, Math.min(1, start + diff * ease));
      if (step >= steps) clearInterval(iv);
    }, stepMs);
  }, []);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (muted) {
      audio.play().catch(() => {});
      if (!hasInteracted) setHasInteracted(true);
      fadeTo(volume, 1200);
      setMuted(false);
    } else {
      fadeTo(0, 800);
      setTimeout(() => audio.pause(), 850);
      setMuted(true);
    }
  }, [muted, volume, hasInteracted, fadeTo]);

  const handleVolumeChange = useCallback((val: number) => {
    setVolume(val);
    if (!muted && audioRef.current) audioRef.current.volume = val;
  }, [muted]);

  const scrollToViewer = () => {
    viewerRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  /* ── Full-screen mode ── */
  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#060612]">
        {/* Navigation overlay */}
        <div className="absolute top-4 left-4 z-40 flex items-center gap-2">
          <button
            onClick={() => setFullscreen(false)}
            className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-3.5 py-2 text-xs text-white/80 hover:text-white hover:border-amber-400/40 hover:bg-black/70 transition-all shadow-lg"
          >
            <X className="w-3.5 h-3.5" />
            {t("skyv.exitFs")}
          </button>
          <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md border border-amber-400/20 rounded-full px-3 py-2 shadow-lg">
            <Star className="w-3.5 h-3.5 text-amber-400" fill="currentColor" />
            <span className="text-xs font-light tracking-wider text-white/90">
              Star4you <span className="text-amber-400">Sky</span>
            </span>
          </div>
        </div>
        {/* Music controls */}
        <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2">
          {!muted && (
            <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-3 py-1.5 flex items-center gap-2">
              <input type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => handleVolumeChange(parseFloat(e.target.value))} className="w-20 h-1 accent-amber-400 cursor-pointer appearance-none bg-white/10 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-400" />
              <span className="text-[10px] text-white/40 tabular-nums w-7 text-right">{Math.round(volume * 100)}%</span>
            </div>
          )}
          <button onClick={toggleMusic} className={`group relative p-2.5 rounded-full border transition-all duration-300 ${muted ? "bg-black/50 backdrop-blur-sm border-white/10 hover:border-amber-400/30" : "bg-amber-400/10 backdrop-blur-sm border-amber-400/30 hover:border-amber-400/50"}`}>
            {muted ? <VolumeX className="w-4 h-4 text-white/50 group-hover:text-white/80 transition-colors" /> : <><Volume2 className="w-4 h-4 text-amber-400" /><span className="absolute inset-0 rounded-full bg-amber-400/10 animate-ping" /></>}
          </button>
        </div>
        <SkyViewer className="w-full h-full" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#060612] text-white">
      <Navbar />

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 1 — HERO: Emotional storytelling
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background: subtle animated stars */}
        <HeroStars />
        {/* Radial gradient overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.06)_0%,transparent_70%)]" />

        <div className="relative z-10 text-center max-w-4xl mx-auto px-6 pt-24 pb-16">
          {/* Label */}
          <div className="inline-flex items-center gap-2 bg-amber-400/10 border border-amber-400/20 rounded-full px-5 py-2 mb-8 animate-fade-in">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-amber-300 text-sm font-medium tracking-wide">{t("skyv.heroLabel")}</span>
          </div>

          {/* Main headline */}
          <h1 className="font-playfair text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-8 animate-fade-in" style={{ animationDelay: "0.2s" }}>
            {t("skyv.heroTitle1")}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500">
              {t("skyv.heroTitle2")}
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-xl text-white/60 max-w-2xl mx-auto mb-12 leading-relaxed animate-fade-in" style={{ animationDelay: "0.4s" }}>
            {t("skyv.heroSub")}
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in" style={{ animationDelay: "0.6s" }}>
            <button
              onClick={scrollToViewer}
              className="group relative bg-gradient-to-r from-amber-400 to-yellow-400 text-black font-bold px-10 py-4 rounded-full text-lg hover:shadow-[0_0_40px_rgba(251,191,36,0.3)] transition-all duration-500"
            >
              <span className="relative z-10">{t("skyv.heroCta")}</span>
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-amber-300 to-yellow-300 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            </button>
            <Link
              href="/collections/stars"
              className="border border-white/20 text-white/80 hover:text-white hover:border-amber-400/40 px-8 py-4 rounded-full text-lg transition-all duration-300"
            >
              {t("skyv.heroCtaSec")}
            </Link>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <ChevronDown className="w-6 h-6 text-white/30" />
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 2 — HOW IT WORKS: Journey from gift to sky
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative py-24 sm:py-32">
        <div className="max-w-6xl mx-auto px-6">
          {/* Section header */}
          <div className="text-center mb-16 sm:mb-20">
            <span className="text-amber-400 text-sm font-semibold tracking-widest uppercase mb-4 block">{t("skyv.howLabel")}</span>
            <h2 className="font-playfair text-3xl sm:text-4xl md:text-5xl font-bold mb-6">{t("skyv.howTitle")}</h2>
            <p className="text-white/50 text-lg max-w-2xl mx-auto">{t("skyv.howSub")}</p>
          </div>

          {/* 4 steps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {[
              { icon: Star, key: "step1", num: "01", gradient: "from-amber-500/20 to-yellow-600/10" },
              { icon: Package, key: "step2", num: "02", gradient: "from-purple-500/20 to-indigo-600/10" },
              { icon: QrCode, key: "step3", num: "03", gradient: "from-cyan-500/20 to-blue-600/10" },
              { icon: Eye, key: "step4", num: "04", gradient: "from-emerald-500/20 to-green-600/10" },
            ].map((step, i) => (
              <div key={step.key} className="group relative">
                {/* Connector line (hidden on mobile and last item) */}
                {i < 3 && (
                  <div className="hidden lg:block absolute top-12 left-[calc(50%+40px)] w-[calc(100%-80px)] h-px bg-gradient-to-r from-white/10 to-white/5" />
                )}
                <div className="relative bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-amber-400/20 rounded-3xl p-8 text-center transition-all duration-500 group-hover:-translate-y-1">
                  {/* Step number */}
                  <div className="absolute -top-3 -right-3 w-8 h-8 bg-amber-400 rounded-full flex items-center justify-center text-black text-xs font-bold shadow-lg">
                    {step.num}
                  </div>
                  {/* Icon */}
                  <div className={`w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br ${step.gradient} flex items-center justify-center group-hover:scale-110 transition-transform duration-500`}>
                    <step.icon className="w-8 h-8 text-amber-400" />
                  </div>
                  <h3 className="font-semibold text-lg mb-3">{t(`skyv.${step.key}Title`)}</h3>
                  <p className="text-white/50 text-sm leading-relaxed">{t(`skyv.${step.key}Desc`)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 3 — WOW MOMENT: Phone mockup + emotional copy
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative py-24 sm:py-32 overflow-hidden">
        {/* Subtle glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-400/[0.04] rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Left: Phone mockup */}
            <div className="flex justify-center order-2 md:order-1">
              <div className="relative">
                {/* Glow behind phone */}
                <div className="absolute -inset-8 bg-gradient-to-b from-amber-400/10 via-purple-400/5 to-transparent rounded-full blur-2xl" />

                {/* Phone frame */}
                <div className="relative w-64 sm:w-72 h-[520px] sm:h-[580px] bg-gradient-to-b from-[#0d0d2b] to-[#1a1a4a] rounded-[42px] border-2 border-white/10 overflow-hidden shadow-2xl shadow-amber-900/20">
                  {/* Notch */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-b-2xl z-10" />
                  <div className="h-full flex flex-col">
                    {/* Status bar */}
                    <div className="flex justify-between px-6 pt-7 pb-2 text-xs text-gray-400">
                      <span>9:41</span><span>●●●</span>
                    </div>
                    {/* Sky simulation */}
                    <div className="flex-1 relative mx-3 rounded-2xl bg-[#04040e] overflow-hidden border border-white/10">
                      {Array.from({ length: 25 }).map((_, i) => (
                        <div
                          key={i}
                          className="absolute rounded-full bg-white"
                          style={{
                            width: `${Math.random() * 2 + 1}px`,
                            height: `${Math.random() * 2 + 1}px`,
                            top: `${Math.random() * 100}%`,
                            left: `${Math.random() * 100}%`,
                            opacity: Math.random() * 0.7 + 0.3,
                            animation: `twinkle ${2 + Math.random() * 3}s ease-in-out infinite`,
                          }}
                        />
                      ))}
                      {/* Target star with pulsing ring */}
                      <div className="absolute top-[40%] left-[55%] -translate-x-1/2 -translate-y-1/2">
                        <div className="w-16 h-16 rounded-full border-2 border-amber-400 flex items-center justify-center animate-pulse">
                          <div className="w-3 h-3 bg-amber-400 rounded-full shadow-[0_0_12px_rgba(251,191,36,0.6)]" />
                        </div>
                        <div className="absolute -inset-4 rounded-full border border-amber-400/20 animate-ping" style={{ animationDuration: "2s" }} />
                        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap bg-black/80 border border-amber-400/30 px-3 py-1.5 rounded-lg">
                          <div className="text-amber-400 text-xs font-bold">✨ Sarah & Ahmed</div>
                          <div className="text-white/40 text-[10px] text-center">SR-2026-K8M3</div>
                        </div>
                      </div>
                      {/* AR overlay */}
                      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-green-500/20 border border-green-400/30 rounded-full px-2.5 py-1">
                        <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                        <span className="text-green-400 text-[10px] font-medium">AR Live</span>
                      </div>
                      <div className="absolute top-3 right-3 text-xs text-gray-500">Orion</div>
                      {/* Subtle grid */}
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_40%,rgba(251,191,36,0.05)_0%,transparent_50%)]" />
                    </div>
                    {/* Bottom info */}
                    <div className="p-4 text-center">
                      <div className="text-white font-bold text-sm">Sarah & Ahmed</div>
                      <div className="text-amber-400 text-xs font-mono">SR-2026-K8M3QX</div>
                      <div className="text-gray-500 text-[11px] mt-1">Mag 3.8 · Orion · 142 ly</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Emotional copy */}
            <div className="order-1 md:order-2">
              <span className="text-amber-400 text-sm font-semibold tracking-widest uppercase mb-4 block">{t("skyv.wowLabel")}</span>
              <h2 className="font-playfair text-3xl sm:text-4xl md:text-5xl font-bold leading-tight mb-8">
                {t("skyv.wowTitle1")}
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400">
                  {t("skyv.wowTitle2")}
                </span>
              </h2>
              <p className="text-white/60 text-lg leading-relaxed mb-8">
                {t("skyv.wowDesc")}
              </p>
              {/* Emotional bullet points */}
              <div className="space-y-4 mb-10">
                {[
                  { icon: "✨", text: t("skyv.wowPoint1") },
                  { icon: "📱", text: t("skyv.wowPoint2") },
                  { icon: "💫", text: t("skyv.wowPoint3") },
                ].map((p, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <span className="text-xl">{p.icon}</span>
                    <span className="text-white/70">{p.text}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={scrollToViewer}
                className="bg-gradient-to-r from-amber-400 to-yellow-400 text-black font-bold px-8 py-3.5 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.3)] transition-all duration-500"
              >
                {t("skyv.wowCta")}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 4 — FEATURES: Emotional, not technical
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative py-24 sm:py-32">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <span className="text-amber-400 text-sm font-semibold tracking-widest uppercase mb-4 block">{t("skyv.featLabel")}</span>
            <h2 className="font-playfair text-3xl sm:text-4xl md:text-5xl font-bold mb-6">{t("skyv.featTitle")}</h2>
            <p className="text-white/50 text-lg max-w-2xl mx-auto">{t("skyv.featSub")}</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Eye, key: "feat1", color: "amber" },
              { icon: MapPin, key: "feat2", color: "cyan" },
              { icon: Bell, key: "feat3", color: "purple" },
              { icon: Smartphone, key: "feat4", color: "emerald" },
              { icon: Sparkles, key: "feat5", color: "pink" },
              { icon: Star, key: "feat6", color: "yellow" },
            ].map((f) => {
              const colors: Record<string, string> = {
                amber: "from-amber-500/20 to-amber-600/5 text-amber-400 border-amber-400/10 hover:border-amber-400/30",
                cyan: "from-cyan-500/20 to-cyan-600/5 text-cyan-400 border-cyan-400/10 hover:border-cyan-400/30",
                purple: "from-purple-500/20 to-purple-600/5 text-purple-400 border-purple-400/10 hover:border-purple-400/30",
                emerald: "from-emerald-500/20 to-emerald-600/5 text-emerald-400 border-emerald-400/10 hover:border-emerald-400/30",
                pink: "from-pink-500/20 to-pink-600/5 text-pink-400 border-pink-400/10 hover:border-pink-400/30",
                yellow: "from-yellow-500/20 to-yellow-600/5 text-yellow-400 border-yellow-400/10 hover:border-yellow-400/30",
              };
              const c = colors[f.color];
              return (
                <div key={f.key} className={`group bg-white/[0.02] border rounded-2xl p-8 transition-all duration-500 hover:-translate-y-1 ${c.split(" ").filter(x => x.startsWith("border") || x.startsWith("hover:border")).join(" ")}`}>
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${c.split(" ").filter(x => x.startsWith("from-") || x.startsWith("to-")).join(" ")} flex items-center justify-center mb-5`}>
                    <f.icon className={`w-6 h-6 ${c.split(" ").find(x => x.startsWith("text-"))}`} />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{t(`skyv.${f.key}Title`)}</h3>
                  <p className="text-white/50 text-sm leading-relaxed">{t(`skyv.${f.key}Desc`)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 5 — EXPERIENCE: "Your star is waiting" + journey CTA
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative py-24 sm:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-amber-900/[0.04] to-transparent" />
        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <h2 className="font-playfair text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
            {t("skyv.journeyTitle")}
          </h2>
          <p className="text-white/50 text-lg max-w-2xl mx-auto mb-12 leading-relaxed">
            {t("skyv.journeySub")}
          </p>
          {/* Journey steps mini */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 mb-12">
            {[
              { emoji: "🎁", text: t("skyv.jStep1") },
              { emoji: "→", text: "" },
              { emoji: "📜", text: t("skyv.jStep2") },
              { emoji: "→", text: "" },
              { emoji: "📱", text: t("skyv.jStep3") },
              { emoji: "→", text: "" },
              { emoji: "🌟", text: t("skyv.jStep4") },
            ].map((s, i) => s.text ? (
              <div key={i} className="flex flex-col items-center gap-2">
                <span className="text-2xl">{s.emoji}</span>
                <span className="text-white/60 text-sm">{s.text}</span>
              </div>
            ) : (
              <span key={i} className="text-white/20 text-xl hidden sm:block">{s.emoji}</span>
            ))}
          </div>
          <Link
            href="/collections/stars"
            className="inline-flex items-center gap-3 bg-gradient-to-r from-amber-400 to-yellow-400 text-black font-bold px-10 py-4 rounded-full text-lg hover:shadow-[0_0_40px_rgba(251,191,36,0.3)] transition-all duration-500"
          >
            {t("skyv.journeyCta")}
            <Sparkles className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 6 — LIVE SKY VIEWER: The immersive 3D experience
      ═══════════════════════════════════════════════════════════════ */}
      <section ref={viewerRef} className="relative py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-10">
            <span className="text-amber-400 text-sm font-semibold tracking-widest uppercase mb-4 block">{t("skyv.viewerLabel")}</span>
            <h2 className="font-playfair text-3xl sm:text-4xl md:text-5xl font-bold mb-4">{t("skyv.viewerTitle")}</h2>
            <p className="text-white/50 text-lg max-w-2xl mx-auto">{t("skyv.viewerSub")}</p>
          </div>

          {/* Viewer container */}
          <div className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl shadow-black/50" style={{ height: "70vh", minHeight: "500px" }}>
            <SkyViewer className="w-full h-full" />

            {/* Fullscreen button */}
            <button
              onClick={() => setFullscreen(true)}
              className="absolute top-4 right-4 z-30 flex items-center gap-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 text-xs text-white/80 hover:text-white hover:border-amber-400/40 transition-all"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              {t("skyv.fullscreen")}
            </button>

            {/* Music controls */}
            <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2">
              {!muted && (
                <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-3 py-1.5 flex items-center gap-2">
                  <input type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => handleVolumeChange(parseFloat(e.target.value))} className="w-20 h-1 accent-amber-400 cursor-pointer appearance-none bg-white/10 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-400" />
                  <span className="text-[10px] text-white/40 tabular-nums w-7 text-right">{Math.round(volume * 100)}%</span>
                </div>
              )}
              <button onClick={toggleMusic} className={`group relative p-2.5 rounded-full border transition-all duration-300 ${muted ? "bg-black/50 backdrop-blur-sm border-white/10" : "bg-amber-400/10 backdrop-blur-sm border-amber-400/30"}`}>
                {muted ? <VolumeX className="w-4 h-4 text-white/50 group-hover:text-white/80 transition-colors" /> : <><Volume2 className="w-4 h-4 text-amber-400" /><span className="absolute inset-0 rounded-full bg-amber-400/10 animate-ping" /></>}
              </button>
            </div>
          </div>

          <p className="text-center text-white/30 text-sm mt-4">{t("skyv.viewerHint")}</p>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 7 — FINAL CTA
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative py-24 sm:py-32">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="bg-gradient-to-br from-white/[0.04] to-white/[0.01] border border-white/10 rounded-3xl p-12 sm:p-16 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-amber-400/5 rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-purple-400/5 rounded-full blur-3xl" />
            <div className="relative z-10">
              <Star className="w-12 h-12 text-amber-400 mx-auto mb-6" fill="currentColor" />
              <h2 className="font-playfair text-3xl sm:text-4xl font-bold mb-4">{t("skyv.ctaTitle")}</h2>
              <p className="text-white/50 text-lg max-w-xl mx-auto mb-8">{t("skyv.ctaSub")}</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/collections/stars"
                  className="bg-gradient-to-r from-amber-400 to-yellow-400 text-black font-bold px-10 py-4 rounded-full text-lg hover:shadow-[0_0_40px_rgba(251,191,36,0.3)] transition-all duration-500"
                >
                  {t("skyv.ctaBtn")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />

      {/* Twinkle animation */}
      <style jsx global>{`
        @keyframes twinkle {
          0%, 100% { opacity: 0.2; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.3); }
        }
      `}</style>
    </div>
  );
}
