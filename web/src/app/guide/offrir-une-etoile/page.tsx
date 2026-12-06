import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { PACKAGES } from "@/lib/packages";
import { pageMetadata, breadcrumbJsonLd, SITE_URL, BRAND } from "@/lib/seo";

const PATH = "/guide/offrir-une-etoile";
const PUBLISHED = "2026-12-06";
const TITLE = "Offrir une étoile : le guide complet pour un cadeau inoubliable";
const DESCRIPTION =
  "Peut-on vraiment acheter ou nommer une étoile ? Ce que contient le cadeau, comment choisir sa formule, pour quelles occasions, et comment retrouver son étoile dans le ciel.";

export const metadata = pageMetadata({
  title: "Offrir une étoile : le guide complet (prix, certificat, occasions)",
  description: DESCRIPTION,
  path: PATH,
  type: "article",
});

const FAQ = [
  {
    q: "Est-ce que l'étoile devient officiellement la mienne ?",
    a: "Non. Seule l'Union astronomique internationale (UAI) attribue des noms officiels aux étoiles, et aucune étoile ne peut être achetée. Le nom que vous choisissez est inscrit dans le registre privé StarNomina : c'est un cadeau symbolique, associé à une vraie étoile référencée dans un catalogue astronomique.",
  },
  {
    q: "L'étoile existe-t-elle vraiment ?",
    a: "Oui. Chaque étoile est un objet réel du catalogue HYG, qui rassemble les données des catalogues Hipparcos, Yale Bright Star et Gliese. Le certificat indique ses coordonnées célestes (ascension droite et déclinaison) pour la retrouver.",
  },
  {
    q: "Peut-on voir son étoile à l'œil nu ?",
    a: "Nos étoiles sont choisies parmi celles de magnitude 6,5 ou plus brillantes, la limite de visibilité à l'œil nu sous un ciel bien noir. En ville, la pollution lumineuse réduit fortement ce que l'on voit : un lieu sombre ou une paire de jumelles aide beaucoup.",
  },
  {
    q: "Combien coûte une étoile et combien de temps faut-il pour la recevoir ?",
    a: `Les formules démarrent à ${PACKAGES.standard.price} DT. Le certificat numérique (PDF) est envoyé par e-mail après validation de la commande, et le coffret cadeau est livré en Tunisie sous 48h environ, avec paiement à la livraison.`,
  },
  {
    q: "Peut-on offrir une étoile en hommage à une personne disparue ?",
    a: "Oui, c'est une démarche fréquente. Vous choisissez le nom, la date et le message gravés sur le certificat. Beaucoup de familles y associent une capsule temporelle avec des photos et des messages.",
  },
];

const OCCASIONS = [
  { label: "Anniversaire", value: "birthday", text: "La date de naissance gravée sur le certificat transforme le cadeau en souvenir personnel." },
  { label: "Anniversaire de couple", value: "anniversary", text: "Une étoile au nom de votre histoire, avec la date de votre rencontre ou de votre mariage." },
  { label: "Mariage", value: "wedding", text: "L'étoile double associe deux étoiles nommées ensemble, un symbole naturel pour deux mariés." },
  { label: "Saint-Valentin", value: "valentine", text: "Un cadeau romantique qui sort de l'ordinaire, accompagné d'un message personnel." },
  { label: "Naissance", value: "newborn", text: "Une étoile qui porte le prénom de l'enfant et la date de sa venue au monde." },
  { label: "Hommage", value: "memorial", text: "Une manière douce de garder la mémoire d'un proche, en levant les yeux vers le ciel." },
];

const articleJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: TITLE,
      description: DESCRIPTION,
      inLanguage: "fr",
      datePublished: PUBLISHED,
      dateModified: PUBLISHED,
      image: `${SITE_URL}/media/og-starnomina.jpg`,
      author: { "@type": "Organization", name: BRAND, url: SITE_URL },
      publisher: { "@id": `${SITE_URL}/#organization` },
      mainEntityOfPage: `${SITE_URL}${PATH}`,
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-playfair text-2xl md:text-3xl font-bold text-white mt-16 mb-5 scroll-mt-28">
      {children}
    </h2>
  );
}

const linkCls = "text-[#c9a84c] underline decoration-[#c9a84c]/30 underline-offset-4 hover:decoration-[#c9a84c]";

