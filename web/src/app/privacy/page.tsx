"use client";
import { motion } from "framer-motion";
import { Shield, Eye, Database, Lock, Cookie, UserCheck, Globe, Mail, Server, Bell } from "lucide-react";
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
    icon: Eye,
    title: {
      en: "1. Information We Collect",
      fr: "1. Informations que nous collectons",
      ar: "1. المعلومات التي نجمعها",
    },
    content: {
      en: [
        "When you use StarNomina, we collect the following types of information:",
        "• Personal Information: Name, email address, and shipping address (if applicable) provided during the order process.",
        "• Star Registration Data: The star name, dedication message, occasion, and recipient details you provide when naming a star.",
        "• Payment Information: Processed securely by Stripe. We never see, store, or have access to your full credit card details.",
        "• Usage Data: Anonymous analytics such as pages visited, time spent, and device type to improve our services.",
        "• Communication Data: Information you provide when contacting our support team.",
      ],
      fr: [
        "Lorsque vous utilisez StarNomina, nous collectons les types d'informations suivants :",
        "• Informations personnelles : Nom, adresse e-mail et adresse de livraison (le cas échéant) fournis lors du processus de commande.",
        "• Données d'enregistrement stellaire : Le nom de l'étoile, le message de dédicace, l'occasion et les détails du destinataire que vous fournissez lors de la nomination d'une étoile.",
        "• Informations de paiement : Traitées de manière sécurisée par Stripe. Nous ne voyons, ne stockons et n'avons jamais accès aux détails complets de votre carte de crédit.",
        "• Données d'utilisation : Analyses anonymes telles que les pages visitées, le temps passé et le type d'appareil pour améliorer nos services.",
        "• Données de communication : Informations que vous fournissez lorsque vous contactez notre équipe de support.",
      ],
      ar: [
        "عند استخدامك لـ StarNomina، نقوم بجمع أنواع المعلومات التالية:",
        "• المعلومات الشخصية: الاسم، عنوان البريد الإلكتروني، وعنوان الشحن (إن وجد) المقدمة أثناء عملية الطلب.",
        "• بيانات تسجيل النجمة: اسم النجمة، رسالة الإهداء، المناسبة، وتفاصيل المستلم التي تقدمها عند تسمية نجمة.",
        "• معلومات الدفع: تتم معالجتها بأمان عبر Stripe. لا نرى أو نخزن أو نملك وصولاً لتفاصيل بطاقتك الائتمانية الكاملة أبداً.",
        "• بيانات الاستخدام: تحليلات مجهولة مثل الصفحات المزارة، الوقت المستغرق، ونوع الجهاز لتحسين خدماتنا.",
        "• بيانات التواصل: المعلومات التي تقدمها عند التواصل مع فريق الدعم لدينا.",
      ],
    },
  },
  {
    icon: Database,
    title: {
      en: "2. How We Use Your Information",
      fr: "2. Comment nous utilisons vos informations",
      ar: "2. كيف نستخدم معلوماتك",
    },
    content: {
      en: [
        "We use your information for the following purposes:",
        "• Order Fulfillment: To process your star-naming order, generate certificates, star maps, and register your star in our database.",
        "• Registry & Lookup: Star registration data (name, coordinates, dedication) is stored to power the public lookup feature and mobile app.",
        "• Customer Support: To respond to your inquiries and provide assistance.",
        "• Service Improvement: To analyze usage patterns and improve our website, app, and overall experience.",
        "• Communication: To send order confirmations, delivery updates, and (with your consent) promotional offers.",
        "We do NOT sell, rent, or share your personal information with third parties for marketing purposes.",
      ],
      fr: [
        "Nous utilisons vos informations aux fins suivantes :",
        "• Exécution des commandes : Pour traiter votre commande de nomination d'étoile, générer des certificats, des cartes stellaires et enregistrer votre étoile dans notre base de données.",
        "• Registre et recherche : Les données d'enregistrement stellaire (nom, coordonnées, dédicace) sont stockées pour alimenter la fonctionnalité de recherche publique et l'application mobile.",
        "• Support client : Pour répondre à vos demandes et fournir une assistance.",
        "• Amélioration du service : Pour analyser les schémas d'utilisation et améliorer notre site web, notre application et l'expérience globale.",
        "• Communication : Pour envoyer des confirmations de commande, des mises à jour de livraison et (avec votre consentement) des offres promotionnelles.",
        "Nous ne vendons PAS, ne louons PAS et ne partageons PAS vos informations personnelles avec des tiers à des fins marketing.",
      ],
      ar: [
        "نستخدم معلوماتك للأغراض التالية:",
        "• تنفيذ الطلبات: لمعالجة طلب تسمية النجمة، إنشاء الشهادات وخرائط النجوم، وتسجيل نجمتك في قاعدة بياناتنا.",
        "• السجل والبحث: يتم تخزين بيانات تسجيل النجمة (الاسم، الإحداثيات، الإهداء) لتشغيل ميزة البحث العام وتطبيق الهاتف.",
        "• دعم العملاء: للرد على استفساراتك وتقديم المساعدة.",
        "• تحسين الخدمة: لتحليل أنماط الاستخدام وتحسين موقعنا وتطبيقنا والتجربة الشاملة.",
        "• التواصل: لإرسال تأكيدات الطلبات وتحديثات التسليم و(بموافقتك) العروض الترويجية.",
        "نحن لا نبيع أو نؤجر أو نشارك معلوماتك الشخصية مع أطراف ثالثة لأغراض تسويقية.",
      ],
    },
  },
  {
    icon: Lock,
    title: {
      en: "3. Data Security",
      fr: "3. Sécurité des données",
      ar: "3. أمان البيانات",
    },
    content: {
      en: [
        "We take the security of your data seriously and implement industry-standard measures to protect it:",
        "• All data transmissions are encrypted using SSL/TLS (HTTPS).",
        "• Payment processing is handled by Stripe, a PCI DSS Level 1 certified payment processor.",
        "• Our servers are secured with firewalls, regular security audits, and access controls.",
        "• Database backups are encrypted and stored securely.",
        "While we strive to protect your information, no method of electronic transmission or storage is 100% secure. We cannot guarantee absolute security but we continuously improve our security practices.",
      ],
      fr: [
        "Nous prenons la sécurité de vos données au sérieux et mettons en œuvre des mesures conformes aux normes de l'industrie :",
        "• Toutes les transmissions de données sont chiffrées à l'aide de SSL/TLS (HTTPS).",
        "• Le traitement des paiements est géré par Stripe, un processeur de paiement certifié PCI DSS Niveau 1.",
        "• Nos serveurs sont sécurisés par des pare-feu, des audits de sécurité réguliers et des contrôles d'accès.",
        "• Les sauvegardes de base de données sont chiffrées et stockées de manière sécurisée.",
        "Bien que nous nous efforcions de protéger vos informations, aucune méthode de transmission ou de stockage électronique n'est sûre à 100%. Nous ne pouvons garantir une sécurité absolue mais nous améliorons continuellement nos pratiques.",
      ],
      ar: [
        "نأخذ أمان بياناتك على محمل الجد ونطبق إجراءات متوافقة مع معايير الصناعة لحمايتها:",
        "• جميع عمليات نقل البيانات مشفرة باستخدام SSL/TLS (HTTPS).",
        "• تتم معالجة المدفوعات بواسطة Stripe، معالج دفع معتمد PCI DSS المستوى 1.",
        "• خوادمنا مؤمنة بجدران حماية ومراجعات أمنية دورية وضوابط وصول.",
        "• نسخ قاعدة البيانات الاحتياطية مشفرة ومخزنة بشكل آمن.",
        "على الرغم من سعينا لحماية معلوماتك، لا توجد طريقة نقل أو تخزين إلكتروني آمنة بنسبة 100%. لا يمكننا ضمان أمان مطلق لكننا نحسن ممارساتنا الأمنية باستمرار.",
      ],
    },
  },
  {
    icon: Cookie,
    title: {
      en: "4. Cookies & Tracking",
      fr: "4. Cookies et suivi",
      ar: "4. ملفات تعريف الارتباط والتتبع",
    },
    content: {
      en: [
        "Our website uses cookies and similar technologies to enhance your browsing experience:",
        "• Essential Cookies: Required for basic site functionality such as session management and language preferences.",
        "• Analytics Cookies: Help us understand how visitors use our site to improve content and user experience.",
        "• Preference Cookies: Remember your settings (language, theme) for future visits.",
        "We do not use cookies for targeted advertising. You can manage cookie preferences in your browser settings. Disabling essential cookies may affect site functionality.",
      ],
      fr: [
        "Notre site utilise des cookies et des technologies similaires pour améliorer votre expérience de navigation :",
        "• Cookies essentiels : Nécessaires au fonctionnement de base du site comme la gestion des sessions et les préférences linguistiques.",
        "• Cookies analytiques : Nous aident à comprendre comment les visiteurs utilisent notre site pour améliorer le contenu et l'expérience utilisateur.",
        "• Cookies de préférence : Mémorisent vos paramètres (langue, thème) pour les visites futures.",
        "Nous n'utilisons pas de cookies pour la publicité ciblée. Vous pouvez gérer les préférences de cookies dans les paramètres de votre navigateur. La désactivation des cookies essentiels peut affecter le fonctionnement du site.",
      ],
      ar: [
        "يستخدم موقعنا ملفات تعريف الارتباط وتقنيات مماثلة لتحسين تجربة التصفح:",
        "• الملفات الأساسية: مطلوبة لوظائف الموقع الأساسية مثل إدارة الجلسات وتفضيلات اللغة.",
        "• ملفات التحليلات: تساعدنا على فهم كيفية استخدام الزوار لموقعنا لتحسين المحتوى وتجربة المستخدم.",
        "• ملفات التفضيلات: تتذكر إعداداتك (اللغة، المظهر) للزيارات المستقبلية.",
        "لا نستخدم ملفات تعريف الارتباط للإعلانات المستهدفة. يمكنك إدارة تفضيلات ملفات تعريف الارتباط في إعدادات المتصفح. قد تؤثر إزالة الملفات الأساسية على وظائف الموقع.",
      ],
    },
  },
  {
    icon: UserCheck,
    title: {
      en: "5. Your Rights",
      fr: "5. Vos droits",
      ar: "5. حقوقك",
    },
    content: {
      en: [
        "You have the following rights regarding your personal data:",
        "• Right to Access: Request a copy of the personal data we hold about you.",
        "• Right to Correction: Request correction of any inaccurate or incomplete data.",
        "• Right to Deletion: Request deletion of your personal data, subject to legal retention requirements.",
        "• Right to Object: Object to the processing of your personal data for certain purposes.",
        "• Right to Data Portability: Receive your data in a structured, commonly used format.",
        "To exercise any of these rights, please contact us at contact@starnomina.com. We will respond within 30 days.",
      ],
      fr: [
        "Vous disposez des droits suivants concernant vos données personnelles :",
        "• Droit d'accès : Demander une copie des données personnelles que nous détenons à votre sujet.",
        "• Droit de rectification : Demander la correction de toute donnée inexacte ou incomplète.",
        "• Droit à l'effacement : Demander la suppression de vos données personnelles, sous réserve des obligations légales de conservation.",
        "• Droit d'opposition : S'opposer au traitement de vos données personnelles à certaines fins.",
        "• Droit à la portabilité : Recevoir vos données dans un format structuré et couramment utilisé.",
        "Pour exercer l'un de ces droits, contactez-nous à contact@starnomina.com. Nous répondrons dans un délai de 30 jours.",
      ],
      ar: [
        "لديك الحقوق التالية فيما يتعلق ببياناتك الشخصية:",
        "• حق الوصول: طلب نسخة من البيانات الشخصية التي نحتفظ بها عنك.",
        "• حق التصحيح: طلب تصحيح أي بيانات غير دقيقة أو غير مكتملة.",
        "• حق الحذف: طلب حذف بياناتك الشخصية، مع مراعاة متطلبات الاحتفاظ القانونية.",
        "• حق الاعتراض: الاعتراض على معالجة بياناتك الشخصية لأغراض معينة.",
        "• حق نقل البيانات: استلام بياناتك في شكل منظم وشائع الاستخدام.",
        "لممارسة أي من هذه الحقوق، تواصل معنا على contact@starnomina.com. سنرد خلال 30 يوماً.",
      ],
    },
  },
  {
    icon: Bell,
    title: {
      en: "6. Third-Party Services",
      fr: "6. Services tiers",
      ar: "6. خدمات الأطراف الثالثة",
    },
    content: {
      en: [
        "We may use the following third-party services that have their own privacy policies:",
        "• Stripe: For secure payment processing (https://stripe.com/privacy).",
        "• Vercel: For website hosting and performance optimization.",
        "• Google Play / Apple App Store: For mobile app distribution.",
        "We recommend reviewing the privacy policies of these third-party services for details on how they handle your data.",
      ],
      fr: [
        "Nous pouvons utiliser les services tiers suivants qui ont leurs propres politiques de confidentialité :",
        "• Stripe : Pour le traitement sécurisé des paiements (https://stripe.com/privacy).",
        "• Vercel : Pour l'hébergement du site web et l'optimisation des performances.",
        "• Google Play / Apple App Store : Pour la distribution de l'application mobile.",
        "Nous recommandons de consulter les politiques de confidentialité de ces services tiers pour plus de détails sur la manière dont ils traitent vos données.",
      ],
      ar: [
        "قد نستخدم خدمات الأطراف الثالثة التالية التي لديها سياسات خصوصية خاصة بها:",
        "• Stripe: لمعالجة المدفوعات الآمنة (https://stripe.com/privacy).",
        "• Vercel: لاستضافة الموقع وتحسين الأداء.",
        "• Google Play / Apple App Store: لتوزيع تطبيق الهاتف.",
        "نوصي بمراجعة سياسات الخصوصية لهذه الخدمات لمزيد من التفاصيل حول كيفية تعاملها مع بياناتك.",
      ],
    },
  },
  {
    icon: Server,
    title: {
      en: "7. Data Retention",
      fr: "7. Conservation des données",
      ar: "7. الاحتفاظ بالبيانات",
    },
    content: {
      en: [
        "We retain your data for different periods depending on its purpose:",
        "• Star Registry Data: Stored permanently as part of the StarNomina registry — this is a core feature of the service.",
        "• Account Data: Retained as long as your account is active or as needed to provide services.",
        "• Payment Records: Retained for legal and accounting purposes as required by Tunisian law.",
        "• Usage Analytics: Retained in anonymized form for up to 24 months.",
        "You may request deletion of your personal data at any time. Note that star registry entries are maintained as part of our permanent registry service.",
      ],
      fr: [
        "Nous conservons vos données pour différentes durées selon leur finalité :",
        "• Données du registre stellaire : Stockées de manière permanente dans le registre StarNomina — c'est une fonctionnalité essentielle du service.",
        "• Données de compte : Conservées tant que votre compte est actif ou aussi longtemps que nécessaire pour fournir les services.",
        "• Relevés de paiement : Conservés à des fins juridiques et comptables conformément à la loi tunisienne.",
        "• Analyses d'utilisation : Conservées sous forme anonymisée pendant 24 mois maximum.",
        "Vous pouvez demander la suppression de vos données personnelles à tout moment. Notez que les entrées du registre stellaire sont maintenues dans le cadre de notre service de registre permanent.",
      ],
      ar: [
        "نحتفظ ببياناتك لفترات مختلفة حسب الغرض:",
        "• بيانات سجل النجوم: مخزنة بشكل دائم كجزء من سجل StarNomina — هذه ميزة أساسية في الخدمة.",
        "• بيانات الحساب: محفوظة طالما حسابك نشط أو حسب الحاجة لتقديم الخدمات.",
        "• سجلات الدفع: محفوظة لأغراض قانونية ومحاسبية وفقاً للقانون التونسي.",
        "• تحليلات الاستخدام: محفوظة بشكل مجهول لمدة تصل إلى 24 شهراً.",
        "يمكنك طلب حذف بياناتك الشخصية في أي وقت. لاحظ أن إدخالات سجل النجوم تُحافظ عليها كجزء من خدمة السجل الدائم لدينا.",
      ],
    },
  },
  {
    icon: Globe,
    title: {
      en: "8. Changes to This Policy",
      fr: "8. Modifications de cette politique",
      ar: "8. التغييرات على هذه السياسة",
    },
    content: {
      en: [
        "We may update this Privacy Policy from time to time to reflect changes in our practices or legal requirements.",
        "When we make significant changes, we will notify users through a prominent notice on our website.",
        "Your continued use of StarNomina after any changes indicates your acceptance of the updated Privacy Policy.",
        "We encourage you to review this page periodically for the latest information on our privacy practices.",
      ],
      fr: [
        "Nous pouvons mettre à jour cette politique de confidentialité de temps en temps pour refléter les changements dans nos pratiques ou les exigences légales.",
        "Lorsque nous apportons des modifications importantes, nous informerons les utilisateurs par un avis visible sur notre site web.",
        "Votre utilisation continue de StarNomina après toute modification indique votre acceptation de la politique de confidentialité mise à jour.",
        "Nous vous encourageons à consulter cette page régulièrement pour les dernières informations sur nos pratiques de confidentialité.",
      ],
      ar: [
        "قد نحدّث سياسة الخصوصية هذه من وقت لآخر لتعكس التغييرات في ممارساتنا أو المتطلبات القانونية.",
        "عند إجراء تغييرات جوهرية، سنخطر المستخدمين من خلال إشعار بارز على موقعنا.",
        "استمرار استخدامك لـ StarNomina بعد أي تغييرات يشير إلى قبولك لسياسة الخصوصية المحدّثة.",
        "نشجعك على مراجعة هذه الصفحة بشكل دوري للاطلاع على أحدث المعلومات حول ممارسات الخصوصية لدينا.",
      ],
    },
  },
];

