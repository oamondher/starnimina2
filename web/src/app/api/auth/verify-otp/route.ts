import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyOTP, generateOTP, storeOTP } from "@/lib/otp";
import { sendOTPEmail } from "@/lib/email";

// Rate limiter for OTP verification (stricter)
const verifyAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_VERIFY = 5;
const VERIFY_WINDOW = 10 * 60 * 1000; // 10 min

function checkVerifyLimit(email: string): boolean {
  const now = Date.now();
  const entry = verifyAttempts.get(email);
  if (!entry || now > entry.resetAt) {
    verifyAttempts.set(email, { count: 1, resetAt: now + VERIFY_WINDOW });
    return true;
  }
  if (entry.count >= MAX_VERIFY) return false;
  entry.count++;
  return true;
}

// POST /api/auth/verify-otp — Verify the 6-digit code
export async function POST(req: NextRequest) {
  try {
    const { email, otp, action } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email requis" }, { status: 400 });
    }

    const emailNorm = email.toLowerCase().trim();

    // ── RESEND OTP ──
    if (action === "resend") {
      if (!checkVerifyLimit(`resend:${emailNorm}`)) {
        return NextResponse.json({ error: "Trop de demandes. Attendez quelques minutes." }, { status: 429 });
      }

      const user = await prisma.user.findUnique({ where: { email: emailNorm } });
      if (!user) {
        return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
      }
      if (user.emailVerified) {
        return NextResponse.json({ error: "Email déjà vérifié" }, { status: 400 });
      }

      const newOtp = generateOTP();
      await storeOTP(emailNorm, newOtp);

      try {
        await sendOTPEmail(emailNorm, newOtp, user.name || "");
      } catch (emailErr) {
        console.error("[Resend OTP] Email failed:", emailErr);
        return NextResponse.json({ error: "Impossible d'envoyer l'email" }, { status: 500 });
      }

      return NextResponse.json({ success: true, message: "Code renvoyé" });
    }

    // ── VERIFY OTP ──
    if (!otp) {
      return NextResponse.json({ error: "Code requis" }, { status: 400 });
    }

    if (!checkVerifyLimit(emailNorm)) {
      return NextResponse.json({ error: "Trop de tentatives. Attendez 10 minutes." }, { status: 429 });
    }

    const result = await verifyOTP(emailNorm, otp.trim());
    if (!result.valid) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    // Mark user as verified
    await prisma.user.update({
      where: { email: emailNorm },
      data: { emailVerified: new Date(), image: null },
    });

    return NextResponse.json({ success: true, message: "Compte vérifié" });
  } catch (err) {
    console.error("[Verify OTP Error]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
