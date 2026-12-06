import { createHmac, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";

/**
 * Bearer tokens for the StarNomina mobile app.
 *
 * The website uses NextAuth cookies, which a native app cannot rely on, so the
 * app gets a compact HS256 JWT signed with MOBILE_JWT_SECRET (falls back to
 * NEXTAUTH_SECRET). No extra dependency: Node's crypto is enough.
 */

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function secret(): string {
  const s = process.env.MOBILE_JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!s || s.length < 16) throw new Error("MOBILE_JWT_SECRET / NEXTAUTH_SECRET is not configured");
  return s;
}

const b64url = (buf: Buffer | string) =>
  Buffer.from(buf).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const fromB64url = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");

function sign(data: string): string {
  return b64url(createHmac("sha256", secret()).update(data).digest());
}

export function signMobileToken(userId: string): { token: string; expiresAt: string } {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + TOKEN_TTL_SECONDS;
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({ sub: userId, iat: now, exp, aud: "starnomina-mobile" }));
  const body = `${header}.${payload}`;
  return { token: `${body}.${sign(body)}`, expiresAt: new Date(exp * 1000).toISOString() };
}

/** Returns the user id carried by a valid, unexpired token, otherwise null. */
export function verifyMobileToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = Buffer.from(sign(`${header}.${payload}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const h = JSON.parse(fromB64url(header).toString("utf8"));
    if (h.alg !== "HS256") return null;
    const p = JSON.parse(fromB64url(payload).toString("utf8"));
    if (p.aud !== "starnomina-mobile" || typeof p.sub !== "string") return null;
    if (typeof p.exp !== "number" || p.exp < Math.floor(Date.now() / 1000)) return null;
    return p.sub;
  } catch {
    return null;
  }
}

/** Reads `Authorization: Bearer <token>` and returns the user id, or null. */
export function mobileUserId(req: NextRequest): string | null {
  const auth = req.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(auth);
  return match ? verifyMobileToken(match[1].trim()) : null;
}

/* ── Login rate limiting (failed attempts only, in memory) ──
 * Per email: stops password guessing on one account.
 * Per IP: much higher, because Tunisian mobile carriers put many
 * subscribers behind one public IP (CGNAT). */
const WINDOW_MS = 15 * 60 * 1000;
const LIMITS = { email: 8, ip: 40 } as const;
const failures = new Map<string, { count: number; resetAt: number }>();

export type LoginKeys = { email: string; ip: string };
const keyList = (k: LoginKeys) => [["email", `email:${k.email}`], ["ip", `ip:${k.ip}`]] as const;

export function isLoginBlocked(k: LoginKeys): boolean {
  const now = Date.now();
  return keyList(k).some(([kind, key]) => {
    const e = failures.get(key);
    return !!e && e.resetAt > now && e.count >= LIMITS[kind];
  });
}

export function recordLoginFailure(k: LoginKeys) {
  const now = Date.now();
  for (const [, key] of keyList(k)) {
    const e = failures.get(key);
    if (!e || e.resetAt < now) failures.set(key, { count: 1, resetAt: now + WINDOW_MS });
    else e.count += 1;
  }
  if (failures.size > 5000) {
    for (const [key, v] of failures) if (v.resetAt < now) failures.delete(key);
  }
}

export function clearLoginFailures(k: LoginKeys) {
  failures.delete(`email:${k.email}`);
}
