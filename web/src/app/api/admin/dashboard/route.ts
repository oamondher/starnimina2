import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";

/**
 * Admin dashboard data — every number comes from the database.
 * GET /api/admin/dashboard?range=7|30|90
 * KPIs are compared with the previous period of the same length.
 */

const DAY = 24 * 60 * 60 * 1000;

function dayKey(d: Date) {
  // Local calendar day (server timezone), stable string key
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return cur === 0 ? 0 : null; // null = "new" (no base to compare)
  return ((cur - prev) / prev) * 100;
}

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rangeParam = parseInt(new URL(req.url).searchParams.get("range") ?? "30", 10);
  const range = [7, 30, 90].includes(rangeParam) ? rangeParam : 30;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(todayStart.getTime() - (range - 1) * DAY);
  const prevStart = new Date(start.getTime() - range * DAY);

  const select = {
    id: true, createdAt: true, price: true, currency: true, paymentStatus: true,
    paymentMethod: true, packageType: true, orderStatus: true, occasion: true,
  } as const;

  const [cur, prev, pipeline, capsulesCur, capsulesPrev, capsulePending, recentOrders, recentCapsules, starsTotal, starsAvailable] =
    await Promise.all([
      prisma.registration.findMany({ where: { createdAt: { gte: start } }, select }),
      prisma.registration.findMany({ where: { createdAt: { gte: prevStart, lt: start } }, select }),
      prisma.registration.groupBy({ by: ["orderStatus", "paymentStatus"], _count: true }),
      prisma.capsule.count({ where: { createdAt: { gte: start } } }),
      prisma.capsule.count({ where: { createdAt: { gte: prevStart, lt: start } } }),
      prisma.capsule.count({ where: { paymentStatus: "pending_payment", paymentMethod: { not: null } } }),
      prisma.registration.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        select: {
          id: true, registrationCode: true, starName: true, buyerName: true, buyerEmail: true, buyerPhone: true,
          packageType: true, price: true, currency: true, paymentStatus: true, paymentMethod: true,
          orderStatus: true, shippingCity: true, createdAt: true, updatedAt: true,
        },
      }),
      prisma.capsule.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        select: { id: true, slug: true, title: true, senderName: true, paymentStatus: true, status: true, price: true, createdAt: true },
      }),
      prisma.star.count(),
      prisma.star.count({ where: { isAvailable: true } }),
    ]);

  // ── KPIs (paid revenue in TND; other currencies reported apart) ──
  const paid = (rows: typeof cur) => rows.filter((r) => r.paymentStatus === "paid");
  const sumTnd = (rows: typeof cur) => rows.filter((r) => (r.currency || "TND").toUpperCase() === "TND").reduce((s, r) => s + r.price, 0);

  const revenue = sumTnd(paid(cur));
  const revenuePrev = sumTnd(paid(prev));
  const orders = cur.length;
  const ordersPrev = prev.length;
  const paidCount = paid(cur).length;
  const paidCountPrev = paid(prev).length;
  const aov = paidCount ? revenue / paidCount : 0;
  const aovPrev = paidCountPrev ? revenuePrev / paidCountPrev : 0;
  const otherCurrencies = Array.from(new Set(paid(cur).map((r) => (r.currency || "TND").toUpperCase()).filter((c) => c !== "TND")));

  // ── Daily series ──
  const days: { date: string; revenue: number; orders: number; paid: number }[] = [];
  const index = new Map<string, number>();
  for (let i = 0; i < range; i++) {
    const d = new Date(start.getTime() + i * DAY);
    index.set(dayKey(d), days.length);
    days.push({ date: dayKey(d), revenue: 0, orders: 0, paid: 0 });
  }
  for (const r of cur) {
    const i = index.get(dayKey(new Date(r.createdAt)));
    if (i === undefined) continue;
    days[i].orders += 1;
    if (r.paymentStatus === "paid") {
      days[i].paid += 1;
      if ((r.currency || "TND").toUpperCase() === "TND") days[i].revenue += r.price;
    }
  }

  // ── Breakdowns (current period) ──
  const breakdown = (key: "packageType" | "paymentMethod" | "occasion") => {
    const m = new Map<string, { key: string; orders: number; revenue: number }>();
    for (const r of cur) {
      const k = (r[key] as string | null) || "unknown";
      const e = m.get(k) ?? { key: k, orders: 0, revenue: 0 };
      e.orders += 1;
      if (r.paymentStatus === "paid" && (r.currency || "TND").toUpperCase() === "TND") e.revenue += r.price;
      m.set(k, e);
    }
    return Array.from(m.values()).sort((a, b) => b.orders - a.orders);
  };

  // ── Pipeline (all time, what needs action now) ──
  const count = (pred: (g: (typeof pipeline)[number]) => boolean) =>
    pipeline.filter(pred).reduce((s, g) => s + g._count, 0);
  const pipelineOut = {
    toConfirm: count((g) => g.orderStatus === "pending_confirmation"),
    awaitingPayment: count((g) => g.paymentStatus === "pending" && g.orderStatus !== "pending_confirmation"),
    toShip: count((g) => g.orderStatus === "processing" && g.paymentStatus === "paid"),
    shipped: count((g) => g.orderStatus === "shipped"),
    delivered: count((g) => g.orderStatus === "delivered"),
    refunded: count((g) => g.paymentStatus === "refunded"),
    capsulesAwaitingPayment: capsulePending,
  };

  // ── Activity feed (real events with real timestamps) ──
  type Activity = { id: string; type: "order" | "paid" | "shipped" | "delivered" | "capsule"; title: string; detail: string; at: string; href: string };
  const activity: Activity[] = [];
  for (const o of recentOrders) {
    activity.push({
      id: `o-${o.id}`, type: "order",
      title: `Nouvelle commande ${o.registrationCode}`,
      detail: `${o.buyerName} · ${o.price} ${o.currency}`,
      at: o.createdAt.toISOString(), href: `/admin/orders?search=${encodeURIComponent(o.registrationCode)}`,
    });
    const changed = o.updatedAt.getTime() - o.createdAt.getTime() > 60_000;
    if (changed && (o.orderStatus === "shipped" || o.orderStatus === "delivered")) {
      activity.push({
        id: `s-${o.id}`, type: o.orderStatus as "shipped" | "delivered",
        title: `${o.orderStatus === "shipped" ? "Expédiée" : "Livrée"} · ${o.registrationCode}`,
        detail: o.shippingCity ? `vers ${o.shippingCity}` : o.buyerName,
        at: o.updatedAt.toISOString(), href: `/admin/orders?search=${encodeURIComponent(o.registrationCode)}`,
      });
    } else if (changed && o.paymentStatus === "paid") {
      activity.push({
        id: `p-${o.id}`, type: "paid",
        title: `Paiement reçu · ${o.registrationCode}`,
        detail: `${o.price} ${o.currency}${o.paymentMethod ? ` · ${o.paymentMethod}` : ""}`,
        at: o.updatedAt.toISOString(), href: `/admin/orders?search=${encodeURIComponent(o.registrationCode)}`,
      });
    }
  }
  for (const c of recentCapsules) {
    activity.push({
      id: `c-${c.id}`, type: "capsule",
      title: `Capsule « ${c.title} »`,
      detail: `${c.senderName} · ${c.price} TND`,
      at: c.createdAt.toISOString(), href: `/admin/capsules`,
    });
  }
  activity.sort((a, b) => b.at.localeCompare(a.at));

  return NextResponse.json({
    range,
    generatedAt: now.toISOString(),
    kpis: {
      revenue: { value: revenue, change: pctChange(revenue, revenuePrev), currency: "TND", otherCurrencies },
      orders: { value: orders, change: pctChange(orders, ordersPrev) },
      paidOrders: { value: paidCount, change: pctChange(paidCount, paidCountPrev) },
      aov: { value: aov, change: pctChange(aov, aovPrev) },
      paidRate: { value: orders ? (paidCount / orders) * 100 : 0 },
      capsules: { value: capsulesCur, change: pctChange(capsulesCur, capsulesPrev) },
      stars: { named: starsTotal - starsAvailable, available: starsAvailable },
    },
    series: days,
    byPackage: breakdown("packageType"),
    byPayment: breakdown("paymentMethod"),
    byOccasion: breakdown("occasion").slice(0, 6),
    pipeline: pipelineOut,
    recentOrders,
    activity: activity.slice(0, 12),
  });
}
