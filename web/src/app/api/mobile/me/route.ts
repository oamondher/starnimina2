import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mobileUserId } from "@/lib/mobile-auth";

const STAR_FIELDS = {
  ra: true, dec: true, mag: true, constellation: true, properName: true,
  spect: true, dist: true, isBinary: true, hipId: true, colorIndex: true,
} as const;

/**
 * GET /api/mobile/me — everything the app's "Mon univers" needs in one call.
 *
 * Only data already linked to the account (userId) is returned. Orders are
 * deliberately NOT matched by buyer email: sign-up does not verify email
 * ownership yet, so email matching would expose other people's orders.
 */
export async function GET(req: NextRequest) {
  const userId = mobileUserId(req);
  if (!userId) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, image: true, createdAt: true },
  });
  if (!user) return NextResponse.json({ error: "Compte introuvable" }, { status: 401 });

  const [registrations, capsules] = await Promise.all([
    prisma.registration.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        registrationCode: true, starName: true, dedicatedTo: true, dedicationDate: true,
        occasion: true, packageType: true, certificateDesign: true, secondStarName: true,
        price: true, currency: true, paymentStatus: true, orderStatus: true,
        deliveryType: true, physicalShipped: true, trackingNumber: true, pdfGeneratedAt: true,
        createdAt: true,
        star: { select: STAR_FIELDS },
        secondStar: { select: STAR_FIELDS },
        capsule: { select: { slug: true, title: true, opensAt: true, status: true } },
      },
    }),
    prisma.capsule.findMany({
      where: { userId, isDisabled: false },
      orderBy: { opensAt: "asc" },
      select: {
        slug: true, title: true, recipientName: true, senderName: true, status: true,
        paymentStatus: true, packageType: true, opensAt: true, lockedAt: true, openedAt: true,
        storageUsedBytes: true, starReference: true, starName: true, createdAt: true,
        items: { select: { type: true } },
      },
    }),
  ]);

  const stars = registrations
    .filter((r) => r.paymentStatus === "paid")
    .map((r) => ({
      registrationCode: r.registrationCode,
      starName: r.starName,
      dedicatedTo: r.dedicatedTo,
      dedicationDate: r.dedicationDate,
      occasion: r.occasion,
      packageType: r.packageType,
      certificateDesign: r.certificateDesign,
      registeredAt: r.createdAt,
      star: r.star,
      secondStarName: r.secondStarName,
      secondStar: r.secondStar,
      capsule: r.capsule,
    }));

  const orders = registrations.map((r) => ({
    registrationCode: r.registrationCode,
    starName: r.starName,
    packageType: r.packageType,
    price: r.price,
    currency: r.currency,
    paymentStatus: r.paymentStatus,
    orderStatus: r.orderStatus,
    deliveryType: r.deliveryType,
    physicalShipped: r.physicalShipped,
    trackingNumber: r.trackingNumber,
    documentsReady: r.pdfGeneratedAt !== null,
    createdAt: r.createdAt,
  }));

  return NextResponse.json({
    user,
    stars,
    orders,
    capsules: capsules.map(({ items, ...c }) => ({
      ...c,
      itemCount: items.length,
      memories: {
        photos: items.filter((i) => i.type === "photo").length,
        videos: items.filter((i) => i.type === "video").length,
        audio: items.filter((i) => i.type === "audio").length,
        letters: items.filter((i) => i.type === "letter").length,
      },
    })),
  });
}
