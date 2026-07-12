import { NextRequest, NextResponse } from "next/server";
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
    include: { items: { select: { id: true, type: true } }, _count: { select: { items: true } } },
    orderBy: { createdAt: "desc" },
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
      userId: user?.id ?? null,
      starReference: starReference || null,
      starName: starName || null,
      registrationId: registrationId || null,
    },
  });

  return NextResponse.json({ capsule }, { status: 201 });
}
