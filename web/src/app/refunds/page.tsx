"use client";
import { motion } from "framer-motion";
import { RefreshCw, Shield, Clock, CheckCircle, XCircle, HelpCircle, Mail, AlertTriangle, CreditCard } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

/* ─────────── CONTENT ─────────── */

interface Section {
  icon: React.ElementType;
  title: { en: string; fr: string; ar: string };
  content: { en: string[]; fr: string[]; ar: string[] };
}

const SECTIONS: Section[] = [
  {
    icon: Shield,
    title: {
      en: "1. Refund Policy Overview",
      fr: "1. Aperçu de la politique de remboursement",
      ar: "1. نظرة عامة على سياسة الاسترداد",
    },
    content: {
      en: [
        "At StarNomina, we want you to be completely satisfied with your purchase. We understand that sometimes circumstances may require a refund request.",
        "Due to the digital and personalized nature of our star-naming products (certificates, star maps, registry entries), all sales are generally considered final.",
        "However, we offer a 14-day refund window for eligible cases as described below.",
      ],
      fr: [
        "Chez StarNomina, nous souhaitons que vous soyez entièrement satisfait de votre achat. Nous comprenons que parfois les circonstances peuvent nécessiter une demande de remboursement.",
        "En raison de la nature numérique et personnalisée de nos produits de nomination d'étoiles (certificats, cartes stellaires, entrées de registre), toutes les ventes sont généralement considérées comme finales.",
        "Cependant, nous offrons une fenêtre de remboursement de 14 jours pour les cas éligibles décrits ci-dessous.",
      ],
      ar: [
        "في StarNomina، نريد أن تكون راضياً تماماً عن مشترياتك. نتفهم أن الظروف قد تستدعي أحياناً طلب استرداد.",
        "نظراً للطبيعة الرقمية والمخصصة لمنتجات تسمية النجوم لدينا (الشهادات، خرائط النجوم، إدخالات السجل)، تعتبر جميع المبيعات نهائية بشكل عام.",
        "ومع ذلك، نقدم نافذة استرداد مدتها 14 يوماً للحالات المؤهلة كما هو موضح أدناه.",
      ],
    },
  },
  {
    icon: CheckCircle,
    title: {
      en: "2. Eligible Refund Cases",
      fr: "2. Cas de remboursement éligibles",
      ar: "2. حالات الاسترداد المؤهلة",
    },
    content: {
      en: [
        "Refunds may be granted within 14 days of purchase in the following situations:",
        "• Technical Failure: If you are unable to access your star registration, certificate, or digital deliverables due to a technical issue on our end.",
        "• Duplicate Order: If you accidentally placed the same order twice, we'll refund the duplicate.",
        "• Service Not Delivered: If your order was confirmed but you did not receive your digital products within the promised timeframe.",
        "• Incorrect Information: If we made an error in your star registration details (wrong name, coordinates, etc.) and are unable to correct it.",
        "Each case is reviewed individually by our support team within 3 business days.",
      ],
      fr: [
        "Les remboursements peuvent être accordés dans les 14 jours suivant l'achat dans les situations suivantes :",
        "• Défaillance technique : Si vous ne pouvez pas accéder à votre enregistrement d'étoile, certificat ou produits numériques en raison d'un problème technique de notre côté.",
        "• Commande en double : Si vous avez accidentellement passé la même commande deux fois, nous rembourserons le doublon.",
        "• Service non livré : Si votre commande a été confirmée mais que vous n'avez pas reçu vos produits numériques dans le délai promis.",
        "• Informations incorrectes : Si nous avons commis une erreur dans les détails d'enregistrement de votre étoile et que nous ne pouvons pas la corriger.",
        "Chaque cas est examiné individuellement par notre équipe de support dans un délai de 3 jours ouvrables.",
      ],
      ar: [
        "يمكن منح استرداد خلال 14 يوماً من الشراء في الحالات التالية:",
        "• عطل تقني: إذا لم تتمكن من الوصول إلى تسجيل نجمتك أو شهادتك أو منتجاتك الرقمية بسبب مشكلة تقنية من جانبنا.",
        "• طلب مكرر: إذا قمت بطريق الخطأ بتقديم نفس الطلب مرتين، سنسترد المبلغ المكرر.",
        "• عدم تسليم الخدمة: إذا تم تأكيد طلبك لكنك لم تتلقَ منتجاتك الرقمية في الإطار الزمني الموعود.",
        "• معلومات غير صحيحة: إذا ارتكبنا خطأ في تفاصيل تسجيل نجمتك ولم نتمكن من تصحيحه.",
        "يتم مراجعة كل حالة على حدة من قبل فريق الدعم لدينا خلال 3 أيام عمل.",
      ],
    },
  },
  {
    icon: XCircle,
    title: {
      en: "3. Non-Refundable Cases",
      fr: "3. Cas non remboursables",
      ar: "3. الحالات غير القابلة للاسترداد",
    },
    content: {
      en: [
        "The following situations are generally not eligible for refunds:",
        "• Change of mind after purchase — since products are digitally generated and personalized immediately.",
        "• Misunderstanding of the service — StarNomina is a symbolic/commemorative star-naming experience, not an official IAU registration.",
        "• Inability to observe the star due to weather, light pollution, or location — these are factors outside our control.",
        "• Requests made after the 14-day refund window has passed.",
        "• Promotional or discounted orders, unless otherwise stated in the promotion terms.",
      ],
      fr: [
        "Les situations suivantes ne sont généralement pas éligibles au remboursement :",
        "• Changement d'avis après l'achat — les produits sont numériquement générés et personnalisés immédiatement.",
        "• Malentendu sur le service — StarNomina est une expérience symbolique de nomination d'étoiles, pas un enregistrement officiel de l'UAI.",
        "• Impossibilité d'observer l'étoile en raison de la météo, de la pollution lumineuse ou de l'emplacement.",
        "• Demandes faites après la fenêtre de remboursement de 14 jours.",
        "• Commandes promotionnelles ou à prix réduit, sauf indication contraire dans les conditions de la promotion.",
      ],
      ar: [
        "الحالات التالية غير مؤهلة عموماً للاسترداد:",
        "• تغيير الرأي بعد الشراء — حيث يتم إنشاء المنتجات رقمياً وتخصيصها فوراً.",
        "• سوء فهم الخدمة — StarNomina تجربة رمزية لتسمية النجوم وليست تسجيلاً رسمياً للاتحاد الفلكي الدولي.",
        "• عدم القدرة على رصد النجمة بسبب الطقس أو التلوث الضوئي أو الموقع — هذه عوامل خارجة عن سيطرتنا.",
        "• الطلبات المقدمة بعد انتهاء فترة الاسترداد البالغة 14 يوماً.",
        "• الطلبات الترويجية أو المخفضة، ما لم يُنص على خلاف ذلك في شروط العرض.",
      ],
    },
  },
  {
    icon: Clock,
    title: {
      en: "4. How to Request a Refund",
      fr: "4. Comment demander un remboursement",
      ar: "4. كيفية طلب استرداد",
    },
    content: {
      en: [
        "To request a refund, follow these steps:",
        "• Send an email to contact@starnomina.com with the subject line \"Refund Request\".",
        "• Include your order number (found in your confirmation email).",
        "• Describe the reason for your refund request in detail.",
        "• Include any relevant screenshots or documentation.",
        "Our support team will review your request and respond within 3 business days with a decision.",
      ],
      fr: [
        "Pour demander un remboursement, suivez ces étapes :",
        "• Envoyez un e-mail à contact@starnomina.com avec l'objet « Demande de remboursement ».",
        "• Incluez votre numéro de commande (trouvé dans votre e-mail de confirmation).",
        "• Décrivez en détail la raison de votre demande de remboursement.",
        "• Joignez toute capture d'écran ou documentation pertinente.",
        "Notre équipe de support examinera votre demande et répondra dans un délai de 3 jours ouvrables.",
      ],
      ar: [
        "لطلب استرداد، اتبع هذه الخطوات:",
        "• أرسل بريداً إلكترونياً إلى contact@starnomina.com بعنوان \"طلب استرداد\".",
        "• أرفق رقم طلبك (الموجود في بريد التأكيد الإلكتروني).",
        "• صف سبب طلب الاسترداد بالتفصيل.",
        "• أرفق أي لقطات شاشة أو وثائق ذات صلة.",
        "سيراجع فريق الدعم لدينا طلبك ويرد خلال 3 أيام عمل بالقرار.",
      ],
    },
  },
  {
    icon: CreditCard,
    title: {
      en: "5. Refund Processing",
      fr: "5. Traitement du remboursement",
      ar: "5. معالجة الاسترداد",
    },
    content: {
      en: [
        "When a refund is approved:",
        "• The refund will be processed to the original payment method used during purchase.",
        "• Processing typically takes 5–10 business days depending on your bank or card provider.",
        "• You will receive a confirmation email once the refund has been initiated.",
        "• Partial refunds may be offered in certain cases at our discretion.",
        "Note: Currency conversion rates may affect the final refund amount for international transactions.",
      ],
      fr: [
        "Lorsqu'un remboursement est approuvé :",
        "• Le remboursement sera traité sur le mode de paiement original utilisé lors de l'achat.",
        "• Le traitement prend généralement 5 à 10 jours ouvrables selon votre banque ou fournisseur de carte.",
        "• Vous recevrez un e-mail de confirmation une fois le remboursement initié.",
        "• Des remboursements partiels peuvent être proposés dans certains cas à notre discrétion.",
        "Note : Les taux de change peuvent affecter le montant final du remboursement pour les transactions internationales.",
      ],
      ar: [
        "عند الموافقة على الاسترداد:",
        "• ستتم معالجة الاسترداد إلى طريقة الدفع الأصلية المستخدمة أثناء الشراء.",
        "• تستغرق المعالجة عادةً من 5 إلى 10 أيام عمل حسب البنك أو مزود البطاقة.",
        "• ستتلقى بريداً إلكترونياً للتأكيد بمجرد بدء عملية الاسترداد.",
        "• قد تُعرض استردادات جزئية في حالات معينة وفقاً لتقديرنا.",
        "ملاحظة: قد تؤثر أسعار تحويل العملات على المبلغ النهائي للاسترداد في المعاملات الدولية.",
      ],
    },
  },
  {
    icon: HelpCircle,
    title: {
      en: "6. Exchanges & Corrections",
      fr: "6. Échanges et corrections",
      ar: "6. التبديل والتصحيحات",
    },
    content: {
      en: [
        "Before requesting a refund, consider these alternatives:",
        "• Name Correction: If you need to change the star name or dedication, contact us within 48 hours of purchase — we'll update it for free.",
        "• Package Upgrade: Want more features? We can upgrade your package and charge only the price difference.",
        "• Re-issue Certificate: If your certificate has an error, we'll re-generate it at no additional cost.",
        "We're committed to finding the best solution for you before processing any refund.",
      ],
      fr: [
        "Avant de demander un remboursement, considérez ces alternatives :",
        "• Correction du nom : Si vous devez changer le nom de l'étoile ou la dédicace, contactez-nous dans les 48 heures — nous le mettrons à jour gratuitement.",
        "• Mise à niveau : Vous voulez plus de fonctionnalités ? Nous pouvons upgrader votre forfait et ne facturer que la différence de prix.",
        "• Réédition du certificat : Si votre certificat contient une erreur, nous le régénérerons sans frais supplémentaires.",
        "Nous nous engageons à trouver la meilleure solution pour vous avant tout remboursement.",
      ],
      ar: [
        "قبل طلب الاسترداد، فكر في هذه البدائل:",
        "• تصحيح الاسم: إذا كنت بحاجة لتغيير اسم النجمة أو الإهداء، تواصل معنا خلال 48 ساعة من الشراء — سنحدثه مجاناً.",
        "• ترقية الباقة: تريد ميزات أكثر؟ يمكننا ترقية باقتك مقابل فرق السعر فقط.",
        "• إعادة إصدار الشهادة: إذا كانت شهادتك تحتوي على خطأ، سنعيد إنشاءها بدون تكلفة إضافية.",
        "نحن ملتزمون بإيجاد أفضل حل لك قبل معالجة أي استرداد.",
      ],
    },
  },
];

