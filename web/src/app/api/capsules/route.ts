import { NextRequest, NextResponse } from "next/server";
import { notifyAdmin } from "@/lib/admin-notify";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

function generateSlug(): string {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `CAP-${year}-${rand}`;
}

/* ─── GET /api/capsules — list user's capsules ─────────── */
export async function GET(req: NextRequest) {
  let session = null;
  try { session = await getServerSession(authOptions); } catch { /* ok */ }
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ capsules: [] });

  const capsules = await prisma.capsule.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, slug: true, title: true, recipientName: true, recipientEmail: true,
      status: true, paymentStatus: true, packageType: true, price: true, currency: true,
      opensAt: true, lockedAt: true, openedAt: true, storageUsedBytes: true, createdAt: true,
      items: { select: { id: true, type: true } },
      _count: { select: { items: true } },
    },
  });

  return NextResponse.json({ capsules });
}

/* ─── POST /api/capsules — create capsule draft ─────────── */
export async function POST(req: NextRequest) {
  let session = null;
  try { session = await getServerSession(authOptions); } catch { /* anonymous allowed */ }
  const body = await req.json();

  const {
    title,
    recipientName,
    recipientEmail,
    senderName,
    dedication,
    opensAt,
    visibility = "private",
    starReference,
    starName,
    registrationId,
    packageType = "essentielle",
    paymentMethod,
  } = body;

  if (!title || !recipientName || !recipientEmail || !senderName || !opensAt) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const openDate = new Date(opensAt);
  if (isNaN(openDate.getTime()) || openDate <= new Date()) {
    return NextResponse.json({ error: "Opening date must be in the future" }, { status: 400 });
  }

  const user = session?.user?.email
    ? await prisma.user.findUnique({ where: { email: session.user.email } })
    : null;

  // Ensure slug is unique
  let slug = generateSlug();
  while (await prisma.capsule.findUnique({ where: { slug } })) {
    slug = generateSlug();
  }

  // Determine price based on package
  const CAPSULE_PRICES: Record<string, number> = {
    essentielle: 19,
    premium: 39,
    etoile_premium: 109,
  };
  const price = CAPSULE_PRICES[packageType] ?? 19;

  const capsule = await prisma.capsule.create({
    data: {
      slug,
      title,
      recipientName,
      recipientEmail,
      senderName,
      dedication: dedication || null,
      opensAt: openDate,
      visibility,
      status: "draft",
      paymentStatus: "pending_payment",
      paymentMethod: paymentMethod || null,
      packageType,
      price,
      currency: "TND",
      userId: user?.id ?? null,
      starReference: starReference || null,
      starName: starName || null,
      registrationId: registrationId || null,
    },
  });

  if (paymentMethod) {
    void notifyAdmin({
      title: `⏳ Nouvelle capsule · ${price} TND`,
      body: `« ${title} » · ${senderName} · ${paymentMethod}`,
      url: "/admin/capsules",
      tag: `capsule-${slug}`,
      email: {
        subject: `Nouvelle capsule StarNomina · ${price} TND (${paymentMethod})`,
        rows: [["Capsule", title], ["Expéditeur", senderName], ["Destinataire", `${recipientName} <${recipientEmail}>`], ["Formule", packageType], ["Prix", `${price} TND`], ["Paiement", paymentMethod], ["Référence", slug]],
      },
    });
  }

  return NextResponse.json({ capsule }, { status: 201 });
}
