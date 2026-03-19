import nodemailer from "nodemailer";
import type { Registration, Star } from "@prisma/client";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT ?? "587"),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

type RegistrationWithStar = Registration & { star: Star };

/* ────────────────────────────────────────────────────────
   1. Immediate — Order Confirmation (no code, no cert)
   ──────────────────────────────────────────────────────── */
export async function sendOrderConfirmationEmail(reg: RegistrationWithStar) {
  const isCOD = reg.deliveryType === "giftbox";

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Georgia, serif; background: #0a0a1a; color: #e8e4d0; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
    .header { text-align: center; margin-bottom: 32px; }
    .logo { font-size: 28px; color: #f5c842; letter-spacing: 4px; }
    .star-icon { font-size: 48px; display: block; margin: 16px 0; }
    h1 { color: #f5c842; font-size: 24px; margin: 0 0 8px; }
    .subtitle { color: #aaa; font-size: 14px; }
    .card { background: rgba(255,255,255,0.05); border: 1px solid rgba(245,200,66,0.3); border-radius: 12px; padding: 32px; margin: 24px 0; }
    .field { margin-bottom: 16px; }
    .label { color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
    .value { color: #fff; font-size: 18px; font-weight: bold; margin-top: 4px; }
    .footer { text-align: center; color: #555; font-size: 12px; margin-top: 40px; }
    .divider { border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 24px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">★ STAR NOMINA</div>
      <span class="star-icon">⭐</span>
      <h1>Order Confirmed!</h1>
      <p class="subtitle">Thank you, ${reg.buyerName}! Your order has been received.</p>
    </div>
    <div class="card">
      <div class="field">
        <div class="label">Star Name</div>
        <div class="value">✨ ${reg.starName}</div>
      </div>
      ${reg.dedicatedTo ? `<div class="field"><div class="label">Dedicated To</div><div class="value">${reg.dedicatedTo}</div></div>` : ""}
      <div class="field">
        <div class="label">Package</div>
        <div class="value">${reg.packageType.charAt(0).toUpperCase() + reg.packageType.slice(1)}</div>
      </div>
      <div class="field">
        <div class="label">Delivery</div>
        <div class="value">${isCOD ? "Gift Box (Cash on Delivery)" : "Digital Certificate"}</div>
      </div>
      <div class="field">
        <div class="label">Amount</div>
        <div class="value">${reg.price} ${reg.currency}</div>
      </div>
    </div>
    <hr class="divider">
    <p style="text-align:center; color: #aaa; font-size:14px; line-height: 1.7;">
      ${isCOD
        ? "Our team will contact you shortly to arrange delivery. Payment will be collected upon delivery."
        : "Your payment has been confirmed. Your personalized <strong>certificate</strong> and <strong>star map</strong> will be sent to this email within the next few minutes."}
    </p>
    <p style="text-align:center; color: #777; font-size:13px; margin-top: 16px;">
      If you have any questions, simply reply to this email.
    </p>
    <div class="footer">
      <p>© ${new Date().getFullYear()} StarNomina. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: reg.buyerEmail,
    subject: `⭐ Order Confirmed — "${reg.starName}" | StarNomina`,
    html,
  });
}

/* ────────────────────────────────────────────────────────
   2. Delayed — Certificate & Star Map with PDF attachments
   ──────────────────────────────────────────────────────── */
export async function sendCertificateEmail(
  reg: RegistrationWithStar,
  certificatePdf?: Buffer,
  starMapPdf?: Buffer,
  binaryCardPdf?: Buffer,
) {
  const certificateUrl = `${process.env.NEXT_PUBLIC_APP_URL}/certificate/${reg.registrationCode}`;
  const lookupUrl = `${process.env.NEXT_PUBLIC_APP_URL}/lookup?code=${reg.registrationCode}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Georgia, serif; background: #0a0a1a; color: #e8e4d0; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
    .header { text-align: center; margin-bottom: 32px; }
    .logo { font-size: 28px; color: #f5c842; letter-spacing: 4px; }
    .star-icon { font-size: 48px; display: block; margin: 16px 0; }
    h1 { color: #f5c842; font-size: 24px; margin: 0 0 8px; }
    .subtitle { color: #aaa; font-size: 14px; }
    .card { background: rgba(255,255,255,0.05); border: 1px solid rgba(245,200,66,0.3); border-radius: 12px; padding: 32px; margin: 24px 0; }
    .field { margin-bottom: 16px; }
    .label { color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
    .value { color: #fff; font-size: 18px; font-weight: bold; margin-top: 4px; }
    .code { font-size: 22px; color: #f5c842; letter-spacing: 3px; font-family: monospace; }
    .btn { display: inline-block; background: linear-gradient(135deg, #f5c842, #e8a020); color: #000; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; margin: 8px; }
    .footer { text-align: center; color: #555; font-size: 12px; margin-top: 40px; }
    .divider { border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 24px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">★ STAR NOMINA</div>
      <span class="star-icon">📜</span>
      <h1>Your Certificate & Star Map</h1>
      <p class="subtitle">${reg.buyerName}, your documents are attached to this email.</p>
    </div>
    <div class="card">
      <div class="field">
        <div class="label">Star Name</div>
        <div class="value">✨ ${reg.starName}</div>
      </div>
      ${reg.dedicatedTo ? `<div class="field"><div class="label">Dedicated To</div><div class="value">${reg.dedicatedTo}</div></div>` : ""}
      <div class="field">
        <div class="label">Your Registration Code</div>
        <div class="code">${reg.registrationCode}</div>
      </div>
      <div class="field">
        <div class="label">Star Coordinates (J2000)</div>
        <div class="value">RA: ${reg.star.ra.toFixed(4)}h  |  Dec: ${reg.star.dec.toFixed(4)}°</div>
      </div>
      <div class="field">
        <div class="label">Constellation</div>
        <div class="value">${reg.star.constellation ?? "—"}</div>
      </div>
      <div class="field">
        <div class="label">Visual Magnitude</div>
        <div class="value">${reg.star.mag.toFixed(2)} (${reg.star.mag < 3 ? "Bright" : "Naked Eye Visible"})</div>
      </div>
    </div>
    <hr class="divider">
    <p style="text-align:center; color: #aaa; font-size:14px; line-height: 1.7;">
      📎 Your <strong>Certificate</strong> and <strong>Star Map</strong> PDFs are attached to this email.<br>
      You can also view them online using the links below.
    </p>
    <div style="text-align:center; margin: 24px 0;">
      <a href="${certificateUrl}" class="btn">📜 View Certificate Online</a>
      <a href="${lookupUrl}" class="btn" style="background: rgba(255,255,255,0.1); color: #fff;">🔭 Star Registry</a>
    </div>
    <p style="text-align:center; color: #aaa; font-size:13px;">
      Download the <strong>StarNomina App</strong> on iOS or Android to find your star in the sky using augmented reality.
    </p>
    <div class="footer">
      <p>© ${new Date().getFullYear()} StarNomina. All rights reserved.</p>
      <p>Your star is registered forever in the StarNomina registry.</p>
    </div>
  </div>
</body>
</html>`;

  // Build attachment list
  const attachments: { filename: string; content: Buffer; contentType: string }[] = [];
  if (certificatePdf) {
    attachments.push({ filename: `StarNomina-Certificate-${reg.registrationCode}.pdf`, content: certificatePdf, contentType: "application/pdf" });
  }
  if (starMapPdf) {
    attachments.push({ filename: `StarNomina-StarMap-${reg.registrationCode}.pdf`, content: starMapPdf, contentType: "application/pdf" });
  }
  if (binaryCardPdf) {
    attachments.push({ filename: `StarNomina-BinaryCard-${reg.registrationCode}.pdf`, content: binaryCardPdf, contentType: "application/pdf" });
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: reg.buyerEmail,
    subject: `📜 Your Certificate & Star Map — "${reg.starName}" | StarNomina`,
    html,
    attachments,
  });
}
