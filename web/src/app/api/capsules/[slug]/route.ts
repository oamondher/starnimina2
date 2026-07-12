import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sendCapsuleLockConfirmationEmail, scheduleCapsuleNotifications } from "@/lib/capsule-email";

type Params = { params: Promise<{ slug: string }> };

async function getCapsuleForSession(slug: string) {
  let session = null;
  try { session = await getServerSession(authOptions); } catch { /* anonymous allowed */ }
  const capsule = await prisma.capsule.findUnique({
    where: { slug },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });
  if (!capsule) return { capsule: null, error: "Not found", status: 404 };

  // Owner check: must be logged-in user or email match via session
  if (capsule.userId) {
    const user = session?.user?.email
      ? await prisma.user.findUnique({ where: { email: session.user.email } })
      : null;
    if (capsule.userId !== user?.id) {
      return { capsule: null, error: "Unauthorized", status: 401 };
    }
  }
  return { capsule, error: null, status: 200 };
}

/* ─── GET /api/capsules/[slug] ─────────────────────────── */
export async function GET(_req: NextRequest, { params }: Params) {
  const { slug } = await params;
  const { capsule, error, status } = await getCapsuleForSession(slug);
  if (error) return NextResponse.json({ error }, { status });
  return NextResponse.json({ capsule });
}

/* ─── PATCH /api/capsules/[slug] — update fields ──────── */
export async function PATCH(req: NextRequest, { params }: Params) {
  const { slug } = await params;
  const { capsule, error, status } = await getCapsuleForSession(slug);
  if (error) return NextResponse.json({ error }, { status });
  if (!capsule) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (capsule.status !== "draft") {
    return NextResponse.json({ error: "Capsule is locked and cannot be modified" }, { status: 403 });
  }

  const body = await req.json();
  const allowed = ["title", "dedication", "coverImagePath", "opensAt", "visibility", "starReference", "starName"];
  const updates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) updates[key] = key === "opensAt" ? new Date(body[key]) : body[key];
  }

  const updated = await prisma.capsule.update({ where: { slug }, data: updates });
  return NextResponse.json({ capsule: updated });
}

/* ─── POST /api/capsules/[slug]/lock ─── handled separately */
/* ─── DELETE /api/capsules/[slug] ──────────────────────── */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { slug } = await params;
  const { capsule, error, status } = await getCapsuleForSession(slug);
  if (error) return NextResponse.json({ error }, { status });
  if (!capsule) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (capsule.status === "opened") {
    return NextResponse.json({ error: "Opened capsules cannot be deleted" }, { status: 403 });
  }

  // Delete files
  const { unlink } = await import("fs/promises");
  const { join } = await import("path");
  for (const item of capsule.items) {
    if (item.filePath) {
      try { await unlink(join(process.cwd(), "public", item.filePath)); } catch { /* already gone */ }
    }
  }

  await prisma.capsule.delete({ where: { slug } });
  return NextResponse.json({ ok: true });
}
