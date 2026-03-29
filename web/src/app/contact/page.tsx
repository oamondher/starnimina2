"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, MessageSquare, Clock, MapPin, Send, Phone, Sparkles, CheckCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

/* ─────────── CONTACT INFO ─────────── */

interface ContactMethod {
  icon: React.ElementType;
  title: { en: string; fr: string; ar: string };
  value: { en: string; fr: string; ar: string };
  detail: { en: string; fr: string; ar: string };
  href?: string;
  color: string;
}

const CONTACT_METHODS: ContactMethod[] = [
  {
    icon: Mail,
    title: { en: "Email Us", fr: "Envoyez-nous un email", ar: "راسلنا" },
    value: { en: "contact@starnomina.tn", fr: "contact@starnomina.tn", ar: "contact@starnomina.tn" },
    detail: { en: "We respond within 24–48 hours", fr: "Nous répondons sous 24 à 48 heures", ar: "نرد خلال 24-48 ساعة" },
    href: "mailto:contact@starnomina.tn",
    color: "from-yellow-400/20 to-amber-400/10 border-yellow-400/20",
  },
  {
    icon: MessageSquare,
    title: { en: "Social Media", fr: "Réseaux sociaux", ar: "وسائل التواصل" },
    value: { en: "@star4you.tn", fr: "@star4you.tn", ar: "@star4you.tn" },
    detail: { en: "DM us on Instagram or Facebook", fr: "Envoyez-nous un DM sur Instagram ou Facebook", ar: "أرسل لنا رسالة على إنستغرام أو فيسبوك" },
    href: "https://www.instagram.com/star4you.tn",
    color: "from-pink-400/20 to-rose-400/10 border-pink-400/20",
  },
  {
    icon: Clock,
    title: { en: "Business Hours", fr: "Heures de travail", ar: "ساعات العمل" },
    value: { en: "Mon – Sat: 9AM – 6PM", fr: "Lun – Sam : 9h – 18h", ar: "الإثنين – السبت: 9 ص – 6 م" },
    detail: { en: "Tunisia Time (CET)", fr: "Heure de Tunisie (CET)", ar: "توقيت تونس (CET)" },
    color: "from-blue-400/20 to-cyan-400/10 border-blue-400/20",
  },
  {
    icon: MapPin,
    title: { en: "Location", fr: "Emplacement", ar: "الموقع" },
    value: { en: "Tunis, Tunisia", fr: "Tunis, Tunisie", ar: "تونس العاصمة، تونس" },
    detail: { en: "Serving customers worldwide 🌍", fr: "Au service de clients dans le monde entier 🌍", ar: "نخدم عملاء حول العالم 🌍" },
    color: "from-emerald-400/20 to-green-400/10 border-emerald-400/20",
  },
];

