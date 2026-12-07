import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRegistrationCode } from "@/lib/utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sendOrderConfirmationEmail, sendAdminNewOrderEmail } from "@/lib/email";
import { notifyAdmin } from "@/lib/admin-notify";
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
      certificateBg,
      certificateOrientation,
      starMapBg,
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

    // Validate required fields
    if (!buyerEmail || !buyerEmail.trim()) {
      return NextResponse.json({ error: "Buyer email is required" }, { status: 400 });
    }
    if (!buyerName || !buyerName.trim()) {
      return NextResponse.json({ error: "Buyer name is required" }, { status: 400 });
    }
    if (!starId) {
      return NextResponse.json({ error: "Star selection is required" }, { status: 400 });
    }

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
        certificateBg: certificateBg || "default",
        certificateOrientation: certificateOrientation || "portrait",
        // star map artwork model (lib/starmap-poster.ts); unknown values keep the default
        starMapBg: starMapBg === "lac" || starMapBg === "celeste" ? starMapBg : "default",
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

    const regWithStar = await prisma.registration.findUnique({
      where: { id: registration.id },
      include: { star: true },
    });

    // Send confirmation email for ALL orders (COD + digital)
    if (buyerEmail && buyerEmail.trim() && regWithStar) {
      try {
        await sendOrderConfirmationEmail(regWithStar as never);
        console.log(`✅ Confirmation email sent to ${buyerEmail}`);
      } catch (err) {
        console.error(`❌ Failed to send confirmation email to ${buyerEmail}:`, err);
      }
    } else {
      console.warn("⚠️ No buyer email provided, skipping confirmation email");
    }

    // Notify admin of every new order — independent of the customer e-mail
    if (regWithStar) {
      try {
        await sendAdminNewOrderEmail(regWithStar as never);
        console.log(`✅ Admin notification sent for order ${registration.registrationCode}`);
      } catch (adminErr) {
        console.error(`❌ Failed to send admin notification:`, adminErr);
      }
    }
    void notifyAdmin({
      title: isCOD ? `📞 Nouvelle commande à confirmer · ${price} ${currency}` : `✦ Nouvelle commande · ${price} ${currency}`,
      body: `${registration.registrationCode} · ${buyerName}${shippingCity ? ` · ${shippingCity}` : ""}`,
      url: `/admin/orders?search=${encodeURIComponent(registration.registrationCode)}`,
      tag: `order-${registration.registrationCode}`,
    });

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

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { registrationCode, paymentMethod } = body;

    if (!registrationCode || !paymentMethod) {
      return NextResponse.json({ error: "registrationCode and paymentMethod required" }, { status: 400 });
    }

    const allowed = ["flouci", "binance", "virement", "stripe", "cod"];
    if (!allowed.includes(paymentMethod)) {
      return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
    }

    const registration = await prisma.registration.findUnique({
      where: { registrationCode },
    });
    if (!registration) {
      return NextResponse.json({ error: "Registration not found" }, { status: 404 });
    }

    await prisma.registration.update({
      where: { registrationCode },
      data: {
        paymentMethod,
        paymentStatus: paymentMethod === "virement" ? "pending" : "pending",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
