"use client";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { useMemo } from "react";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.72a8.2 8.2 0 0 0 4.76 1.52V6.79a4.84 4.84 0 0 1-1-.1z" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.4 7.4H22l-6 4.6 2.3 7L12 16.4 5.7 21l2.3-7L2 9.4h7.6z" />
    </svg>
  );
}

function FooterStars() {
  const stars = useMemo(() =>
    Array.from({ length: 40 }, (_, i) => ({
      id: i,
      x: (i * 2.5 + (i * 17) % 100) % 100,
      y: (i * 3.7 + (i * 23) % 100) % 100,
      size: 0.5 + (i % 3) * 0.5,
      opacity: 0.15 + (i % 4) * 0.08,
    })),
  []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {stars.map(s => (
        <div
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            opacity: s.opacity,
          }}
        />
      ))}
    </div>
  );
}

export default function Footer() {
  const { t, dir } = useI18n();

  const socialLinks = [
    {
      name: "Instagram",
      href: "https://www.instagram.com/star4you.tn?igsh=MWthcHkxZXVmcXN2dg==",
      icon: InstagramIcon,
      gradient: "from-pink-500/20 to-purple-500/20",
      border: "hover:border-pink-400/40",
      text: "hover:text-pink-400",
    },
    {
      name: "Facebook",
      href: "https://facebook.com/star4you",
      icon: FacebookIcon,
      gradient: "from-blue-500/20 to-blue-600/20",
      border: "hover:border-blue-400/40",
      text: "hover:text-blue-400",
    },
    {
      name: "TikTok",
      href: "https://www.tiktok.com/@star4you36?_r=1&_t=ZS-94w7KX8iHQ1",
      icon: TikTokIcon,
      gradient: "from-cyan-500/20 to-teal-500/20",
      border: "hover:border-cyan-300/40",
      text: "hover:text-cyan-300",
    },
    {
      name: "WhatsApp",
      href: "https://wa.me/21658123456",
      icon: WhatsAppIcon,
      gradient: "from-emerald-500/20 to-green-500/20",
      border: "hover:border-emerald-400/40",
      text: "hover:text-emerald-400",
    },
  ];

  const navSections = [
    {
      title: t("footer.info"),
      links: [
        { href: "/guide/offrir-une-etoile", label: "Guide : offrir une étoile" },
        { href: "/about", label: t("footer.about") },
        { href: "/star-map", label: t("footer.starMap") },
        { href: "/lookup", label: t("footer.lookup") },
        { href: "/capsule", label: "Capsule Temporelle" },
        { href: "/sky-view", label: "Sky View" },
      ],
    },
    {
      title: t("footer.legal"),
      links: [
        { href: "/privacy", label: t("footer.privacy") },
        { href: "/terms", label: t("footer.terms") },
        { href: "/refunds", label: t("footer.refunds") },
        { href: "/contact", label: t("footer.contact") },
      ],
    },
    {
      title: "Support",
      links: [
        { href: "/contact", label: "Centre d’aide" },
        { href: "https://wa.me/21658123456", label: "WhatsApp", external: true },
        { href: "/dashboard/capsules", label: "Mon compte" },
      ],
    },
  ];

  return (
    <footer
      className="relative z-10 mt-8 overflow-hidden"
      dir={dir}
    >
      {/* ── Cosmic background ── */}
      <div className="absolute inset-0" style={{
        background: "linear-gradient(180deg, #030014 0%, #05001a 30%, #080020 60%, #030014 100%)",
      }} />
      <FooterStars />

      {/* ── Nebula glow effects ── */}
      <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full pointer-events-none" style={{
        background: "radial-gradient(circle, rgba(107,63,160,0.08) 0%, transparent 70%)",
        filter: "blur(60px)",
      }} />
      <div className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full pointer-events-none" style={{
        background: "radial-gradient(circle, rgba(201,168,76,0.06) 0%, transparent 70%)",
        filter: "blur(50px)",
      }} />

      {/* ── Top separator — animated gold line ── */}
      <div className="relative">
        <div className="h-px w-full" style={{
          background: "linear-gradient(90deg, transparent 0%, rgba(201,168,76,0.0) 10%, rgba(201,168,76,0.4) 30%, rgba(240,215,140,0.6) 50%, rgba(201,168,76,0.4) 70%, rgba(201,168,76,0.0) 90%, transparent 100%)",
        }} />
        <div className="absolute top-0 inset-x-0 h-20 pointer-events-none" style={{
          background: "linear-gradient(180deg, rgba(201,168,76,0.04) 0%, transparent 100%)",
        }} />
      </div>

      {/* ── CTA Banner ── */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 pt-16 pb-10">
        <div className="relative rounded-2xl overflow-hidden mb-16" style={{
          background: "linear-gradient(135deg, rgba(201,168,76,0.08) 0%, rgba(107,63,160,0.06) 50%, rgba(201,168,76,0.04) 100%)",
        }}>
          <div className="absolute inset-0 rounded-2xl" style={{
            border: "1px solid rgba(201,168,76,0.15)",
          }} />
          <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full pointer-events-none" style={{
            background: "radial-gradient(circle, rgba(201,168,76,0.1) 0%, transparent 70%)",
          }} />
          <div className="relative flex flex-col md:flex-row items-center justify-between gap-6 px-8 py-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{
                background: "linear-gradient(135deg, rgba(201,168,76,0.15) 0%, rgba(201,168,76,0.05) 100%)",
                border: "1px solid rgba(201,168,76,0.2)",
              }}>
                <StarIcon className="w-5 h-5 text-[#c9a84c]" />
              </div>
              <div>
                <h3 className="text-white font-bold text-lg tracking-wide">Nommez votre étoile</h3>
                <p className="text-gray-400 text-sm mt-0.5">Un cadeau unique inscrit dans l&apos;univers</p>
              </div>
            </div>
            <Link
              href="/#packages"
              className="group relative px-8 py-3 rounded-xl text-sm font-bold text-black overflow-hidden transition-all duration-500 hover:scale-[1.03]"
              style={{ background: "linear-gradient(135deg, #c9a84c 0%, #f0d78c 50%, #c9a84c 100%)" }}
            >
              <span className="relative z-10 flex items-center gap-2">
                Découvrir les offres
                <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </span>
            </Link>
          </div>
        </div>

        {/* ── Main grid ── */}
        <div className="grid grid-cols-2 md:grid-cols-12 gap-10 md:gap-8 mb-16">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-4 space-y-6">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="relative w-9 h-9 rounded-lg flex items-center justify-center overflow-hidden" style={{
                background: "linear-gradient(135deg, rgba(201,168,76,0.15) 0%, rgba(107,63,160,0.1) 100%)",
                border: "1px solid rgba(201,168,76,0.25)",
              }}>
                <StarIcon className="w-4 h-4 text-[#c9a84c]" />
              </div>
              <span className="text-2xl font-bold tracking-tight">
                <span style={{ background: "linear-gradient(135deg, #c9a84c, #f0d78c)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Star</span>
                <span className="text-white/90">Nomina</span>
              </span>
            </Link>

            <p className="text-gray-500 text-sm leading-relaxed max-w-xs">
              {t("footer.desc")}
            </p>

            {/* Social icons */}
            <div className="space-y-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gray-600">
                {t("footer.followUs")}
              </p>
              <div className="flex items-center gap-2">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    className={`group/icon relative w-11 h-11 rounded-xl border border-white/[0.06] flex items-center justify-center text-gray-500 transition-all duration-500 hover:scale-110 hover:-translate-y-0.5 ${social.border} ${social.text}`}
                    style={{ background: "rgba(255,255,255,0.02)" }}
                  >
                    <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${social.gradient} opacity-0 group-hover/icon:opacity-100 transition-opacity duration-500`} />
                    <social.icon className="relative z-10 w-[17px] h-[17px]" />
                  </a>
                ))}
              </div>
            </div>

            {/* Contact */}
            <a
              href="mailto:contact@starnomina.com"
              className="group inline-flex items-center gap-2.5 text-sm text-gray-500 hover:text-[#c9a84c] transition-all duration-300"
            >
              <div className="w-8 h-8 rounded-lg border border-white/[0.06] flex items-center justify-center group-hover:border-[#c9a84c]/30 transition-colors" style={{ background: "rgba(255,255,255,0.02)" }}>
                <MailIcon className="w-3.5 h-3.5" />
              </div>
              <span>{t("footer.email")}</span>
            </a>
          </div>

          {/* Nav columns */}
          {navSections.map((section) => (
            <div key={section.title} className="col-span-1 md:col-span-2 md:col-start-auto">
              <h4 className="text-[10px] font-bold uppercase tracking-[0.25em] text-gray-400 mb-5 pb-2 border-b border-white/[0.04]">
                {section.title}
              </h4>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.href + link.label}>
                    {"external" in link && link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center gap-2 text-[13px] text-gray-500 hover:text-white transition-all duration-300"
                      >
                        <span className="w-1 h-1 rounded-full bg-gray-700 group-hover:bg-[#c9a84c] group-hover:shadow-[0_0_6px_rgba(201,168,76,0.5)] transition-all duration-300" />
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="group flex items-center gap-2 text-[13px] text-gray-500 hover:text-white transition-all duration-300"
                      >
                        <span className="w-1 h-1 rounded-full bg-gray-700 group-hover:bg-[#c9a84c] group-hover:shadow-[0_0_6px_rgba(201,168,76,0.5)] transition-all duration-300" />
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ── Bottom bar ── */}
        <div className="relative">
          <div className="h-px w-full mb-8" style={{
            background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.04) 20%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.04) 80%, transparent 100%)",
          }} />

          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
              <p className="text-gray-600 text-xs tracking-wide">
                © {new Date().getFullYear()} StarNomina. {t("footer.rights")}
              </p>
            </div>

            {/* Payment methods */}
            <div className="flex items-center gap-4">
              <span className="text-gray-700 text-[10px] uppercase tracking-widest">{t("footer.payments")}</span>
              <div className="flex items-center gap-1.5">
                {[
                  { label: t("footer.cod"), style: { background: "rgba(16,185,129,0.06)", borderColor: "rgba(16,185,129,0.15)", color: "rgba(110,231,183,0.8)" } },
                  { label: "Flouci", style: { background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.6)" } },
                  { label: "D17", style: { background: "rgba(249,115,22,0.06)", borderColor: "rgba(249,115,22,0.15)", color: "rgba(253,186,116,0.8)" } },
                  { label: t("footer.transfer"), style: { background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.6)" } },
                ].map((pm) => (
                  <span
                    key={pm.label}
                    className="text-[11px] px-3 py-1 rounded-md font-medium border"
                    style={pm.style}
                  >
                    {pm.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
