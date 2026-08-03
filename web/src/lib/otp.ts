import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;

/** Generate a cryptographically secure 6-digit OTP */
export function generateOTP(): string {
  const bytes = crypto.randomBytes(4);
  const num = bytes.readUInt32BE(0) % 10 ** OTP_LENGTH;
  return num.toString().padStart(OTP_LENGTH, "0");
}

/** Hash OTP before storing (never store plaintext) */
export function hashOTP(otp: string): string {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

/** Store OTP in VerificationToken table */
export async function storeOTP(email: string, otp: string): Promise<void> {
  const hashedToken = hashOTP(otp);
  const expires = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Delete any existing tokens for this email
  await prisma.verificationToken.deleteMany({
    where: { identifier: email },
  });

  // Create new token
  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token: hashedToken,
      expires,
    },
  });
}

/** Verify OTP — returns true if valid, deletes token on success */
export async function verifyOTP(email: string, otp: string): Promise<{ valid: boolean; error?: string }> {
  const hashedToken = hashOTP(otp);

  const token = await prisma.verificationToken.findFirst({
    where: {
      identifier: email,
      token: hashedToken,
    },
  });

  if (!token) {
    return { valid: false, error: "Code incorrect" };
  }

  if (new Date() > token.expires) {
    // Clean up expired token
    await prisma.verificationToken.deleteMany({ where: { identifier: email } });
    return { valid: false, error: "Code expiré, veuillez réessayer" };
  }

  // Valid — delete token and mark user as verified
  await prisma.verificationToken.deleteMany({ where: { identifier: email } });
  return { valid: true };
}
