import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Créer une capsule',
  robots: { index: false, follow: true },
  alternates: { canonical: null },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
