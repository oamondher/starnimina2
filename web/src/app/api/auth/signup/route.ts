import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { generateOTP, storeOTP } from "@/lib/otp";
import { sendOTPEmail } from "@/lib/email";

// Simple in-memory rate limiter (per IP)
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 min

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) return false;
  entry.count++;
  return true;
}

/**
 * POST /api/auth/signup — Create an account, then email a 6-digit code.
 *
 * The account stays unverified (cannot sign in, owns nothing) until the code
 * is confirmed through /api/auth/verify-otp. This proves the person owns the
 * address before any order placed with it can be shown to them.
 */
export async function POST(req: NextRequest) {
  try {
    // nginx overwrites X-Real-IP; the first X-Forwarded-For entry is client-controlled.
    const ip = req.headers.get("x-real-ip")?.trim() || "unknown";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessayez dans 15 minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { firstName, lastName, email, password } = body;

    if (!firstName || !email || !password) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
    }

    const emailNorm = String(email).toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      return NextResponse.json({ error: "Format d'email invalide" }, { status: 400 });
    }
    if (String(password).length < 8) {
      return NextResponse.json({ error: "Mot de passe: 8 caractères minimum" }, { status: 400 });
    }

    const name = `${firstName} ${lastName || ""}`.trim();
    const hashed = await bcrypt.hash(String(password), 12);

    const existing = await prisma.user.findUnique({
      where: { email: emailNorm },
      include: { accounts: { select: { id: true } } },
    });

    if (existing && (existing.emailVerified || existing.accounts.length > 0)) {
      return NextResponse.json({ error: "Un compte existe déjà avec cet email" }, { status: 409 });
    }

    if (existing) {
      // Unverified leftover (abandoned sign-up, or someone typing another
      // person's address): it owns nothing yet, so the real owner can take it
      // over by proving the address with the new code.
      await prisma.user.update({
        where: { id: existing.id },
        data: { name, password: hashed, emailVerified: null },
      });
    } else {
      await prisma.user.create({
        data: { name, email: emailNorm, password: hashed, emailVerified: null },
      });
    }

    const otp = generateOTP();
    await storeOTP(emailNorm, otp);
    try {
      await sendOTPEmail(emailNorm, otp, name);
    } catch (emailErr) {
      console.error("[Signup] OTP email failed:", emailErr);
      return NextResponse.json(
        { success: true, verify: true, emailSent: false, error: "Compte créé, mais l'email n'a pas pu être envoyé. Utilisez « Renvoyer le code »." },
        { status: 202 }
      );
    }

    return NextResponse.json({ success: true, verify: true, emailSent: true });
  } catch (err) {
    console.error("[Signup Error]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
