import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { scheduleCapsuleNotifications } from "@/lib/capsule-email";

type Params = { params: Promise<{ slug: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  const { slug } = await params;
  let session = null;
  try { session = await getServerSession(authOptions); } catch { /* anonymous allowed */ }

  const capsule = await prisma.capsule.findUnique({
    where: { slug },
    include: { items: true },
  });
  if (!capsule) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Authorization
  if (capsule.userId) {
    const user = session?.user?.email
      ? await prisma.user.findUnique({ where: { email: session.user.email } })
      : null;
    if (capsule.userId !== user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  if (capsule.status !== "draft") {
    return NextResponse.json({ error: "Already locked" }, { status: 400 });
  }

  if (capsule.items.length === 0) {
    return NextResponse.json({ error: "Add at least one memory before locking" }, { status: 422 });
  }

  if (new Date(capsule.opensAt) <= new Date()) {
    return NextResponse.json({ error: "Opening date must be in the future" }, { status: 422 });
  }

  const locked = await prisma.capsule.update({
    where: { slug },
    data: { status: "scheduled", lockedAt: new Date() },
  });

  // Schedule notifications (fire-and-forget)
  scheduleCapsuleNotifications(locked).catch(console.error);

  return NextResponse.json({ capsule: locked });
}
