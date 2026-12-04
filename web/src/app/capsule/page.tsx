"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Star, ArrowRight, Play, Shield, Clock, Sparkles, Lock, Camera,
  Mic, FileText, Video, Check, Search, ShoppingBag, User,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════
   /capsule — Marketing Landing Page
   Exact match to reference mockup (Designer.jpg)
═══════════════════════════════════════════════════════════ */

const fadeUp = {
  initial: { opacity: 0, y: 25 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-50px" },
};

/* ─── Navbar ──────────────────────────────────────────── */
function Navbar() {
  const links = [
    { label: "Accueil", href: "/" },
    { label: "Étoiles", href: "/#packages" },
    { label: "Capsules", href: "/capsule", active: true },
    { label: "Ciel 3D", href: "/sky-view" },
    { label: "Gift Box", href: "/gift" },
    { label: "À propos", href: "/about" },
  ];
  return (
    <nav className="absolute top-0 left-0 right-0 z-[100] h-[64px] flex items-center px-6 lg:px-10">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 flex-shrink-0">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c9a84c] to-[#f0b429] flex items-center justify-center">
          <Star className="w-4 h-4 text-black fill-black" />
        </div>
        <div>
          <div className="text-white font-bold text-sm tracking-wide leading-none">StarNomina</div>
          <div className="text-[#c9a84c]/40 text-[7px] tracking-[0.3em] uppercase leading-none mt-0.5">UN SOUVENIR ÉTERNEL</div>
        </div>
      </Link>

      {/* Center nav */}
      <div className="hidden lg:flex items-center gap-1 mx-auto">
        {links.map(l => (
          <Link key={l.label} href={l.href}
            className={`px-4 py-1.5 text-[13px] font-medium transition-colors ${l.active ? "text-white underline underline-offset-[6px] decoration-[#c9a84c] decoration-2" : "text-gray-400 hover:text-white"}`}>
            {l.label}
          </Link>
        ))}
      </div>

      {/* Right */}
      <div className="ml-auto flex items-center gap-3">
        <button className="hidden md:flex w-8 h-8 items-center justify-center text-gray-400 hover:text-white transition-colors">
          <Search className="w-4 h-4" />
        </button>
        <button className="hidden md:flex w-8 h-8 items-center justify-center text-gray-400 hover:text-white transition-colors">
          <ShoppingBag className="w-4 h-4" />
        </button>
        <Link href="/dashboard/capsules"
          className="flex items-center gap-1.5 border border-white/15 bg-white/[0.03] text-white text-xs font-medium px-4 py-2 rounded-full hover:border-white/25 transition-all">
          <User className="w-3 h-3" />
          Mon compte
        </Link>
      </div>
    </nav>
  );
}

/* ─── Hero Section ────────────────────────────────────── */
function Hero() {
  return (
    <section className="relative w-full h-[85vh] max-h-[700px] overflow-hidden flex flex-col justify-end">
      {/* Full background image — capsule-bg.png as hero */}
      <Image
        src="/capsule-bg.png"
        alt="Le Sanctuaire des Capsules"
        fill
        priority
        className="object-cover object-center"
      />
      {/* Subtle bottom gradient only */}
      <div className="absolute inset-0 z-[1]" style={{
        background: "linear-gradient(180deg, rgba(2,1,8,0.3) 0%, transparent 30%, transparent 60%, rgba(2,1,8,0.9) 100%)",
      }} />

      {/* Centered text at bottom */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 text-center pb-10 px-6"
      >
        <p className="text-[#c9a84c] text-[10px] font-bold uppercase tracking-[0.3em] mb-3">Capsule Temporelle</p>
        <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight">
          Préservez un souvenir. Ouvrez-le{" "}
          <span className="bg-gradient-to-r from-[#c9a84c] to-[#f0b429] bg-clip-text text-transparent">
            dans le futur.
          </span>
        </h1>
        <div className="flex items-center justify-center gap-3 mt-5">
          <Link href="/capsule/create"
            className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold text-black"
            style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
            Créer une Capsule
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium text-white border border-white/20 hover:border-white/40 transition-all">
            <Play className="w-3 h-3" fill="currentColor" />
            Voir une ouverture réelle
          </button>
        </div>
      </motion.div>
    </section>
  );
}

/* ─── How It Works ────────────────────────────────────── */
function HowItWorks() {
  const steps = [
    { num: "01", icon: Camera, title: "Choisissez", sub: "un moment" },
    { num: "02", icon: FileText, title: "Ajoutez", sub: "vos souvenirs" },
    { num: "03", icon: Clock, title: "Choisissez une", sub: "date d'ouverture" },
    { num: "04", icon: Lock, title: "Scellez votre", sub: "capsule" },
    { num: "05", icon: Sparkles, title: "Revivez vos", sub: "souvenirs" },
  ];
  return (
    <section className="relative py-8 bg-[#020108]">
      <div className="max-w-5xl mx-auto px-6">
        {/* Title with lines */}
        <motion.div {...fadeUp} transition={{ duration: 0.5 }} className="flex items-center justify-center gap-4 mb-8">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/10" />
          <h2 className="text-white text-lg md:text-xl font-bold whitespace-nowrap">Comment ça fonctionne ?</h2>
          <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/10" />
        </motion.div>

        {/* Steps row */}
        <div className="flex flex-wrap justify-center items-start gap-3 md:gap-0">
          {steps.map((step, i) => {
            const StepIcon = step.icon;
            return (
              <motion.div key={step.num} {...fadeUp} transition={{ duration: 0.4, delay: i * 0.08 }}
                className="flex items-center">
                {/* Step item */}
                <div className="flex items-center gap-3">
                  {/* Icon circle */}
                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-full border border-white/[0.08] flex items-center justify-center flex-shrink-0"
                    style={{ background: "rgba(201,168,76,0.04)" }}>
                    <StepIcon className="w-5 h-5 text-[#c9a84c]" />
                  </div>
                  {/* Text */}
                  <div>
                    <span className="text-[#c9a84c] text-xs font-bold">{step.num}</span>
                    <p className="text-white text-xs font-semibold leading-tight">{step.title}</p>
                    <p className="text-gray-500 text-[10px]">{step.sub}</p>
                  </div>
                </div>
                {/* Arrow separator */}
                {i < steps.length - 1 && (
                  <div className="hidden md:flex items-center px-4">
                    <ArrowRight className="w-4 h-4 text-[#c9a84c]/30" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── Immersive Memories Section ─────────────────────── */
function MemoriesSection() {
  return (
    <section className="relative py-0 bg-[#020108] overflow-hidden">
      {/* Full-width immersive hero image */}
      <div className="relative w-full min-h-[70vh] md:min-h-[80vh] flex items-center justify-center">
        {/* The centerpiece image — full bleed */}
        <Image
          src="/capsule-memories-hero.png"
          alt="Préservez vos souvenirs les plus précieux"
          fill
          priority
          className="object-cover object-center"
        />
        {/* Cinematic overlays */}
        <div className="absolute inset-0" style={{
          background: "linear-gradient(180deg, rgba(2,1,8,0.6) 0%, transparent 25%, transparent 65%, rgba(2,1,8,0.85) 100%)",
        }} />
        <div className="absolute inset-0" style={{
          background: "radial-gradient(ellipse at center, transparent 40%, rgba(2,1,8,0.7) 100%)",
        }} />

        {/* Floating golden particles — CSS animation for 60fps */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden hidden md:block">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 rounded-full bg-[#c9a84c] animate-pulse"
              style={{
                left: `${10 + (i * 11) % 80}%`,
                top: `${10 + (i * 13) % 80}%`,
                animationDuration: `${4 + (i % 3)}s`,
                animationDelay: `${i * 0.5}s`,
              }}
            />
          ))}
        </div>

        {/* Content overlay — storytelling text */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="relative z-10 text-center px-6 max-w-3xl mx-auto"
        >
          <p className="text-[#c9a84c] text-[10px] md:text-xs font-bold uppercase tracking-[0.4em] mb-4">
            Remplissez votre Capsule
          </p>
          <h2 className="text-white text-2xl md:text-4xl lg:text-5xl font-bold leading-[1.15] mb-5">
            Chaque souvenir que vous ajoutez{" "}
            <span className="bg-gradient-to-r from-[#c9a84c] to-[#f0b429] bg-clip-text text-transparent">
              sera préservé pour l&apos;éternité
            </span>
          </h2>
          <p className="text-gray-300/80 text-sm md:text-base leading-relaxed max-w-xl mx-auto mb-8">
            Photos, vidéos, lettres d&apos;amour, messages vocaux… Enfermez vos émotions les plus précieuses dans un écrin temporel. Le jour venu, chaque souvenir renaîtra.
          </p>

          {/* Memory types — elegant floating badges */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
            {[
              { icon: Camera, label: "Photos", color: "from-blue-400/20 to-blue-600/10" },
              { icon: Video, label: "Vidéos", color: "from-rose-400/20 to-rose-600/10" },
              { icon: Mic, label: "Vocaux", color: "from-purple-400/20 to-purple-600/10" },
              { icon: FileText, label: "Lettres", color: "from-emerald-400/20 to-emerald-600/10" },
            ].map(item => {
              const ItemIcon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  whileHover={{ scale: 1.05, y: -2 }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/10 backdrop-blur-md bg-gradient-to-r ${item.color}`}
                >
                  <ItemIcon className="w-4 h-4 text-white/80" />
                  <span className="text-white/90 text-xs font-medium">{item.label}</span>
                </motion.div>
              );
            })}
          </div>

          <Link href="/capsule/create"
            className="group inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-sm font-bold text-black shadow-[0_0_30px_rgba(201,168,76,0.3)] hover:shadow-[0_0_50px_rgba(201,168,76,0.5)] transition-all duration-300"
            style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
            Commencer à remplir
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── Feature Cards (Secondary) ───────────────────────── */
function FeatureCards() {
  return (
    <section className="relative py-10 bg-[#020108]">
      <div className="max-w-[1000px] mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Card 1 — Vos souvenirs, en sécurité */}
        <motion.div {...fadeUp} transition={{ duration: 0.5 }}
          className="rounded-2xl border border-white/[0.06] overflow-hidden flex flex-col h-[280px]"
          style={{ background: "rgba(8,4,20,0.8)" }}>
          <div className="p-5 pb-2">
            <Shield className="w-5 h-5 text-[#c9a84c] mb-2" />
            <h3 className="text-white font-bold text-sm">Vos souvenirs, en sécurité</h3>
            <p className="text-gray-500 text-[10px] mt-1 leading-relaxed">Chiffrement de bout en bout. Personne ne peut accéder à vos fichiers avant l&apos;ouverture.</p>
          </div>
          <div className="relative flex-1 m-3 rounded-xl overflow-hidden">
            <Image
              src="/capsule-security.png"
              alt="Sécurité des souvenirs"
              fill
              className="object-contain object-center"
            />
          </div>
        </motion.div>

        {/* Card 2 — Aperçu de votre Capsule */}
        <motion.div {...fadeUp} transition={{ duration: 0.5, delay: 0.1 }}
          className="rounded-2xl border border-white/[0.06] p-5 flex flex-col justify-between h-[280px]"
          style={{ background: "rgba(8,4,20,0.8)" }}>
          <div>
            <Sparkles className="w-5 h-5 text-[#c9a84c] mb-2" />
            <h3 className="text-white font-bold text-sm">Aperçu de votre Capsule</h3>
          </div>
          <div className="space-y-3 my-3">
            {[
              { icon: Sparkles, label: "Souvenirs ajoutés", value: "18" },
              { icon: Shield, label: "Remplissage", value: "48%" },
              { icon: Clock, label: "Date d'ouverture", value: "14 Février 2031" },
            ].map(row => {
              const RowIcon = row.icon;
              return (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-gray-400 text-[10px]">
                    <RowIcon className="w-3.5 h-3.5 text-gray-600" />
                    {row.label}
                  </span>
                  <span className="text-white text-[10px] font-bold">{row.value}</span>
                </div>
              );
            })}
          </div>
          <Link href="/capsule/create"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-xs font-bold text-black"
            style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)" }}>
            <Lock className="w-3.5 h-3.5" />
            Créer ma Capsule
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </motion.div>

        {/* Card 3 — Exemple d'ouverture */}
        <motion.div {...fadeUp} transition={{ duration: 0.5, delay: 0.2 }}
          className="rounded-2xl border border-white/[0.06] overflow-hidden flex flex-col h-[280px]"
          style={{ background: "rgba(8,4,20,0.8)" }}>
          <div className="p-5 pb-2">
            <Play className="w-5 h-5 text-[#c9a84c] mb-2" />
            <h3 className="text-white font-bold text-sm">Exemple d&apos;ouverture</h3>
          </div>
          <div className="relative flex-1 mx-3 mb-3 rounded-xl overflow-hidden">
            <video autoPlay loop muted playsInline className="w-full h-full object-cover rounded-xl">
              <source src="/capsule-video.mp4" type="video/mp4" />
            </video>
            <div className="absolute bottom-2 left-2 right-2 flex items-center gap-2 px-2 py-1 rounded bg-black/50 backdrop-blur-sm">
              <Play className="w-3 h-3 text-white" fill="white" />
              <div className="flex-1 h-0.5 bg-white/20 rounded-full">
                <div className="w-1/3 h-full bg-[#c9a84c] rounded-full" />
              </div>
              <span className="text-[8px] text-gray-300">1:24</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── Pricing ─────────────────────────────────────────── */
function Pricing() {
  const plans = [
    {
      name: "Essentielle",
      desc: "L'essentiel pour conserver vos souvenirs",
      price: "19",
      popular: false,
      border: "border-white/[0.06]",
      features: ["Photos illimitées", "1 message vocal", "1 lettre", "Ouverture automatique", "Lien de partage"],
    },
    {
      name: "Premium",
      desc: "Le meilleur équilibre",
      price: "39",
      popular: true,
      border: "border-[#c9a84c]/40",
      features: ["Photos illimitées", "5 messages vocaux", "5 lettres", "3 vidéos", "Ouverture cinématique", "5 GB stockage", "Certificat numérique"],
    },
    {
      name: "Étoile + Premium",
      desc: "Le cadeau complet",
      price: "109",
      popular: false,
      border: "border-purple-500/20",
      features: ["Étoile personnalisée", "Tout le plan Premium", "Carte du ciel", "Certificat encadré", "10 GB stockage", "Priorité support"],
    },
  ];

  return (
    <section className="relative py-10 bg-[#020108]">
      <div className="max-w-5xl mx-auto px-6">
        {/* Title with lines */}
        <motion.div {...fadeUp} className="flex items-center justify-center gap-4 mb-8">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/10" />
          <h2 className="text-white text-lg md:text-xl font-bold whitespace-nowrap">Choisissez votre Capsule</h2>
          <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/10" />
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              {...fadeUp}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className={`relative rounded-2xl border ${plan.border} p-6 space-y-5`}
              style={{ background: plan.popular ? "linear-gradient(135deg, rgba(201,168,76,0.04) 0%, rgba(8,4,20,0.9) 100%)" : "rgba(8,4,20,0.8)" }}
            >
              {plan.popular && (
                <div className="absolute -top-3 right-5 px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider"
                  style={{ background: "linear-gradient(135deg, #c9a84c, #f0b429)", color: "black" }}>
                  Populaire
                </div>
              )}
              <div>
                <h3 className={`font-bold text-base ${plan.popular ? "text-[#c9a84c]" : "text-white"}`}>{plan.name}</h3>
                <p className="text-gray-500 text-[10px] mt-0.5">{plan.desc}</p>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-white text-4xl font-bold">{plan.price}</span>
                <span className="text-gray-500 text-sm">TND</span>
              </div>
              <ul className="space-y-2">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-gray-300 text-[11px]">
                    <Check className="w-3 h-3 text-[#c9a84c] flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/capsule/create"
                className={`flex items-center justify-center w-full py-3 rounded-xl text-xs font-bold transition-all ${
                  plan.popular ? "text-black" : "text-white border border-white/10 hover:border-white/20"
                }`}
                style={plan.popular ? { background: "linear-gradient(135deg, #c9a84c, #f0b429)" } : {}}>
                Choisir ce plan
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ──────────────────────────────────────────── */
function Footer() {
  return (
    <footer className="relative bg-[#020108] border-t border-white/[0.06] pt-14 pb-8">
      <div className="max-w-[1300px] mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c9a84c] to-[#f0b429] flex items-center justify-center">
                <Star className="w-4 h-4 text-black fill-black" />
              </div>
              <div>
                <div className="text-white font-bold text-sm leading-none">StarNomina</div>
                <div className="text-[#c9a84c]/40 text-[7px] tracking-[0.3em] uppercase leading-none mt-0.5">UN SOUVENIR ÉTERNEL</div>
              </div>
            </Link>
            <p className="text-gray-500 text-xs leading-relaxed">
              Offrez une étoile, préservez vos souvenirs dans une capsule temporelle liée au ciel.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">Navigation</h4>
            <ul className="space-y-2.5">
              {["Accueil", "Étoiles", "Capsules", "Ciel 3D", "Gift Box"].map(l => (
                <li key={l}><Link href="#" className="text-gray-500 text-xs hover:text-white transition-colors">{l}</Link></li>
              ))}
            </ul>
          </div>

          {/* Capsules */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">Capsules</h4>
            <ul className="space-y-2.5">
              {["Créer une capsule", "Nos formules", "Comment ça marche", "Sécurité", "FAQ"].map(l => (
                <li key={l}><Link href="#" className="text-gray-500 text-xs hover:text-white transition-colors">{l}</Link></li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">Contact</h4>
            <ul className="space-y-2.5">
              <li className="text-gray-500 text-xs">contact@starnomina.com</li>
              <li><Link href="/about" className="text-gray-500 text-xs hover:text-white transition-colors">À propos</Link></li>
              <li><Link href="#" className="text-gray-500 text-xs hover:text-white transition-colors">Mentions légales</Link></li>
              <li><Link href="#" className="text-gray-500 text-xs hover:text-white transition-colors">Politique de confidentialité</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/[0.06] pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-600 text-[11px]">© 2026 StarNomina. Tous droits réservés.</p>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-gray-600 text-[11px]">
              <Shield className="w-3 h-3" /> Paiement sécurisé
            </span>
            <span className="flex items-center gap-1.5 text-gray-600 text-[11px]">
              <Lock className="w-3 h-3" /> Données chiffrées
            </span>
            <span className="flex items-center gap-1.5 text-gray-600 text-[11px]">
              <Sparkles className="w-3 h-3 text-[#c9a84c]/30" /> Made in Tunisia
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── Page ────────────────────────────────────────────── */
export default function CapsuleLanding() {
  return (
    <div className="min-h-screen bg-[#020108] text-white overflow-x-hidden">
      <Navbar />
      <Hero />
      <HowItWorks />
      <MemoriesSection />
      <FeatureCards />
      <Pricing />
      <Footer />
    </div>
  );
}
