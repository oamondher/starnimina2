import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "À propos — Notre registre d'étoiles symbolique",
  description: 'Qui sommes-nous ? StarNomina propose en Tunisie des cadeaux célestes : nous inscrivons symboliquement un nom sur une vraie étoile du catalogue HYG, avec certificat et carte du ciel.',
  path: '/about',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'À propos', path: '/about' }])} />
      {children}
    </>
  );
}
