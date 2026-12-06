import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Carte du Ciel Personnalisée — Le ciel d'une date précise",
  description: "Créez une carte du ciel personnalisée : le ciel exact d'un anniversaire, d'un mariage ou d'une rencontre, selon la date et le lieu choisis. Une idée cadeau unique.",
  path: '/star-map',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Carte du ciel', path: '/star-map' }])} />
      {children}
    </>
  );
}