export default function GuideOffrirUneEtoile() {
  return (
    <div className="relative min-h-screen bg-[#020108]">
      <JsonLd data={articleJsonLd} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Offrir une étoile", path: PATH }])} />
      <Navbar />

      <main className="relative z-10 pt-28 pb-20">
        <div className="absolute inset-x-0 top-0 h-[480px] pointer-events-none" style={{
          background: "radial-gradient(ellipse at 50% 0%, rgba(201,168,76,0.10) 0%, rgba(107,63,160,0.06) 40%, transparent 70%)",
        }} />

        <article className="relative max-w-3xl mx-auto px-6">
          <nav aria-label="Fil d'Ariane" className="text-xs text-gray-500 mb-8">
            <Link href="/" className="hover:text-[#c9a84c]">Accueil</Link>
            <span className="mx-2">/</span>
            <span className="text-gray-400">Offrir une étoile</span>
          </nav>

          <p className="text-[#c9a84c] text-[11px] tracking-[0.35em] uppercase mb-4">Guide cadeau</p>
          <h1 className="font-playfair text-4xl md:text-5xl font-bold text-white leading-tight mb-6">
            Offrir une étoile : le guide complet pour un cadeau inoubliable
          </h1>
          <p className="text-gray-300 text-lg leading-relaxed mb-4">
            Offrir une étoile, c&apos;est donner un nom symbolique à un point lumineux bien réel du ciel nocturne, et
            l&apos;accompagner d&apos;un certificat, d&apos;une carte du ciel et d&apos;un message personnel. Avant de vous lancer,
            voici ce que ce cadeau représente vraiment, ce que vous recevez, et comment choisir la bonne formule.
          </p>
          <p className="text-gray-500 text-sm mb-10">Mis à jour le 6 décembre 2026 · Lecture : 6 minutes</p>

          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 mb-4">
            <p className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">Sommaire</p>
            <ol className="space-y-1.5 text-sm text-gray-400 list-decimal list-inside">
              <li><a href="#vraiment" className="hover:text-[#c9a84c]">Peut-on vraiment acheter ou nommer une étoile ?</a></li>
              <li><a href="#contenu" className="hover:text-[#c9a84c]">Ce que vous recevez concrètement</a></li>
              <li><a href="#etapes" className="hover:text-[#c9a84c]">Comment offrir une étoile en 4 étapes</a></li>
              <li><a href="#formules" className="hover:text-[#c9a84c]">Quelle formule choisir ?</a></li>
              <li><a href="#occasions" className="hover:text-[#c9a84c]">Pour quelles occasions ?</a></li>
              <li><a href="#observer" className="hover:text-[#c9a84c]">Retrouver son étoile dans le ciel</a></li>
              <li><a href="#faq" className="hover:text-[#c9a84c]">Questions fréquentes</a></li>
            </ol>
          </div>

          <div className="text-gray-300 leading-[1.85] space-y-5">
            <H2 id="vraiment">Peut-on vraiment acheter ou nommer une étoile ?</H2>
            <p>
              Soyons clairs : personne ne peut acheter une étoile, et aucune entreprise ne peut lui donner un nom
              officiel. Cette mission revient uniquement à l&apos;Union astronomique internationale (UAI), qui n&apos;attribue
              de noms propres qu&apos;à un nombre limité d&apos;étoiles. Les autres sont désignées par des numéros de catalogue,
              comme HIP 27989 pour Bételgeuse.
            </p>
            <p>
              Ce que propose {BRAND}, c&apos;est un <strong className="text-white">baptême symbolique</strong> : nous associons
              le nom que vous choisissez à une vraie étoile du catalogue HYG, et nous l&apos;inscrivons dans notre registre
              privé. Les astronomes continueront à utiliser son numéro de catalogue, mais pour la personne qui reçoit le
              cadeau, cette étoile portera désormais un sens unique. C&apos;est précisément ce qui fait sa valeur.
            </p>

            <H2 id="contenu">Ce que vous recevez concrètement</H2>
            <ul className="space-y-3">
              <li><strong className="text-white">Un certificat personnalisé</strong> avec le nom de l&apos;étoile, la dédicace, la date et ses coordonnées célestes.</li>
              <li><strong className="text-white">Une carte du ciel</strong> qui situe l&apos;étoile parmi les constellations.</li>
              <li><strong className="text-white">Un coffret cadeau</strong> livré en Tunisie, prêt à offrir.</li>
              <li><strong className="text-white">Un accès en ligne</strong> pour <Link href="/lookup" className={linkCls}>retrouver l&apos;étoile dans le registre</Link> et la visualiser dans le ciel en 3D.</li>
            </ul>

            <H2 id="etapes">Comment offrir une étoile en 4 étapes</H2>
            <ol className="space-y-3 list-decimal list-inside">
              <li><strong className="text-white">Choisissez la formule</strong> : étoile unique, étoile de constellation ou étoile double.</li>
              <li><strong className="text-white">Personnalisez</strong> le nom, la date et votre message.</li>
              <li><strong className="text-white">Choisissez le design</strong> du certificat.</li>
              <li><strong className="text-white">Commandez</strong> : le PDF arrive par e-mail et le coffret est livré sous 48h environ, payé à la livraison.</li>
            </ol>
            <p>
              Tout se fait en quelques minutes depuis la page{" "}
              <Link href="/order" className={linkCls}>Commander une étoile</Link>.
            </p>

            <H2 id="formules">Quelle formule choisir ?</H2>
            <div className="grid sm:grid-cols-3 gap-4 not-prose">
              {[
                { id: "standard", name: "Étoile unique", text: "Une étoile visible à l'œil nu. Le choix simple et élégant." },
                { id: "constellation", name: "Étoile de constellation", text: "Une étoile dans une constellation célèbre, plus facile à repérer." },
                { id: "binary", name: "Étoile double", text: "Deux étoiles nommées ensemble, idéales pour un couple." },
              ].map((p) => (
                <Link
                  key={p.id}
                  href={`/order?package=${p.id}`}
                  className="group rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 hover:border-[#c9a84c]/40 transition-colors"
                >
                  <p className="text-white font-semibold">{p.name}</p>
                  <p className="text-[#c9a84c] font-bold text-xl mt-1">{PACKAGES[p.id as keyof typeof PACKAGES].price} DT</p>
                  <p className="text-gray-400 text-sm mt-2 leading-relaxed">{p.text}</p>
                  <p className="text-[#c9a84c] text-xs mt-3 group-hover:translate-x-1 transition-transform">Choisir →</p>
                </Link>
              ))}
            </div>
            <p>
              Pour un premier cadeau, l&apos;étoile de constellation est souvent le meilleur compromis : la personne qui la
              reçoit saura où lever les yeux (par exemple vers Orion en hiver). Pour un couple, l&apos;étoile double porte
              un symbole évident.
            </p>

            <H2 id="occasions">Pour quelles occasions offrir une étoile ?</H2>
            <div className="grid sm:grid-cols-2 gap-4">
              {OCCASIONS.map((o) => (
                <Link
                  key={o.value}
                  href={`/order?occasion=${o.value}`}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 hover:border-[#c9a84c]/30 transition-colors"
                >
                  <h3 className="text-white font-semibold">{o.label}</h3>
                  <p className="text-gray-400 text-sm mt-1 leading-relaxed">{o.text}</p>
                </Link>
              ))}
            </div>
            <p>
              Pour un souvenir encore plus fort, vous pouvez y associer une{" "}
              <Link href="/capsule" className={linkCls}>capsule temporelle</Link> (photos, vidéos et lettres à ouvrir à
              une date future) ou une <Link href="/star-map" className={linkCls}>carte du ciel personnalisée</Link> du soir
              de votre rencontre.
            </p>

            <H2 id="observer">Retrouver son étoile dans le ciel</H2>
            <p>
              La luminosité d&apos;une étoile se mesure en magnitude : plus le chiffre est petit, plus elle est brillante.
              Sous un ciel bien noir, l&apos;œil humain distingue les étoiles jusqu&apos;à la magnitude 6 environ. En ville,
              l&apos;éclairage public limite souvent la vue aux étoiles les plus brillantes.
            </p>
            <p>
              Le plus simple est de repérer d&apos;abord la constellation indiquée sur le certificat, puis de chercher
              l&apos;étoile à partir des coordonnées. Notre <Link href="/sky-view" className={linkCls}>Sky View</Link> affiche
              le ciel en 3D depuis votre navigateur pour vous entraîner avant de sortir.
            </p>

            <H2 id="faq">Questions fréquentes</H2>
            <div className="space-y-4">
              {FAQ.map(({ q, a }) => (
                <div key={q} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
                  <h3 className="text-white font-semibold mb-2">{q}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-16 rounded-2xl p-8 text-center border border-[#c9a84c]/20" style={{
            background: "linear-gradient(135deg, rgba(201,168,76,0.08) 0%, rgba(107,63,160,0.06) 100%)",
          }}>
            <p className="font-playfair text-2xl font-bold text-white mb-2">Prêt à offrir une étoile ?</p>
            <p className="text-gray-400 text-sm mb-6">Personnalisation en quelques minutes, livraison en Tunisie, paiement à la livraison.</p>
            <Link
              href="/order"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold text-black"
              style={{ background: "linear-gradient(135deg, #c9a84c 0%, #f0d78c 50%, #c9a84c 100%)" }}
            >
              Nommer une étoile →
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
