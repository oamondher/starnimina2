"use client";

/**
 * StarNomina voice guide — a warm voice that welcomes visitors and tells them
 * what to do next ("choisissez votre package", "entrez votre e-mail"…).
 *
 * - On by default; the visitor can mute it with the floating button (remembered).
 * - Each cue tries to play straight away. Browsers may still block sound
 *   until the visitor interacts (Chrome/Safari autoplay rules); the cue is
 *   then kept, a small hint invites a tap, and it plays on the first gesture.
 * - Audio comes from pre-generated ElevenLabs files (public/voice/<lang>/<id>.mp3,
 *   see scripts/generate-voice.mjs). A phrase without a file falls back to the
 *   browser's built-in voice so the guide keeps working.
 * - Pages call `useVoiceGuide().say("order_step1")`.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Volume2, VolumeX } from "lucide-react";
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

  // Voice guide is ON by default — only an explicit mute ("off") is remembered
  const [pref, setPref] = useState<"on" | "off">("on");
  const [ready, setReady] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [blocked, setBlocked] = useState(false); // a cue is waiting for the browser to allow sound

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const manifestRef = useRef<Manifest | null>(null);
  const manifestPromiseRef = useRef<Promise<Manifest> | null>(null);
  const unlockedRef = useRef(false);
  const pendingRef = useRef<VoiceCue | null>(null);
  const playRef = useRef<(id: VoiceCue, auto?: boolean) => void>(() => {});
  const prefRef = useRef(pref);
  const langRef = useRef(lang);
  prefRef.current = pref;
  langRef.current = lang;

  // Pages call say() from their own effects, which run before this provider's
  // effects: the manifest is loaded on first need, whoever asks first.
  const loadManifest = useCallback((): Promise<Manifest> => {
    if (!manifestPromiseRef.current) {
      manifestPromiseRef.current = fetch("/voice/manifest.json", { cache: "no-cache" })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}))
        .then((m: Manifest) => { manifestRef.current = m; return m; });
    }
    return manifestPromiseRef.current;
  }, []);

  // ── restore preference + load manifest ──
  useEffect(() => {
    try {
      const v = localStorage.getItem(PREF_KEY);
      if (v === "off") setPref("off");
    } catch { /* private mode */ }
    setReady(true);
    loadManifest();
  }, [loadManifest]);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  /** auto = attempt without a user gesture: never falls back to speechSynthesis (always blocked then) */
  const play = useCallback((id: VoiceCue, auto = false) => {
    const l = langRef.current;
    const text = PHRASES[id]?.[l];
    if (!text) return;
    // Synchronous when the manifest is already there, so Safari keeps the gesture
    if (!manifestRef.current) { loadManifest().then(() => playRef.current(id, auto)); return; }
    if (prefRef.current === "off") return;
    stop();
    const hasFile = !!manifestRef.current?.[l]?.[id];
    if (hasFile) {
      const a = audioRef.current ?? new Audio();
      audioRef.current = a;
      a.src = `/voice/${l}/${id}.mp3?v=${manifestRef.current?.[l]?.[id]}`;
      a.volume = 1;
      a.onplay = () => setSpeaking(true);
      a.onended = a.onpause = a.onerror = () => setSpeaking(false);
      a.play().then(() => {
        // Sound allowed (gesture, or the browser trusts this site): nothing waits anymore
        unlockedRef.current = true;
        if (pendingRef.current === id) pendingRef.current = null;
        setBlocked(false);
      }).catch((err) => {
        setSpeaking(false);
        // Autoplay blocked (no user activation yet): keep it for the next interaction
        if (err?.name === "NotAllowedError") { unlockedRef.current = false; pendingRef.current = id; setBlocked(true); }
      });
      return;
    }
    if (auto) { pendingRef.current = id; setBlocked(true); return; }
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
  }, [stop, loadManifest]);
  useEffect(() => { playRef.current = play; }, [play]);

  const say = useCallback((id: VoiceCue, opts?: SayOptions) => {
    // Child pages may call say() before the provider effect restored the preference
    let off = prefRef.current === "off";
    if (!off) { try { off = localStorage.getItem(PREF_KEY) === "off"; } catch { /* ignore */ } }
    if (off) return;
    if (opts?.once) {
      try {
        const played: string[] = JSON.parse(sessionStorage.getItem(PLAYED_KEY) || "[]");
        if (played.includes(id)) return;
        sessionStorage.setItem(PLAYED_KEY, JSON.stringify([...played, id]));
      } catch { /* ignore */ }
    }
    // The page may already have had a gesture (e.g. before a client-side navigation)
    if (!unlockedRef.current && typeof navigator !== "undefined" && (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) {
      unlockedRef.current = true;
    }
    if (!unlockedRef.current) {
      // Try right away; if the browser refuses, the cue stays pending for the first gesture
      pendingRef.current = id;
      play(id, true);
      return;
    }
    play(id);
  }, [play]);

  // ── unlock audio on the first interaction, then play what was waiting ──
  useEffect(() => {
    // Events that count as a user activation for autoplay (touchstart/pointerdown on touch do not)
    const EVENTS = ["mousedown", "click", "keydown", "touchend", "pointerup"] as const;
    const unlock = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      const p = pendingRef.current;
      pendingRef.current = null;
      if (p && prefRef.current !== "off") play(p);
    };
    EVENTS.forEach((e) => window.addEventListener(e, unlock, { capture: true }));
    return () => EVENTS.forEach((e) => window.removeEventListener(e, unlock, { capture: true }));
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

  const toggle = () => {
    if (pref === "on" && blocked) { // first tap on the button = "let me hear it"
      const cue = pendingRef.current ?? pageCue();
      unlockedRef.current = true; pendingRef.current = null; setBlocked(false); play(cue); return;
    }
    if (pref === "on") { savePref("off"); pendingRef.current = null; setBlocked(false); stop(); return; }
    savePref("on");
    unlockedRef.current = true; // this click is the interaction
    pendingRef.current = null;
    play(pageCue());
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
            {pref === "on" && blocked && !speaking && (
              <span className="absolute inset-0 rounded-full border-2 border-[#e8c66a]/70 animate-ping" />
            )}
            {pref === "on" ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          {pref === "on" && blocked && !speaking && (
            <button
              type="button"
              onClick={toggle}
              className="pointer-events-auto mb-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold text-[#0b0a14] bg-gradient-to-r from-[#EFBF04] to-[#FCD740] shadow-[0_4px_18px_rgba(239,191,4,0.4)] animate-pulse whitespace-nowrap"
            >
              {T("Touchez pour écouter", "Tap to listen", "إضغط باش تسمع")}
            </button>
          )}

        </div>
      )}
    </VoiceCtx.Provider>
  );
}
