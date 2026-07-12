import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ slug: string }> };

/* ─── GET /api/capsules/[slug]/open — public opening ──── */
export async function GET(_req: NextRequest, { params }: Params) {
  const { slug } = await params;
  const capsule = await prisma.capsule.findUnique({
    where: { slug },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });

  if (!capsule) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (capsule.isDisabled) return NextResponse.json({ error: "Capsule unavailable" }, { status: 451 });

  // Not yet due
  if (new Date(capsule.opensAt) > new Date()) {
    return NextResponse.json({ error: "This capsule is not yet open", opensAt: capsule.opensAt }, { status: 403 });
  }

  // Mark as opened
  if (capsule.status === "scheduled") {
    await prisma.capsule.update({
      where: { slug },
      data: { status: "opened", openedAt: new Date() },
    });
  }

  // Track view
  await prisma.capsule.update({
    where: { slug },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({ capsule });
}
