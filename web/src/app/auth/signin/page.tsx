"use client";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, ArrowRight, Mail, Lock, User, Eye, EyeOff } from "lucide-react";

type Step = "form" | "login";

function AuthContent() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/account";
  const error = params.get("error");

  const [step, setStep] = useState<Step>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(error ? "Erreur de connexion" : "");

  // Form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Erreur");
      } else {
        // Auto-login after signup
        const result = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });
        if (result?.ok) {
          window.location.href = callbackUrl;
        } else {
          setStep("login");
          setErrorMsg("Compte créé ! Connectez-vous.");
        }
      }
    } catch {
      setErrorMsg("Erreur réseau");
    }
    setLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    if (result?.ok) {
      window.location.href = callbackUrl;
    } else {
      setErrorMsg("Email ou mot de passe incorrect");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex bg-[#020108]">
      {/* ═══ LEFT — Cover Image (like capsule hero) ═══ */}
      <div className="hidden lg:block relative w-[55%] overflow-hidden">
        <Image
          src="/auth-cover.png"
          alt=""
          fill
          className="object-cover"
          priority
        />
        {/* Blend right edge */}
        <div className="absolute inset-y-0 right-0 w-[40%]"
          style={{ background: "linear-gradient(to left, #020108 0%, rgba(2,1,8,0.6) 50%, transparent 100%)" }} />
        {/* Bottom blend */}
        <div className="absolute bottom-0 left-0 right-0 h-[30%]"
          style={{ background: "linear-gradient(to top, #020108 0%, transparent 100%)" }} />
        {/* Top blend */}
        <div className="absolute top-0 left-0 right-0 h-[20%]"
          style={{ background: "linear-gradient(to bottom, rgba(2,1,8,0.6) 0%, transparent 100%)" }} />

        {/* Brand + Hero text — TOP */}
        <div className="absolute top-8 left-8 right-[40%] z-10 flex flex-col gap-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#c9a84c] to-[#f0b429] flex items-center justify-center shadow-[0_0_20px_rgba(201,168,76,0.5)]">
              <Star className="w-4 h-4 text-black fill-black" />
            </div>
            <div>
              <div className="text-white font-bold text-base">StarNomina</div>
              <div className="text-[#c9a84c]/60 text-[8px] tracking-[0.3em] uppercase">Mémoires éternelles</div>
            </div>
          </div>

          {/* Hero text — same style as main page */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <h2 className="font-playfair text-3xl md:text-4xl lg:text-5xl font-bold leading-[1.08] tracking-tight text-white mb-4">
              <span className="block">Préservez plus qu&apos;un souvenir&hellip;</span>
              <span className="block mt-2 relative">
                créez une{" "}
                <span className="relative inline-block italic">
                  <span
                    className="bg-gradient-to-r from-[#EFBF04] via-[#FCD740] to-[#EFBF04] bg-clip-text text-transparent"
                  >capsule.</span>
                </span>
              </span>
            </h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="text-gray-300/90 text-sm md:text-base lg:text-lg leading-relaxed font-light tracking-wide max-w-xs"
            >
              Vos souvenirs les plus précieux, préservés pour l&apos;éternité.
            </motion.p>
          </motion.div>
        </div>
      </div>

      {/* ═══ RIGHT — Glassmorphism Auth Form ═══ */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 relative">
        {/* Background particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 20 }, (_, i) => (
            <motion.div key={i}
              className="absolute rounded-full"
              style={{
                left: `${(i * 5 + 10) % 100}%`,
                top: `${(i * 7 + 5) % 100}%`,
                width: i % 4 === 0 ? 2 : 1,
                height: i % 4 === 0 ? 2 : 1,
                background: i % 3 === 0 ? "#c9a84c" : "rgba(255,255,255,0.4)",
              }}
              animate={{ opacity: [0.2, 0.6, 0.2] }}
              transition={{ duration: 3 + i % 4, repeat: Infinity, delay: i * 0.3 }}
            />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-[380px] relative z-10"
        >
          {/* Glassmorphism card */}
          <div className="rounded-3xl border border-white/[0.08] p-8 md:p-10"
            style={{
              background: "rgba(6,4,20,0.7)",
              backdropFilter: "blur(32px)",
              boxShadow: "0 8px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)",
            }}>

            {/* Mobile logo */}
            <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c9a84c] to-[#f0b429] flex items-center justify-center">
                <Star className="w-4 h-4 text-black fill-black" />
              </div>
              <span className="text-white font-bold">StarNomina</span>
            </div>

            <div className="text-center mb-7">
              <h1 className="text-white text-2xl font-bold mb-1">
                {step === "form" ? "Créer un compte" : "Se connecter"}
              </h1>
              <p className="text-gray-500 text-sm">
                {step === "form"
                  ? "Rejoignez l'univers StarNomina"
                  : "Accédez à votre espace"}
              </p>
            </div>

            {/* Error */}
            {errorMsg && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 text-red-400 text-xs text-center mb-5">
                {errorMsg}
              </div>
            )}

            {/* ── SIGNUP FORM ── */}
            {step === "form" && (
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-500 text-[10px] uppercase tracking-wider block mb-1.5">Prénom</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                      <input type="text" required value={firstName} onChange={e => setFirstName(e.target.value)}
                        className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                        placeholder="Omar" />
                    </div>
                  </div>
                  <div>
                    <label className="text-gray-500 text-[10px] uppercase tracking-wider block mb-1.5">Nom</label>
                    <input type="text" value={lastName} onChange={e => setLastName(e.target.value)}
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                      placeholder="Ben Ali" />
                  </div>
                </div>

                <div>
                  <label className="text-gray-500 text-[10px] uppercase tracking-wider block mb-1.5">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                    <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                      placeholder="votre@email.com" />
                  </div>
                </div>

                <div>
                  <label className="text-gray-500 text-[10px] uppercase tracking-wider block mb-1.5">Mot de passe</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                    <input type={showPassword ? "text" : "password"} required value={password} onChange={e => setPassword(e.target.value)}
                      minLength={6}
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-10 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                      placeholder="••••••••" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={loading}
                  className="w-full bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold py-3.5 rounded-xl shadow-[0_4px_30px_rgba(201,168,76,0.4)] hover:shadow-[0_4px_50px_rgba(201,168,76,0.6)] transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2 text-sm">
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  ) : (
                    <>Créer mon compte <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>

                <p className="text-center text-gray-600 text-xs pt-2">
                  Déjà un compte ?{" "}
                  <button type="button" onClick={() => { setStep("login"); setErrorMsg(""); }}
                    className="text-[#c9a84c] hover:underline">Se connecter</button>
                </p>
              </form>
            )}

            {/* ── LOGIN FORM ── */}
            {step === "login" && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="text-gray-500 text-[10px] uppercase tracking-wider block mb-1.5">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                    <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                      placeholder="votre@email.com" />
                  </div>
                </div>

                <div>
                  <label className="text-gray-500 text-[10px] uppercase tracking-wider block mb-1.5">Mot de passe</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                    <input type={showPassword ? "text" : "password"} required value={password} onChange={e => setPassword(e.target.value)}
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-10 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                      placeholder="••••••••" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={loading}
                  className="w-full bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold py-3.5 rounded-xl shadow-[0_4px_30px_rgba(201,168,76,0.4)] hover:shadow-[0_4px_50px_rgba(201,168,76,0.6)] transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2 text-sm">
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  ) : (
                    <>Se connecter <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>

                <p className="text-center text-gray-600 text-xs pt-2">
                  Pas encore de compte ?{" "}
                  <button type="button" onClick={() => { setStep("form"); setErrorMsg(""); }}
                    className="text-[#c9a84c] hover:underline">Créer un compte</button>
                </p>
              </form>
            )}
          </div>

          {/* Footer note */}
          <p className="text-center text-gray-700 text-[10px] mt-5">
            En continuant, vous acceptez nos{" "}
            <Link href="/terms" className="text-gray-500 hover:text-white">conditions</Link> et{" "}
            <Link href="/privacy" className="text-gray-500 hover:text-white">politique de confidentialité</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#020108] flex items-center justify-center"><div className="animate-spin w-6 h-6 border-2 border-[#c9a84c] border-t-transparent rounded-full" /></div>}>
      <AuthContent />
    </Suspense>
  );
}