const FAQ_ITEMS = [
  {
    q: { en: "How long does it take to receive my certificate?", fr: "Combien de temps pour recevoir mon certificat ?", ar: "كم يستغرق وصول شهادتي؟" },
    a: { en: "Digital certificates are generated instantly after payment confirmation. You'll receive an email with download links within minutes.", fr: "Les certificats numériques sont générés instantanément après confirmation du paiement. Vous recevrez un e-mail avec les liens de téléchargement en quelques minutes.", ar: "يتم إنشاء الشهادات الرقمية فوراً بعد تأكيد الدفع. ستتلقى بريداً إلكترونياً مع روابط التحميل في غضون دقائق." },
  },
  {
    q: { en: "Can I change the star name after purchase?", fr: "Puis-je changer le nom de l'étoile après l'achat ?", ar: "هل يمكنني تغيير اسم النجمة بعد الشراء؟" },
    a: { en: "Name changes are possible within 48 hours of purchase. Contact us with your order number and we'll help you update it.", fr: "Les changements de nom sont possibles dans les 48 heures suivant l'achat. Contactez-nous avec votre numéro de commande.", ar: "تغيير الاسم ممكن خلال 48 ساعة من الشراء. تواصل معنا مع رقم طلبك وسنساعدك في تحديثه." },
  },
  {
    q: { en: "Is this an official astronomical registration?", fr: "Est-ce un enregistrement astronomique officiel ?", ar: "هل هذا تسجيل فلكي رسمي؟" },
    a: { en: "Star4you provides a symbolic, commemorative naming experience. It is not recognized by the IAU. The star coordinates are real and based on the HYG/Hipparcos astronomical catalog.", fr: "Star4you offre une expérience symbolique et commémorative. Elle n'est pas reconnue par l'UAI. Les coordonnées sont réelles et basées sur le catalogue HYG/Hipparcos.", ar: "Star4you تقدم تجربة تسمية رمزية وتذكارية. ليست معترف بها من الاتحاد الفلكي الدولي. الإحداثيات حقيقية ومبنية على كتالوج HYG/Hipparcos." },
  },
  {
    q: { en: "How can I request a refund?", fr: "Comment demander un remboursement ?", ar: "كيف يمكنني طلب استرداد؟" },
    a: { en: "Refund requests can be submitted within 14 days of purchase for eligible cases. Email us at contact@starnomina.tn with your order number.", fr: "Les demandes de remboursement peuvent être soumises dans les 14 jours suivant l'achat. Envoyez un e-mail à contact@starnomina.tn avec votre numéro de commande.", ar: "يمكن تقديم طلبات الاسترداد خلال 14 يوماً من الشراء للحالات المؤهلة. راسلنا على contact@starnomina.tn مع رقم طلبك." },
  },
];

/* ─────────── CONTACT FORM ─────────── */

function ContactForm({ l }: { l: "en" | "fr" | "ar" }) {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });

  const labels = {
    en: { name: "Full Name", email: "Email Address", subject: "Subject", message: "Your Message", send: "Send Message", sent: "Message Sent!", sentDesc: "We'll get back to you within 24–48 hours." },
    fr: { name: "Nom complet", email: "Adresse e-mail", subject: "Sujet", message: "Votre message", send: "Envoyer le message", sent: "Message envoyé !", sentDesc: "Nous vous répondrons sous 24 à 48 heures." },
    ar: { name: "الاسم الكامل", email: "البريد الإلكتروني", subject: "الموضوع", message: "رسالتك", send: "إرسال الرسالة", sent: "تم إرسال الرسالة!", sentDesc: "سنرد عليك خلال 24-48 ساعة." },
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Open mailto with form data
    const mailtoUrl = `mailto:contact@starnomina.tn?subject=${encodeURIComponent(form.subject || "Star4you Contact")}&body=${encodeURIComponent(`Name: ${form.name}\nEmail: ${form.email}\n\n${form.message}`)}`;
    window.open(mailtoUrl, "_blank");
    setSent(true);
    setTimeout(() => setSent(false), 5000);
  };

  if (sent) {
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-16 space-y-4">
        <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-emerald-400/20 to-green-400/10 border border-emerald-400/30 flex items-center justify-center">
          <CheckCircle className="w-10 h-10 text-emerald-400" />
        </div>
        <h3 className="text-2xl font-bold text-white font-playfair">{labels[l].sent}</h3>
        <p className="text-gray-400">{labels[l].sentDesc}</p>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">{labels[l].name}</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-400/40 focus:bg-white/[0.06] transition-all"
            placeholder="John Doe"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">{labels[l].email}</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-400/40 focus:bg-white/[0.06] transition-all"
            placeholder="you@example.com"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">{labels[l].subject}</label>
        <input
          type="text"
          required
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-400/40 focus:bg-white/[0.06] transition-all"
          placeholder={l === "ar" ? "موضوع رسالتك" : l === "fr" ? "Objet de votre message" : "What's this about?"}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">{labels[l].message}</label>
        <textarea
          required
          rows={5}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-400/40 focus:bg-white/[0.06] transition-all resize-none"
          placeholder={l === "ar" ? "اكتب رسالتك هنا..." : l === "fr" ? "Écrivez votre message ici..." : "Write your message here..."}
        />
      </div>
      <button
        type="submit"
        className="w-full sm:w-auto bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3.5 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.3)] transition-all flex items-center justify-center gap-2 group"
      >
        <Send className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        {labels[l].send}
      </button>
    </form>
  );
}

