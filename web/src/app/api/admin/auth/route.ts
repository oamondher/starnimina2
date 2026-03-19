import { NextRequest, NextResponse } from "next/server";
import {
  verifyPassword,
  verifyTOTP,
  setAdminSession,
  clearAdminSession,
  isAdminAuthenticated,
} from "@/lib/admin-auth";

/** POST — Login with password + TOTP */
export async function POST(req: NextRequest) {
  try {
    const { password, totpCode } = await req.json();

    if (!password) {
      return NextResponse.json({ error: "Password required" }, { status: 400 });
    }

    if (!verifyPassword(password)) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    if (!verifyTOTP(totpCode ?? "")) {
      return NextResponse.json({ error: "Invalid MFA code" }, { status: 401 });
    }

    await setAdminSession();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin auth error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}

/** GET — Check if authenticated */
export async function GET() {
  const authed = await isAdminAuthenticated();
  return NextResponse.json({ authenticated: authed });
}

/** DELETE — Logout */
export async function DELETE() {
  await clearAdminSession();
  return NextResponse.json({ success: true });
}
