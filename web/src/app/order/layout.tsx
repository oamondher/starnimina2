import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: 'Commander une étoile — Personnalisez votre cadeau',
  description: 'Personnalisez votre étoile en quelques minutes : nom, date, dédicace et design du certificat. Coffret cadeau livré en 48h en Tunisie, paiement à la livraison.',
  path: '/order',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Commander', path: '/order' }])} />
      <h1 className="sr-only">Commander une étoile personnalisée</h1>
      {children}
    </>
  );
}
