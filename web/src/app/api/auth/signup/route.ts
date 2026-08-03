import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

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

// POST /api/auth/signup — Create user (simple: email + password)
export async function POST(req: NextRequest) {
  try {
    // Rate limit
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessayez dans 15 minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { firstName, lastName, email, password } = body;

    // Validation
    if (!firstName || !email || !password) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
    }

    const emailNorm = email.toLowerCase().trim();

    // Basic email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      return NextResponse.json({ error: "Format d'email invalide" }, { status: 400 });
    }

    // Password strength
    if (password.length < 8) {
      return NextResponse.json({ error: "Mot de passe: 8 caractères minimum" }, { status: 400 });
    }

    // Check existing user
    const existing = await prisma.user.findUnique({ where: { email: emailNorm } });
    if (existing) {
      return NextResponse.json({ error: "Un compte existe déjà avec cet email" }, { status: 409 });
    }

    // Hash password (cost 12)
    const hashed = await bcrypt.hash(password, 12);

    // Create user (immediately verified — no OTP)
    await prisma.user.create({
      data: {
        name: `${firstName} ${lastName || ""}`.trim(),
        email: emailNorm,
        password: hashed,
        emailVerified: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[Signup Error]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
