"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Star, Volume2, VolumeX } from "lucide-react";
import { useRef, useState, useEffect, useCallback } from "react";

// Dynamic import to avoid SSR issues with Three.js / WebGL
const SkyViewer = dynamic(() => import("@/components/SkyViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center bg-[#060612]">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white/70 text-sm font-light tracking-wider">Initializing sky engine…</p>
      </div>
    </div>
  ),
});

const AUDIO_SRC = "/media/diff_style-space-vessel-background-noise-350616.mp3";

export default function SkyViewPage() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Create audio element once
  useEffect(() => {
    const audio = new Audio(AUDIO_SRC);
    audio.loop = true;
    audio.volume = 0;        // start silent, will fade in
    audio.preload = "auto";
    audioRef.current = audio;

    // Auto-play: browsers require a user gesture, so try immediately
    // and also listen for the first interaction as fallback
    const tryAutoPlay = () => {
      if (audioRef.current && !hasInteracted) {
        audioRef.current.play().then(() => {
          // Fade in to medium volume
          const target = 0.45;
          const steps = 30;
          const stepMs = 1200 / steps;
          let step = 0;
          const iv = setInterval(() => {
            step++;
            const t = step / steps;
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            if (audioRef.current) audioRef.current.volume = Math.min(1, target * ease);
            if (step >= steps) clearInterval(iv);
          }, stepMs);
          setHasInteracted(true);
        }).catch(() => {
          // Autoplay blocked — wait for first interaction
        });
      }
    };

    // Try immediately
    tryAutoPlay();

    // Fallback: on first user interaction, start playing
    const onInteraction = () => {
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play().then(() => {
          const target = 0.45;
          const steps = 30;
          const stepMs = 1200 / steps;
          let step = 0;
          const iv = setInterval(() => {
            step++;
            const t = step / steps;
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            if (audioRef.current) audioRef.current.volume = Math.min(1, target * ease);
            if (step >= steps) clearInterval(iv);
          }, stepMs);
          setHasInteracted(true);
        }).catch(() => {});
      }
      // Remove listeners after first interaction
      document.removeEventListener("click", onInteraction);
      document.removeEventListener("touchstart", onInteraction);
      document.removeEventListener("keydown", onInteraction);
      document.removeEventListener("scroll", onInteraction);
    };

    document.addEventListener("click", onInteraction, { once: true });
    document.addEventListener("touchstart", onInteraction, { once: true });
    document.addEventListener("keydown", onInteraction, { once: true });
    document.addEventListener("scroll", onInteraction, { once: true });

    return () => {
      audio.pause();
      audio.src = "";
      audioRef.current = null;
      document.removeEventListener("click", onInteraction);
      document.removeEventListener("touchstart", onInteraction);
      document.removeEventListener("keydown", onInteraction);
      document.removeEventListener("scroll", onInteraction);
    };
  }, []);

  // Fade volume smoothly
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
      const t = step / steps;
      // ease-in-out curve
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      audio.volume = Math.max(0, Math.min(1, start + diff * ease));
      if (step >= steps) clearInterval(iv);
    }, stepMs);
  }, []);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (muted) {
      // Unmute — start playing with fade-in
      if (!hasInteracted) {
        audio.play().catch(() => {});
        setHasInteracted(true);
      } else {
        audio.play().catch(() => {});
      }
      fadeTo(volume, 1200);
      setMuted(false);
    } else {
      // Mute — fade out then pause
      fadeTo(0, 800);
      setTimeout(() => audio.pause(), 850);
      setMuted(true);
    }
  }, [muted, volume, hasInteracted, fadeTo]);

  const handleVolumeChange = useCallback((val: number) => {
    setVolume(val);
    if (!muted && audioRef.current) {
      audioRef.current.volume = val;
    }
  }, [muted]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#060612]">
      {/* Navigation overlay */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3">
        <Link
          href="/"
          className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-3 py-1.5 text-xs text-white/70 hover:text-white hover:border-amber-400/30 transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Home
        </Link>
        <div className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm border border-amber-400/20 rounded-full px-3 py-1.5">
          <Star className="w-3.5 h-3.5 text-amber-400" fill="currentColor" />
          <span className="text-xs font-light tracking-wider text-white/90">
            Star4you <span className="text-amber-400">Sky</span>
          </span>
        </div>
      </div>

      {/* ── Ambient Music Controls ── */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2">
        {/* Volume slider (visible when not muted) */}
        {!muted && (
          <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-3 py-1.5 flex items-center gap-2 animate-in fade-in slide-in-from-right-2 duration-300">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="w-20 h-1 accent-amber-400 cursor-pointer appearance-none bg-white/10 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-400 [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(251,191,36,0.5)]"
            />
            <span className="text-[10px] text-white/40 tabular-nums w-7 text-right">
              {Math.round(volume * 100)}%
            </span>
          </div>
        )}

        {/* Mute / Unmute button */}
        <button
          onClick={toggleMusic}
          className={`group relative p-2.5 rounded-full border transition-all duration-300 ${
            muted
              ? "bg-black/50 backdrop-blur-sm border-white/10 hover:border-amber-400/30"
              : "bg-amber-400/10 backdrop-blur-sm border-amber-400/30 hover:border-amber-400/50"
          }`}
          title={muted ? "Play ambient music" : "Mute music"}
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-white/50 group-hover:text-white/80 transition-colors" />
          ) : (
            <>
              <Volume2 className="w-4 h-4 text-amber-400" />
              {/* Pulsing glow when playing */}
              <span className="absolute inset-0 rounded-full bg-amber-400/10 animate-ping" />
            </>
          )}
        </button>
      </div>

      {/* Full-screen 3D sky viewer */}
      <SkyViewer className="w-full h-full" />
    </div>
  );
}
