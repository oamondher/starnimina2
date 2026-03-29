"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Star, Volume2, VolumeX, Sparkles, Maximize2, X } from "lucide-react";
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

      {/* ═══════════════════════════════
          HERO — Emotional "Gift that lives in the sky" section
      ═══════════════════════════════ */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <HeroStars />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.06)_0%,transparent_70%)]" />

        <div className="relative z-10 text-center max-w-4xl mx-auto px-6 pt-24 pb-16">
          {/* Label */}
          <div className="inline-flex items-center gap-2 bg-amber-400/10 border border-amber-400/20 rounded-full px-5 py-2 mb-8 animate-fade-in">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-amber-300 text-sm font-medium tracking-wide">{t("skyv.heroLabel")}</span>
          </div>

          <h1 className="font-playfair text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-8 animate-fade-in" style={{ animationDelay: "0.2s" }}>
            {t("skyv.heroTitle1")}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500">
              {t("skyv.heroTitle2")}
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-white/60 max-w-2xl mx-auto mb-6 leading-relaxed animate-fade-in" style={{ animationDelay: "0.4s" }}>
            {t("skyv.heroSub")}
          </p>

          {/* Emotional sub-points */}
          <div className="max-w-xl mx-auto mb-10 space-y-2 animate-fade-in" style={{ animationDelay: "0.5s" }}>
            {[
              { icon: "✨", text: t("skyv.wowPoint1") },
              { icon: "📱", text: t("skyv.wowPoint2") },
              { icon: "💫", text: t("skyv.wowPoint3") },
            ].map((p, i) => (
              <div key={i} className="flex items-center justify-center gap-3 text-white/50 text-sm">
                <span>{p.icon}</span>
                <span>{p.text}</span>
              </div>
            ))}
          </div>

          {/* Futuristic Sky CTA — sleek glass pill button */}
          <div className="flex flex-col items-center gap-6 animate-fade-in" style={{ animationDelay: "0.7s" }}>
            <button
              onClick={() => setFullscreen(true)}
              className="group relative cursor-pointer overflow-hidden rounded-2xl px-10 py-5 sm:px-14 sm:py-6"
            >
              {/* Animated gradient border */}
              <span className="absolute inset-0 rounded-2xl bg-[conic-gradient(from_var(--angle),#fbbf24,#a855f7,#3b82f6,#fbbf24)] opacity-60 group-hover:opacity-100 transition-opacity duration-700 blur-[2px]"
                style={{ "--angle": "0deg", animation: "spin-border 4s linear infinite" } as React.CSSProperties} />
              {/* Glass inner */}
              <span className="absolute inset-[1.5px] rounded-2xl bg-[#0a0a1a]/90 backdrop-blur-xl" />
              {/* Shimmer sweep */}
              <span className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/10 to-transparent" />
              {/* Content */}
              <span className="relative z-10 flex items-center gap-3">
                <Maximize2 className="w-6 h-6 sm:w-7 sm:h-7 text-amber-400 group-hover:scale-110 group-hover:rotate-12 transition-all duration-500" />
                <span className="flex flex-col items-start">
                  <span className="text-white font-bold text-sm sm:text-base tracking-wide">{t("skyv.heroCta")}</span>
                  <span className="text-amber-400/60 text-[10px] font-medium tracking-widest uppercase">{t("skyv.viewerHint")}</span>
                </span>
                <svg className="w-5 h-5 text-white/40 group-hover:text-amber-400 group-hover:translate-x-1 transition-all duration-300 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
              </span>
            </button>

            <Link
              href="/collections/stars"
              className="border border-white/15 text-white/60 hover:text-white hover:border-amber-400/40 px-7 py-3 rounded-full text-sm transition-all duration-300"
            >
              {t("skyv.heroCtaSec")}
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════
          LIVE SKY VIEWER — Embedded with fullscreen
      ═══════════════════════════════ */}
      <section ref={viewerRef} className="relative py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-10">
            <span className="text-amber-400 text-sm font-semibold tracking-widest uppercase mb-4 block">{t("skyv.viewerLabel")}</span>
            <h2 className="font-playfair text-3xl sm:text-4xl md:text-5xl font-bold mb-4">{t("skyv.viewerTitle")}</h2>
            <p className="text-white/50 text-lg max-w-2xl mx-auto">{t("skyv.viewerSub")}</p>
          </div>

          <div className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl shadow-black/50" style={{ height: "70vh", minHeight: "500px" }}>
            <SkyViewer className="w-full h-full" />
            <button
              onClick={() => setFullscreen(true)}
              className="absolute top-4 right-4 z-30 flex items-center gap-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 text-xs text-white/80 hover:text-white hover:border-amber-400/40 transition-all"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              {t("skyv.fullscreen")}
            </button>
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