/* ─────────── PAGE COMPONENT ─────────── */

export default function PrivacyPage() {
  const { lang, dir } = useI18n();
  const l = lang === "ar" ? "ar" : lang === "fr" ? "fr" : "en";

  const hero = {
    en: {
      badge: "Your Privacy Matters",
      title: "Privacy Policy",
      subtitle: "We are committed to protecting your personal information and being transparent about how we collect, use, and safeguard your data.",
      updated: "Last updated: March 2026",
    },
    fr: {
      badge: "Votre vie privée compte",
      title: "Politique de Confidentialité",
      subtitle: "Nous nous engageons à protéger vos informations personnelles et à être transparents sur la manière dont nous collectons, utilisons et protégeons vos données.",
      updated: "Dernière mise à jour : Mars 2026",
    },
    ar: {
      badge: "خصوصيتك مهمة",
      title: "سياسة الخصوصية",
      subtitle: "نحن ملتزمون بحماية معلوماتك الشخصية والشفافية حول كيفية جمع واستخدام وحماية بياناتك.",
      updated: "آخر تحديث: مارس 2026",
    },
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
            <Shield className="w-4 h-4 text-yellow-400" />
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
            {l === "ar" ? "أسئلة حول الخصوصية؟" : l === "fr" ? "Questions sur la confidentialité ?" : "Privacy Questions?"}
          </h3>
          <p className="text-gray-400 max-w-lg mx-auto">
            {l === "ar"
              ? "إذا كانت لديك أسئلة حول سياسة الخصوصية الخاصة بنا، لا تتردد في التواصل معنا."
              : l === "fr"
              ? "Si vous avez des questions concernant notre politique de confidentialité, n'hésitez pas à nous contacter."
              : "If you have any questions about our privacy policy, don't hesitate to reach out."}
          </p>
          <a
            href="mailto:contact@starnomina.com"
            className="inline-flex items-center gap-2 mt-4 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.3)] transition-all"
          >
            <Mail className="w-4 h-4" />
            {l === "ar" ? "تواصل معنا" : l === "fr" ? "Contactez-nous" : "Contact Us"}
          </a>
        </motion.div>
      </section>

      <Footer />
    </main>
  );
}
