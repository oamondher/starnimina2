"use client";

/**
 * StarNomina voice guide — a warm voice that welcomes visitors and tells them
 * what to do next ("choisissez votre package", "entrez votre e-mail"…).
 *
 * - Opt-in: a small bubble asks once; the choice is remembered (localStorage).
 * - Browsers block audio until the visitor interacts, so a cue requested
 *   before the first click is kept and played on that first click.
 * - Audio comes from pre-generated ElevenLabs files (public/voice/<lang>/<id>.mp3,
 *   see scripts/generate-voice.mjs). A phrase without a file falls back to the
 *   browser's built-in voice so the guide keeps working.
 * - Pages call `useVoiceGuide().say("order_step1")`.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Volume2, VolumeX, X } from "lucide-react";
import { useI18n, type Lang } from "@/lib/i18n";
import PHRASES from "@/lib/voice-guide/phrases.json";

export type VoiceCue = keyof typeof PHRASES;
type SayOptions = { once?: boolean };
type Ctx = { say: (id: VoiceCue, opts?: SayOptions) => void; enabled: boolean };

const VoiceCtx = createContext<Ctx>({ say: () => {}, enabled: false });
export const useVoiceGuide = () => useContext(VoiceCtx);

const PREF_KEY = "sn_voice_guide"; // "on" | "off"
const PLAYED_KEY = "sn_voice_played"; // sessionStorage: cues already said this visit
const HIDDEN_ON = ["/admin", "/embed"];

type Manifest = Partial<Record<Lang, Record<string, string>>>;

export function VoiceGuideProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const pathname = usePathname() || "/";
  const hidden = HIDDEN_ON.some((p) => pathname.startsWith(p));

  const [pref, setPref] = useState<"on" | "off" | null>(null);
  const [ready, setReady] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const manifestRef = useRef<Manifest | null>(null);
  const unlockedRef = useRef(false);
  const pendingRef = useRef<VoiceCue | null>(null);
  const prefRef = useRef(pref);
  const langRef = useRef(lang);
  prefRef.current = pref;
  langRef.current = lang;

  // ── restore preference + load manifest ──
  useEffect(() => {
    try {
      const v = localStorage.getItem(PREF_KEY);
      if (v === "on" || v === "off") setPref(v);
    } catch { /* private mode */ }
    setReady(true);
    fetch("/voice/manifest.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : {}))
      .then((m: Manifest) => { manifestRef.current = m; })
      .catch(() => { manifestRef.current = {}; });
  }, []);

  // ── first-visit invitation bubble ──
  useEffect(() => {
    if (!ready || pref !== null || hidden) return;
    const t = setTimeout(() => setAskOpen(true), 2500);
    return () => clearTimeout(t);
  }, [ready, pref, hidden]);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const play = useCallback((id: VoiceCue) => {
    const l = langRef.current;
    const text = PHRASES[id]?.[l];
    if (!text) return;
    stop();
    const hasFile = !!manifestRef.current?.[l]?.[id];
    if (hasFile) {
      const a = audioRef.current ?? new Audio();
      audioRef.current = a;
      a.src = `/voice/${l}/${id}.mp3?v=${manifestRef.current?.[l]?.[id]}`;
      a.volume = 1;
      a.onplay = () => setSpeaking(true);
      a.onended = a.onpause = a.onerror = () => setSpeaking(false);
      a.play().catch(() => setSpeaking(false));
      return;
    }
    // Fallback: built-in browser voice (until the ElevenLabs files are generated)
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = l === "fr" ? "fr-FR" : l === "ar" ? "ar-TN" : "en-US";
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang.toLowerCase().startsWith(l) && /female|femme|denise|julie|hortense|aria|jenny|salma|hoda|zira/i.test(x.name))
      ?? voices.find((x) => x.lang.toLowerCase().startsWith(l));
    if (v) u.voice = v;
    u.rate = 0.97;
    u.onstart = () => setSpeaking(true);
    u.onend = u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, [stop]);

  const say = useCallback((id: VoiceCue, opts?: SayOptions) => {
    // Child pages may call say() before the provider effect restored the preference
    let p = prefRef.current;
    if (p === null) { try { p = localStorage.getItem(PREF_KEY) === "on" ? "on" : null; } catch { /* ignore */ } }
    if (p !== "on") return;
    if (opts?.once) {
      try {
        const played: string[] = JSON.parse(sessionStorage.getItem(PLAYED_KEY) || "[]");
        if (played.includes(id)) return;
        sessionStorage.setItem(PLAYED_KEY, JSON.stringify([...played, id]));
      } catch { /* ignore */ }
    }
    if (!unlockedRef.current) { pendingRef.current = id; return; }
    play(id);
  }, [play]);

  // ── unlock audio on the first interaction, then play what was waiting ──
  useEffect(() => {
    const unlock = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      const p = pendingRef.current;
      pendingRef.current = null;
      if (p && prefRef.current === "on") play(p);
    };
    window.addEventListener("pointerdown", unlock, { once: true, capture: true });
    window.addEventListener("keydown", unlock, { once: true, capture: true });
    return () => {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
    };
  }, [play]);

  // Stop talking when the language changes (a new page simply interrupts with its own cue)
  useEffect(() => { stop(); }, [lang, stop]);

  const savePref = (v: "on" | "off") => {
    setPref(v);
    prefRef.current = v;
    try { localStorage.setItem(PREF_KEY, v); } catch { /* ignore */ }
  };

  const pageCue = (): VoiceCue =>
    pathname.startsWith("/order") ? "order_step1" : pathname.startsWith("/sky-view") ? "skyview_welcome" : "welcome";

  const accept = () => {
    savePref("on");
    setAskOpen(false);
    unlockedRef.current = true; // this click is the interaction
    pendingRef.current = null;
    play(pageCue());
  };
  const decline = () => { savePref("off"); setAskOpen(false); stop(); };
  const toggle = () => {
    if (pref === "on") { savePref("off"); stop(); }
    else accept();
  };

  const T = (fr: string, en: string, ar: string) => (lang === "ar" ? ar : lang === "en" ? en : fr);

  return (
    <VoiceCtx.Provider value={{ say, enabled: pref === "on" }}>
      {children}
      {ready && !hidden && (
        <div className={`fixed z-[56] start-4 flex items-end gap-2 pointer-events-none ${pathname.startsWith("/order") ? "bottom-20 lg:bottom-6" : "bottom-24 md:bottom-6"}`} dir={lang === "ar" ? "rtl" : "ltr"}>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={pref === "on"}
            aria-label={pref === "on" ? T("Couper le guide vocal", "Turn off voice guide", "سكّر الدليل الصوتي") : T("Activer le guide vocal", "Turn on voice guide", "شغّل الدليل الصوتي")}
            title={pref === "on" ? T("Guide vocal activé", "Voice guide on", "الدليل الصوتي يخدم") : T("Guide vocal coupé", "Voice guide off", "الدليل الصوتي مسكّر")}
            className={`pointer-events-auto relative w-12 h-12 rounded-full flex items-center justify-center border backdrop-blur-md transition-all ${pref === "on" ? "bg-[#0b0a14]/85 border-[#e8c66a]/70 text-[#f3d98b] shadow-[0_0_24px_rgba(232,198,106,0.35)]" : "bg-black/60 border-white/20 text-white/70 hover:text-white"}`}
          >
            {speaking && (
              <>
                <span className="absolute inset-0 rounded-full border border-[#e8c66a]/60 animate-ping" />
                <span className="absolute -inset-1.5 rounded-full border border-[#e8c66a]/25 animate-pulse" />
              </>
            )}
            {pref === "on" ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          {askOpen && (
            <div className="pointer-events-auto relative max-w-[260px] rounded-2xl border border-[#c9a84c]/40 bg-[#07070f]/95 backdrop-blur-md p-3.5 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)]">
              <button type="button" onClick={decline} aria-label={T("Fermer", "Close", "سكّر")} className="absolute top-2 end-2 text-white/40 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
              <p className="text-white text-[13px] font-semibold pe-4 leading-snug">
                {T("Voulez-vous un guide vocal ?", "Would you like a voice guide?", "تحب دليل صوتي يعاونك؟")}
              </p>
              <p className="text-white/55 text-[11.5px] mt-1 leading-snug">
                {T("Une voix vous accompagne à chaque étape.", "A voice walks you through each step.", "صوت يرافقك في كل مرحلة.")}
              </p>
              <div className="flex gap-2 mt-3">
                <button type="button" onClick={accept} className="flex-1 min-h-[36px] rounded-full bg-gradient-to-r from-[#ecd28c] via-[#d4ae5c] to-[#a8823a] text-black text-[12.5px] font-bold">
                  🔊 {T("Oui", "Yes", "إيه")}
                </button>
                <button type="button" onClick={decline} className="flex-1 min-h-[36px] rounded-full border border-white/20 text-white/75 text-[12.5px] hover:text-white">
                  {T("Non merci", "No thanks", "لا شكرا")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </VoiceCtx.Provider>
  );
}
