"use client";
import { use, useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import NextImage from "next/image";
import { Lock, Sparkles, Image as ImgIcon, Video, Mic, FileText, Star, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";

type CapsuleItem = {
  id: string;
  type: "photo" | "video" | "audio" | "letter";
  filePath?: string;
  content?: string;
  title?: string;
  caption?: string;
  mimeType?: string;
};

type CapsuleData = {
  slug: string;
  title: string;
  recipientName: string;
  senderName: string;
  dedication?: string;
  opensAt: string;
  coverImagePath?: string;
  starReference?: string;
  starName?: string;
  items: CapsuleItem[];
};

type OpenPageProps = { params: Promise<{ slug: string }> };

function GoldenDust({ count = 15 }: { count?: number }) {
  const particles = useMemo(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i, x: Math.random() * 100, size: 1 + Math.random() * 2,
      delay: Math.random() * 4, duration: 5 + Math.random() * 5,
    })), [count]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {particles.map(p => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-[#c9a84c]"
          style={{ left: `${p.x}%`, width: p.size, height: p.size }}
          initial={{ y: "100vh", opacity: 0 }}
          animate={{ y: "-10vh", opacity: [0, 0.3, 0.3, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "linear" }}
        />
      ))}
    </div>
  );
}

async function safeJson(res: Response) {
  const text = await res.text();
  if (!text) return { error: "Empty response" };
  try { return JSON.parse(text); }
  catch { return { error: "Invalid response" }; }
}

