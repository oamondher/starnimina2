import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  sendCapsuleReminderEmail,
  sendCapsuleUnlockEmail,
} from "@/lib/capsule-email";

/**
 * GET /api/cron/capsules
 * Called by an external cron (e.g. every hour).
 * Also called internally by the VPS cron via:
 *   curl -s https://starnomina.tn/api/cron/capsules \
 *        -H "Authorization: Bearer $CRON_SECRET"
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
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
