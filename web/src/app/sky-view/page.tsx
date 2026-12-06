"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Volume2, VolumeX, Home } from "lucide-react";
import { useRef, useState, useEffect, useCallback } from "react";
import { useVoiceGuide } from "@/components/voice/VoiceGuide";

// Dynamic import to avoid SSR issues with Three.js / WebGL
const SkyViewer = dynamic(() => import("@/components/SkyViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#060612]">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white/70 text-sm font-light tracking-wider">Préparation du ciel…</p>
      </div>
    </div>
  ),
});

const AUDIO_SRC = "/media/diff_style-space-vessel-background-noise-350616.mp3";

export default function SkyViewPage() {
  const { say } = useVoiceGuide();
  useEffect(() => { say("skyview_welcome", { once: true }); }, [say]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const [hasInteracted, setHasInteracted] = useState(false);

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

  return (
    <div className="fixed inset-0 z-[9999] bg-[#060612]">
      {/* Bottom-left: Home button (near controls) */}
      <div className="absolute bottom-4 left-4 z-30">
        <Link
          href="/"
          aria-label="Accueil"
          className="flex items-center gap-2 bg-black/60 backdrop-blur-md border border-white/15 rounded-full px-4 py-2.5 text-sm text-white/80 hover:text-amber-400 hover:border-amber-400/40 hover:bg-black/70 transition-all duration-300 shadow-lg"
        >
          <Home className="w-4 h-4" />
          <span className="hidden sm:inline font-medium tracking-wide">Accueil</span>
        </Link>
      </div>
      {/* Music controls */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2">
        {!muted && (
          <div className="hidden sm:flex bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-3 py-1.5 items-center gap-2">
            <input type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => handleVolumeChange(parseFloat(e.target.value))} className="w-20 h-1 accent-amber-400 cursor-pointer appearance-none bg-white/10 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-400" />
            <span className="text-[10px] text-white/40 tabular-nums w-7 text-right">{Math.round(volume * 100)}%</span>
          </div>
        )}
        <button onClick={toggleMusic} className={`group relative p-2.5 rounded-full border transition-all duration-300 ${muted ? "bg-black/50 backdrop-blur-sm border-white/10 hover:border-amber-400/30" : "bg-amber-400/10 backdrop-blur-sm border-amber-400/30 hover:border-amber-400/50"}`}>
          {muted ? <VolumeX className="w-4 h-4 text-white/50 group-hover:text-white/80 transition-colors" /> : <><Volume2 className="w-4 h-4 text-amber-400" /><span className="absolute inset-0 rounded-full bg-amber-400/10 animate-ping" /></>}
        </button>
      </div>
      <SkyViewer className="w-full h-full" immersive />
    </div>
  );
}
