import { prisma } from "@/lib/prisma";

/**
 * Has this user actually proven they own their email address?
 *
 * Only then may orders placed with that email (as a guest) be attached to
 * their account. Proof is either:
 *  - a Google sign-in (Google verified the address), or
 *  - a 6-digit email code confirmed after sign-up.
 *
 * Until December 2026, /api/auth/signup set `emailVerified` to the creation
 * time WITHOUT sending a code. Those accounts have emailVerified ≈ createdAt,
 * so a timestamp set within a few seconds of creation is not treated as proof.
 * A real code confirmation always happens later (the person has to read the
 * email and type the code).
 */
const BYPASS_WINDOW_MS = 5_000;

export async function emailOwnershipProven(user: {
  id: string;
  emailVerified: Date | null;
  createdAt: Date;
}): Promise<boolean> {
  if (user.emailVerified && user.emailVerified.getTime() - user.createdAt.getTime() > BYPASS_WINDOW_MS) {
    return true;
  }
  const google = await prisma.account.findFirst({
    where: { userId: user.id, provider: "google" },
    select: { id: true },
  });
  return google !== null;
}
