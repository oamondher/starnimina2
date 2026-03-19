import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendCertificateEmail } from "@/lib/email";
import { generateCertificatePDF, generateStarMapPDF, generateBinaryCardPDF } from "@/lib/pdf";

/**
 * GET /api/cron/certificates
 *
 * Finds paid registrations whose certificate PDFs have NOT yet been sent
 * and whose payment was confirmed at least 10 minutes ago, then:
 *  1. Generates the certificate & star-map PDFs
 *  2. Sends them as email attachments
 *  3. Marks `pdfGeneratedAt` so they are not processed again
 *
 * Intended to be called periodically (Vercel Cron, external cron, etc.)
 * You can also call it manually: GET /api/cron/certificates?secret=YOUR_CRON_SECRET
 */
export async function GET(req: NextRequest) {
  // Optional: protect with a shared secret
  const secret = req.nextUrl.searchParams.get("secret");
  const expected = process.env.CRON_SECRET;
  if (expected && secret !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const TEN_MINUTES_AGO = new Date(Date.now() - 10 * 60 * 1000);

  // Find registrations that are paid, have no PDF yet, and were updated 10+ min ago
  const pending = await prisma.registration.findMany({
    where: {
      paymentStatus: "paid",
      pdfGeneratedAt: null,
      updatedAt: { lte: TEN_MINUTES_AGO },
    },
    include: { star: true, secondStar: true },
    take: 10, // process in batches
  });

  const results: { code: string; ok: boolean; error?: string }[] = [];

  for (const reg of pending) {
    try {
      // Generate PDFs
      const [certPdf, mapPdf, binaryCardPdf] = await Promise.all([
        generateCertificatePDF(reg as never),
        generateStarMapPDF(reg as never),
        generateBinaryCardPDF(reg as never),
      ]);

      // Send the email with attachments
      await sendCertificateEmail(reg as never, certPdf, mapPdf, binaryCardPdf ?? undefined);

      // Mark as sent
      await prisma.registration.update({
        where: { id: reg.id },
        data: { pdfGeneratedAt: new Date() },
      });

      results.push({ code: reg.registrationCode, ok: true });
    } catch (err) {
      console.error(`Failed to process certificate for ${reg.registrationCode}:`, err);
      results.push({
        code: reg.registrationCode,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return NextResponse.json({
    processed: results.length,
    results,
  });
}
