import { NextRequest, NextResponse } from "next/server";
import { notifyAdmin } from "@/lib/admin-notify";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { sendOrderConfirmationEmail, sendAdminNewOrderEmail } from "@/lib/email";

const stripeKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeKey && !stripeKey.includes("placeholder")
  ? new Stripe(stripeKey)
  : null;

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object as Stripe.PaymentIntent;

    // Check if this is a star order
    const registration = await prisma.registration.findFirst({
      where: { paymentIntentId: pi.id },
      include: { star: true },
    });

    if (registration) {
      await prisma.registration.update({
        where: { id: registration.id },
        data: { paymentStatus: "paid", orderStatus: "processing" },
      });

      // Send immediate order-confirmation email (no code, no cert)
      try {
        await sendOrderConfirmationEmail(registration as never);
      } catch (err) {
        console.error("Failed to send confirmation email:", err);
      }
      // Notify admin
      try {
        await sendAdminNewOrderEmail(registration as never);
      } catch (err) {
        console.error("Failed to send admin notification:", err);
      }
      void notifyAdmin({
        title: `💳 Paiement reçu · ${registration.price} ${registration.currency}`,
        body: `${registration.registrationCode} · ${registration.buyerName}`,
        url: `/admin/orders?search=${encodeURIComponent(registration.registrationCode)}`,
        tag: `paid-${registration.registrationCode}`,
      });
      // Certificate + star map PDFs will be sent later by the cron job
    }

    // Check if this is a capsule order
    const capsule = await prisma.capsule.findFirst({
      where: { paymentIntentId: pi.id },
    });

    if (capsule) {
      await prisma.capsule.update({
        where: { id: capsule.id },
        data: { paymentStatus: "paid" },
      });
      void notifyAdmin({
        title: `💳 Capsule payée · ${capsule.price} ${capsule.currency}`,
        body: `« ${capsule.title} » · ${capsule.senderName}`,
        url: "/admin/capsules",
        tag: `capsule-paid-${capsule.slug}`,
      });
    }
  }

  return NextResponse.json({ received: true });
}
