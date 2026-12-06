import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: 'Politique de remboursement',
  description: "Conditions d'échange et de remboursement StarNomina : erreurs corrigées gratuitement et remboursement sous 14 jours pour les cas éligibles.",
  path: '/refunds',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Remboursement', path: '/refunds' }])} />
      {children}
    </>
  );
}
