import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateCertificatePDF, generateStarMapPDF, generateKeepsakeCardPDF } from "@/lib/pdf";
import { isDemoCode } from "@/lib/demo-registration";

/**
 * GET /api/documents?code=SR-2026-ABCDEF&type=certificate|starmap|keepsakecard&format=pdf|png
 *
 * Public but code-protected endpoint for downloading documents.
 * format=pdf (default): full PDF document
 * format=png: rendered PNG preview image (for mobile thumbnails)
 * Used by the mobile app so clients can download their documents
 * without needing admin access.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const type = searchParams.get("type"); // "certificate", "starmap", or "keepsakecard"
  const format = searchParams.get("format") ?? "pdf"; // "pdf" or "png"

  if (!code || !type) {
    return NextResponse.json(
      { error: "Registration code and document type required" },
      { status: 400 }
    );
  }

  if (!["certificate", "starmap", "keepsakecard"].includes(type)) {
    return NextResponse.json(
      { error: "Invalid document type. Use 'certificate', 'starmap', or 'keepsakecard'" },
      { status: 400 }
    );
  }

  if (!["pdf", "png"].includes(format)) {
    return NextResponse.json(
      { error: "Invalid format. Use 'pdf' or 'png'" },
      { status: 400 }
    );
  }

  // The public demo never delivers a document (its previews are drawn in the page, watermarked)
  if (isDemoCode(code)) {
    return NextResponse.json({ error: "No document for the demo — order your star to receive yours." }, { status: 403 });
  }

  const registration = await prisma.registration.findUnique({
    where: { registrationCode: code.toUpperCase() },
    include: { star: true, secondStar: true },
  });

  if (!registration) {
    return NextResponse.json({ error: "Registration not found" }, { status: 404 });
  }

  if (registration.paymentStatus !== "paid") {
    return NextResponse.json({ error: "Registration not confirmed" }, { status: 402 });
  }

  try {
    let pdfBuffer: Buffer;
    let filename: string;

    if (type === "certificate") {
      pdfBuffer = await generateCertificatePDF(registration as never);
      filename = `StarNomina-Certificate-${registration.registrationCode}`;
    } else if (type === "starmap") {
      pdfBuffer = await generateStarMapPDF(registration as never);
      filename = `StarNomina-StarMap-${registration.registrationCode}`;
    } else {
      pdfBuffer = await generateKeepsakeCardPDF(registration as never);
      filename = `StarNomina-KeepsakeCard-${registration.registrationCode}`;
    }

    if (format === "png") {
      // Convert first page of PDF to PNG using pdf-lib + sharp
      try {
        const sharp = (await import("sharp")).default;
        // Render PDF buffer to PNG at 2x resolution for crisp previews
        const pngBuffer = await sharp(pdfBuffer, { density: 200 })
          .png({ quality: 90 })
          .toBuffer();

        return new NextResponse(new Uint8Array(pngBuffer), {
          status: 200,
          headers: {
            "Content-Type": "image/png",
            "Content-Disposition": `inline; filename="${filename}.png"`,
            "Content-Length": pngBuffer.length.toString(),
            "Cache-Control": "private, max-age=86400",
          },
        });
      } catch {
        // Fallback: return PDF if PNG conversion fails
        const uint8 = new Uint8Array(pdfBuffer);
        return new NextResponse(uint8, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="${filename}.pdf"`,
            "Content-Length": pdfBuffer.length.toString(),
            "Cache-Control": "private, max-age=3600",
          },
        });
      }
    }

    const uint8 = new Uint8Array(pdfBuffer);

    return new NextResponse(uint8, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}.pdf"`,
        "Content-Length": pdfBuffer.length.toString(),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Document generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate document" },
      { status: 500 }
    );
  }
}
