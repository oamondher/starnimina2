"use client";
import { motion } from "framer-motion";
import { Shield, Scale, Star, Globe, CreditCard, AlertTriangle, FileText, Mail, RefreshCw, Smartphone, BookOpen } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import Footer from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

/* ─────────── CONTENT ─────────── */

interface Section {
  icon: React.ElementType;
  titleEn: string;
  titleAr: string;
  contentEn: string[];
  contentAr: string[];
}

const SECTIONS: Section[] = [
  {
    icon: BookOpen,
    titleEn: "1. Introduction & Acceptance",
    titleAr: "1. المقدمة والقبول",
    contentEn: [
      "Welcome to StarNomina (\"starnomina.com\"). By accessing or using our website, mobile application, or any of our services, you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, please do not use our services.",
      "StarNomina reserves the right to update or modify these terms at any time without prior notice. Continued use of our services after changes constitutes acceptance of the revised terms.",
      "These terms constitute a legally binding agreement between you (\"Customer\", \"User\") and StarNomina (\"Company\", \"We\", \"Us\").",
    ],
    contentAr: [
      "مرحبًا بك في StarNomina (\"starnomina.com\"). باستخدامك لموقعنا الإلكتروني أو تطبيقنا أو أي من خدماتنا، فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق على أي جزء من هذه الشروط، يرجى عدم استخدام خدماتنا.",
      "تحتفظ StarNomina بالحق في تحديث أو تعديل هذه الشروط في أي وقت دون إشعار مسبق. يعتبر استمرار استخدام خدماتنا بعد التعديلات قبولاً للشروط المعدّلة.",
      "تشكل هذه الشروط اتفاقية ملزمة قانونيًا بينك (\"العميل\"، \"المستخدم\") وبين StarNomina (\"الشركة\"، \"نحن\").",
    ],
  },
  {
    icon: Star,
    titleEn: "2. Nature of the Service",
    titleAr: "2. طبيعة الخدمة",
    contentEn: [
      "StarNomina provides a symbolic star-naming experience that allows customers to associate a personal name or message with a real star in our private registry. This is a commemorative and sentimental service intended as a unique, meaningful gift.",
      "Important Disclaimer: This service does NOT constitute an official astronomical registration recognized by the International Astronomical Union (IAU) or any governmental body. No legal ownership of celestial bodies is granted, claimed, or implied.",
      "The star coordinates (Right Ascension, Declination) provided are based on real astronomical catalog data (HYG / Hipparcos) and are accurate for educational and observational purposes.",
      "Each named star is unique within the StarNomina registry — no two customers will be assigned the same star.",
    ],
    contentAr: [
      "تقدم StarNomina تجربة رمزية لتسمية النجوم تتيح للعملاء ربط اسم شخصي أو رسالة بنجمة حقيقية في سجلنا الخاص. هذه خدمة تذكارية وعاطفية مصممة كهدية فريدة وذات معنى.",
      "تنبيه مهم: هذه الخدمة لا تمثل تسجيلاً فلكيًا رسميًا معترفًا به من قبل الاتحاد الفلكي الدولي (IAU) أو أي جهة حكومية. لا يتم منح أو الادعاء بأي ملكية قانونية للأجرام السماوية.",
      "إحداثيات النجوم المقدمة (المطلع المستقيم، الميل) مبنية على بيانات كتالوج فلكي حقيقية (HYG / Hipparcos) ودقيقة لأغراض تعليمية ورصدية.",
      "كل نجمة مسماة فريدة داخل سجل StarNomina — لن يتم تخصيص نفس النجمة لعميلين مختلفين.",
    ],
  },
  {
    icon: FileText,
    titleEn: "3. Products & Deliverables",
    titleAr: "3. المنتجات والتسليمات",
    contentEn: [
      "Upon purchase, customers receive the following based on their selected package:",
      "• Digital Star Certificate — A beautifully designed personalized certificate with the star's name, coordinates, constellation, and registration date.",
      "• Interactive Star Map — A digital map showing your star's exact position in the night sky.",
      "• Star Registry Entry — Permanent entry in the StarNomina private database, searchable via our website and mobile app.",
      "• Mobile App Access — Full access to our StarNomina mobile application including AR Star Finder, 3D Star View, Sky View, star facts, and personalized notifications.",
      "• Star Card — A shareable digital card for social media.",
      "All deliverables are digital products delivered electronically. Physical items (if included in certain packages) will be shipped to the provided address.",
    ],
    contentAr: [
      "عند الشراء، يحصل العملاء على التالي بناءً على الباقة المختارة:",
      "• شهادة نجمة رقمية — شهادة مخصصة بتصميم أنيق تحتوي على اسم النجمة وإحداثياتها والكوكبة وتاريخ التسجيل.",
      "• خريطة نجوم تفاعلية — خريطة رقمية توضح الموقع الدقيق لنجمتك في سماء الليل.",
      "• تسجيل في سجل النجوم — إدخال دائم في قاعدة بيانات StarNomina الخاصة، قابل للبحث عبر موقعنا وتطبيقنا.",
      "• الوصول لتطبيق الهاتف — وصول كامل لتطبيق StarNomina بما في ذلك مكتشف النجوم بالواقع المعزز، العرض ثلاثي الأبعاد، عرض السماء، حقائق النجوم، والإشعارات المخصصة.",
      "• بطاقة نجمة — بطاقة رقمية قابلة للمشاركة على وسائل التواصل الاجتماعي.",
      "جميع المنتجات رقمية ويتم تسليمها إلكترونيًا. العناصر المادية (إن وجدت في بعض الباقات) يتم شحنها للعنوان المقدم.",
    ],
  },
  {
    icon: CreditCard,
    titleEn: "4. Pricing & Payment",
    titleAr: "4. الأسعار والدفع",
    contentEn: [
      "All prices are displayed in Tunisian Dinar (TND) and include applicable taxes unless stated otherwise.",
      "Payments are processed securely via Stripe, supporting Visa, Mastercard, and other major payment methods. StarNomina does not store your credit card information.",
      "Your order is confirmed only after successful payment processing. A confirmation email with your registration details will be sent to the provided email address.",
      "Prices are subject to change without prior notice. However, any price changes will not affect orders that have already been confirmed and paid.",
    ],
    contentAr: [
      "جميع الأسعار معروضة بالدينار التونسي (TND) وتشمل الضرائب المطبقة ما لم يُذكر خلاف ذلك.",
      "تتم معالجة المدفوعات بشكل آمن عبر Stripe، مع دعم Visa وMastercard وطرق الدفع الرئيسية الأخرى. لا تقوم StarNomina بتخزين معلومات بطاقتك الائتمانية.",
      "يتم تأكيد طلبك فقط بعد معالجة الدفع بنجاح. سيتم إرسال بريد إلكتروني لتأكيد التسجيل مع تفاصيل التسجيل إلى عنوان البريد الإلكتروني المقدم.",
      "الأسعار قابلة للتغيير دون إشعار مسبق. ومع ذلك، لن تؤثر تغييرات الأسعار على الطلبات التي تم تأكيدها ودفعها بالفعل.",
    ],
  },
  {
    icon: RefreshCw,
    titleEn: "5. Refund & Cancellation Policy",
    titleAr: "5. سياسة الاسترداد والإلغاء",
    contentEn: [
      "Due to the digital and personalized nature of our products, all sales are generally final.",
      "Refund requests may be considered within 14 days of purchase under the following circumstances:",
      "• Technical issues preventing access to your star registration or certificate.",
      "• Duplicate orders placed by mistake.",
      "• Service not delivered as described.",
      "To request a refund, please contact us at contact@starnomina.com with your order number and reason. Each request will be reviewed on a case-by-case basis.",
      "Refunds, when approved, will be processed to the original payment method within 5-10 business days.",
    ],
    contentAr: [
      "نظرًا للطبيعة الرقمية والمخصصة لمنتجاتنا، جميع المبيعات نهائية بشكل عام.",
      "يمكن النظر في طلبات الاسترداد خلال 14 يومًا من الشراء في الحالات التالية:",
      "• مشاكل تقنية تمنع الوصول إلى تسجيل نجمتك أو شهادتك.",
      "• طلبات مكررة تمت عن طريق الخطأ.",
      "• عدم تقديم الخدمة كما هو موصوف.",
      "لطلب استرداد، يرجى التواصل معنا على contact@starnomina.com مع رقم الطلب والسبب. سيتم مراجعة كل طلب على حدة.",
      "يتم معالجة المبالغ المستردة (عند الموافقة) إلى طريقة الدفع الأصلية خلال 5-10 أيام عمل.",
    ],
  },
  {
    icon: Shield,
    titleEn: "6. Privacy & Data Protection",
    titleAr: "6. الخصوصية وحماية البيانات",
    contentEn: [
      "We respect your privacy and are committed to protecting your personal data. Information collected includes:",
      "• Personal details: Name, email address, and shipping address (if applicable).",
      "• Payment information: Processed by Stripe — we never see or store your full card details.",
      "• Star registration data: Star name, dedication, occasion, and coordinates.",
      "Your data is used solely for order fulfillment, customer support, and improving our services. We do not sell, rent, or share your personal information with third parties for marketing purposes.",
      "Star registration data (star name, coordinates, dedication) is stored in our database to enable the lookup feature and mobile app functionality. This data is publicly searchable via registration code only.",
      "For full details, please see our Privacy Policy.",
    ],
    contentAr: [
      "نحن نحترم خصوصيتك ونلتزم بحماية بياناتك الشخصية. المعلومات المجمعة تشمل:",
      "• البيانات الشخصية: الاسم، البريد الإلكتروني، وعنوان الشحن (إن وجد).",
      "• معلومات الدفع: تتم معالجتها عبر Stripe — لا نرى أو نخزن تفاصيل بطاقتك الكاملة أبدًا.",
      "• بيانات تسجيل النجمة: اسم النجمة، الإهداء، المناسبة، والإحداثيات.",
      "تُستخدم بياناتك فقط لتنفيذ الطلبات ودعم العملاء وتحسين خدماتنا. لا نبيع أو نؤجر أو نشارك معلوماتك الشخصية مع أطراف ثالثة لأغراض تسويقية.",
      "يتم تخزين بيانات تسجيل النجمة (الاسم، الإحداثيات، الإهداء) في قاعدة بياناتنا لتمكين ميزة البحث ووظائف التطبيق. هذه البيانات قابلة للبحث العام عبر رمز التسجيل فقط.",
      "للمزيد من التفاصيل، يرجى الاطلاع على سياسة الخصوصية الخاصة بنا.",
    ],
  },
  {
    icon: Scale,
    titleEn: "7. Intellectual Property",
    titleAr: "7. الملكية الفكرية",
    contentEn: [
      "All content on starnomina.com — including but not limited to website design, graphics, logos, star certificates, star maps, mobile application, animations, and text — is the intellectual property of StarNomina and is protected by applicable copyright and trademark laws.",
      "Customers receive a personal, non-transferable license to use their purchased certificates and star maps for personal, non-commercial purposes.",
      "You may not reproduce, distribute, modify, or create derivative works from any StarNomina content without prior written consent.",
    ],
    contentAr: [
      "جميع المحتويات على starnomina.com — بما في ذلك على سبيل المثال لا الحصر تصميم الموقع والرسومات والشعارات وشهادات النجوم وخرائط النجوم والتطبيق والرسوم المتحركة والنصوص — هي ملكية فكرية لـ StarNomina ومحمية بموجب قوانين حقوق الملكية الفكرية والعلامات التجارية المعمول بها.",
      "يحصل العملاء على ترخيص شخصي غير قابل للتحويل لاستخدام شهاداتهم وخرائط النجوم المشتراة لأغراض شخصية غير تجارية.",
      "لا يجوز لك إعادة إنتاج أو توزيع أو تعديل أو إنشاء أعمال مشتقة من أي محتوى StarNomina دون موافقة خطية مسبقة.",
    ],
  },
  {
    icon: AlertTriangle,
    titleEn: "8. Limitation of Liability",
    titleAr: "8. حدود المسؤولية",
    contentEn: [
      "StarNomina provides its services \"as is\" and \"as available\" without warranties of any kind, either express or implied.",
      "We shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use our services.",
      "StarNomina is not responsible for:",
      "• Weather conditions or light pollution preventing star observation.",
      "• Third-party app store policies affecting mobile app availability.",
      "• Interruptions in service due to maintenance, updates, or factors beyond our control.",
      "Our total liability for any claim shall not exceed the amount you paid for the specific service giving rise to the claim.",
    ],
    contentAr: [
      "تقدم StarNomina خدماتها \"كما هي\" و\"كما هي متاحة\" دون أي ضمانات من أي نوع، صريحة أو ضمنية.",
      "لن نكون مسؤولين عن أي أضرار غير مباشرة أو عرضية أو خاصة أو تبعية أو عقابية ناتجة عن استخدامك أو عدم قدرتك على استخدام خدماتنا.",
      "StarNomina غير مسؤولة عن:",
      "• الظروف الجوية أو التلوث الضوئي الذي يمنع رصد النجوم.",
      "• سياسات متاجر التطبيقات التابعة لجهات خارجية تؤثر على توفر التطبيق.",
      "• انقطاع الخدمة بسبب الصيانة أو التحديثات أو عوامل خارجة عن سيطرتنا.",
      "مسؤوليتنا الإجمالية عن أي مطالبة لن تتجاوز المبلغ الذي دفعته مقابل الخدمة المحددة التي أدت إلى المطالبة.",
    ],
  },
  {
    icon: Smartphone,
    titleEn: "9. Mobile Application",
    titleAr: "9. تطبيق الهاتف",
    contentEn: [
      "The StarNomina mobile application is provided as a companion tool for star-naming customers. By using the app, you also agree to these terms.",
      "The app requires certain device permissions (camera, location, notifications) to provide features like AR Star Finder, Sky View, and personalized notifications. These permissions are optional and can be managed through your device settings.",
      "Push notifications, when enabled, deliver personalized motivational and informational messages. You can disable notifications at any time from the app or your device settings.",
      "We may update the app periodically to add features, fix bugs, or improve performance. Continued use after updates constitutes acceptance of any changes.",
    ],
    contentAr: [
      "يتم توفير تطبيق StarNomina كأداة مرافقة لعملاء تسمية النجوم. باستخدامك للتطبيق، فإنك توافق أيضًا على هذه الشروط.",
      "يتطلب التطبيق بعض أذونات الجهاز (الكاميرا، الموقع، الإشعارات) لتوفير ميزات مثل مكتشف النجوم بالواقع المعزز وعرض السماء والإشعارات المخصصة. هذه الأذونات اختيارية ويمكن إدارتها من إعدادات جهازك.",
      "الإشعارات، عند تفعيلها، تقدم رسائل تحفيزية ومعلوماتية مخصصة. يمكنك تعطيل الإشعارات في أي وقت من التطبيق أو إعدادات جهازك.",
      "قد نقوم بتحديث التطبيق بشكل دوري لإضافة ميزات أو إصلاح أخطاء أو تحسين الأداء. استمرار الاستخدام بعد التحديثات يعتبر قبولاً لأي تغييرات.",
    ],
  },
  {
    icon: Globe,
    titleEn: "10. Governing Law & Jurisdiction",
    titleAr: "10. القانون المعمول به والاختصاص القضائي",
    contentEn: [
      "These Terms & Conditions shall be governed by and construed in accordance with the laws of the Republic of Tunisia.",
      "Any disputes arising from or related to these terms or our services shall be subject to the exclusive jurisdiction of the courts of Tunis, Tunisia.",
      "If any provision of these terms is found to be invalid or unenforceable, the remaining provisions shall continue in full force and effect.",
    ],
    contentAr: [
      "تخضع هذه الشروط والأحكام وتُفسَّر وفقًا لقوانين الجمهورية التونسية.",
      "أي نزاعات ناشئة عن هذه الشروط أو خدماتنا تخضع للاختصاص القضائي الحصري لمحاكم تونس العاصمة.",
      "إذا تبين أن أي بند من هذه الشروط غير صالح أو غير قابل للتنفيذ، تبقى باقي البنود سارية المفعول بالكامل.",
    ],
  },
  {
    icon: Mail,
    titleEn: "11. Contact Information",
    titleAr: "11. معلومات الاتصال",
    contentEn: [
      "For any questions, concerns, or requests regarding these Terms & Conditions, please contact us:",
      "📧 Email: contact@starnomina.com",
      "🌐 Website: https://starnomina.com",
      "📱 App: StarNomina (coming soon to Google Play)",
      "We aim to respond to all inquiries within 24-48 hours during business days.",
    ],
    contentAr: [
      "لأي استفسارات أو مخاوف أو طلبات بخصوص هذه الشروط والأحكام، يرجى التواصل معنا:",
      "📧 البريد الإلكتروني: contact@starnomina.com",
      "🌐 الموقع: https://starnomina.com",
      "📱 التطبيق: StarNomina (قريبًا على Google Play)",
      "نهدف للرد على جميع الاستفسارات خلال 24-48 ساعة خلال أيام العمل.",
    ],
  },
];

