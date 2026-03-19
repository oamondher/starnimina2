import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRegistrationCode } from "@/lib/utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sendOrderConfirmationEmail } from "@/lib/email";
import Stripe from "stripe";

const stripeKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeKey && !stripeKey.includes("placeholder")
  ? new Stripe(stripeKey)
  : null;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      starId,
      packageType,
      starName,
      secondStarId,
      secondStarName,
      dedicatedTo,
      personalMessage,
      dedicationDate,
      occasion,
      buyerName,
      buyerEmail,
      buyerPhone,
      certificateDesign,
      certificateFrame,
      shippingName,
      shippingAddress,
      shippingCity,
      shippingCountry,
      shippingZip,
      deliveryType = "giftbox",
      price,
      currency = "TND",
    } = body;

    const isCOD = deliveryType === "giftbox";

    // Create Stripe payment intent only for digital orders
    let paymentIntentId: string | null = null;
    let clientSecret: string | null = null;
    if (stripe && !isCOD) {
      // TND is a 3-decimal currency → amount in millimes (1 TND = 1000 millimes)
      const stripeAmount = currency.toUpperCase() === "TND"
        ? Math.round(price * 1000)
        : Math.round(price * 100);
      const paymentIntent = await stripe.paymentIntents.create({
        amount: stripeAmount,
        currency: currency.toLowerCase(),
        metadata: { starId, packageType, starName, buyerEmail },
      });
      paymentIntentId = paymentIntent.id;
      clientSecret = paymentIntent.client_secret;
    }

    const registrationCode = generateRegistrationCode();

    // Link to logged-in user if available
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id ?? null;

    const registration = await prisma.registration.create({
      data: {
        registrationCode,
        starId,
        packageType,
        starName,
        dedicatedTo,
        personalMessage,
        dedicationDate: new Date(dedicationDate),
        occasion,
        buyerName,
        buyerEmail,
        buyerPhone,
        certificateDesign: certificateDesign || "classic",
        certificateFrame: certificateFrame || "none",
        deliveryType,
        ...(secondStarId ? { secondStarId, secondStarName } : {}),
        shippingName,
        shippingAddress,
        shippingCity,
        shippingCountry,
        shippingZip,
        price,
        currency,
        paymentIntentId: paymentIntentId ?? undefined,
        paymentStatus: isCOD ? "pending" : "pending",
        orderStatus: isCOD ? "pending_confirmation" : "processing",
        ...(userId ? { userId } : {}),
      },
    });

    // Mark star as unavailable
    await prisma.star.update({
      where: { id: starId },
      data: { isAvailable: false },
    });

    // Mark second star as unavailable (binary package)
    if (secondStarId) {
      await prisma.star.update({
        where: { id: secondStarId },
        data: { isAvailable: false },
      });
    }

    // For COD orders, send confirmation email immediately
    if (isCOD) {
      try {
        const regWithStar = await prisma.registration.findUnique({
          where: { id: registration.id },
          include: { star: true },
        });
        if (regWithStar) await sendOrderConfirmationEmail(regWithStar as never);
      } catch (err) {
        console.error("Failed to send COD confirmation email:", err);
      }
    }

    return NextResponse.json({
      registrationId: registration.id,
      registrationCode: registration.registrationCode,
      clientSecret,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email");
  const code = searchParams.get("code");

  if (!email && !code) {
    return NextResponse.json({ error: "email or code required" }, { status: 400 });
  }

  const registration = await prisma.registration.findFirst({
    where: email ? { buyerEmail: email } : { registrationCode: code! },
    include: { star: true, secondStar: true },
    orderBy: { createdAt: "desc" },
  });

  if (!registration) {
    return NextResponse.json({ error: "Registration not found" }, { status: 404 });
  }

  return NextResponse.json({ registration });
}
