import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure, signMobileToken } from "@/lib/mobile-auth";

// Compared against when the email is unknown, so both paths take the same time.
const DUMMY_HASH = "$2a$12$l0dNZiL716sGOmD1H8mxYuCjwci6M.ULJElTeXx/.jtaKj65y9WrG";

/** POST /api/mobile/auth/login — { email, password } → { token, expiresAt, user } */
export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ error: "Email et mot de passe requis" }, { status: 400 });
  }

  // nginx overwrites X-Real-IP; the first X-Forwarded-For entry is client-controlled.
  const ip = req.headers.get("x-real-ip")?.trim() || "unknown";
  const keys = { email, ip };
  if (isLoginBlocked(keys)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans 15 minutes." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, user?.password || DUMMY_HASH);
  if (!user || !user.password || !valid) {
    recordLoginFailure(keys);
    return NextResponse.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });
  }

  clearLoginFailures(keys);
  if (!user.emailVerified) {
    return NextResponse.json(
      {
        error: "Confirmez d'abord votre adresse e-mail avec le code reçu à l'inscription (sur starnomina.com).",
        code: "EMAIL_NOT_VERIFIED",
      },
      { status: 403 },
    );
  }
  const { token, expiresAt } = signMobileToken(user.id);
  return NextResponse.json({
    token,
    expiresAt,
    user: { id: user.id, name: user.name, email: user.email, image: user.image },
  });
}
