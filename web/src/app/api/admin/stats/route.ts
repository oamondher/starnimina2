import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalOrders,
    paidOrders,
    pendingOrders,
    refundedOrders,
    processingOrders,
    shippedOrders,
    deliveredOrders,
    todayOrders,
    monthOrders,
    totalRevenue,
    monthRevenue,
    recentOrders,
    availableStars,
    totalStars,
  ] = await Promise.all([
    prisma.registration.count(),
    prisma.registration.count({ where: { paymentStatus: "paid" } }),
    prisma.registration.count({ where: { paymentStatus: "pending" } }),
    prisma.registration.count({ where: { paymentStatus: "refunded" } }),
    prisma.registration.count({ where: { orderStatus: "processing" } }),
    prisma.registration.count({ where: { orderStatus: "shipped" } }),
    prisma.registration.count({ where: { orderStatus: "delivered" } }),
    prisma.registration.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.registration.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.registration.aggregate({
      _sum: { price: true },
      where: { paymentStatus: "paid" },
    }),
    prisma.registration.aggregate({
      _sum: { price: true },
      where: { paymentStatus: "paid", createdAt: { gte: monthStart } },
    }),
    prisma.registration.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { star: true },
    }),
    prisma.star.count({ where: { isAvailable: true } }),
    prisma.star.count(),
  ]);

  return NextResponse.json({
    overview: {
      totalOrders,
      paidOrders,
      pendingOrders,
      refundedOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      todayOrders,
      monthOrders,
    },
    revenue: {
      total: totalRevenue._sum.price ?? 0,
      month: monthRevenue._sum.price ?? 0,
      currency: "TND",
    },
    stars: {
      available: availableStars,
      total: totalStars,
      named: totalStars - availableStars,
    },
    recentOrders,
  });
}
