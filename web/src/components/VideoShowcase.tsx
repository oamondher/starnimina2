"use client";
import { useRef, useState, useEffect } from "react";
import { useInView } from "framer-motion";
import { Play, Pause, Volume2, VolumeX, Maximize2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface VideoCardProps {
  src: string;
  poster?: string;
  title: string;
  desc: string;
  index: number;
}

function VideoCard({ src, poster, title, desc, index }: VideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(cardRef, { once: false, margin: "-100px" });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);

  /* Auto-play/pause on scroll */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isInView) {
      v.play().catch(() => {});
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }, [isInView]);

  /* Progress tracker */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const update = () => {
      if (v.duration) setProgress((v.currentTime / v.duration) * 100);
    };
    v.addEventListener("timeupdate", update);
    return () => v.removeEventListener("timeupdate", update);
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setIsPlaying(true); }
    else { v.pause(); setIsPlaying(false); }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  };

  const goFullscreen = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.requestFullscreen) v.requestFullscreen();
  };

  return (
    <div
      ref={cardRef}
      className="group relative rounded-2xl overflow-hidden border border-white/10 bg-black/40 backdrop-blur-sm hover:border-yellow-400/30 transition-all duration-500"
    >
      {/* Video */}
      <div className="relative aspect-[9/16] md:aspect-video overflow-hidden cursor-pointer" onClick={togglePlay}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          muted={isMuted}
          loop
          playsInline
          preload="metadata"
          className="w-full h-full object-cover"
        />

        {/* Gradient overlay on bottom */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

        {/* Play/pause center icon (shows on hover or when paused) */}
        <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${
          isPlaying ? "opacity-0 group-hover:opacity-100" : "opacity-100"
        }`}>
          <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-white/20 transition-all">
            {isPlaying ? (
              <Pause className="w-7 h-7 text-white" />
            ) : (
              <Play className="w-7 h-7 text-white ml-1" />
            )}
          </div>
        </div>

        {/* Bottom controls */}
        <div className="absolute bottom-0 inset-x-0 p-4">
          {/* Progress bar */}
          <div className="relative w-full h-1 bg-white/10 rounded-full mb-3 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-yellow-400 to-amber-400 rounded-full transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="text-white font-semibold text-sm md:text-base truncate">{title}</h3>
              <p className="text-gray-400 text-xs md:text-sm truncate mt-0.5">{desc}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={(e) => { e.stopPropagation(); toggleMute(); }}
                className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-all"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); goFullscreen(); }}
                className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-all"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VideoShowcase() {
  const { t, lang } = useI18n();
  const isAr = lang === "ar";

  const videos = [
    {
      src: "/media/WhatsApp Video 2026-03-19 at 21.52.26.mp4",
      title: t("showcase.v1.title"),
      desc: t("showcase.v1.desc"),
    },
    {
      src: "/media/showcase-2.mp4",
      title: t("showcase.v2.title"),
      desc: t("showcase.v2.desc"),
    },
    {
      src: "/media/showcase-3.mp4",
      title: t("showcase.v3.title"),
      desc: t("showcase.v3.desc"),
    },
  ];

  return (
    <section className="py-16 md:py-20 px-4 relative z-10 overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at 30% 50%, rgba(99,102,241,0.04) 0%, transparent 60%)" }} />

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <div
          className="text-center mb-12"
        >
          <p className="text-yellow-400 text-sm font-semibold tracking-widest uppercase mb-3">
            {t("showcase.label")}
          </p>
          <h2 className={`${isAr ? 'font-[family-name:var(--font-arabic)]' : 'font-playfair'} text-3xl md:text-4xl font-bold mb-4`}>
            {t("showcase.title")}
          </h2>
          <p className="text-gray-400 text-lg max-w-xl mx-auto">
            {t("showcase.subtitle")}
          </p>
        </div>

        {/* Video grid */}
        <div className="grid md:grid-cols-3 gap-6">
          {videos.map((v, i) => (
            <VideoCard key={i} {...v} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
