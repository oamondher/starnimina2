import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  sendCapsuleReminderEmail,
  sendCapsuleUnlockEmail,
} from "@/lib/capsule-email";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";

/**
 * GET /api/cron/capsules
 * Called by an external cron (e.g. every hour).
 * VPS cron requests must include a bearer token.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorizedCronRequest(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  let sent = 0;
  let errors = 0;

  // Find all pending notifications due now
  const pending = await prisma.capsuleNotification.findMany({
    where: {
      sentAt: null,
      failed: false,
      scheduledAt: { lte: now },
    },
    include: { capsule: true },
    take: 100,
  });

  for (const notif of pending) {
    const capsule = notif.capsule;
    if (capsule.isDisabled) continue;

    try {
      if (notif.type === "reminder_24h") {
        await sendCapsuleReminderEmail(capsule);
      } else if (notif.type === "opening") {
        await sendCapsuleUnlockEmail(capsule);
        // Also update capsule status if still scheduled
        if (capsule.status === "scheduled") {
          await prisma.capsule.update({
            where: { id: capsule.id },
            data: { status: "opened", openedAt: now },
          });
        }
      }

      await prisma.capsuleNotification.update({
        where: { id: notif.id },
        data: { sentAt: now },
      });
      sent++;
    } catch (err) {
      await prisma.capsuleNotification.update({
        where: { id: notif.id },
        data: { failed: true },
      });
      errors++;
      console.error(`Capsule notification ${notif.id} failed:`, err);
    }
  }

  return NextResponse.json({ processed: pending.length, sent, errors });
}
