import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { generateBinaryCardPDF } from "@/lib/pdf";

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

  if (registration.packageType !== "binary") {
    return NextResponse.json({ error: "Not a binary star registration" }, { status: 400 });
  }

  try {
    const pdfBuffer = await generateBinaryCardPDF(registration as never);
    if (!pdfBuffer) {
      return NextResponse.json({ error: "Could not generate binary card" }, { status: 400 });
    }

    const uint8 = new Uint8Array(pdfBuffer);

    return new NextResponse(uint8, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="StarNomina-BinaryCard-${registration.registrationCode}.pdf"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("Binary card PDF generation error:", error);
    return NextResponse.json({ error: "Failed to generate binary card PDF" }, { status: 500 });
  }
}
