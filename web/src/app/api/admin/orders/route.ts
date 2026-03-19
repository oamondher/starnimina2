import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";

/** GET — List all orders with filtering/pagination */
export async function GET(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");
  const status = searchParams.get("status"); // pending, paid, refunded
  const orderStatus = searchParams.get("orderStatus"); // processing, shipped, delivered
  const search = searchParams.get("search");

  const where: Record<string, unknown> = {};
  if (status) where.paymentStatus = status;
  if (orderStatus) where.orderStatus = orderStatus;
  if (search) {
    where.OR = [
      { registrationCode: { contains: search } },
      { buyerName: { contains: search } },
      { buyerEmail: { contains: search } },
      { starName: { contains: search } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.registration.findMany({
      where,
      include: { star: true, secondStar: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.registration.count({ where }),
  ]);

  return NextResponse.json({
    orders,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}

/** PATCH — Update order status */
export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, paymentStatus, orderStatus, trackingNumber } = await req.json();

    if (!id) {
      return NextResponse.json({ error: "Order ID required" }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (paymentStatus) data.paymentStatus = paymentStatus;
    if (orderStatus) data.orderStatus = orderStatus;
    if (trackingNumber !== undefined) data.trackingNumber = trackingNumber;
    if (orderStatus === "shipped") data.physicalShipped = true;

    const updated = await prisma.registration.update({
      where: { id },
      data,
      include: { star: true, secondStar: true },
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("Update order error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
