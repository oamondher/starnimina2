import { cookies } from "next/headers";
import crypto from "crypto";

/* ─────────────────────────────────────────────────────────
 * Admin Authentication — Password + TOTP MFA
 *
 * Env vars required:
 *   ADMIN_PASSWORD      — the admin password
 *   ADMIN_TOTP_SECRET   — base32-encoded TOTP secret (for Google Authenticator)
 *   ADMIN_SESSION_SECRET — random string to sign session cookies
 * ───────────────────────────────────────────────────────── */

const SESSION_COOKIE = "admin_session";
const SESSION_MAX_AGE = 24 * 60 * 60; // 24 hours in seconds

/** Sign data with HMAC-SHA256 */
function sign(data: string): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters");
  }
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

/** Create a signed session token */
function createToken(): string {
  const payload = `admin|${Date.now()}`;
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

/** Verify a session token */
function verifyToken(token: string): boolean {
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return false;
  const payload = token.substring(0, lastDot);
  const sig = token.substring(lastDot + 1);
  const expected = Buffer.from(sign(payload));
  const provided = Buffer.from(sig);
  if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
    return false;
  }

  // Check expiry
  const parts = payload.split("|");
  const ts = parseInt(parts[1], 10);
  if (isNaN(ts)) return false;
  return Date.now() - ts < SESSION_MAX_AGE * 1000;
}

/** Verify the admin password */
export function verifyPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  // Constant-time comparison
  const providedBuffer = Buffer.from(password);
  const expectedBuffer = Buffer.from(expected);
  return providedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

/** Verify a TOTP code (RFC 6238 — compatible with Google Authenticator) */
export function verifyTOTP(code: string): boolean {
  const secret = process.env.ADMIN_TOTP_SECRET;
  if (!secret || !/^[A-Z2-7]{16,}={0,6}$/i.test(secret)) return false;

  // Decode base32 secret
  const key = base32Decode(secret);
  if (key.length < 10) return false;
  const now = Math.floor(Date.now() / 1000);

  // Check current time step ± 1 (30-second window × 3 = 90s tolerance)
  for (let i = -1; i <= 1; i++) {
    const timeStep = Math.floor(now / 30) + i;
    const expected = generateTOTPCode(key, timeStep);
    const providedBuffer = Buffer.from(code);
    const expectedBuffer = Buffer.from(expected);
    if (
      providedBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      return true;
    }
  }
  return false;
}

/** Generate a TOTP code for a given time step */
function generateTOTPCode(key: Buffer, timeStep: number): string {
  const timeBuffer = Buffer.alloc(8);
  timeBuffer.writeUInt32BE(0, 0);
  timeBuffer.writeUInt32BE(timeStep, 4);

  const hmac = crypto.createHmac("sha1", key).update(timeBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return (code % 1000000).toString().padStart(6, "0");
}

/** Base32 decode (RFC 4648) */
function base32Decode(input: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = input.toUpperCase().replace(/[=\s]/g, "");
  const bits: number[] = [];
  for (const c of cleaned) {
    const val = alphabet.indexOf(c);
    if (val === -1) continue;
    for (let i = 4; i >= 0; i--) bits.push((val >> i) & 1);
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    bytes.push(byte);
  }
  return Buffer.from(bytes);
}

/** Set admin session cookie */
export async function setAdminSession(): Promise<void> {
  const token = createToken();
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

/** Check if current request has a valid admin session */
export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  return verifyToken(token);
}

/** Clear admin session */
export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Generate a TOTP setup URI for Google Authenticator */
export function getTOTPSetupURI(secret: string): string {
  return `otpauth://totp/Star4you:Admin?secret=${secret}&issuer=Star4you&digits=6&period=30`;
}