/* ─────────── PAGE ─────────── */

export default function RefundsPage() {
  const { lang, dir } = useI18n();
  const l = lang === "ar" ? "ar" : lang === "fr" ? "fr" : "en";

  const hero = {
    en: { badge: "Refund Policy", title: "Refund Policy", subtitle: "We want you to be happy with your purchase. Here's everything you need to know about our refund and return policy.", updated: "Last updated: March 2026" },
    fr: { badge: "Politique de remboursement", title: "Politique de Remboursement", subtitle: "Nous voulons que vous soyez satisfait de votre achat. Voici tout ce que vous devez savoir sur notre politique de remboursement.", updated: "Dernière mise à jour : Mars 2026" },
    ar: { badge: "سياسة الاسترداد", title: "سياسة الاسترداد", subtitle: "نريد أن تكون سعيداً بمشترياتك. إليك كل ما تحتاج معرفته عن سياسة الاسترداد والإرجاع لدينا.", updated: "آخر تحديث: مارس 2026" },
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
            <RefreshCw className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-300 text-sm font-medium">{hero[l].badge}</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold font-playfair mb-4">
            <span className="bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-400 bg-clip-text text-transparent">
              {hero[l].title}
            </span>
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto text-lg leading-relaxed">{hero[l].subtitle}</p>
          <p className="text-gray-500 text-sm mt-4">{hero[l].updated}</p>
        </motion.div>
      </section>

      {/* ── Important Notice ── */}
      <section className="max-w-4xl mx-auto px-4 mb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-r from-amber-400/[0.08] via-yellow-400/[0.05] to-amber-400/[0.08] p-6 md:p-8"
        >
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent" />
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h3 className="text-amber-300 font-semibold text-lg mb-2">
                {l === "ar" ? "ملاحظة مهمة" : l === "fr" ? "Note importante" : "Important Note"}
              </h3>
              <p className="text-gray-300 leading-relaxed">
                {l === "ar"
                  ? "منتجات StarNomina رقمية ومخصصة ويتم إنشاؤها فوراً عند تأكيد الدفع. نظراً لهذه الطبيعة الفورية والشخصية، نشجعك على مراجعة تفاصيل طلبك بعناية قبل إتمام عملية الشراء."
                  : l === "fr"
                  ? "Les produits StarNomina sont numériques, personnalisés et générés instantanément lors de la confirmation du paiement. En raison de cette nature instantanée et personnelle, nous vous encourageons à vérifier attentivement les détails de votre commande avant de finaliser votre achat."
                  : "StarNomina products are digital, personalized, and generated instantly upon payment confirmation. Due to this instant and personal nature, we encourage you to carefully review your order details before completing your purchase."
                }
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── Sections ── */}
      <section className="max-w-4xl mx-auto px-4 pb-20 space-y-8">
        {SECTIONS.map((section, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: i * 0.05 }}
          >
            <div className="group relative rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent backdrop-blur-sm overflow-hidden hover:border-white/[0.12] transition-all duration-500">
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-yellow-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="p-6 md:p-8">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-yellow-400/[0.08] border border-yellow-400/20 flex items-center justify-center group-hover:bg-yellow-400/[0.12] transition-colors">
                    <section.icon className="w-5 h-5 text-yellow-400" />
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-white font-playfair">
                    {section.title[l]}
                  </h2>
                </div>
                <div className="space-y-3">
                  {section.content[l].map((paragraph, j) => (
                    <p
                      key={j}
                      className={`leading-relaxed ${
                        paragraph.startsWith("•")
                          ? "text-gray-300 pl-4 border-l-2 border-yellow-400/20 ml-2"
                          : "text-gray-400"
                      }`}
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        ))}

        {/* ── Contact CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center py-12 space-y-4"
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-yellow-400/20 to-amber-400/10 border border-yellow-400/20 flex items-center justify-center mb-6">
            <Mail className="w-8 h-8 text-yellow-400" />
          </div>
          <h3 className="text-2xl font-bold font-playfair text-white">
            {l === "ar" ? "هل تحتاج مساعدة في طلب استرداد؟" : l === "fr" ? "Besoin d'aide pour une demande de remboursement ?" : "Need Help with a Refund?"}
          </h3>
          <p className="text-gray-400 max-w-lg mx-auto">
            {l === "ar"
              ? "تواصل مع فريق الدعم لدينا وسنساعدك في أسرع وقت ممكن."
              : l === "fr"
              ? "Contactez notre équipe de support et nous vous aiderons dans les plus brefs délais."
              : "Reach out to our support team and we'll help you as quickly as possible."
            }
          </p>
          <a
            href="mailto:contact@starnomina.com?subject=Refund%20Request"
            className="inline-flex items-center gap-2 mt-4 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.3)] transition-all"
          >
            <Mail className="w-4 h-4" />
            {l === "ar" ? "طلب استرداد" : l === "fr" ? "Demander un remboursement" : "Request a Refund"}
          </a>
        </motion.div>
      </section>

      <Footer />
    </main>
  );
}
