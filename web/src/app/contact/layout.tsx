import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: 'Contactez-nous — Service client et livraison en Tunisie',
  description: "Une question sur votre commande, votre certificat ou la livraison en Tunisie ? Contactez l'équipe StarNomina par e-mail ou WhatsApp.",
  path: '/contact',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Contact', path: '/contact' }])} />
      {children}
    </>
  );
}
