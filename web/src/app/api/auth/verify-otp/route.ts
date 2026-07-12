import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/auth/verify-otp — Verify the 6-digit code
export async function POST(req: Request) {
  try {
    const { email, otp } = await req.json();

    if (!email || !otp) {
      return NextResponse.json({ error: "Email et code requis" }, { status: 400 });
    }

    const emailNorm = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email: emailNorm } });

    if (!user) {
      return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
    }

    if (user.emailVerified) {
      return NextResponse.json({ error: "Email déjà vérifié" }, { status: 400 });
    }

    // OTP stored in image field, expiry in updatedAt
    const storedOtp = user.image;
    const expiry = user.updatedAt;

    if (!storedOtp || storedOtp !== otp.trim()) {
      return NextResponse.json({ error: "Code incorrect" }, { status: 400 });
    }

    if (new Date() > new Date(expiry)) {
      return NextResponse.json({ error: "Code expiré, veuillez réessayer" }, { status: 400 });
    }

    // Mark as verified, clear OTP from image
    await prisma.user.update({
      where: { email: emailNorm },
      data: {
        emailVerified: new Date(),
        image: null,
      },
    });

    return NextResponse.json({ success: true, message: "Email vérifié" });
  } catch (err) {
    console.error("[Verify OTP Error]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
