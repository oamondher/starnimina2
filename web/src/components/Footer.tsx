"use client";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

/* ── SVG social icons ── */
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
        <div className="grid md:grid-cols-5 gap-10 mb-14">
          {/* Brand + Social */}
          <div className="md:col-span-2 space-y-5">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="text-xl font-bold tracking-tight">
                <span className="text-gold">Star</span><span className="text-white/90">4you</span>
              </span>
              <span className="inline-flex items-center bg-[var(--gold-start)]/10 border border-[var(--gold-start)]/20 rounded-full px-2 py-0.5 text-[8px] font-bold text-[var(--gold-mid)] tracking-wider uppercase">TN</span>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed max-w-xs">
              {t("footer.desc")}
            </p>

            {/* Social icons */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                {t("footer.followUs")}
              </h4>
              <div className="flex items-center gap-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    className={`w-11 h-11 rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl flex items-center justify-center text-gray-400 transition-all duration-300 hover:scale-110 ${social.hoverColor}`}
                  >
                    <social.icon className="w-[18px] h-[18px]" />
                  </a>
                ))}
              </div>
            </div>

            {/* Contact email */}
            <a
              href="mailto:contact@starnomina.com"
              className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-yellow-400 transition-colors group"
            >
              <MailIcon className="w-4 h-4 group-hover:text-[var(--gold-mid)] transition-colors" />
              {t("footer.email")}
            </a>
          </div>



          {/* Information */}
          <div>
            <h4 className="font-semibold mb-4 text-white text-sm uppercase tracking-wider">
              {t("footer.info")}
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/about" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.about")}</Link></li>
              <li><Link href="/star-map" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.starMap")}</Link></li>
              <li><Link href="/lookup" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.lookup")}</Link></li>
              <li><Link href="/mobile" className="hover:text-[var(--gold-mid)] transition-colors duration-300">{t("footer.mobile")}</Link></li>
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
        </div>

        {/* ── Bottom bar ── */}
        <div className="border-t border-white/[0.04] pt-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-gray-600 text-sm">
            © {new Date().getFullYear()} Starnomina. {t("footer.rights")}
          </p>

          {/* Payment badges */}
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span className="text-gray-600 text-xs">{t("footer.payments")}</span>
            <div className="flex items-center gap-2">
              <span className="bg-white/[0.04] border border-white/[0.08] text-white/70 text-xs px-3 py-1.5 rounded-lg font-medium backdrop-blur-sm">Stripe</span>
              <span className="bg-blue-600/10 border border-blue-500/15 text-blue-300/80 text-xs px-3 py-1.5 rounded-lg font-medium backdrop-blur-sm">Visa</span>
              <span className="bg-orange-600/10 border border-orange-500/15 text-orange-300/80 text-xs px-3 py-1.5 rounded-lg font-medium backdrop-blur-sm">MC</span>
              <span className="bg-blue-700/10 border border-blue-600/15 text-blue-300/80 text-xs px-3 py-1.5 rounded-lg font-medium backdrop-blur-sm">PayPal</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
