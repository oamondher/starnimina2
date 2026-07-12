"use client";
/**
 * Order page entrypoint.
 *
 * Routes:
 *   /order?package=...                  → New magical 3-step flow (default)
 *   /order?package=...&mode=classic     → Legacy 8-step expert flow
 *
 * The classic flow is preserved as an "advanced mode" for power users
 * who want to manually pick their star from the 3D sky and tweak every
 * design knob. The default magical flow auto-picks the best star and
 * applies cohesive visual themes for a 60-90 second experience.
 */

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";

const MagicOrderFlow = dynamic(() => import("./_magic/MagicOrderFlow"), { ssr: false });
const ClassicOrderFlow = dynamic(() => import("./_classic/ClassicOrderFlow"), { ssr: false });

function OrderRouter() {
  const params = useSearchParams();
  const mode = params.get("mode");
  if (mode === "classic" || mode === "expert") return <ClassicOrderFlow />;
  return <MagicOrderFlow />;
}

export default function OrderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center text-white">
        <div className="flex items-center gap-3">
          <span className="inline-block w-5 h-5 rounded-full border-2 border-yellow-400 border-t-transparent animate-spin" />
          Chargement…
        </div>
      </div>
    }>
      <OrderRouter />
    </Suspense>
  );
}
