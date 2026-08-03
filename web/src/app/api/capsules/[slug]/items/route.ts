import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import { join, extname } from "path";

type Params = { params: Promise<{ slug: string }> };

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "photo",
  "image/png": "photo",
  "image/webp": "photo",
  "image/gif": "photo",
  "video/mp4": "video",
  "video/webm": "video",
  "audio/mpeg": "audio",
  "audio/mp4": "audio",
  "audio/wav": "audio",
  "audio/ogg": "audio",
  "audio/webm": "audio",
};

const MAX_SIZES: Record<string, number> = {
  photo: 15 * 1024 * 1024,   // 15 MB
  video: 200 * 1024 * 1024,  // 200 MB
  audio: 50 * 1024 * 1024,   // 50 MB
};

export async function POST(req: NextRequest, { params }: Params) {
  const { slug } = await params;
  let session = null;
  try { session = await getServerSession(authOptions); } catch { /* anonymous allowed */ }

  const capsule = await prisma.capsule.findUnique({ where: { slug } });
  if (!capsule) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Auth check
  if (capsule.userId) {
    const user = session?.user?.email
      ? await prisma.user.findUnique({ where: { email: session.user.email } })
      : null;
    if (capsule.userId !== user?.id)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (capsule.status !== "draft") {
    return NextResponse.json({ error: "Capsule is locked" }, { status: 403 });
  }

  // No payment gate — users can freely add memories to draft capsules
  // Payment is required only when sealing (locking) the capsule

  const formData = await req.formData();
  const type = formData.get("type") as string;
  const title = (formData.get("title") as string) ?? "";
  const caption = (formData.get("caption") as string) ?? "";

  // Letter — text only
  if (type === "letter") {
    const content = formData.get("content") as string;
    if (!content?.trim()) return NextResponse.json({ error: "Letter content is empty" }, { status: 422 });

    const item = await prisma.capsuleItem.create({
      data: {
        capsuleId: capsule.id,
        type: "letter",
        content,
        title,
        caption,
        sortOrder: await getNextSortOrder(capsule.id),
      },
    });
    return NextResponse.json({ item }, { status: 201 });
  }

  // File-based item
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 422 });

  const mimeType = file.type;
  const itemType = ALLOWED_MIME[mimeType];
  if (!itemType) return NextResponse.json({ error: "Unsupported file type" }, { status: 422 });

  const maxSize = MAX_SIZES[itemType] ?? 15 * 1024 * 1024;
  if (file.size > maxSize) {
    return NextResponse.json({ error: `File too large (max ${maxSize / 1024 / 1024}MB)` }, { status: 422 });
  }

  const ext = extname(file.name) || `.${mimeType.split("/")[1]}`;
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
  const dir = join(process.cwd(), "public", "capsules", slug);
  await mkdir(dir, { recursive: true });
  const filePath = `/capsules/${slug}/${filename}`;
  const fullPath = join(dir, filename);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(fullPath, buffer);

  const item = await prisma.capsuleItem.create({
    data: {
      capsuleId: capsule.id,
      type: itemType,
      filePath,
      originalFilename: file.name,
      mimeType,
      fileSizeBytes: file.size,
      title,
      caption,
      sortOrder: await getNextSortOrder(capsule.id),
    },
  });

  // Update storage counter
  await prisma.capsule.update({
    where: { id: capsule.id },
    data: { storageUsedBytes: { increment: file.size } },
  });

  return NextResponse.json({ item }, { status: 201 });
}

async function getNextSortOrder(capsuleId: string): Promise<number> {
  const last = await prisma.capsuleItem.findFirst({
    where: { capsuleId },
    orderBy: { sortOrder: "desc" },
  });
  return (last?.sortOrder ?? -1) + 1;
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const { slug } = await params;
  let session = null;
  try { session = await getServerSession(authOptions); } catch { /* anonymous allowed */ }
  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("itemId");
  if (!itemId) return NextResponse.json({ error: "itemId required" }, { status: 400 });

  const capsule = await prisma.capsule.findUnique({ where: { slug } });
  if (!capsule) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (capsule.userId) {
    const user = session?.user?.email
      ? await prisma.user.findUnique({ where: { email: session.user.email } })
      : null;
    if (capsule.userId !== user?.id)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const item = await prisma.capsuleItem.findUnique({ where: { id: itemId } });
  if (!item || item.capsuleId !== capsule.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (item.filePath) {
    const { unlink } = await import("fs/promises");
    try { await unlink(join(process.cwd(), "public", item.filePath)); } catch { /* ok */ }
  }

  await prisma.capsuleItem.delete({ where: { id: itemId } });
  if (item.fileSizeBytes) {
    await prisma.capsule.update({
      where: { id: capsule.id },
      data: { storageUsedBytes: { decrement: item.fileSizeBytes } },
    });
  }

  return NextResponse.json({ ok: true });
}
