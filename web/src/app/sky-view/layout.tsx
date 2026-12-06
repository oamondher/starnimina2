import JsonLd from "@/components/JsonLd";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: 'Sky View — Explorez le ciel étoilé en 3D',
  description: "Explorez le ciel nocturne en 3D depuis votre navigateur : constellations, étoiles visibles à l'œil nu et planètes, calculés à partir de données astronomiques réelles.",
  path: '/sky-view',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Sky View', path: '/sky-view' }])} />
      <h1 className="sr-only">Sky View — le ciel étoilé en 3D</h1>
      {children}
    </>
  );
}
