import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: 'Conditions générales de vente',
  description: "Conditions générales de vente et d'utilisation de StarNomina : commandes, paiement, livraison en Tunisie et nature symbolique du baptême d'étoile.",
  path: '/terms',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Conditions générales', path: '/terms' }])} />
      {children}
    </>
  );
}