/* ─────────── PAGE ─────────── */

export default function ContactPage() {
  const { lang, dir } = useI18n();
  const l = lang === "ar" ? "ar" : lang === "fr" ? "fr" : "en";

  const hero = {
    en: { badge: "We're Here to Help", title: "Contact Us", subtitle: "Have a question, feedback, or just want to say hello? We'd love to hear from you. Reach out through any of the channels below." },
    fr: { badge: "Nous sommes là pour vous aider", title: "Contactez-nous", subtitle: "Vous avez une question, un commentaire ou vous voulez simplement dire bonjour ? Nous adorerions avoir de vos nouvelles." },
    ar: { badge: "نحن هنا لمساعدتك", title: "تواصل معنا", subtitle: "هل لديك سؤال أو ملاحظة أو تريد فقط إلقاء التحية؟ يسعدنا سماعك." },
  };

  const faqTitle = {
    en: "Frequently Asked Questions",
    fr: "Questions fréquemment posées",
    ar: "الأسئلة الشائعة",
  };

  return (
    <main className="relative min-h-screen bg-[#060612] overflow-x-hidden" dir={dir}>
      <StarField />
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative pt-32 pb-16 px-4 text-center">
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-gradient-to-b from-yellow-400/[0.06] to-transparent rounded-full blur-3xl pointer-events-none" />

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <div className="inline-flex items-center gap-2 border border-yellow-400/20 bg-yellow-400/[0.06] rounded-full px-4 py-1.5 mb-6">
            <Sparkles className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-300 text-sm font-medium">{hero[l].badge}</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold font-playfair mb-4">
            <span className="bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-400 bg-clip-text text-transparent">
              {hero[l].title}
            </span>
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto text-lg leading-relaxed">{hero[l].subtitle}</p>
        </motion.div>
      </section>

      {/* ── Contact Cards ── */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CONTACT_METHODS.map((method, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
            >
              {method.href ? (
                <a href={method.href} target="_blank" rel="noopener noreferrer" className="block h-full">
                  <ContactCard method={method} l={l} />
                </a>
              ) : (
                <ContactCard method={method} l={l} />
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Form & FAQ side-by-side ── */}
      <section className="max-w-5xl mx-auto px-4 pb-20">
        <div className="grid lg:grid-cols-5 gap-10">
          {/* Form: 3/5 */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-3"
          >
            <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent backdrop-blur-sm p-6 md:p-8">
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-yellow-400/20 to-transparent" />
              <h2 className="text-2xl font-bold text-white font-playfair mb-6 flex items-center gap-3">
                <Mail className="w-6 h-6 text-yellow-400" />
                {l === "ar" ? "أرسل لنا رسالة" : l === "fr" ? "Envoyez-nous un message" : "Send Us a Message"}
              </h2>
              <ContactForm l={l} />
            </div>
          </motion.div>

          {/* FAQ: 2/5 */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-2 space-y-4"
          >
            <h2 className="text-xl font-bold text-white font-playfair mb-2">{faqTitle[l]}</h2>
            {FAQ_ITEMS.map((item, i) => (
              <div key={i} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 hover:border-white/[0.12] transition-all">
                <h3 className="text-white font-semibold text-sm mb-2">{item.q[l]}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{item.a[l]}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

/* ── Contact Card Component ── */
function ContactCard({ method, l }: { method: ContactMethod; l: "en" | "fr" | "ar" }) {
  return (
    <div className={`group h-full rounded-2xl border bg-gradient-to-b ${method.color} p-5 hover:scale-[1.02] transition-all duration-300 cursor-pointer`}>
      <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center mb-4 group-hover:bg-white/[0.1] transition-colors">
        <method.icon className="w-5 h-5 text-yellow-400" />
      </div>
      <h3 className="text-white font-semibold text-sm mb-1">{method.title[l]}</h3>
      <p className="text-yellow-300 text-sm font-medium mb-1">{method.value[l]}</p>
      <p className="text-gray-400 text-xs">{method.detail[l]}</p>
    </div>
  );
}
