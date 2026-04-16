import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateCertificatePDF, generateStarMapPDF, generateKeepsakeCardPDF } from "@/lib/pdf";

/**
 * GET /api/documents?code=SR-2026-ABCDEF&type=certificate|starmap|keepsakecard
 *
 * Public but code-protected endpoint for downloading real PDFs.
 * Used by the mobile app so clients can download their documents
 * without needing admin access.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const type = searchParams.get("type"); // "certificate", "starmap", or "keepsakecard"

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
      filename = `Star4you-Certificate-${registration.registrationCode}.pdf`;
    } else if (type === "starmap") {
      pdfBuffer = await generateStarMapPDF(registration as never);
      filename = `Star4you-StarMap-${registration.registrationCode}.pdf`;
    } else {
      pdfBuffer = await generateKeepsakeCardPDF(registration as never);
      filename = `Star4you-KeepsakeCard-${registration.registrationCode}.pdf`;
    }

    const uint8 = new Uint8Array(pdfBuffer);

    return new NextResponse(uint8, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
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
