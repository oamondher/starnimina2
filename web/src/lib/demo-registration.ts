import type { Registration, Star } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Public demo code — lets visitors (and testers) open the personal
 * observatory without an order. Nothing is written to the database: the
 * registration is built in memory around a REAL catalogue star that has no
 * proper name (StarNomina never "renames" stars such as Sirius). Every screen
 * that shows it says « Démo », and no HD document is ever delivered for it.
 */
export const DEMO_CODE = "DEMO-2026";

export function isDemoCode(code: string | null | undefined): boolean {
  return !!code && code.trim().toUpperCase() === DEMO_CODE;
}

export type DemoRegistration = Registration & { star: Star; secondStar: Star | null };

/** A real, unnamed star of Orion (mag 4–5), stable across catalogue copies. */
async function demoStar(): Promise<Star | null> {
  const base = { properName: null, constellation: "Ori", mag: { gte: 4, lte: 5 }, hipId: { not: null } };
  return (
    (await prisma.star.findFirst({ where: { ...base, isAvailable: true }, orderBy: { hipId: "asc" } })) ??
    (await prisma.star.findFirst({ where: base, orderBy: { hipId: "asc" } }))
  );
}

export async function demoRegistration(): Promise<DemoRegistration | null> {
  const star = await demoStar();
  if (!star) return null;
  const at = new Date("2026-03-20T12:00:00.000Z");
  return {
    id: "demo",
    registrationCode: DEMO_CODE,
    starId: star.id,
    star,
    secondStarId: null,
    secondStar: null,
    secondStarName: null,
    starName: "Lumina Nova",
    dedicatedTo: "Démo StarNomina",
    personalMessage: "Exemple de message : quoi qu'il arrive, lève les yeux — je serai là, dans cette lumière.",
    dedicationDate: at,
    occasion: "demo",
    buyerName: "Démo",
    buyerEmail: "demo@starnomina.com",
    buyerPhone: null,
    shippingName: null,
    shippingAddress: null,
    shippingCity: null,
    shippingCountry: null,
    shippingZip: null,
    packageType: "constellation",
    certificateDesign: "classic",
    certificateFrame: "none",
    certificateBg: "default",
    certificateOrientation: "portrait",
    starMapBg: "default",
    starMapFrame: "none",
    deliveryType: "digital",
    price: 0,
    currency: "TND",
    paymentIntentId: null,
    paymentMethod: null,
    paymentStatus: "paid",
    orderStatus: "delivered",
    pdfGeneratedAt: null,
    pdfUrl: null,
    physicalShipped: false,
    trackingNumber: null,
    createdAt: at,
    updatedAt: at,
    userId: null,
  };
}
