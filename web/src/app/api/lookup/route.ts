import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDemoCode, demoRegistration } from "@/lib/demo-registration";

const STAR_FIELDS = ["id", "ra", "dec", "mag", "constellation", "properName", "spect", "dist", "isBinary", "hipId", "colorIndex"] as const;
function pickStar<T extends Record<string, unknown>>(s: T | null) {
  if (!s) return null;
  return Object.fromEntries(STAR_FIELDS.map((k) => [k, s[k]]));
}

/**
 * GET /api/lookup?code=SR-2026-ABCDEF
 * Public lookup endpoint used by mobile app and website
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "Registration code required" }, { status: 400 });
  }

  // Public demo (in memory, never stored) — see lib/demo-registration
  if (isDemoCode(code)) {
    const demo = await demoRegistration();
    if (!demo) return NextResponse.json({ error: "Star not found in registry" }, { status: 404 });
    return NextResponse.json({
      demo: true,
      registrationCode: demo.registrationCode,
      starName: demo.starName,
      dedicatedTo: demo.dedicatedTo,
      personalMessage: demo.personalMessage,
      dedicationDate: demo.dedicationDate,
      occasion: demo.occasion,
      packageType: demo.packageType,
      certificateDesign: demo.certificateDesign,
      certificateBg: demo.certificateBg,
      certificateFrame: demo.certificateFrame,
      certificateOrientation: demo.certificateOrientation,
      starMapBg: demo.starMapBg,
      starMapFrame: demo.starMapFrame,
      registeredAt: demo.createdAt,
      star: pickStar(demo.star as unknown as Record<string, unknown>),
      secondStarName: null,
      secondStar: null,
    });
  }

  const registration = await prisma.registration.findUnique({
    where: { registrationCode: code.toUpperCase() },
    include: {
      star: {
        select: {
          id: true,
          ra: true,
          dec: true,
          mag: true,
          constellation: true,
          properName: true,
          spect: true,
          dist: true,
          isBinary: true,
          hipId: true,
          colorIndex: true,
        },
      },
      secondStar: {
        select: {
          id: true,
          ra: true,
          dec: true,
          mag: true,
          constellation: true,
          properName: true,
          spect: true,
          dist: true,
          isBinary: true,
          hipId: true,
          colorIndex: true,
        },
      },
    },
  });

  if (!registration) {
    return NextResponse.json({ error: "Star not found in registry" }, { status: 404 });
  }

  if (registration.paymentStatus !== "paid") {
    return NextResponse.json({ error: "Registration not yet confirmed" }, { status: 402 });
  }

  // Return only public data
  return NextResponse.json({
    registrationCode: registration.registrationCode,
    starName: registration.starName,
    dedicatedTo: registration.dedicatedTo,
    personalMessage: registration.personalMessage,
    dedicationDate: registration.dedicationDate,
    occasion: registration.occasion,
    packageType: registration.packageType,
    certificateDesign: registration.certificateDesign,
    certificateBg: registration.certificateBg,
    certificateFrame: registration.certificateFrame,
    certificateOrientation: registration.certificateOrientation,
    starMapBg: registration.starMapBg,
    starMapFrame: registration.starMapFrame,
    registeredAt: registration.createdAt,
    star: registration.star,
    secondStarName: registration.secondStarName,
    secondStar: registration.secondStar,
  });
}
