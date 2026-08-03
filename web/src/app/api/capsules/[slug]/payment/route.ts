import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { scheduleCapsuleNotifications } from "@/lib/capsule-email";

type Params = { params: Promise<{ slug: string }> };

/* ─── POST /api/capsules/[slug]/payment — validate capsule payment ─── */
export async function POST(req: NextRequest, { params }: Params) {
  const { slug } = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check admin role for manual validation
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  const capsule = await prisma.capsule.findUnique({
    where: { slug },
    include: { items: true },
  });
  if (!capsule) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const { action } = body; // "approve" | "reject"

  if (action === "approve") {
    // Approve payment AND seal the capsule if it has items and a future date
    const canSeal = capsule.items.length > 0 && new Date(capsule.opensAt) > new Date();
    const updated = await prisma.capsule.update({
      where: { slug },
      data: {
        paymentStatus: "paid",
        ...(canSeal && capsule.status === "draft" ? {
          status: "scheduled",
          lockedAt: new Date(),
        } : {}),
      },
    });
    // Schedule notifications if capsule was sealed
    if (canSeal && capsule.status === "draft") {
      scheduleCapsuleNotifications(updated).catch(console.error);
    }
    return NextResponse.json({ capsule: updated });
  }

  if (action === "reject") {
    const updated = await prisma.capsule.update({
      where: { slug },
      data: { paymentStatus: "unpaid" },
    });
    return NextResponse.json({ capsule: updated });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

/* ─── GET /api/capsules/[slug]/payment — get payment status ─── */
export async function GET(_req: NextRequest, { params }: Params) {
  const { slug } = await params;

  const capsule = await prisma.capsule.findUnique({
    where: { slug },
    select: { slug: true, paymentStatus: true, paymentMethod: true, price: true, currency: true, packageType: true },
  });

  if (!capsule) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ payment: capsule });
}
