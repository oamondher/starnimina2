import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  addPushSubscription, getPushPublicKey, listPushDevices, removePushSubscription, sendAdminPush,
} from "@/lib/admin-push";

export const runtime = "nodejs";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

/** GET — VAPID public key + registered devices */
export async function GET() {
  if (!(await isAdminAuthenticated())) return unauthorized();
  return NextResponse.json({ publicKey: getPushPublicKey(), devices: listPushDevices() });
}

/** POST — { subscription, device } registers this device; { test: true } sends a test alert */
export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const body = await req.json().catch(() => ({}));

  if (body?.test) {
    const sent = await sendAdminPush({
      title: "StarNomina · test ✦",
      body: "Les notifications admin fonctionnent sur cet appareil.",
      url: "/admin",
      tag: "test",
    });
    return NextResponse.json({ sent });
  }

  const sub = body?.subscription;
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth || typeof sub.endpoint !== "string" || !sub.endpoint.startsWith("https://")) {
    return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  }
  addPushSubscription(
    { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } },
    typeof body.device === "string" ? body.device.slice(0, 80) : undefined,
  );
  return NextResponse.json({ ok: true });
}

/** DELETE — { endpoint } unregisters a device */
export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const { endpoint } = await req.json().catch(() => ({}));
  if (typeof endpoint !== "string") return NextResponse.json({ error: "endpoint required" }, { status: 400 });
  removePushSubscription(endpoint);
  return NextResponse.json({ ok: true });
}
