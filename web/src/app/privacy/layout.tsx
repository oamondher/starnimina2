import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: 'Politique de confidentialité',
  description: "Comment StarNomina collecte, utilise et protège vos données personnelles lors d'une commande ou de la création d'une capsule temporelle.",
  path: '/privacy',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Confidentialité', path: '/privacy' }])} />
      {children}
    </>
  );
}
