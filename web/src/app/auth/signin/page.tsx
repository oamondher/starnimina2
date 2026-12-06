"use client";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Star, ArrowRight, Mail, Lock, User, Eye, EyeOff, CheckCircle2, KeyRound } from "lucide-react";

type Step = "login" | "signup" | "verify" | "success";

/* ── Password Strength Indicator ── */
function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: "8+ caractères", met: password.length >= 8 },
    { label: "Majuscule", met: /[A-Z]/.test(password) },
    { label: "Chiffre", met: /\d/.test(password) },
  ];
  const score = checks.filter(c => c.met).length;
  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3].map(i => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${
            i <= score
              ? score === 1 ? "bg-red-400" : score === 2 ? "bg-yellow-400" : "bg-emerald-400"
              : "bg-white/[0.06]"
          }`} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
        {checks.map(c => (
          <span key={c.label} className={`text-[10px] ${c.met ? "text-emerald-400" : "text-gray-600"}`}>
            {c.met ? "✓" : "○"} {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── Shared Input Component ── */
function FormInput({ icon: Icon, label, ...props }: { icon: typeof Mail; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="text-gray-500 text-[10px] uppercase tracking-[0.15em] block mb-1.5 font-medium">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
        <input
          {...props}
          className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
        />
      </div>
    </div>
  );
}

function AuthContent() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/account";
  const error = params.get("error");

  const [step, setStep] = useState<Step>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(error ? "Erreur de connexion" : "");
  const [successMsg, setSuccessMsg] = useState("");

  // Form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");

  /** Ask the server to (re)send the 6-digit code to `email`. */
  const resendCode = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, action: "resend" }),
      });
      const data = await res.json();
      if (res.ok) setSuccessMsg("Nouveau code envoyé. Vérifiez votre boîte mail (et les spams).");
      else setErrorMsg(data.error || "Impossible de renvoyer le code");
    } catch {
      setErrorMsg("Erreur réseau. Vérifiez votre connexion.");
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otp.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Code incorrect");
      } else {
        setStep("success");
        const result = await signIn("credentials", { email, password, redirect: false });
        if (result?.ok) {
          setTimeout(() => { window.location.href = callbackUrl; }, 1200);
        } else {
          setStep("login");
          setSuccessMsg("Adresse confirmée ! Connectez-vous.");
        }
      }
    } catch {
      setErrorMsg("Erreur réseau. Vérifiez votre connexion.");
    }
    setLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setErrorMsg("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Les mots de passe ne correspondent pas");
      return;
    }
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, password }),
      });
      const data = await res.json();
      if (!res.ok && res.status !== 202) {
        setErrorMsg(data.error || "Erreur");
      } else {
        // Account created but inactive until the emailed code is confirmed
        setOtp("");
        setStep("verify");
        if (data.emailSent === false) setErrorMsg(data.error);
        else setSuccessMsg(`Un code à 6 chiffres a été envoyé à ${email.trim()}.`);
      }
    } catch {
      setErrorMsg("Erreur réseau. Vérifiez votre connexion.");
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
    } else if (result?.error === "EMAIL_NOT_VERIFIED") {
      setOtp("");
      setStep("verify");
      await resendCode();
    } else {
      setErrorMsg("Email ou mot de passe incorrect");
    }
    setLoading(false);
  };

  const slideVariants = {
    enter: { opacity: 0, x: 20 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
  };

  return (
    <div className="min-h-screen flex bg-[#020108]">
      {/* ═══ LEFT — Cover Image ═══ */}
      <div className="hidden lg:block relative w-[55%] overflow-hidden">
        <Image src="/auth-cover.png" alt="" fill className="object-cover" priority />
        <div className="absolute inset-y-0 right-0 w-[40%]"
          style={{ background: "linear-gradient(to left, #020108 0%, rgba(2,1,8,0.6) 50%, transparent 100%)" }} />
        <div className="absolute bottom-0 left-0 right-0 h-[30%]"
          style={{ background: "linear-gradient(to top, #020108 0%, transparent 100%)" }} />
        <div className="absolute top-0 left-0 right-0 h-[20%]"
          style={{ background: "linear-gradient(to bottom, rgba(2,1,8,0.6) 0%, transparent 100%)" }} />

        <div className="absolute top-8 left-8 right-[40%] z-10 flex flex-col gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#c9a84c] to-[#f0b429] flex items-center justify-center shadow-[0_0_20px_rgba(201,168,76,0.5)]">
              <Star className="w-4 h-4 text-black fill-black" />
            </div>
            <div>
              <div className="text-white font-bold text-base">StarNomina</div>
              <div className="text-[#c9a84c]/60 text-[8px] tracking-[0.3em] uppercase">Mémoires éternelles</div>
            </div>
          </div>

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
                  <span className="bg-gradient-to-r from-[#EFBF04] via-[#FCD740] to-[#EFBF04] bg-clip-text text-transparent">
                    capsule.
                  </span>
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

      {/* ═══ RIGHT — Auth Form ═══ */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 relative">
        {/* Particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 20 }, (_, i) => (
            <motion.div key={i} className="absolute rounded-full"
              style={{
                left: `${(i * 5 + 10) % 100}%`, top: `${(i * 7 + 5) % 100}%`,
                width: i % 4 === 0 ? 2 : 1, height: i % 4 === 0 ? 2 : 1,
                background: i % 3 === 0 ? "#c9a84c" : "rgba(255,255,255,0.4)",
              }}
              animate={{ opacity: [0.2, 0.6, 0.2] }}
              transition={{ duration: 3 + i % 4, repeat: Infinity, delay: i * 0.3 }}
            />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="w-full max-w-[400px] relative z-10"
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

            <AnimatePresence mode="wait">
              {/* ══════════ SUCCESS STATE ══════════ */}
              {step === "success" && (
                <motion.div key="success" variants={slideVariants} initial="enter" animate="center" exit="exit"
                  className="text-center py-8">
                  <motion.div
                    initial={{ scale: 0 }} animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
                    className="w-16 h-16 mx-auto mb-5 rounded-full bg-emerald-500/20 flex items-center justify-center"
                  >
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  </motion.div>
                  <h2 className="text-white text-xl font-bold mb-2">Bienvenue !</h2>
                  <p className="text-gray-500 text-sm">Votre compte est vérifié. Redirection en cours…</p>
                  <div className="mt-4">
                    <div className="w-5 h-5 border-2 border-[#c9a84c]/40 border-t-[#c9a84c] rounded-full animate-spin mx-auto" />
                  </div>
                </motion.div>
              )}

              {/* ══════════ SIGNUP FORM ══════════ */}
              {step === "signup" && (
                <motion.div key="signup" variants={slideVariants} initial="enter" animate="center" exit="exit">
                  <div className="text-center mb-7">
                    <h1 className="text-white text-2xl font-bold mb-1">Créer un compte</h1>
                    <p className="text-gray-500 text-sm">Rejoignez l&apos;univers StarNomina</p>
                  </div>

                  {errorMsg && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 text-red-400 text-xs text-center mb-5">
                      {errorMsg}
                    </div>
                  )}

                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-gray-500 text-[10px] uppercase tracking-[0.15em] block mb-1.5 font-medium">Prénom *</label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                          <input type="text" required value={firstName} onChange={e => setFirstName(e.target.value)}
                            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                            placeholder="Omar" />
                        </div>
                      </div>
                      <div>
                        <label className="text-gray-500 text-[10px] uppercase tracking-[0.15em] block mb-1.5 font-medium">Nom</label>
                        <input type="text" value={lastName} onChange={e => setLastName(e.target.value)}
                          className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                          placeholder="Ben Ali" />
                      </div>
                    </div>

                    <FormInput icon={Mail} label="Email *" type="email" required value={email}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} placeholder="votre@email.com" />

                    <div>
                      <label className="text-gray-500 text-[10px] uppercase tracking-[0.15em] block mb-1.5 font-medium">Mot de passe *</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                        <input type={showPassword ? "text" : "password"} required value={password}
                          onChange={e => setPassword(e.target.value)}
                          minLength={8}
                          className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-10 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                          placeholder="Min. 8 caractères" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <PasswordStrength password={password} />
                    </div>

                    <div>
                      <label className="text-gray-500 text-[10px] uppercase tracking-[0.15em] block mb-1.5 font-medium">Confirmer le mot de passe *</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                        <input type={showPassword ? "text" : "password"} required value={confirmPassword}
                          onChange={e => setConfirmPassword(e.target.value)}
                          minLength={8}
                          className={`w-full bg-white/[0.04] border rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-gray-600 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all ${
                            confirmPassword && confirmPassword !== password ? "border-red-500/50" : "border-white/[0.08]"
                          }`}
                          placeholder="Répétez le mot de passe" />
                      </div>
                      {confirmPassword && confirmPassword !== password && (
                        <p className="text-red-400 text-[10px] mt-1">Les mots de passe ne correspondent pas</p>
                      )}
                    </div>

                    <button type="submit" disabled={loading || password.length < 8 || password !== confirmPassword}
                      className="w-full bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold py-3.5 rounded-xl shadow-[0_4px_30px_rgba(201,168,76,0.4)] hover:shadow-[0_4px_50px_rgba(201,168,76,0.6)] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm">
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      ) : (
                        <>Créer mon compte <ArrowRight className="w-4 h-4" /></>
                      )}
                    </button>

                    <p className="text-center text-gray-600 text-xs pt-2">
                      Déjà un compte ?{" "}
                      <button type="button" onClick={() => { setStep("login"); setErrorMsg(""); }}
                        className="text-[#c9a84c] hover:underline font-medium">Se connecter</button>
                    </p>
                  </form>
                </motion.div>
              )}

              {/* ══════════ VERIFY EMAIL ══════════ */}
              {step === "verify" && (
                <motion.div key="verify" variants={slideVariants} initial="enter" animate="center" exit="exit">
                  <div className="text-center mb-7">
                    <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#c9a84c]/15 flex items-center justify-center">
                      <KeyRound className="w-6 h-6 text-[#c9a84c]" />
                    </div>
                    <h1 className="text-white text-2xl font-bold mb-1">Confirmez votre adresse</h1>
                    <p className="text-gray-500 text-sm">Entrez le code reçu par e-mail pour activer votre compte.</p>
                  </div>

                  {errorMsg && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 text-red-400 text-xs text-center mb-5">
                      {errorMsg}
                    </div>
                  )}
                  {successMsg && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2.5 text-emerald-400 text-xs text-center mb-5">
                      {successMsg}
                    </div>
                  )}

                  <form onSubmit={handleVerify} className="space-y-4">
                    <input
                      type="text" inputMode="numeric" autoComplete="one-time-code" required
                      pattern="[0-9]{6}" maxLength={6} value={otp}
                      onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      aria-label="Code à 6 chiffres"
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-4 text-white text-2xl text-center tracking-[0.6em] font-mono placeholder-gray-700 focus:border-[#c9a84c]/40 focus:outline-none focus:ring-1 focus:ring-[#c9a84c]/20 transition-all"
                      placeholder="000000"
                    />
                    <button type="submit" disabled={loading || otp.length !== 6}
                      className="w-full bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] text-black font-bold py-3.5 rounded-xl shadow-[0_4px_30px_rgba(201,168,76,0.4)] hover:shadow-[0_4px_50px_rgba(201,168,76,0.6)] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm">
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      ) : (
                        <>Confirmer <ArrowRight className="w-4 h-4" /></>
                      )}
                    </button>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <button type="button" onClick={resendCode} className="text-[#c9a84c] hover:underline font-medium">Renvoyer le code</button>
                      <button type="button" onClick={() => { setStep("login"); setErrorMsg(""); setSuccessMsg(""); }}
                        className="text-gray-500 hover:text-white">Retour</button>
                    </div>
                    <p className="text-center text-gray-600 text-[11px]">Le code est valable 10 minutes.</p>
                  </form>
                </motion.div>
              )}

              {/* ══════════ LOGIN FORM ══════════ */}
              {step === "login" && (
                <motion.div key="login" variants={slideVariants} initial="enter" animate="center" exit="exit">
                  <div className="text-center mb-7">
                    <h1 className="text-white text-2xl font-bold mb-1">Bon retour</h1>
                    <p className="text-gray-500 text-sm">Accédez à votre espace StarNomina</p>
                  </div>

                  {errorMsg && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 text-red-400 text-xs text-center mb-5">
                      {errorMsg}
                    </div>
                  )}
                  {successMsg && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2.5 text-emerald-400 text-xs text-center mb-5">
                      {successMsg}
                    </div>
                  )}

                  <form onSubmit={handleLogin} className="space-y-4">
                    <FormInput icon={Mail} label="Email" type="email" required value={email}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} placeholder="votre@email.com" />

                    <div>
                      <label className="text-gray-500 text-[10px] uppercase tracking-[0.15em] block mb-1.5 font-medium">Mot de passe</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                        <input type={showPassword ? "text" : "password"} required value={password}
                          onChange={e => setPassword(e.target.value)}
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
                      <button type="button" onClick={() => { setStep("signup"); setErrorMsg(""); setSuccessMsg(""); }}
                        className="text-[#c9a84c] hover:underline font-medium">Créer un compte</button>
                    </p>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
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
