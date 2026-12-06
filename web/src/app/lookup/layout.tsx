import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: 'Retrouver mon étoile — Recherche dans le registre',
  description: 'Entrez le code de votre certificat pour retrouver votre étoile dans le registre StarNomina : nom, dédicace, constellation et position dans le ciel.',
  path: '/lookup',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Retrouver mon étoile', path: '/lookup' }])} />
      {children}
    </>
  );
}
