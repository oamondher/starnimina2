import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emailOwnershipProven } from "@/lib/email-ownership";

/** GET — Fetch current user's orders */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const userId = (session.user as { id?: string }).id;
  const user = userId
    ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, emailVerified: true, createdAt: true } })
    : null;
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  // Guest orders placed with this email are only attached once the person
  // has proven they own the address (code confirmed or Google sign-in).
  const canClaimByEmail = !!user.email && (await emailOwnershipProven(user));

  const orders = await prisma.registration.findMany({
    where: {
      OR: [
        { userId: user.id },
        ...(canClaimByEmail ? [{ buyerEmail: user.email!, userId: null }] : []),
      ],
    },
    include: { star: true },
    orderBy: { createdAt: "desc" },
  });

  const unlinkedIds = orders.filter((o) => !o.userId).map((o) => o.id);
  if (unlinkedIds.length > 0) {
    await prisma.registration.updateMany({
      where: { id: { in: unlinkedIds }, userId: null },
      data: { userId: user.id },
    });
  }

  return NextResponse.json({ orders, emailVerified: canClaimByEmail });
}
