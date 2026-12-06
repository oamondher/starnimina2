import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { emailOwnershipProven } from "@/lib/email-ownership";

/* ─── GET /api/account/cart — unified cart items ─── */
export async function GET(_req: NextRequest) {
  let session = null;
  try { session = await getServerSession(authOptions); } catch { /* ok */ }
  if (!session?.user?.email) {
    return NextResponse.json({ items: [] });
  }

  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ items: [] });

  // Fetch star orders. Guest orders matching the email only once ownership is proven.
  const canClaimByEmail = await emailOwnershipProven(user);
  const registrations = await prisma.registration.findMany({
    where: {
      OR: [
        { userId: user.id },
        ...(canClaimByEmail ? [{ buyerEmail: session.user.email, userId: null }] : []),
      ],
    },
    include: { star: true },
    orderBy: { createdAt: "desc" },
  });

  // Fetch capsules
  const capsules = await prisma.capsule.findMany({
    where: { userId: user.id },
    include: { _count: { select: { items: true } } },
    orderBy: { createdAt: "desc" },
  });

  const items = [];

  // Map star orders
  for (const reg of registrations) {
    const payStatus = reg.paymentStatus === "paid" ? "paid"
      : reg.orderStatus === "pending_confirmation" ? "validating"
      : "pending";

    items.push({
      id: reg.id,
      type: "star",
      name: reg.starName,
      price: reg.price,
      currency: reg.currency,
      status: payStatus,
      orderRef: reg.registrationCode,
      createdAt: reg.createdAt.toISOString(),
      starName: reg.starName,
      constellation: reg.star?.constellation || null,
      timeline: [
        { step: "Commandé", done: true, date: reg.createdAt.toISOString() },
        { step: "Paiement", done: reg.paymentStatus === "paid" },
        { step: "Validation", done: reg.orderStatus !== "pending_confirmation" && reg.paymentStatus === "paid" },
        { step: "Livraison", done: reg.orderStatus === "shipped" || reg.orderStatus === "delivered" },
      ],
    });

    // If this star has a starmap (all do), add it
    if (reg.paymentStatus === "paid") {
      items.push({
        id: `${reg.id}-map`,
        type: "starmap",
        name: `Carte du Ciel — ${reg.starName}`,
        price: 0,
        currency: reg.currency,
        status: "paid" as const,
        orderRef: reg.registrationCode,
        createdAt: reg.createdAt.toISOString(),
        timeline: [
          { step: "Commandé", done: true },
          { step: "Paiement", done: true },
          { step: "Validation", done: true },
          { step: "Livraison", done: reg.orderStatus === "shipped" || reg.orderStatus === "delivered" },
        ],
      });
    }
  }

  // Map capsules
  for (const cap of capsules) {
    const payStatus = cap.paymentStatus === "paid" ? "paid"
      : cap.paymentStatus === "unpaid" ? "unpaid"
      : "pending";

    items.push({
      id: cap.id,
      type: "capsule",
      name: cap.title,
      price: cap.price,
      currency: cap.currency,
      status: payStatus,
      orderRef: cap.slug,
      createdAt: cap.createdAt.toISOString(),
      opensAt: cap.opensAt.toISOString(),
      packageType: cap.packageType,
      timeline: [
        { step: "Commandé", done: true, date: cap.createdAt.toISOString() },
        { step: "Paiement", done: cap.paymentStatus === "paid" },
        { step: "Validation", done: cap.paymentStatus === "paid" },
        { step: "Livraison", done: cap.status === "scheduled" || cap.status === "opened" },
      ],
    });
  }

  return NextResponse.json({ items });
}
