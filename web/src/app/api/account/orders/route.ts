import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET — Fetch current user's orders */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const userId = (session.user as { id?: string }).id;

  // Find orders by userId OR by email (to catch orders placed before login)
  const orders = await prisma.registration.findMany({
    where: {
      OR: [
        ...(userId ? [{ userId }] : []),
        { buyerEmail: session.user.email },
      ],
    },
    include: { star: true },
    orderBy: { createdAt: "desc" },
  });

  // Link any unlinked orders to this user
  if (userId) {
    const unlinkedIds = orders.filter(o => !o.userId).map(o => o.id);
    if (unlinkedIds.length > 0) {
      await prisma.registration.updateMany({
        where: { id: { in: unlinkedIds } },
        data: { userId },
      });
    }
  }

  return NextResponse.json({ orders });
}
