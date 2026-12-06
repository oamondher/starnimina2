import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: 'Capsule Temporelle — Un message à ouvrir dans le futur',
  description: "Créez une capsule temporelle numérique : photos, vidéos, messages vocaux et lettres scellés jusqu'à la date de votre choix. Un cadeau émouvant à associer à votre étoile.",
  path: '/capsule',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Capsule temporelle', path: '/capsule' }])} />
      {children}
    </>
  );
}
