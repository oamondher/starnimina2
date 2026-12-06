import HomeClient from "./HomeClient";
import JsonLd from "@/components/JsonLd";
import { PACKAGES } from "@/lib/packages";
import { pageMetadata, SITE_URL, BRAND } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Offrir une Étoile en Tunisie — Cadeau Personnalisé | StarNomina",
  description:
    "Offrez une étoile à la personne que vous aimez : certificat personnalisé, carte du ciel et coffret cadeau premium. Dès 68 DT, livraison 48h en Tunisie, paiement à la livraison.",
  path: "/",
  absoluteTitle: true,
});

const PACKAGE_COPY: Record<keyof typeof PACKAGES, { name: string; description: string }> = {
  standard: {
    name: "Étoile Unique — Coffret cadeau",
    description:
      "Une étoile visible à l'œil nu, nommée symboliquement dans le registre StarNomina : certificat personnalisé, carte du ciel et coffret cadeau.",
  },
  constellation: {
    name: "Étoile de Constellation — Coffret cadeau",
    description:
      "Une étoile choisie dans une constellation célèbre, facile à repérer dans le ciel nocturne : certificat personnalisé, carte du ciel et coffret cadeau.",
  },
  binary: {
    name: "Étoile Double — Coffret cadeau",
    description:
      "Deux étoiles nommées ensemble, idéales pour un couple ou un mariage : certificat personnalisé, carte du ciel et coffret cadeau.",
  },
};

const productsJsonLd = {
  "@context": "https://schema.org",
  "@graph": (Object.keys(PACKAGES) as (keyof typeof PACKAGES)[]).map((id) => ({
    "@type": "Product",
    "@id": `${SITE_URL}/#product-${id}`,
    name: PACKAGE_COPY[id].name,
    description: PACKAGE_COPY[id].description,
    image: `${SITE_URL}${PACKAGES[id].image}`,
    brand: { "@type": "Brand", name: BRAND },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/order?package=${id}`,
      price: PACKAGES[id].price,
      priceCurrency: "TND",
      availability: "https://schema.org/InStock",
      seller: { "@id": `${SITE_URL}/#organization` },
    },
  })),
};

export default function Page() {
  return (
    <>
      <JsonLd data={productsJsonLd} />
      <HomeClient />
    </>
  );
}
