"use client";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

export default function Footer() {
  const { t, dir } = useI18n();

  const socialLinks = [
    {
      name: "Instagram",
      href: "https://www.instagram.com/star4you.tn?igsh=MWthcHkxZXVmcXN2dg==",
      icon: InstagramIcon,
      hoverColor: "hover:text-pink-400 hover:border-pink-400/40 hover:bg-pink-400/10",
    },
    {
      name: "Facebook",
      href: "https://facebook.com/star4you",
      icon: FacebookIcon,
      hoverColor: "hover:text-blue-400 hover:border-blue-400/40 hover:bg-blue-400/10",
    },
    {
      name: "TikTok",
      href: "https://www.tiktok.com/@star4you36?_r=1&_t=ZS-94w7KX8iHQ1",
      icon: TikTokIcon,
      hoverColor: "hover:text-cyan-300 hover:border-cyan-300/40 hover:bg-cyan-300/10",
    },
    {
      name: "WhatsApp",
      href: "https://wa.me/21658123456",
      icon: WhatsAppIcon,
      hoverColor: "hover:text-emerald-400 hover:border-emerald-400/40 hover:bg-emerald-400/10",
    },
  ];

  return (
    <footer
      className="relative z-10 border-t border-[var(--gold-start)]/[0.08] bg-gradient-to-b from-[#060B18]/95 via-[#080c1e]/98 to-[#040410] backdrop-blur-xl mt-8"
      dir={dir}
    >
      {/* ── Decorative top border glow ── */}
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[var(--gold-start)]/30 to-transparent" />
      <div className="absolute top-0 inset-x-0 h-12 bg-gradient-to-b from-[var(--gold-start)]/[0.03] to-transparent pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 pt-16 pb-8">
        {/* ── Main grid ── */}
        <div className="grid md:grid-cols-4 gap-10 mb-14">
          {/* Brand + Social */}
          <div className="md:col-span-1 space-y-5">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="text-xl font-bold tracking-tight">
                <span className="text-gold">Star</span><span className="text-white/90">Nomina</span>
              </span>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed max-w-xs">
              {t("footer.desc")}
            </p>

            {/* Social icons */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                {t("footer.followUs")}
              </h4>
              <div className="flex items-center gap-2.5">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    className={`w-10 h-10 rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl flex items-center justify-center text-gray-400 transition-all duration-300 hover:scale-110 ${social.hoverColor}`}
                  >
                    <social.icon className="w-[16px] h-[16px]" />
                  </a>
                ))}
              </div>
            </div>

            {/* Contact */}
            <div className="space-y-2">
              <a
                href="mailto:contact@starnomina.com"
                className="flex items-center gap-2 text-sm text-gray-400 hover:text-[var(--gold-mid)] transition-colors"
              >
                <MailIcon className="w-4 h-4" />
                {t("footer.email")}
              </a>
            </div>
          </div>

          {/* Products */}
          <div>
            <h4 className="font-semibold mb-4 text-white text-sm uppercase tracking-wider">
              {t("footer.info")}
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/about" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.about")}</Link></li>
              <li><Link href="/star-map" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.starMap")}</Link></li>
              <li><Link href="/lookup" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.lookup")}</Link></li>
              <li><Link href="/capsule" className="hover:text-[var(--gold-mid)] transition-colors duration-300">Capsule Temporelle</Link></li>
              <li><Link href="/sky-view" className="hover:text-[var(--gold-mid)] transition-colors duration-300">Sky View</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold mb-4 text-white text-sm uppercase tracking-wider">
              {t("footer.legal")}
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/privacy" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.privacy")}</Link></li>
              <li><Link href="/terms" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.terms")}</Link></li>
              <li><Link href="/refunds" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.refunds")}</Link></li>
              <li><Link href="/contact" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.contact")}</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold mb-4 text-white text-sm uppercase tracking-wider">
              Support
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/contact" className="hover:text-[var(--gold-mid)] transition-colors duration-300">Centre d&apos;aide</Link></li>
              <li>
                <a href="https://wa.me/21658123456" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--gold-mid)] transition-colors duration-300">
                  WhatsApp
                </a>
              </li>
              <li><Link href="/dashboard/capsules" className="hover:text-[var(--gold-mid)] transition-colors duration-300">Mon compte</Link></li>
            </ul>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="border-t border-white/[0.04] pt-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-gray-600 text-sm">
            © {new Date().getFullYear()} StarNomina. {t("footer.rights")}
          </p>

          {/* Payment badges */}
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span className="text-gray-600 text-xs">{t("footer.payments")}</span>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-600/10 border border-emerald-500/15 text-emerald-300/80 text-xs px-3 py-1.5 rounded-lg font-medium backdrop-blur-sm">{t("footer.cod")}</span>
              <span className="bg-white/[0.04] border border-white/[0.08] text-white/70 text-xs px-3 py-1.5 rounded-lg font-medium backdrop-blur-sm">Flouci</span>
              <span className="bg-orange-500/10 border border-orange-500/15 text-orange-300/80 text-xs px-3 py-1.5 rounded-lg font-medium backdrop-blur-sm">D17</span>
              <span className="bg-white/[0.04] border border-white/[0.08] text-white/70 text-xs px-3 py-1.5 rounded-lg font-medium backdrop-blur-sm">{t("footer.transfer")}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