/* ─────────── PAGE COMPONENT ─────────── */

export default function TermsPage() {
  const { lang, dir } = useI18n();
  const isAr = lang === "ar";

  return (
    <main className="relative min-h-screen bg-[#060612] overflow-x-hidden" dir={dir}>
      <StarField />
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative pt-32 pb-16 px-4 text-center">
        {/* Glow */}
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-gradient-to-b from-yellow-400/[0.06] to-transparent rounded-full blur-3xl pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="inline-flex items-center gap-2 border border-yellow-400/20 bg-yellow-400/[0.06] rounded-full px-4 py-1.5 mb-6">
            <Shield className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-300 text-sm font-medium">
              {isAr ? "وثيقة قانونية" : "Legal Document"}
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold font-playfair mb-4">
            <span className="bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-400 bg-clip-text text-transparent">
              {isAr ? "الشروط والأحكام" : "Terms & Conditions"}
            </span>
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto text-lg leading-relaxed">
            {isAr
              ? "يرجى قراءة هذه الشروط بعناية قبل استخدام خدمات StarNomina. باستخدامك لخدماتنا، فإنك توافق على الالتزام بهذه الشروط والأحكام."
              : "Please read these terms carefully before using StarNomina services. By using our services, you agree to be bound by these Terms & Conditions."
            }
          </p>
          <p className="text-gray-500 text-sm mt-4">
            {isAr ? "آخر تحديث: مارس 2026" : "Last updated: March 2026"}
          </p>
        </motion.div>
      </section>

      {/* ── Disclaimer Banner ── */}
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
                {isAr ? "تنبيه مهم" : "Important Notice"}
              </h3>
              <p className={`text-gray-300 leading-relaxed ${isAr ? "font-[var(--font-arabic)]" : ""}`}>
                {isAr
                  ? "خدمة StarNomina هي تجربة رمزية تتيح للعميل ربط اسم بنجمة بطريقة تذكارية. هذه الخدمة لا تمثل تسجيلاً فلكيًا رسميًا معترفًا به من الاتحاد الفلكي الدولي ولا تمنح أي ملكية قانونية للنجوم. الإحداثيات المقدمة مبنية على بيانات فلكية حقيقية لأغراض تعليمية وتجريبية. الشهادة والمنتجات المقدمة هي عناصر تذكارية."
                  : "StarNomina is a symbolic star-naming experience that allows customers to associate a name with a star in a commemorative way. This service does NOT represent an official astronomical registration recognized by the International Astronomical Union (IAU) and does not grant any legal ownership of stars. The coordinates provided are based on real astronomical data for educational and experiential purposes. The certificate and products provided are souvenir items."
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
              {/* Top glow line */}
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-yellow-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="p-6 md:p-8">
                {/* Section header */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-yellow-400/[0.08] border border-yellow-400/20 flex items-center justify-center group-hover:bg-yellow-400/[0.12] transition-colors">
                    <section.icon className="w-5 h-5 text-yellow-400" />
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-white font-playfair">
                    {isAr ? section.titleAr : section.titleEn}
                  </h2>
                </div>

                {/* Content */}
                <div className={`space-y-3 ${isAr ? "font-[var(--font-arabic)]" : ""}`}>
                  {(isAr ? section.contentAr : section.contentEn).map((paragraph, j) => (
                    <p
                      key={j}
                      className={`leading-relaxed ${
                        paragraph.startsWith("•")
                          ? "text-gray-300 pl-4 border-l-2 border-yellow-400/20 ml-2"
                          : paragraph.startsWith("📧") || paragraph.startsWith("🌐") || paragraph.startsWith("📱")
                          ? "text-gray-300 pl-2"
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

        {/* ── Acceptance ── */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center py-12 space-y-4"
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-yellow-400/20 to-amber-400/10 border border-yellow-400/20 flex items-center justify-center mb-6">
            <Scale className="w-8 h-8 text-yellow-400" />
          </div>
          <h3 className="text-2xl font-bold font-playfair text-white">
            {isAr ? "بإستخدامك لخدمات StarNomina، فإنك توافق على هذه الشروط" : "By using StarNomina services, you agree to these terms"}
          </h3>
          <p className="text-gray-400 max-w-lg mx-auto">
            {isAr
              ? "إذا كانت لديك أي أسئلة، لا تتردد في التواصل معنا على contact@starnomina.com"
              : "If you have any questions, don't hesitate to reach out to us at contact@starnomina.com"
            }
          </p>
          <a
            href="mailto:contact@starnomina.com"
            className="inline-flex items-center gap-2 mt-4 bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3 rounded-full hover:shadow-[0_0_30px_rgba(251,191,36,0.3)] transition-all"
          >
            <Mail className="w-4 h-4" />
            {isAr ? "تواصل معنا" : "Contact Us"}
          </a>
        </motion.div>
      </section>

      <Footer />
    </main>
  );
}
