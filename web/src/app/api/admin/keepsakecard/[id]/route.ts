import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { generateKeepsakeCardPDF } from "@/lib/pdf";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const registration = await prisma.registration.findUnique({
    where: { id },
    include: { star: true, secondStar: true },
  });

  if (!registration) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  try {
    const pdfBuffer = await generateKeepsakeCardPDF(registration as never);

    const uint8 = new Uint8Array(pdfBuffer);

    return new NextResponse(uint8, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="StarNomina-KeepsakeCard-${registration.registrationCode}.pdf"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("Keepsake card PDF generation error:", error);
    return NextResponse.json({ error: "Failed to generate keepsake card PDF" }, { status: 500 });
  }
}
