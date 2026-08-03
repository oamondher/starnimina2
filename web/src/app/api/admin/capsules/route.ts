import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q");

  const capsules = await prisma.capsule.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(q ? {
        OR: [
          { title: { contains: q } },
          { recipientEmail: { contains: q } },
          { recipientName: { contains: q } },
          { slug: { contains: q } },
        ],
      } : {}),
    },
    include: { _count: { select: { items: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const stats = await prisma.capsule.groupBy({
    by: ["status"],
    _count: true,
  });

  const totalStorage = await prisma.capsule.aggregate({ _sum: { storageUsedBytes: true } });

  return NextResponse.json({ capsules, stats, totalStorage: totalStorage._sum.storageUsedBytes ?? 0 });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, isDisabled, disableReason, paymentStatus } = await req.json();

  const updateData: Record<string, unknown> = {};
  if (typeof isDisabled === "boolean") updateData.isDisabled = isDisabled;
  if (disableReason !== undefined) updateData.disableReason = disableReason ?? null;
  if (paymentStatus && ["pending_payment", "paid", "unpaid"].includes(paymentStatus)) {
    updateData.paymentStatus = paymentStatus;
  }

  const capsule = await prisma.capsule.update({
    where: { id },
    data: updateData,
  });
  return NextResponse.json({ capsule });
}
