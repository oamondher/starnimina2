import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// POST /api/auth/signup — Create user (auto-verified)
export async function POST(req: NextRequest) {
  try {
    const text = await req.text();
    const body = JSON.parse(text);
    const { firstName, lastName, email, password } = body;

    if (!firstName || !email || !password) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
    }

    const emailNorm = email.toLowerCase().trim();

    // Check existing user
    const existing = await prisma.user.findUnique({ where: { email: emailNorm } });
    if (existing) {
      return NextResponse.json({ error: "Un compte existe déjà avec cet email" }, { status: 409 });
    }

    // Hash password
    const hashed = await bcrypt.hash(password, 12);

    // Create new user (auto-verified)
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
