"use client";
import Link from "next/link";
import Logo from "@/components/Logo";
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
      href: "https://instagram.com/star4you",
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
      href: "https://tiktok.com/@star4you",
      icon: TikTokIcon,
      hoverColor: "hover:text-cyan-300 hover:border-cyan-300/40 hover:bg-cyan-300/10",
    },
  ];

  return (
    <footer
      className="relative z-10 border-t border-yellow-400/10 bg-gradient-to-b from-[#060612]/95 via-[#080818]/98 to-[#040410] backdrop-blur-md mt-8"
      dir={dir}
    >
      {/* ── Decorative top border glow ── */}
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-yellow-400/30 to-transparent" />
      <div className="absolute top-0 inset-x-0 h-8 bg-gradient-to-b from-yellow-400/[0.03] to-transparent pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 pt-16 pb-8">
        {/* ── Main grid ── */}
        <div className="grid md:grid-cols-5 gap-10 mb-14">
          {/* Brand + Social */}
          <div className="md:col-span-2 space-y-5">
            <Link href="/" className="flex items-center gap-3 group">
              <img src="/media/logo4you.png" alt="Star4you" className="h-9 w-auto" />
              <span className="text-xl font-bold bg-gradient-to-r from-yellow-200 to-yellow-400 bg-clip-text text-transparent group-hover:from-yellow-300 group-hover:to-yellow-500 transition-all">
                Star4you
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
              <div className="flex items-center gap-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    className={`w-10 h-10 rounded-xl border border-white/10 bg-white/[0.03] flex items-center justify-center text-gray-400 transition-all duration-300 ${social.hoverColor}`}
                  >
                    <social.icon className="w-[18px] h-[18px]" />
                  </a>
                ))}
              </div>
            </div>

            {/* Contact email */}
            <a
              href="mailto:contact@starnomina.tn"
              className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-yellow-400 transition-colors group"
            >
              <MailIcon className="w-4 h-4 group-hover:text-yellow-400 transition-colors" />
              {t("footer.email")}
            </a>
          </div>

          {/* Packages */}
          <div>
            <h4 className="font-semibold mb-4 text-white text-sm uppercase tracking-wider">
              {t("footer.packages")}
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li>
                <Link href="/order?package=standard" className="hover:text-yellow-400 transition-colors">
                  {t("pkg.standard.name")}
                </Link>
              </li>
              <li>
                <Link href="/order?package=constellation" className="hover:text-yellow-400 transition-colors">
                  {t("pkg.constellation.name")}
                </Link>
              </li>
              <li>
                <Link href="/order?package=binary" className="hover:text-yellow-400 transition-colors">
                  {t("pkg.binary.name")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Information */}
          <div>
            <h4 className="font-semibold mb-4 text-white text-sm uppercase tracking-wider">
              {t("footer.info")}
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/about" className="hover:text-yellow-400 transition-colors">{t("footer.about")}</Link></li>
              <li><Link href="/star-map" className="hover:text-yellow-400 transition-colors">{t("footer.starMap")}</Link></li>
              <li><Link href="/lookup" className="hover:text-yellow-400 transition-colors">{t("footer.lookup")}</Link></li>
              <li><Link href="/mobile" className="hover:text-yellow-400 transition-colors">{t("footer.mobile")}</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold mb-4 text-white text-sm uppercase tracking-wider">
              {t("footer.legal")}
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/privacy" className="hover:text-yellow-400 transition-colors">{t("footer.privacy")}</Link></li>
              <li><Link href="/terms" className="hover:text-yellow-400 transition-colors">{t("footer.terms")}</Link></li>
              <li><Link href="/refunds" className="hover:text-yellow-400 transition-colors">{t("footer.refunds")}</Link></li>
              <li><Link href="/contact" className="hover:text-yellow-400 transition-colors">{t("footer.contact")}</Link></li>
            </ul>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="border-t border-white/[0.06] pt-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-gray-500 text-sm">
            © {new Date().getFullYear()} Star4you. {t("footer.rights")}
          </p>

          {/* Payment badges */}
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span className="text-gray-500 text-xs">{t("footer.payments")}</span>
            <div className="flex items-center gap-2">
              <span className="bg-white/[0.06] border border-white/10 text-white text-xs px-3 py-1.5 rounded-lg font-medium">Stripe</span>
              <span className="bg-blue-600/15 border border-blue-500/20 text-blue-300 text-xs px-3 py-1.5 rounded-lg font-medium">Visa</span>
              <span className="bg-orange-600/15 border border-orange-500/20 text-orange-300 text-xs px-3 py-1.5 rounded-lg font-medium">MC</span>
              <span className="bg-blue-700/15 border border-blue-600/20 text-blue-300 text-xs px-3 py-1.5 rounded-lg font-medium">PayPal</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