export default function CapsuleOpenPage({ params }: OpenPageProps) {
  const { slug } = use(params);
  const [phase, setPhase] = useState<"loading" | "sealed" | "ceremony" | "revealed" | "error">("loading");
  const [capsule, setCapsule] = useState<CapsuleData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [opensAt, setOpensAt] = useState<Date | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [activeMedia, setActiveMedia] = useState<CapsuleItem | null>(null);

  useEffect(() => {
    fetch(`/api/capsules/${slug}/open`)
      .then(r => safeJson(r))
      .then(data => {
        if (data.error === "This capsule is not yet open") {
          setOpensAt(new Date(data.opensAt));
          setPhase("sealed");
        } else if (data.error) {
          setError(data.error);
          setPhase("error");
        } else {
          setCapsule(data.capsule);
          setPhase("ceremony");
        }
      })
      .catch(() => { setError("Erreur réseau"); setPhase("error"); });
  }, [slug]);

  useEffect(() => {
    if (phase !== "sealed" || !opensAt) return;
    const update = () => {
      const diff = opensAt.getTime() - Date.now();
      if (diff <= 0) { window.location.reload(); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${d}j ${h}h ${m}m ${s}s`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [phase, opensAt]);

  useEffect(() => {
    if (phase === "ceremony") {
      const t = setTimeout(() => setPhase("revealed"), 6000);
      return () => clearTimeout(t);
    }
  }, [phase]);

  if (phase === "loading") return (
    <div className="fixed inset-0 bg-[#06060f] flex items-center justify-center">
      <StarField />
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} className="relative z-10">
        <Sparkles className="w-8 h-8 text-[#c9a84c]" />
      </motion.div>
    </div>
  );

  if (phase === "error") return (
    <div className="fixed inset-0 bg-[#06060f] flex items-center justify-center">
      <StarField />
      <div className="relative z-10 text-center px-6">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 mx-auto mb-6 rounded-full bg-white/[0.03] border border-white/10 flex items-center justify-center">
          <Lock className="w-8 h-8 text-gray-600" />
        </motion.div>
        <h1 className="font-playfair text-3xl font-bold text-white mb-3">Capsule introuvable</h1>
        <p className="text-gray-500 text-sm">{error}</p>
      </div>
    </div>
  );

  if (phase === "sealed") return (
    <div className="fixed inset-0 bg-[#06060f] flex flex-col items-center justify-center overflow-hidden">
      <StarField />
      <GoldenDust />
      <div className="relative z-10 text-center px-6 max-w-md">
        <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2 }} className="relative w-56 h-56 mx-auto mb-10">
          <motion.div className="absolute inset-0 rounded-full" animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.5, 0.2] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} style={{ background: "radial-gradient(circle, rgba(107,63,160,0.3) 0%, transparent 70%)" }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-28 h-28 rounded-full border-2 border-[#c9a84c]/30 flex items-center justify-center" style={{ background: "radial-gradient(circle, rgba(201,168,76,0.12) 0%, rgba(107,63,160,0.08) 60%, transparent 100%)" }}>
              <Lock className="w-12 h-12 text-[#c9a84c]/70" />
            </div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <p className="text-[#c9a84c] text-xs tracking-[0.4em] uppercase mb-4">{"\u2726"} Capsule scellée {"\u2726"}</p>
          <h1 className="font-playfair text-4xl md:text-5xl font-bold text-white mb-4">Pas encore le moment</h1>
          <p className="text-gray-400 text-lg mb-2">Cette capsule s&apos;ouvrira le</p>
          <p className="text-white text-2xl font-bold font-playfair mb-8">{opensAt?.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>
          {timeLeft && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="inline-flex items-center gap-4 bg-white/[0.03] border border-white/[0.08] rounded-2xl px-8 py-5">
              <Lock className="w-5 h-5 text-[#c9a84c]" />
              <div className="font-mono text-3xl text-white font-bold tracking-wider">{timeLeft}</div>
            </motion.div>
          )}
          <p className="text-gray-600 text-xs mt-6">Les souvenirs sont préservés et inaccessibles jusqu&apos;à cette date.</p>
        </motion.div>
      </div>
    </div>
  );

  if (phase === "ceremony") return (
    <div className="fixed inset-0 bg-[#06060f] flex items-center justify-center z-50 overflow-hidden">
      <StarField />
      <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.3, 0] }} transition={{ delay: 3, duration: 2 }} style={{ background: "radial-gradient(circle at 50% 50%, rgba(201,168,76,0.3) 0%, transparent 50%)" }} />
      <div className="relative z-10 text-center">
        <motion.div className="relative w-72 h-72 mx-auto">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <motion.div key={i} className="absolute inset-0 rounded-full border" style={{ borderColor: i % 2 === 0 ? "rgba(201,168,76,0.3)" : "rgba(107,63,160,0.3)" }} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1.5 + i * 0.25, opacity: [0, 0.5, 0] }} transition={{ delay: 1 + i * 0.5, duration: 2, ease: "easeOut" }} />
          ))}
          <motion.div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(201,168,76,0.6) 0%, rgba(107,63,160,0.3) 40%, transparent 70%)" }} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: [0, 0.8, 0.4], scale: [0.5, 1.2, 1] }} transition={{ delay: 2.5, duration: 2 }} />
          {Array.from({ length: 24 }, (_, i) => (
            <motion.div key={`star-${i}`} className="absolute w-1 h-1 rounded-full bg-[#c9a84c]" style={{ top: "50%", left: "50%" }} initial={{ x: 0, y: 0, opacity: 0, scale: 0 }} animate={{ x: Math.cos((i / 24) * Math.PI * 2) * 120, y: Math.sin((i / 24) * Math.PI * 2) * 120, opacity: [0, 1, 0], scale: [0, 2, 0] }} transition={{ delay: 3, duration: 1.5, ease: "easeOut" }} />
          ))}
          <motion.div className="relative w-full h-full" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: [0.7, 1.05, 1], opacity: 1 }} transition={{ duration: 1.5, times: [0, 0.7, 1] }}>
            <motion.div animate={{ rotate: [0, 3, -3, 1, -1, 0] }} transition={{ delay: 2.5, duration: 0.8 }} className="w-full h-full">
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-32 h-32 rounded-full flex items-center justify-center" style={{ background: "radial-gradient(circle, rgba(201,168,76,0.25) 0%, rgba(107,63,160,0.15) 60%, transparent 100%)", boxShadow: "0 0 80px rgba(201,168,76,0.4)" }}>
                  <Sparkles className="w-14 h-14 text-[#c9a84c]" />
                </div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2, duration: 1 }} className="mt-10 space-y-3">
          <p className="text-[#c9a84c] text-xs tracking-[0.5em] uppercase">{"\u2726"} Le moment est arrivé {"\u2726"}</p>
          <h2 className="font-playfair text-4xl md:text-5xl font-bold text-white">Votre capsule s&apos;ouvre…</h2>
        </motion.div>
        <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3 }} onClick={() => setPhase("revealed")} className="mt-8 text-gray-600 hover:text-gray-400 text-xs transition-colors">
          Passer l&apos;animation →
        </motion.button>
      </div>
    </div>
  );

  if (!capsule) return null;

  const photos = capsule.items.filter(i => i.type === "photo");
  const videos = capsule.items.filter(i => i.type === "video");
  const audios = capsule.items.filter(i => i.type === "audio");
  const letters = capsule.items.filter(i => i.type === "letter");

  return (
    <div className="relative min-h-screen bg-[#06060f]">
      <StarField />
      <Navbar />
      <GoldenDust count={10} />
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.5 }} className="relative z-10 pt-20">
        <div className="relative min-h-[65vh] flex flex-col items-center justify-center overflow-hidden px-6 py-20">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(107,63,160,0.2) 0%, transparent 60%)" }} />
          </div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 1 }} className="text-center relative z-10 max-w-2xl mx-auto">
            <p className="text-[#c9a84c] text-xs tracking-[0.5em] uppercase mb-6">{"\u2726"} Capsule Temporelle {"\u2726"}</p>
            <h1 className="font-playfair text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-[1.1]">{capsule.title}</h1>
            <p className="text-gray-400 text-lg mb-2">Un message de <span className="text-[#c9a84c] font-semibold">{capsule.senderName}</span></p>
            <p className="text-gray-500 text-sm mb-8">Pour <span className="text-white">{capsule.recipientName}</span> · Ouvert le {new Date(capsule.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>
            {capsule.dedication && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="inline-block bg-[#c9a84c]/5 border border-[#c9a84c]/20 rounded-2xl px-8 py-4 max-w-md">
                <p className="text-[#c9a84c]/80 italic text-sm leading-relaxed">&ldquo;{capsule.dedication}&rdquo;</p>
              </motion.div>
            )}
            {capsule.starReference && (
              <div className="flex items-center justify-center gap-2 mt-6 text-sm text-gray-400">
                <Star className="w-4 h-4 text-[#c9a84c]" />
                <span>Étoile <span className="text-[#c9a84c] font-semibold">{capsule.starName ?? capsule.starReference}</span></span>
              </div>
            )}
          </motion.div>
        </div>

        <AnimatePresence>
          {activeMedia && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setActiveMedia(null)}>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: "spring", stiffness: 300 }} className="relative max-w-4xl w-full max-h-[90vh]" onClick={e => e.stopPropagation()}>
                {activeMedia.type === "photo" && activeMedia.filePath && <NextImage src={activeMedia.filePath} alt={activeMedia.title ?? ""} width={1200} height={800} className="w-full h-auto rounded-2xl shadow-2xl" />}
                {activeMedia.type === "video" && activeMedia.filePath && <video src={activeMedia.filePath} controls autoPlay className="w-full rounded-2xl shadow-2xl" />}
                {activeMedia.type === "audio" && activeMedia.filePath && (
                  <div className="bg-[#0d0d24] border border-white/10 rounded-3xl p-10 text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-emerald-500/10 flex items-center justify-center"><Mic className="w-8 h-8 text-emerald-400" /></div>
                    <p className="text-white font-semibold text-lg mb-6">{activeMedia.title}</p>
                    <audio src={activeMedia.filePath} controls autoPlay className="w-full" />
                  </div>
                )}
                {activeMedia.type === "letter" && (
                  <div className="bg-[#0d0d24] border border-[#c9a84c]/15 rounded-3xl p-10 max-h-[75vh] overflow-y-auto">
                    <div className="max-w-lg mx-auto">
                      <div className="w-12 h-12 mx-auto mb-6 rounded-xl bg-[#c9a84c]/10 flex items-center justify-center"><FileText className="w-5 h-5 text-[#c9a84c]" /></div>
                      <h3 className="font-playfair text-2xl text-white text-center mb-8">{activeMedia.title}</h3>
                      <div className="text-gray-300 leading-[1.9] whitespace-pre-wrap text-center text-sm">{activeMedia.content}</div>
                    </div>
                  </div>
                )}
                <button onClick={() => setActiveMedia(null)} className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/20 transition-colors"><X className="w-4 h-4" /></button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="max-w-5xl mx-auto px-6 pb-32 space-y-24">
          {letters.length > 0 && (
            <ContentSection icon={<FileText className="w-5 h-5 text-[#c9a84c]" />} title="Lettres" subtitle="Les mots qui traversent le temps">
              <div className="space-y-4">
                {letters.map((item, i) => (
                  <motion.button key={item.id} onClick={() => setActiveMedia(item)} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="w-full text-left bg-gradient-to-br from-[#c9a84c]/5 to-transparent border border-[#c9a84c]/10 rounded-2xl p-6 md:p-8 hover:border-[#c9a84c]/25 transition-all duration-500 group">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-[#c9a84c]/15 flex items-center justify-center"><FileText className="w-4 h-4 text-[#c9a84c]" /></div>
                      <span className="font-playfair font-semibold text-white text-lg">{item.title ?? "Lettre"}</span>
                      <span className="ml-auto text-xs text-[#c9a84c] opacity-0 group-hover:opacity-100 transition-opacity">Lire →</span>
                    </div>
                    <p className="text-gray-500 text-sm leading-relaxed line-clamp-3 pl-12">{item.content}</p>
                  </motion.button>
                ))}
              </div>
            </ContentSection>
          )}

          {photos.length > 0 && (
            <ContentSection icon={<ImgIcon className="w-5 h-5 text-[#c9a84c]" />} title="Photos" subtitle="Les instants préservés">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {photos.map((item, i) => item.filePath && (
                  <motion.button key={item.id} onClick={() => setActiveMedia(item)} initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="relative aspect-square rounded-2xl overflow-hidden group">
                    <NextImage src={item.filePath} alt={item.title ?? ""} fill className="object-cover group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  </motion.button>
                ))}
              </div>
            </ContentSection>
          )}

          {videos.length > 0 && (
            <ContentSection icon={<Video className="w-5 h-5 text-[#c9a84c]" />} title="Vidéos" subtitle="Les moments en mouvement">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {videos.map((item, i) => item.filePath && (
                  <motion.button key={item.id} onClick={() => setActiveMedia(item)} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="relative aspect-video bg-gradient-to-br from-blue-500/5 to-indigo-500/5 border border-white/[0.06] rounded-2xl overflow-hidden flex items-center justify-center group hover:border-blue-500/20 transition-all duration-500">
                    <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 group-hover:bg-white/15 transition-all duration-500"><Video className="w-7 h-7 text-white" /></div>
                    {item.title && <p className="absolute bottom-4 left-4 text-xs text-gray-400">{item.title}</p>}
                  </motion.button>
                ))}
              </div>
            </ContentSection>
          )}

          {audios.length > 0 && (
            <ContentSection icon={<Mic className="w-5 h-5 text-[#c9a84c]" />} title="Messages vocaux" subtitle="La voix qui traverse le temps">
              <div className="space-y-3">
                {audios.map((item, i) => item.filePath && (
                  <motion.button key={item.id} onClick={() => setActiveMedia(item)} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="w-full flex items-center gap-4 bg-gradient-to-r from-emerald-500/5 to-transparent border border-white/[0.06] rounded-2xl px-6 py-5 hover:border-emerald-500/20 transition-all duration-500 group">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-500/15 group-hover:scale-105 transition-all duration-500"><Mic className="w-5 h-5 text-emerald-400" /></div>
                    <span className="text-gray-300 font-medium">{item.title ?? "Message vocal"}</span>
                    <span className="ml-auto text-xs text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity">{"\u25B6"} Écouter</span>
                  </motion.button>
                ))}
              </div>
            </ContentSection>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function ContentSection({ icon, title, subtitle, children }: { icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode; }) {
  return (
    <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.8 }}>
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-[#c9a84c]/10 flex items-center justify-center">{icon}</div>
        <div>
          <h2 className="font-playfair text-2xl font-bold text-white">{title}</h2>
          <p className="text-gray-600 text-xs">{subtitle}</p>
        </div>
      </div>
      <div className="mt-6">{children}</div>
    </motion.section>
  );
}
